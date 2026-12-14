import {strict as assert} from 'node:assert'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {modules,storageKey} from '../src/model.js'

const url=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1366,height:840},reducedMotion:'reduce'})
page.setDefaultTimeout(5000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
const loc=s=>page.locator(s)
const bar=loc('article.lesson .reader-bar')
const meter=loc('.reading-progress[role=progressbar][aria-label="Reading position"]')
const menu=loc('.reader-menu')
const current=loc('article.lesson > section[data-reading-current=true]')
const prose=loc('.lesson > section:nth-of-type(2) > p')
const shot=name=>page.screenshot({path:'qa/screens/reading-'+name+'.png'})
const button=(container,name)=>container.getByRole('button',{name,exact:true})
const play=button(bar,'Start auto-scroll')
const pause=button(bar,'Pause auto-scroll')
const noAuto=async()=>assert.ok(!await play.isVisible()||await play.isDisabled(),'Reduced motion should disable auto-scroll')
const jumpMenu=()=>button(bar,'Jump to section').click()
const position=value=>meter.and(loc('[aria-valuenow="'+value+'"]')).waitFor()
async function route(path){
  await page.evaluate(path=>{location.hash='/'+path},path)
  await loc('main[data-route="'+path+'"] .reader-bar').waitFor()
  await position(0)
}
async function jump(title){
  await jumpMenu()
  await button(menu,title).click()
  await menu.waitFor({state:'hidden'})
}
async function middle(){
  await page.waitForFunction(()=>{
    const value=Number(document.querySelector('.reading-progress')?.getAttribute('aria-valuenow'))
    return value>0&&value<100
  })
  assert.ok(await bar.evaluate(node=>{
    const r=node.getBoundingClientRect()
    return r.top>=-1&&r.bottom<=innerHeight&&r.left>=-1&&r.right<=innerWidth+1
  }),'Reading controls should stay visible while scrolling')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Page overflows')
}
async function unearned(){
  assert.equal((await loc('.xp').textContent()).trim(),'0 XP')
  const data=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),storageKey)
  assert.deepEqual(data.done,[])
  assert.deepEqual(data.guideDone,[])
}
// Sample the same line of real lesson text in two positions. A parent mask can
// change its rendered brightness without changing the paragraph's CSS opacity.
async function brightness(fraction){
  const {clip,error}=await prose.evaluate(async(p,f)=>{
    // Layout offsets ignore perspective. Sample the actual rendered first line.
    let center=parseFloat(getComputedStyle(p).lineHeight)/2
    for(let n=p;n;n=n.offsetParent)center+=n.offsetTop
    window.scrollTo({top:center-innerHeight*f,behavior:'instant'})
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const range=document.createRange()
    range.selectNodeContents(p)
    const r=range.getClientRects()[0]
    const clip={x:Math.ceil(r.left),y:Math.floor(r.top),width:Math.floor(r.width)-1,height:Math.ceil(r.height)}
    return {clip,error:Math.abs(center-scrollY-innerHeight*f)}
  },fraction)
  assert.ok(error<3)
  const png=await page.screenshot({clip})
  return page.evaluate(async base64=>{
    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
    const {width,height}=image
    const ctx=new OffscreenCanvas(width,height).getContext('2d')
    ctx.drawImage(image,0,0)
    image.close()
    const pixels=ctx.getImageData(0,0,width,height).data
    let peak=0
    for(let i=1;i<pixels.length;i+=4)peak=Math.max(peak,pixels[i])
    return peak
  },png.toString('base64'))
}
async function project(target,fraction){
  return target.evaluate(async(node,f)=>{
    const originalHeight=document.documentElement.scrollHeight
    window.scrollBy({top:node.getBoundingClientRect().top-innerHeight*f,behavior:'instant'})
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const matrix=new DOMMatrix(getComputedStyle(node).transform)
    const rect=node.getBoundingClientRect()
    return {tilt:Math.abs(matrix.m23),distance:matrix.m43,top:rect.y/innerHeight,
      width:rect.width/node.offsetWidth,shift:document.documentElement.scrollHeight-originalHeight}
  },fraction)
}
async function perspective(enabled){
  const title=loc('.study-title h1')
  assert.equal(await title.textContent(),modules[0].lessons[0].title)
  const titleStyles=await title.locator('span').evaluateAll(words=>words.map(word=>{
    const style=getComputedStyle(word)
    return [style.animationName,parseFloat(style.animationDelay)]
  }))
  assert.equal(titleStyles.length,3)
  for(const [i,[name,delay]] of titleStyles.entries()){
    if(enabled){
      assert.equal(name,'reader-title')
      if(i)assert.ok(delay>titleStyles[i-1][1],'Title words should enter in order')
    }else assert.notEqual(name,'reader-title')
  }
  const headings=loc('.lesson > section:nth-of-type(2)>h2')
  const example=loc('.lesson-example')
  for(const [width,height] of [[1440,900],[390,844]]){
    await page.setViewportSize({width,height})
    for(const target of [headings,prose,example]){
      const entry=await project(target,.88)
      assert.ok(Math.abs(entry.top-.88)<.01)
      assert.equal(entry.shift,0,'Projection changed page height')
      if(enabled)assert.ok(entry.tilt>.08&&entry.distance<0&&entry.width<.99,JSON.stringify(entry))
      else assert.equal(entry.tilt,0)
      const flat=await project(target,.71)
      assert.equal(flat.tilt,0)
      assert.equal(flat.distance,0)
      assert.ok(Math.abs(flat.width-1)<.005)
    }
    if(enabled){
      await project(headings,.84)
      await shot('perspective-'+width)
    }
  }
  await page.setViewportSize({width:1440,height:900})
  if(enabled){
    await project(loc('.request-player'),.90)
    await button(page,'Play trace').click()
    await button(page,'Pause trace').click()
    await project(prose,.80)
    await prose.locator('.term').first().click()
    assert.equal(await loc('dialog[open] .search-results b').first().textContent(),'IIS')
    await button(loc('dialog[open]'),'Close').click()
    await loc('dialog[open]').waitFor({state:'hidden'})
  }
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await position(0)
}
async function wheel(delta,enabled){
  const line=await prose.boundingBox()
  await page.mouse.move(line.x+12,line.y+14)
  const start=await page.evaluate(()=>scrollY)
  const trace=await page.evaluateHandle(()=>{
    let event,frame
    const samples=new Set()
    function sample(){samples.add(scrollY);frame=requestAnimationFrame(sample)}
    function capture(e){event=e;frame=requestAnimationFrame(sample)}
    window.addEventListener('wheel',capture,{capture:true,passive:true,once:true})
    return ()=>{
      window.removeEventListener('wheel',capture,true)
      cancelAnimationFrame(frame)
      return {values:[...samples],prevented:event?.defaultPrevented}
    }
  })
  let result
  try{
    await page.mouse.wheel(0,delta)
    await page.waitForFunction(target=>scrollY===target,start+delta)
  }finally{
    result=await trace.evaluate(stop=>stop())
    await trace.dispose()
  }
  assert.equal(result.prevented,enabled,'Only an animated wheel should cancel native scrolling')
  const between=result.values.filter(y=>(y-start)/delta>0&&(y-start)/delta<1)
  if(enabled)assert.ok(between.length>=2,'Missing intermediate wheel positions for '+delta+'px')
}
async function wheelControls(enabled){
  await prose.evaluate(p=>window.scrollBy({top:p.getBoundingClientRect().top-innerHeight*.58,behavior:'instant'}))
  await wheel(300,enabled)
  if(enabled){
    await wheel(-300,true)
    const target=await prose.evaluate(p=>{
      const start=scrollY
      for(let i=0;i<3;i++)p.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:75}))
      return start+225
    })
    await page.waitForFunction(y=>scrollY===y,target)
    const reversed=await prose.evaluate(async p=>{
      const wheel=deltaY=>p.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY}))
      const start=scrollY
      wheel(500)
      for(let i=0;i<10&&scrollY===start;i++)await new Promise(requestAnimationFrame)
      const here=scrollY
      wheel(-120)
      return here-120
    })
    await page.waitForFunction(y=>scrollY===y,reversed)
    const stopped=await prose.evaluate(async p=>{
      const start=scrollY
      p.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:300}))
      for(let i=0;i<10&&scrollY===start;i++)await new Promise(requestAnimationFrame)
      p.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))
      const at=scrollY
      for(let i=0;i<6;i++)await new Promise(requestAnimationFrame)
      return at>start&&at<start+300&&scrollY===at
    })
    assert.ok(stopped,'A pointer press must interrupt an active wheel animation')
    const untouched=await prose.evaluate(p=>[{ctrlKey:true},{metaKey:true},{deltaX:100}].every(options=>
      p.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:20,...options}))))
    assert.ok(untouched,'Zoom and horizontal wheel input must remain native')
    await page.setViewportSize({width:1280,height:460})
    await jumpMenu()
    await menu.hover()
    await menu.evaluate(node=>{node.scrollTop=0})
    const top=await page.evaluate(()=>scrollY)
    await page.mouse.wheel(0,55)
    await page.waitForFunction(()=>document.querySelector('.reader-menu').scrollTop>0)
    assert.equal(await page.evaluate(()=>scrollY),top,'Menu wheel moved the article')
    await page.keyboard.press('Escape')
    await page.setViewportSize({width:1440,height:900})
  }
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await position(0)
}
async function checkReveal(enabled){
  await page.mouse.move(1,1)
  for(const [width,height] of [[1440,900],[390,844]]){
    await page.setViewportSize({width,height})
    const low=await brightness(.95)
    const edge=await brightness(.73)
    const high=await brightness(.60)
    const info=width+'px, motion '+enabled+', brightness '+low+' → '+edge+' → '+high
    console.log(info)
    assert.ok(high>155&&Math.abs(edge-high)<15,info)
    assert.ok(enabled?low<high*.6:Math.abs(high-low)<15,info)
    await middle()
  }
  await page.setViewportSize({width:1440,height:900})
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await position(0)
}
async function autoScroll(title){
  await button(bar,'Jump to '+title).and(loc('.reader-stop')).click()
  await current.getByRole('heading',{name:title,exact:true}).waitFor()
  await page.waitForFunction(()=>document.querySelector('section[data-reading-current=true]').getBoundingClientRect().top<80)
  await play.click()
  const speed=bar.getByLabel('Auto-scroll speed',{exact:true})
  await speed.focus()
  await speed.selectOption('2')
  assert.equal(await speed.inputValue(),'2')
  const start={y:await page.evaluate(()=>scrollY),value:Number(await meter.getAttribute('aria-valuenow'))}
  await page.waitForFunction(({y,value})=>scrollY>y+10&&
    Number(document.querySelector('.reading-progress').getAttribute('aria-valuenow'))>value,start)
  await middle()
  await pause.click()
  await play.waitFor()
  const drift=await page.evaluate(async()=>{
    const y=scrollY
    for(let i=0;i<6;i++)await new Promise(requestAnimationFrame)
    return Math.abs(scrollY-y)
  })
  assert.ok(drift<=1,'Auto-scroll kept moving after pause')
  await play.click()
  await pause.waitFor()
  await jumpMenu()
  await menu.waitFor()
  await play.waitFor()
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:390,height:844})
  await play.click()
  await pause.waitFor()
  await speed.selectOption('2')
  await middle()
  await shot('auto-mobile')
  await page.mouse.move(2,2)
  await page.mouse.wheel(0,60)
  await play.waitFor()
  // Start just before the check and allow the reader to stop on its own.
  await page.evaluate(()=>{
    const check=document.querySelector('.lesson>section:last-child')
    const offset=document.querySelector('.reader-bar').offsetHeight+18
    const end=Math.min(scrollY+check.getBoundingClientRect().top-offset,document.documentElement.scrollHeight-innerHeight)
    window.scrollTo({top:end-40,behavior:'instant'})
  })
  await middle()
  await play.click()
  await pause.waitFor()
  await position(100)
  await pause.waitFor({state:'hidden'})
  await unearned()
  await page.setViewportSize({width:1440,height:900})
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await position(0)
  await play.waitFor()
}
try{
  await mkdir('qa/screens',{recursive:true})
  if(url.startsWith('file:'))await page.context().setOffline(true)
  const [first,next]=modules[0].lessons
  await page.goto(url+'#/'+first.path)
  await loc('#sl-launch').waitFor({state:'hidden'})
  await position(0)
  const motion=()=>bar.evaluate(node=>node.getAnimations({subtree:true}).some(a=>a.animationName==='reader-breathe'))
  assert.equal(await motion(),false)
  await noAuto()
  await page.evaluate(()=>document.fonts.ready)
  await wheelControls(false)
  assert.equal(await meter.getAttribute('aria-valuemin'),'0')
  assert.equal(await meter.getAttribute('aria-valuemax'),'100')
  await page.evaluate(()=>window.scrollTo(0,innerHeight))
  await middle()
  await page.evaluate(()=>window.scrollTo(0,0))
  await position(0)
  await jump(first.sections[1].title)
  await current.getByRole('heading',{name:first.sections[1].title,exact:true}).waitFor()
  await middle()
  await shot('lesson')
  await page.setViewportSize({width:1200,height:740})
  await middle()
  await jump('Worked example')
  await current.getByRole('heading',{name:'Worked example',exact:true}).waitFor()
  await jump('Knowledge check')
  await position(100)
  await unearned()
  await jump('Overview')
  await position(0)
  await page.setViewportSize({width:390,height:844})
  await jump(first.sections[0].title)
  await current.getByRole('heading',{name:first.sections[0].title,exact:true}).waitFor()
  await middle()
  await shot('mobile')
  await jump('Knowledge check')
  await position(100)
  await route(next.path)
  await jump(next.sections[1].title)
  await current.getByRole('heading',{name:next.sections[1].title,exact:true}).waitFor()
  await jumpMenu()
  await menu.waitFor()
  await route('dive/1')
  await menu.waitFor({state:'hidden'})
  await jump(modules[0].extra.sections[0].title)
  await middle()
  await jump('Test your understanding')
  await position(100)
  await loc('.challenge[data-reading-current=true]').waitFor()
  await unearned()

  // Every section should be reachable even if several share the last screen.
  for(const height of [1080,1800]){
    await page.setViewportSize({width:1540,height})
    await jump('Overview')
    await position(0)
    for(const section of modules[0].extra.sections){
      await button(bar,'Next section').click()
      await current.getByRole('heading',{name:section.title,exact:true}).waitFor()
    }
    await button(bar,'Next section').click()
    await position(100)
    await button(bar,'Previous section').click()
    await current.getByRole('heading',{name:modules[0].extra.sections.at(-1).title,exact:true}).waitFor()
  }
  await page.setViewportSize({width:1440,height:900})
  await route(first.path)
  await page.evaluate(k=>{
    const saved=JSON.parse(localStorage.getItem(k))
    localStorage.setItem(k,JSON.stringify({...saved,guided:true}))
  },storageKey)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.reload()
  await loc('#sl-launch').waitFor({state:'hidden'})
  await loc('.lesson-bridge button[aria-expanded=true]').waitFor()
  await position(0)
  assert.equal(await motion(),true)
  await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all(document.getAnimations().filter(a=>['pop','reader-title'].includes(a.animationName)).map(a=>a.finished))
  })
  await shot('start')
  await button(bar,'Next section').click()
  await current.getByRole('heading',{name:first.sections[0].title,exact:true}).waitFor()
  await page.waitForFunction(()=>document.querySelector('.lesson>section').getBoundingClientRect().top<74)
  await middle()
  await jumpMenu()
  await menu.waitFor()
  await menu.locator('button[aria-current=location]').focus()
  await menu.evaluate(node=>Promise.all(node.getAnimations().map(a=>a.finished)))
  await shot('sections')
  await page.keyboard.press('Escape')
  await menu.waitFor({state:'hidden'})
  assert.ok(await button(bar,'Jump to section').evaluate(n=>document.activeElement===n))
  await button(bar,'Previous section').click()
  await position(0)
  await checkReveal(true)
  await perspective(true)
  await wheelControls(true)
  await autoScroll(first.sections[1].title)
  await play.click()
  await pause.waitFor()
  await page.emulateMedia({reducedMotion:'reduce'})
  await pause.waitFor({state:'hidden'})
  await noAuto()
  assert.equal(await loc('[data-reading-fade]').count(),0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await play.waitFor()
  await page.setViewportSize({width:390,height:844})
  await route('dive/1')
  await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.animationName==='pop').map(a=>a.finished)))
  const dive=await project(prose,.88)
  assert.ok(dive.tilt>.08&&dive.distance<0,'Deep dive text should enter in perspective')
  await page.setViewportSize({width:1440,height:900})
  await route(first.path)
  await button(page,'Learner profile').click()
  await page.getByLabel('Interface animations').uncheck()
  await page.keyboard.press('Escape')
  await loc('html.reduce').waitFor()
  assert.equal(await motion(),false)
  await noAuto()
  await checkReveal(false)
  await perspective(false)
  await wheelControls(false)
  await unearned()
  assert.deepEqual(errors,[])
  console.log('Passed perspective, title stagger, tilted controls, reading position, sticky controls, section jumps, smooth wheel and native input, auto-scroll, mobile layout, tall screens, keyboard navigation, motion preferences, route reset and XP isolation')
}catch(error){
  console.error(page.url(),errors)
  await shot('failure')
  throw error
}finally{await browser.close()}
