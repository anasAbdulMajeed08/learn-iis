import {strict as assert} from 'node:assert'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {machineKey} from '../src/sandbox/machine.js'
import {hostingSteps} from '../src/sandbox/hosting.js'
import {storageKey} from '../src/model.js'

const url=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
const browser=await chromium.launch({channel:'chrome'})

async function exercise(reducedMotion){
  const page=await browser.newPage({viewport:{width:1536,height:920},reducedMotion})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(5000)
  const guide=page.locator('.hosting-guide')
  const reward=page.locator('.hg-reward')
  const button=name=>guide.getByRole('button',{name,exact:true})
  const toolbar=page.locator('.desk-bar').getByRole('button',{name:'Guided path',exact:true})
  const percent=async()=>Number((await toolbar.innerText()).match(/(\d+)%/)?.[1])
  const ready=()=>page.locator('#sl-launch').waitFor({state:'hidden'})
  const step=id=>page.locator('.hosting-guide[data-step="'+id+'"]').waitFor()
  async function spotlight(running){
    await page.locator('[data-guided-target]').waitFor()
    const pulse=await page.locator('.gm-focus').evaluate(el=>el.getAnimations({subtree:true})
      .some(a=>a.animationName==='gm-pulse'&&a.playState==='running'))
    assert.equal(pulse,running,'Unexpected Guide me motion')
  }
  async function ambient(running){
    // Query the subtree to include the badge and station's animated pseudo-elements.
    const active=await guide.evaluate(node=>{
      const has=(selector,name)=>node.querySelector(selector).getAnimations({subtree:true})
        .some(a=>a instanceof CSSAnimation&&a.animationName===name&&
          a.effect.getTiming().iterations===Infinity&&a.playState==='running')
      return {
        pulse:has('.hg-feedback small','hg-live-pulse'),
        breathe:has('.hg-mini button[aria-current="step"]','hg-breathe')
      }
    })
    assert.deepEqual(active,{pulse:running,breathe:running},'Unexpected ambient motion with '+reducedMotion)
  }
  async function feedback(kind,text){
    const item=page.locator('.hg-reward[data-kind="'+kind+'"]')
    await item.waitFor()
    assert.match(await item.innerText(),text)
    assert.equal(await reward.count(),1,'Only the latest reward should be visible')
    assert.ok(await item.evaluate(node=>node.getAnimations({subtree:true})
      .some(a=>a instanceof CSSAnimation&&a.playState==='running')),kind+' feedback should animate')
  }
  try{
    if(!process.env.BASE)await page.context().setOffline(true)
    await page.goto(url+'#/sandbox')
    await ready()
    await toolbar.click()
    await page.locator('.hosting-map').getByRole('button',{name:'Start guide',exact:true}).click()
    await step('server')
    await guide.getByRole('switch',{name:'Guide me'}).click()
    await spotlight(reducedMotion==='no-preference')
    assert.equal(await reward.count(),0)
    assert.equal(await percent(),0)
    await button('Open Server Manager').click()
    await step('localhost')
    const first=await percent()
    assert.ok(first>0,'The first step should immediately advance progress')
    if(reducedMotion==='no-preference')await feedback('step',/Meet your server/i)

    // Advance again while the first reward is still on screen.
    await button('Test localhost').click({timeout:1500})
    await step('services')
    const deadline=Date.now()+4000
    const second=await percent()
    assert.ok(second>first,'Stage completion should advance progress immediately')
    if(reducedMotion==='no-preference'){
      await feedback('stage',/Windows/i)
      await button('Open PowerShell').click({trial:true,timeout:1200})
      await page.waitForTimeout(400)
      assert.ok(await reward.isVisible())
      await page.screenshot({path:'qa/screens/hosting-motion.png'})
    }else{
      assert.equal(await guide.evaluate(node=>node.getAnimations({subtree:true}).length),0)
      assert.equal(await reward.evaluateAll(items=>items.flatMap(node=>node.getAnimations({subtree:true})).length),0)
    }
    await reward.waitFor({state:'detached',timeout:Math.max(1,deadline-Date.now())})
    const animate=reducedMotion==='no-preference'
    await ambient(animate)
    await page.reload()
    await ready()
    await step('services')
    assert.equal(await percent(),second)
    assert.equal(await reward.count(),0,'Reloading should not replay a past reward')
    await ambient(animate)
    await spotlight(animate)
    await button('View path').click()
    const map=page.locator('.hosting-map[open]')
    await map.waitFor()
    await ambient(false)
    await map.getByRole('button',{name:'Close map',exact:true}).click()
    await map.waitFor({state:'detached'})
    await ambient(animate)
    await guide.locator('.hg-collapse').click()
    await ambient(animate)
    assert.equal(await percent(),second,'Ambient motion must not earn progress')
    await button('Pause guide').click()
    await guide.waitFor({state:'detached'})
    assert.equal(await page.evaluate(()=>document.getAnimations().some(a=>
      ['hg-live-pulse','hg-breathe'].includes(a.animationName)&&a.playState==='running')),false)
    if(animate){
      await page.evaluate(({key,total})=>{
        const machine=JSON.parse(localStorage.getItem(key))
        machine.hosting={...machine.hosting,active:true,position:total}
        localStorage.setItem(key,JSON.stringify(machine))
      },{key:machineKey,total:hostingSteps.length})
      await page.reload()
      await ready()
      await step('complete')
      assert.equal(await guide.evaluate(node=>node.getAnimations({subtree:true})
        .some(a=>a.effect.getTiming().iterations===Infinity)),false,'A finished path must settle')
      await page.evaluate(({key,profile})=>{
        const machine=JSON.parse(localStorage.getItem(key))
        machine.hosting.position=0
        localStorage.setItem(key,JSON.stringify(machine))
        localStorage.setItem(profile,JSON.stringify({motion:false,done:[],saved:[]}))
      },{key:machineKey,profile:storageKey})
      await page.reload()
      await ready()
      await step('server')
      await spotlight(false)
      await ambient(false)
    }
    assert.deepEqual(errors,[])
    console.log('Hosting feedback, interaction, progress and cleanup passed with '+reducedMotion+' motion.')
  }finally{await page.close()}
}

try{
  await mkdir('qa/screens',{recursive:true})
  await exercise('no-preference')
  await exercise('reduce')
}finally{await browser.close()}
