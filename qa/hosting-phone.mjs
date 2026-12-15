import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {reviews} from '../src/sandbox/releaseReview.js'

const url=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
page.setDefaultTimeout(5000)
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
const guide=page.locator('.hosting-guide')
const front=page.locator('.desk-window.front')
const tap=(name,scope=front)=>scope.getByRole('button',{name,exact:true}).tap()
const field=name=>front.getByLabel(name,{exact:true})
const status=text=>front.locator('.edge-status').getByText(text,{exact:true}).waitFor()

// Use the guide to switch tools and make real touch selections in the compact UI.
let count=0
async function step(id,app){
  await page.locator('.hosting-guide[data-step="'+id+'"]').waitFor()
  assert.equal(await guide.getByRole('progressbar').getAttribute('aria-valuenow'),String(count),id)
  count++
  if(await guide.getAttribute('data-expanded')==='false')await guide.locator('.hg-collapse').tap()
  await guide.locator('h2').waitFor()
  assert.ok(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Guide overflows at '+id)
  if(!app)return
  await guide.locator('.hg-action button').tap()
  await page.locator('.hosting-guide[data-expanded=false]').waitFor()
  await page.locator('.desk-window.front[data-app="'+app+'"]').waitFor()
}
async function actions(label){
  await tap('Actions',front.locator('.im-mini'))
  await tap(label,front.locator('.im-actions'))
}
async function request(id,expected){
  await step(id,'edge')
  // Bringing Edge forward can briefly show the previous page with the same status.
  const address=id==='localhost'?'http://localhost/':
    ['http','inspect','reject'].includes(id)?'http://orbit.test:8082/':'https://orbit.test/'
  await page.waitForFunction(target=>document.querySelector('.front [aria-label="Address bar"]')?.value===target,address)
  await status(expected)
}
try{
  if(!process.env.BASE)await page.context().setOffline(true)
  await page.goto(url+'#/sandbox')
  await tap('Guided path',page.locator('.desk-bar'))
  await tap('Start guide',page.locator('.hosting-map'))
  const toggle=guide.getByRole('switch',{name:'Guide me'})
  await toggle.tap()
  await guide.locator('.hg-collapse[aria-expanded=false]').waitFor()
  await page.locator('.desk-launchers [data-id=server][data-guided-target]').waitFor()
  const taskbarHint=await page.locator('.gm-tip').boundingBox()
  assert.ok(taskbarHint.y+taskbarHint.height<=(await guide.boundingBox()).y,'Taskbar tip covers the folded guide')
  await step('server','server')
  await request('localhost','200 OK')
  for(const [id,command] of [['services','Get-Service'],['sites','Get-Website']]){
    await step(id,'powershell')
    await field('PowerShell command').fill(command)
    await field('PowerShell command').press('Enter')
  }
  await step('folder','explorer')
  await front.locator('[aria-label="New folder"][data-guided-target]').waitFor()
  await tap('New folder')
  await field('Folder name').fill('Orbit')
  await tap('Create')
  await step('file','explorer')
  await tap('New file')
  await field('File name').fill('index.html')
  await tap('Create')
  await tap('HTML starter')
  await tap('Save')
  await step('preview','explorer')
  await tap('index.html')
  await tap('Preview in Edge')
  await status('Local file')
  await step('site','iis')
  await tap('Add Website…')
  await field('Site name').fill('Orbit')
  await field('Physical path').fill('C:\\Sites\\Orbit')
  await field('Host name').fill('orbit.test')
  await field('Port').fill('8082')
  await tap('OK')
  await request('http','200 OK')
  await request('inspect','200 OK')
  await tap('Inspect')
  await step('tls','iis')
  await actions('Bindings…')
  await tap('Add…')
  await front.getByRole('combobox',{name:/^Type/}).selectOption('https')
  await field('Host name').fill('orbit.test')
  assert.equal(await field('Port').inputValue(),'443')
  const sni=field('Require Server Name Indication')
  if(!await sni.isChecked())await sni.tap()
  await front.getByRole('combobox',{name:/^SSL certificate/}).selectOption({label:'Issue lab certificate for orbit.test'})
  await tap('OK')
  await request('https','200 OK')
  await step('ssl','iis')
  await tap('SSL Settings')
  await field('Require SSL').tap()
  await request('reject','403.4 SSL required')
  await step('logging','iis')
  await tap('Logging')
  await field('time-taken').tap()
  await step('compress','iis')
  await tap('Compression')
  await field('Enable static content compression').tap()
  await request('evidence','200 OK')
  await front.locator('.edge-details pre').filter({hasText:'Content-Encoding: gzip'}).waitFor()
  await front.locator('.edge-details pre').filter({hasText:'time-taken'}).waitFor()
  for(const [id,action] of [['stop','Stop'],['restart','Start']]){
    await step(id,'iis')
    await actions('Manage Pool')
    await actions(action)
    if(id==='stop')await request('outage','503 Service Unavailable')
  }
  await request('recovery','200 OK')
  for(const review of reviews){
    await step(review.id)
    await guide.locator('.hg-review p[data-guided-target]').waitFor()
    const tip=await page.locator('.gm-tip').boundingBox()
    assert.ok(tip.y+tip.height<=(await guide.locator('.hg-review button').first().boundingBox()).y)
    await guide.getByText(review.options[review.answer],{exact:true}).tap()
  }
  await step('complete')
  assert.equal(count-1,24)
  await guide.getByRole('heading',{name:'Hosting path complete'}).waitFor()
  assert.deepEqual(errors,[])
  console.log('All 24 guided steps passed at phone width using guide launch buttons, touch controls and compact IIS Actions.')
}catch(error){
  console.error('Phone tour at step',await guide.getAttribute('data-step',{timeout:500}).catch(()=>null),errors)
  throw error
}finally{await browser.close()}
