import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {reviews} from '../src/sandbox/releaseReview.js'

const url=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
const browser=await chromium.launch({channel:'chrome'})
const desktop={width:1536,height:920}
const page=await browser.newPage({viewport:desktop,reducedMotion:'reduce'})
page.setDefaultTimeout(6000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
const guide=page.locator('.hosting-guide')
const toggle=page.getByRole('switch',{name:'Guide me',exact:true})
const target=page.locator('[data-guided-target]')
const tip=page.locator('#guide-me-tip[role=tooltip]')
const button=name=>page.getByRole('button',{name,exact:true})
const field=name=>page.getByLabel(name,{exact:true})
const capture=name=>page.screenshot({path:'qa/screens/guide-me-'+name+'.png'})
const http='http://orbit.test:8082'
const https='https://orbit.test'
let position=0,moves=0

async function step(id){
  await page.locator('.hosting-guide[data-step="'+id+'"]').waitFor()
  assert.equal(await guide.getByRole('progressbar').getAttribute('aria-valuenow'),String(position),id)
  if(id!=='complete')position++
}
async function clear(){
  await target.waitFor({state:'detached'})
  await tip.waitFor({state:'hidden'})
  assert.equal(await page.locator('[aria-describedby~="guide-me-tip"]').count(),0)
}

// Match visible accessible controls first. A hint attached to an inert copy in
// a background window, or covered by a tooltip, must fail even if the text fits.
async function next(control){
  const aim=control.and(target)
  await aim.waitFor()
  await tip.waitFor()
  assert.equal(await target.count(),1)
  assert.match(await aim.getAttribute('aria-describedby')||'',/\bguide-me-tip\b/)
  await page.waitForFunction(()=>{
    const node=document.querySelector('[data-guided-target]')
    const tip=document.querySelector('#guide-me-tip')
    const box=tip?.closest('.gm-tip')?.getBoundingClientRect()
    const frame=document.querySelector('.gm-focus')?.getBoundingClientRect()
    if(!node||!box||!frame||node.closest('[inert]')||node.disabled)return false
    if(!tip.textContent.includes(node.dataset.cue||'')||!tip.textContent.includes(node.dataset.cueDetail||''))return false
    const {x,y,width,height}=node.getBoundingClientRect()
    const cx=x+width/2,cy=y+height/2
    return Math.abs(frame.x+frame.width/2-cx)<2&&Math.abs(frame.y+frame.height/2-cy)<2&&
      box.left>=-1&&box.right<=innerWidth+1&&box.top>=-1&&box.bottom<=innerHeight+1&&
      (cx<box.left||cx>box.right||cy<box.top||cy>box.bottom)&&node.contains(document.elementFromPoint(cx,cy))
  })
  assert.ok((await tip.textContent()).length>25,'A move should include an explanation')
  moves++
  return aim
}
async function click(...names){
  const action=await next(names.map(button).reduce((a,b)=>a.or(b)))
  const name=await action.getAttribute('aria-label')||await action.innerText()||await action.getAttribute('title')
  await action.click()
  return name.trim()
}
async function fill(label,value){
  await (await next(field(label))).fill(value)
}
async function request(address,status='200 OK'){
  const options=['Browse '+address,address,'Microsoft Edge','Test in Edge']
  let action=await click('Orbit',...options)
  if(action==='Orbit')action=await click(...options)
  if(action==='Microsoft Edge'){
    if(await field('Address bar').inputValue()!==new URL(address).href)await fill('Address bar',address)
    await click('Go','Refresh')
  }
  // The restored Edge window can briefly show an older page with the same
  // status while it receives the new launch address from IIS Manager.
  await page.waitForFunction(url=>document.querySelector('.front [aria-label="Address bar"]')?.value===url,new URL(address).href)
  await page.locator('.front .edge-status [role=status]').getByText(status,{exact:true}).waitFor()
  assert.equal(await field('Address bar').inputValue(),new URL(address).href)
}
async function feature(name,option){
  const action=await click('Features View','Orbit',name)
  if(action!==name)await click(name)
  await (await next(field(option))).check()
}

try{
  await mkdir('qa/screens',{recursive:true})
  if(!process.env.BASE)await page.context().setOffline(true)
  await page.goto(url+'#/sandbox')
  await button('Guided path').click()
  await button('Start guide').click()
  await step('server')
  assert.equal(await toggle.getAttribute('aria-checked'),'false')
  await clear()
  await toggle.click()
  await next(button('Server Manager'))
  await toggle.click()
  await clear()
  await toggle.press('Space')
  await next(button('Server Manager'))
  await page.keyboard.press('Escape')
  await clear()
  assert.equal(await toggle.getAttribute('aria-checked'),'true')
  await button('Find next move').click()
  await next(button('Server Manager'))
  assert.ok(await target.evaluate(node=>node===document.activeElement))
  await button('View path').click()
  await page.locator('.hosting-map').waitFor()
  await clear()
  await button('Resume guide').click()
  await click('Server Manager')
  await step('localhost')
  // Drag the window while its tip is visible and verify the new geometry.
  const testSite=await next(button('Test localhost'))
  const before=await testSite.boundingBox()
  const caption=await page.locator('.desk-window.front .desk-caption').boundingBox()
  await page.mouse.move(caption.x+100,caption.y+16)
  await page.mouse.down()
  await page.mouse.move(caption.x+145,caption.y+56,{steps:6})
  await page.mouse.up()
  assert.ok((await testSite.boundingBox()).x>before.x+30)
  await click('Test localhost')
  await step('services')
  await click('Windows PowerShell','PowerShell')
  for(const command of ['Get-Service','Get-Website']){
    if(command==='Get-Website')await step('sites')
    await fill('PowerShell command',command)
    await (await next(field('PowerShell command'))).press('Enter')
  }
  await step('folder')
  await next(button('File Explorer'))
  await button('Pause guide').click()
  await guide.waitFor({state:'detached'})
  await clear()
  await button('Guided path').click()
  await button('Resume guide').click()
  await next(button('File Explorer'))
  await page.reload()
  await next(button('File Explorer'))
  assert.equal(await toggle.getAttribute('aria-checked'),'true')
  assert.equal(await guide.getAttribute('data-step'),'folder')
  await click('File Explorer')
  await click('Sites')
  await click('New folder')
  await fill('Folder name','Orbi')
  await fill('Folder name','Orbit')
  await click('Create')
  await step('file')
  await click('Open')
  await click('New file')
  assert.equal(await field('File name').inputValue(),'index.html')
  await next(button('Create'))
  await field('File name').fill('index.htm')
  await fill('File name','index.html')
  await click('Create')
  await click('HTML starter')
  await click('Save')
  await step('preview')
  await click('Show folder','File Explorer')
  if(await click('index.html','Preview in Edge')==='index.html')await click('Preview in Edge')
  await step('site')
  await click('IIS Manager')
  await click('Add Website…')
  await fill('Site name','Orbit')
  await fill('Physical path','C:\\Sites\\Orbit')
  await fill('Port','8082')
  await fill('Host name','orbit.test')
  await next(button('OK'))
  // Revising an earlier value should bring the highlight back to that field.
  await field('Port').fill('8083')
  await fill('Port','8082')
  await click('OK')
  await step('http')
  // Detour to Edge via the taskbar to test typing instead of the IIS link.
  await next(button('Browse '+http).or(button('Microsoft Edge')))
  await page.locator('.desk-launchers').getByRole('button',{name:'Microsoft Edge'}).click()
  await fill('Address bar',http)
  await click('Go')
  await step('inspect')
  await click('Inspect')
  await step('tls')
  // Force the optional gzip repair in the evidence step.
  await field('Accept gzip').uncheck()
  await button('Inspect').click()
  await click('IIS Manager','Orbit','Open Orbit in IIS')
  // A narrow window hides the Actions pane. Reveal it using only the hint.
  await guide.locator('.hg-collapse').click()
  await page.setViewportSize({width:390,height:844})
  await click('Actions')
  await click('Bindings…')
  await next(button('Add…'))
  await button('Edit…').click()
  await click('Cancel')
  await click('Add…')
  const type=page.getByRole('combobox',{name:/^Type/})
  await (await next(type)).selectOption({label:'https'})
  assert.equal(await field('Port').inputValue(),'443')
  await fill('Host name','orbit.test')
  await (await next(field('Require Server Name Indication'))).check()
  const cert=page.getByRole('combobox',{name:/^SSL certificate/})
  const issue='Issue lab certificate for orbit.test'
  await next(cert)
  assert.ok((await tip.textContent()).includes(issue))
  await capture('certificate-phone')
  await button('Dismiss tip').click()
  await clear()
  await guide.locator('.hg-collapse').click()
  await button('Find next move').click()
  await next(cert)
  await page.setViewportSize(desktop)
  await guide.locator('.hg-collapse').click()
  await next(cert)
  await capture('certificate')
  await (await next(cert)).selectOption({label:issue})
  await click('OK')
  await step('https')
  for(const name of [http,https])await page.locator('.im-content').getByRole('button',{name,exact:true}).waitFor()
  await request(https)
  await step('ssl')
  await click('IIS Manager','Orbit','Open Orbit in IIS')
  await feature('SSL Settings','Require SSL')
  await step('reject')
  await request(http,'403.4 SSL required')
  await step('logging')
  await click('IIS Manager','Orbit','Open Orbit in IIS')
  await feature('Logging','time-taken')
  await step('compress')
  await feature('Compression','Enable static content compression')
  await step('evidence')
  await request(https)
  await click('Inspect')
  await (await next(field('Accept gzip'))).check()
  await step('stop')
  await click('IIS Manager','Orbit','Open Orbit in IIS')
  await click('Manage Pool')
  await click('Stop')
  await step('outage')
  await request(https,'503 Service Unavailable')
  await step('restart')
  await click('IIS Manager','Orbit','Open Orbit in IIS')
  if(await click('Start','Manage Pool')==='Manage Pool')await click('Start')
  await step('recovery')
  await request(https)
  for(const review of reviews){
    await step(review.id)
    const question=guide.locator('.hg-review')
    const prompt=question.getByText(review.question,{exact:true})
    await next(prompt)
    assert.equal(await question.locator('button[data-guided-target]').count(),0)
    if(review===reviews[0]){
      const initial=await tip.textContent()
      await question.getByText(review.options[(review.answer+1)%review.options.length],{exact:true}).click()
      await next(prompt)
      assert.notEqual(await tip.textContent(),initial,'A wrong choice should show a new hint')
    }
    await question.getByText(review.options[review.answer],{exact:true}).click()
  }
  await step('complete')
  assert.equal(position,24)
  await clear()
  assert.deepEqual(errors,[])
  console.log('Guide me passed '+moves+' target checks across 24 steps, toggling, pausing and reload.')
}catch(error){
  console.error('Guide me failure',await guide.getAttribute('data-step',{timeout:500}).catch(()=>null),
    await target.evaluateAll(nodes=>nodes.map(n=>n.outerHTML.slice(0,220))),await tip.allInnerTexts(),errors)
  await capture('failure')
  throw error
}finally{await browser.close()}
