import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,capacityAfterFailure,evaluateDecision,nextCase,ready} from '../src/guide/cases.js'
import {path,storageKey} from '../src/model.js'

test('Every Beacon case has a review lesson, Microsoft source and three decisions',()=>{
  assert.deepEqual(cases.map(c=>c.id),[1,2,3,4,5])
  const prompts=new Set()
  for(const c of cases){
    assert.ok(c.title&&c.headline&&c.brief&&c.bridge&&c.outcome)
    assert.ok(path.includes(c.lesson))
    assert.equal(new URL(c.reference[1]).hostname,'learn.microsoft.com')
    assert.equal(c.steps.length,3)
    for(const step of c.steps){
      assert.ok(step.source&&step.prompt)
      assert.ok(step.evidence?.length||step.kind==='line')
      prompts.add(step.prompt)
    }
  }
  assert.equal(prompts.size,15)
  assert.equal(nextCase([]),cases[0])
  assert.equal(nextCase([1,2,5]),cases[2])
  assert.equal(nextCase([1,2,3,4,5]),undefined)
})

test('First attempts, corrections and retries use the evidence for each decision',()=>{
  for(const c of cases){
    for(const step of c.steps){
      const {kind,answer}=step
      const expected=evaluateDecision(step,answer)
      assert.ok(expected.ok&&expected.text.length>24)
      const checkMiss=(value,field)=>{
        const result=evaluateDecision(step,value)
        assert.equal(result.ok,false)
        assert.ok(result.text.length>18)
        if(field!==undefined)assert.equal(result.field,field)
      }
      if(kind==='line'||kind==='choice'){
        assert.equal(ready(step,null),false)
        step.options.forEach((_,i)=>{if(i!==answer)checkMiss(i)})
      }else if(kind==='form'){
        assert.equal(ready(step,[]),false)
        step.fields.forEach(([,choices],i)=>{
          assert.ok(choices[answer[i]])
          choices.forEach((_,j)=>{
            if(j===answer[i])return
            const attempt=answer.slice()
            attempt[i]=j
            checkMiss(attempt,i)
          })
        })
      }else if(kind==='sequence'){
        assert.deepEqual([...answer].sort(),step.options.map((_,i)=>i))
        assert.equal(ready(step,answer.slice(0,2)),false)
        for(let i=0;i<answer.length-1;i++){
          const attempt=answer.slice()
          attempt.splice(i,2,answer[i+1],answer[i])
          checkMiss(attempt,i)
        }
      }else{
        assert.equal(kind,'capacity')
        assert.ok(capacityAfterFailure(step,answer)>=step.demand)
        assert.ok(capacityAfterFailure(step,answer-1)<step.demand)
        for(let i=2;i<=step.max;i++)if(i!==answer)checkMiss(i)
      }
      assert.deepEqual(evaluateDecision(step,answer),expected)
    }
  }
})

// For a live dev server set QA_CAPSTONE_URL to its local address.
// Set it to "offline" to exercise the rebuilt standalone file with networking disabled.
if(process.env.QA_CAPSTONE_URL)test('Resolve the five cases on desktop and mobile, then replay and reload',async()=>{
  const {chromium}=await import('playwright')
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const offline=process.env.QA_CAPSTONE_URL==='offline'
    const base=offline?new URL('../IIS Mastery.html',import.meta.url).href:process.env.QA_CAPSTONE_URL
    const page=await browser.newPage({viewport:{width:1366,height:950}})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    if(offline)await page.context().setOffline(true)
    else await page.routeWebSocket('**/*',()=>{}) // Hold the initial Vite build while other pages are edited.
    page.setDefaultTimeout(6500)
    const loc=s=>page.locator('.capstone '+s)
    const answer=i=>loc('[data-response="'+i+'"]').click()
    const check=()=>loc('[data-check]').click()
    const advance=()=>loc('[data-advance]').click()
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('.capstone .case-console, .capstone .case-file')].every(e=>e.scrollWidth<=e.clientWidth+1)))
    const persisted=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).casesDone,storageKey)
    await page.goto(base+'#/capstone/3')
    await loc('.case-file').waitFor()
    assert.equal(await loc('.case-file h2').innerText(),cases[2].headline)
    await page.goto(base+'#/capstone')
    await page.waitForFunction(title=>document.querySelector('.case-file h2')?.innerText===title,cases[0].headline)
    for(const c of cases){
      for(const [index,step] of c.steps.entries()){
        assert.equal(await loc('.case-file h2').innerText(),c.headline)
        if(index===0){
          if(step.kind!=='capacity')await answer((step.answer+1)%3)
          await check()
          await loc('.case-feedback:not(.is-solved)').waitFor()
        }
        if(step.kind==='form'){
          for(const [i,value] of step.answer.entries())await loc('.case-fields select').nth(i).selectOption(String(value))
        }else if(step.kind==='sequence'){
          await answer(0)
          await loc('.case-options').getByRole('button',{name:'Undo'}).click()
          for(const i of step.answer)await answer(i)
        }else if(step.kind==='capacity'){
          const input=loc('[type="range"]')
          await input.press('Home')
          for(let i=2;i<step.answer;i++)await input.press('ArrowRight')
        }else await answer(step.answer)
        await check()
        await loc('.case-feedback.is-solved').waitFor()
        await fits()
        await page.setViewportSize({width:320,height:810})
        await fits()
        if(index===c.steps.length-1){
          assert.ok((await persisted()).includes(c.id))
          assert.match(await loc('.case-score').innerText(),/2 \/ 3/)
        }
        await advance()
        await page.setViewportSize({width:1280,height:920})
      }
    }
    await loc('.case-award').waitFor()
    await loc('.case-path button').first().click()
    await page.getByRole('button',{name:'Replay case'}).click()
    await loc('[data-check]').waitFor()
    await page.reload()
    await loc('.case-award').waitFor()
    assert.deepEqual(await persisted(),cases.map(c=>c.id))
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})
