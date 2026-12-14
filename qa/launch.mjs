import {strict as assert} from 'node:assert'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {preview} from 'vite'

const app=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0,open:false}})
const base='http://127.0.0.1:'+app.httpServer.address().port+'/'
const offline=new URL('../IIS Mastery.html',import.meta.url).href
const browser=await chromium.launch({channel:'chrome'})
const expected=JSON.parse(await readFile('package.json','utf8')).version
const errors=[]
const screen='#sl-launch'
const widths=[[1440,900],[390,844],[320,568],[844,390],[2228,1149]]
await mkdir('qa/screens',{recursive:true})
async function pageFor({reducedMotion='no-preference',width=1366,height=850}={}){
  const p=await browser.newPage({viewport:{width,height},reducedMotion})
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>errors.push(e.message))
  return p
}
function pause(page,pattern){
  let resume
  const waiting=new Promise(resolve=>{resume=resolve})
  return page.route(pattern,async route=>{await waiting;await route.continue().catch(()=>{})}).then(()=>resume)
}
const ready=p=>p.locator(screen).waitFor({state:'hidden'})
const shot=(p,name)=>p.screenshot({path:'qa/screens/launch-'+name+'.png'})
const title=(p,name)=>p.locator('#sl-name').filter({hasText:name}).waitFor()

try{
  const p=await pageFor()
  const resume=await pause(p,'**/assets/index-*.js')
  await p.goto(base,{waitUntil:'commit'})
  await title(p,'IIS Mastery')
  await p.waitForFunction(()=>document.querySelector('link[data-course-style]')?.media==='all')
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(820)
  for(const [width,height] of widths){
    await p.setViewportSize({width,height})
    await shot(p,'course-'+width)
    const fit=await p.locator(screen).evaluate(s=>[s.scrollWidth-s.clientWidth,s.scrollHeight-s.clientHeight])
    assert.deepEqual(fit,[0,0],'Overflow at '+width+'px')
  }
  assert.equal(await p.locator('#sl-track').getAttribute('aria-valuenow'),'1')
  assert.ok((await p.locator('.sl-build').innerText()).includes(expected))
  resume()
  await ready(p)
  assert.ok(await p.locator('.hero').isVisible())
  assert.equal(await p.locator('#root').evaluate(e=>e.inert),false)
  console.log('First paint before entry bundle, layout and reveal passed')
  await p.setViewportSize({width:1366,height:820})
  const desktop=await pause(p,'**/assets/Sandbox-*.js')
  await p.locator('.play-launch').click()
  await title(p,'Windows Playground')
  await p.waitForTimeout(800)
  await shot(p,'playground')
  await p.evaluate(()=>location.hash='/labs')
  await ready(p)
  desktop()
  await p.locator('main[data-route=labs]').waitFor()
  await p.waitForTimeout(280)
  assert.ok(await p.locator(screen).isHidden())
  await p.close()
  console.log('Pending workspace and navigation cancellation passed')

  const css=await pageFor()
  const apply=await pause(css,'**/assets/index-*.css')
  await css.goto(base+'#/manager/2',{waitUntil:'commit'})
  await title(css,'IIS Manager')
  await css.locator('.manager').waitFor({state:'attached'})
  await css.waitForTimeout(800)
  assert.equal(await css.locator('#sl-track').getAttribute('aria-valuenow'),'3')
  await shot(css,'manager-styles')
  apply()
  await ready(css)
  await css.close()
  console.log('Slow CSS and deep-linked Manager startup passed')

  for(const pattern of ['**/assets/index-*.js','**/assets/index-*.css','**/assets/Setup-*.js']){
    const failed=await pageFor()
    await failed.route(pattern,r=>r.abort())
    await failed.goto(base+'#/setup')
    const recover=pattern.includes('Setup')?'.workspace-error':screen+'[data-error]'
    await failed.locator(recover).waitFor()
    await failed.unroute(pattern)
    await failed.getByRole('button',{name:'Reload',exact:true}).click()
    await failed.locator('.setup-lab').waitFor()
    await ready(failed)
    await failed.close()
  }
  console.log('Entry, style and simulator download failures and retry passed')
  const file=await pageFor()
  const requests=[]
  file.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  await file.context().setOffline(true)
  await file.goto(offline+'#/sandbox')
  await file.locator('#sl-enter').waitFor()
  await file.waitForFunction(()=>document.querySelector('#sl-step').textContent==='04')
  await file.locator('#sl-enter').click()
  await ready(file)
  await file.locator('.desk').waitFor()
  assert.equal(await file.locator('body > template#third-party-notices').count(),1)
  await file.locator('.desk-shortcuts').getByRole('button',{name:'Notepad'}).click()
  await file.getByRole('button',{name:'HTML starter'}).click()
  const starter=await file.getByLabel('Notepad text').inputValue()
  assert.match(starter,/<\/body>/)
  assert.doesNotMatch(starter,/third-party-notices|MIT License/)
  assert.deepEqual(requests,[])
  await file.reload()
  await ready(file)
  assert.equal(await file.locator('#sl-enter').isVisible(),false)
  await file.close()
  console.log('Offline intro, early entry, warm reload and isolated license notices passed')
  for(const preference of ['os','profile']){
    const p=await pageFor({reducedMotion:preference==='os'?'reduce':'no-preference'})
    if(preference==='profile')await p.addInitScript(()=>localStorage.setItem('stacklab-iis-v1',JSON.stringify({motion:false,done:[],saved:[]})))
    const unpause=await pause(p,'**/assets/Training-*.js')
    await p.goto(base+'#/guide/1/1',{waitUntil:'commit'})
    await title(p,'PowerShell')
    assert.equal(await p.locator(screen).evaluate(e=>e.getAnimations({subtree:true}).length),0)
    unpause()
    await ready(p)
    assert.equal(await p.locator('#root').evaluate(e=>e.inert),false)
    await p.close()
  }
  assert.deepEqual(errors,[])
  console.log('System and profile reduced motion passed')
}finally{
  await browser.close()
  await app.close()
}
