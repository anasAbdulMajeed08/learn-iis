import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdir} from 'node:fs/promises'
import {modules,storageKey} from '../src/model.js'
import exams from '../src/course/exams.js'
import labs from '../src/course/labs.js'
import {solutions} from './solutions.js'

const browser=await chromium.launch({channel:'chrome'})
const url=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
const page=await browser.newPage({viewport:{width:1366,height:920},reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
page.setDefaultTimeout(10000)
const loc=s=>page.locator(s)
const button=(name,scope=page)=>scope.getByRole('button',{name,exact:true})
const click=async (name,scope)=>button(name,scope).click()
const wait=s=>loc(s).first().waitFor()
const size=(width,height=900)=>page.setViewportSize({width,height})
async function route(r,selector){
  await page.evaluate(r=>{location.hash='/'+r},r)
  await page.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,r)
  if(selector)await wait(selector)
}
const screenshot=async name=>page.screenshot({path:'qa/screens/'+name+'.png'})
async function fits(){
  const excess=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)
  assert.ok(excess<=1,page.url()+' overflows by '+excess)
}
async function progress(){
  return page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey)
}
async function answer(questions,wrong=false){
  for(const [i,q] of questions.entries()){
    const option=loc('.option').nth(wrong?(q.answer+1)%4:q.answer)
    await option.click()
    await wait('.feedback')
    assert.equal(await loc('.option.right').count(),1)
    await click(i===questions.length-1?'See results':'Next question')
  }
  await wait('.results')
}
try{
  await mkdir('qa/screens',{recursive:true})
  if(url.startsWith('file:'))await page.context().setOffline(true)
  await page.goto(url)
  await wait('.hero')
  assert.equal(await loc('.module').count(),12)
  assert.ok(await page.evaluate(()=>[...document.images].every(x=>x.complete&&x.naturalWidth>0)))
  await page.evaluate(()=>document.fonts.ready)
  await screenshot('desktop')
  for (const width of [1440,1024,820,768,740,390,360,320]){
    await size(width);await fits()
    if(width===390)await screenshot('mobile')
  }
  await size(1366)
  await click('Course preview')
  await click('Response')
  await page.getByLabel('Missing file').check()
  await wait('.trace .bad-text')
  await page.keyboard.press('Escape')
  await page.getByLabel('Filter by level').selectOption('Advanced')
  assert.equal(await loc('.module').count(),4)
  await click('list view')
  await loc('.list .module .save').first().click()
  await page.getByLabel('Filter by level').selectOption('All levels')
  await click('grid view')
  await click('IIS Fundamentals')
  await wait('.module-dialog')
  await screenshot('module')
  await page.getByText('Start module',{exact:true}).click()
  await wait('.lesson')
  await loc('.save').first().click()
  await loc('.term').first().click()
  await wait('.search-results')
  assert.equal(await loc('.search-results b').first().textContent(),'IIS')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+k')
  await wait('input[type=search]:focus')
  await loc('input[type=search]').fill('SNI')
  await click('Glossary')
  assert.equal(await loc('.search-results b').first().textContent(),'SNI')
  await loc('.search-results button').first().click()
  await page.waitForFunction(()=>!location.hash.endsWith('/1/1'))
  await route('bookmarks','.rows')
  assert.equal(await loc('.row').count(),2)
  await route('lesson/1/1','.option')
  await answer(modules[0].lessons[0].questions,true)
  assert.equal((await progress()).done.length,0)
  assert.equal((await progress()).missed.length,2)
  await route('quizzes','.review-panel')
  await page.getByRole('link',{name:'Practice missed questions'}).click()
  await wait('.questions')
  for(let i=0;i<2;i++){
    const prompt=await loc('.questions h3').textContent()
    const q=modules[0].lessons[0].questions.find(q=>q.prompt===prompt)
    await page.getByText(q.choices[q.answer],{exact:true}).click()
    await click(i===0?'Next question':'See results')
  }
  assert.equal((await progress()).missed.length,0)
  assert.equal((await progress()).done.length,0)
  await route('lesson/1/1','.option')
  await answer(modules[0].lessons[0].questions,true)
  await click('Try again')
  await answer(modules[0].lessons[0].questions)
  await page.reload()
  await wait('.lesson')
  assert.equal((await progress()).saved.length,2)
  assert.deepEqual((await progress()).done,['lesson/1/1'])
  console.log('Checked offline load, responsive layout, request flow, navigation, filters, glossary, failed lesson retry and persistent progress')
  for(const m of modules){
    await size(m.id%2?390:1280)
    await route('dive/'+m.id,'.challenge')
    await click('Reveal explanation')
    await wait('.challenge p')
    await fits()
    for(const l of m.lessons){
      await route(l.path,'.lesson')
      assert.equal(await loc('.lesson h1').textContent(),l.title)
      await fits()
      if(m.id===1&&l.id===1)continue
      await answer(l.questions)
    }
    await route('lab/'+m.id,'.lab')
    await fits()
    await click('Windows lab')
    await wait('.practical')
    await loc('.practical summary').first().click()
    await fits()
    await click('Simulation')
    await click('Hint')
    await click('Run checks')
    await wait('.lab-checks')
    await click('Reset')
    const lab=labs[m.id-1]
    for(const [j,f] of lab.fields.entries()){
      const solved=solutions[m.id-1][j]
      if(f.type==='order'){
        const copy=f.start.slice()
        for(const [k,name] of solved.entries()){
          for(let from=copy.indexOf(name);from>k;from--)await click('Move '+name+' up')
          copy.splice(copy.indexOf(name),1)
          copy.splice(k,0,name)
        }
      }
      else if(f.type==='text')await page.getByLabel(f.name,{exact:true}).fill(solved)
      else if(f.type==='range'){
        const range=loc('input[type=range]').nth(j)
        if(j===0)await range.press('ArrowRight')
        if(j===1)await range.press('End')
      }
      else await click(solved,page.getByRole('group',{name:f.name,exact:true}))
    }
    if(m.id===11){
      await wait('.farm .lime')
      await size(1280)
      await page.evaluate(()=>window.scrollTo(0,0))
      await screenshot('capacity')
    }
    await fits()
    await click('Run checks')
    await wait('.lab-checks .btn')
    await page.getByText('Take module quiz',{exact:true}).click()
    await wait('.questions')
    await fits()
    await answer(exams[m.id-1])
    assert.equal((await progress()).done.length,6*m.id)
    console.log('Passed all activities in module '+m.id)
  }
  await route('progress','.success-box')
  await page.reload()
  await wait('.success-box')
  assert.ok((await loc('.stats').textContent()).includes('100%'))
  await screenshot('completed')
  await click('Learner profile')
  await page.getByLabel('Display name').fill('Lab Learner')
  const download=page.waitForEvent('download')
  await click('Export')
  const file=await (await download).path()
  await page.getByLabel('Display name').fill('Other')
  await loc('input[type=file]').setInputFiles(file)
  await click('Replace progress')
  assert.equal((await progress()).name,'Lab Learner')
  await route('review','.questions')
  for(let i=0;i<12;i++){
    await loc('.option').first().click()
    await click(i===11?'See results':'Next question')
  }
  await wait('.results')
  await size(360)
  for(const r of ['','labs','quizzes','progress','bookmarks','quiz/10','lesson/5/3','lab/12']){
    await route(r)
    await fits()
  }
  assert.deepEqual(errors,[])
  console.log('Checked 100% completion, export, import, mixed practice, small screens and browser errors')
}catch(e){
  console.log('At',page.url(),errors)
  await screenshot('failure')
  throw e
}finally{await browser.close()}
