import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdir} from 'node:fs/promises'
import {empty,modules,path,storageKey} from '../src/model.js'
import {plan,guideKeys} from '../src/guide/plan.js'
import {shellSteps} from '../src/guide/shell.js'
import {inspections,predictions} from '../src/guide/checks.js'
import exams from '../src/course/exams.js'
import labs from '../src/course/labs.js'
import {solutions} from './solutions.js'

const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1366,height:950},reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
page.setDefaultTimeout(5000)
const loc=s=>page.locator(s)
const wait=s=>loc(s).first().waitFor()
const click=(name,scope='body')=>loc(scope).getByRole('button',{name,exact:true}).click()
const input=(label,text)=>page.getByLabel(label,{exact:true}).fill(text)
const shot=name=>page.screenshot({path:'qa/screens/'+name+'.png'})
const progress=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey)
const at=route=>wait('main[data-route="'+route+'"]')
const route=async r=>{
  await page.evaluate(r=>{location.hash='/'+r},r)
  await at(r)
}
async function fits(width){
  if(width)await page.setViewportSize({width,height:width<600?830:950})
  const extra=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)
  assert.ok(extra<=1,page.url()+' overflows by '+extra+' at '+page.viewportSize().width)
}
async function answer(questions){
  for(const [i,q] of questions.entries()){
    await loc('.option').nth(q.answer).click()
    await click(i===questions.length-1?'See results':'Next question')
  }
  await loc('.results a.btn.primary').click()
}
async function inspect(id){
  await at('browser/'+id)
  await wait('.verify-request')
  const target=loc('[data-inspect-target=true]')
  if(!await target.count())await click('Try URL','.verify-request')
  await click('Show me','.verify-request')
  assert.equal(await target.count(),1,inspections[id-1].action)
  await target.click()
  await wait('.verify-request.solved')
  assert.ok((await progress()).guideDone.includes('browser/'+id))
  await fits()
  await loc('.verify-request a.btn').click()
  await at('lab/'+id)
}
async function predict(id){
  await at('dive/'+id)
  const [,correct]=predictions[id-1]
  await loc('.dive-check button').nth((correct+1)%3).click()
  assert.ok(!(await progress()).guideDone.includes('dive/'+id))
  await loc('.dive-check button').nth(correct).click()
  await fits()
  await loc('.dive-check a.btn').click()
  await at('quiz/'+id)
}
try{
  await mkdir('qa/screens',{recursive:true})
  const url=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
  if(url.startsWith('file:'))await page.context().setOffline(true)
  await page.goto(url)
  await wait('.hero')
  await page.evaluate(()=>document.fonts.ready)
  await shot('guide-home')
  await page.getByRole('link',{name:'View path',exact:true}).click()
  await at('guide')
  await shot('guide-path')
  for(const n of [0,1,2,3,4,5]){
    await loc('.route-stations a').nth(n).click()
    await at('guide/'+n)
    await fits(320)
    await fits(390)
    await fits(1024)
  }
  await route('')
  await fits(1366)
  await loc('.hero').getByRole('link',{name:'Start at step 0'}).click()
  const desktop=loc('[data-desktop-target=true]')
  for(let n=1;n<=20;n++){
    await at('guide/0/'+n)
    if(n===1)await shot('guide-desktop')
    if(n===2){
      await click('Microsoft Edge','.win-classroom')
      await wait('.train-result.again')
      await click('Show me where')
      await wait('.wc-spotlight')
    }
    if(n===3){
      await input('Folder path','/var/www')
      await desktop.click()
      await wait('.train-result.again')
      await input('Folder path','C:\\Sites\\Beacon')
    }
    if(n===10)await shot('guide-wizard')
    if(n===19)await input('Browser address','http://localhost/')
    if(n===20){
      await desktop.click()
      await input('Open','inetmgr')
    }
    await desktop.click()
    await wait('.train-result.solved a.btn')
    await fits(320)
    await fits(1366)
    assert.equal((await progress()).guideDone.length,n)
    if(n===5){
      await route('')
      await page.reload()
      await loc('.hero').getByRole('link',{name:'Resume guide'}).click()
    }else await loc('.train-result a.btn').click()
  }
  console.log('All 20 desktop steps, hints, incorrect actions, resume and narrow layout passed')
  for(const [i,step] of shellSteps.entries()){
    await at('guide/1/'+(i+1))
    if(i===0||i===8){
      await input('PowerShell command',i===0?'sudo ls':'curl.exe -i http://localhost/')
      await click('Run command')
      await wait('.ps-error')
    }
    if(i%2)await input('PowerShell command',step.command)
    else await click('Insert command')
    await page.getByLabel('PowerShell command').press('Enter')
    await loc('.ps-question button').nth((step.answer+1)%step.choices.length).click()
    await wait('.ps-wrong')
    await fits(320)
    await loc('.ps-question button').nth(step.answer).click()
    await wait('.train-result.solved')
    await fits(390)
    await fits(1366)
    if(i===5)await shot('guide-shell')
    await loc('.train-result a.btn').click()
  }
  console.log('All 10 PowerShell exercises passed, including retries and output checks')
  for(const l of modules[0].lessons){
    await at(l.path)
    await wait('.guide-ribbon')
    assert.equal(await loc('.steps a').count(),9)
    await wait('.lesson-bridge p')
    if(l.id===1)await shot('guide-lesson')
    await click('Check your prediction')
    await wait('.guide-prediction div')
    await fits(320)
    await fits(1366)
    await answer(l.questions)
  }
  await at('manager/1')
  await click('Beacon','.iis-tree')
  await click('Content View','.iis-work')
  await click('index.html','.iis-work')
  await click('Browse','.iis-actions')
  await click('Close','.win-actions')
  await loc('.coach a.btn').click()
  await inspect(1)
  const order=labs[0].fields[0].start.slice()
  for(const [i,name] of solutions[0][0].entries()){
    for(let from=order.indexOf(name);from>i;from--)await click('Move '+name+' up')
    order.splice(order.indexOf(name),1)
    order.splice(i,0,name)
  }
  await click('Run checks')
  await loc('.lab-checks a.btn').click()
  await predict(1)
  await answer(exams[0])
  await at('lesson/2/1')
  assert.equal(plan(await progress()).finished,39)
  console.log('First guided module passed from lesson through Manager, Browser, lab, deep dive and quiz')
  for(let id=2;id<=12;id++){
    await fits(id%2?390:1280)
    await route('browser/'+id)
    await inspect(id)
    await route('dive/'+id)
    await predict(id)
  }
  await route('progress')
  await fits(320)
  await fits(1366)
  const before=await progress()
  assert.equal(plan(before).finished,61)
  await click('Learner profile')
  const download=page.waitForEvent('download')
  await click('Export')
  const file=await (await download).path()
  await page.keyboard.press('Escape')
  await route('lesson/2/1')
  await click('Pause guide')
  assert.equal((await progress()).guided,false)
  await click('Learner profile')
  await loc('input[type=file]').setInputFiles(file)
  await click('Replace progress')
  await page.reload()
  await wait('.guide-ribbon')
  assert.equal(plan(await progress()).finished,61)
  await route('')
  await fits(320)
  await click('IIS Fundamentals')
  await wait('.module-dialog')
  assert.equal(await loc('.module-dialog .completed').count(),9)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+k')
  await loc('input[type=search]').fill('systemctl status nginx')
  await loc('.search-results button').filter({hasText:'Check the services'}).click()
  await at('guide/1/5')
  await fits(1366)
  await route('capstone/1')
  await loc('.case-path button').nth(1).click()
  await at('capstone/2')
  await page.reload()
  await wait('.case-path button:nth-child(2)[aria-current=step]')
  await shot('guide-challenge')
  const completed={...empty,guided:true,done:path,guideDone:guideKeys,managerDone:modules.map(m=>m.id),casesDone:[1,2,3,4,5]}
  await page.evaluate(([key,saved])=>localStorage.setItem(key,JSON.stringify(saved)),[storageKey,completed])
  await page.reload()
  await wait('.case-path')
  await route('guide')
  assert.match(await loc('.map-heading').innerText(),/143 \/ 143/)
  assert.equal(await loc('.route-stations .ready').count(),6)
  await loc('.road-details .btn.primary').click()
  await at('progress')
  await wait('.success-box')
  await page.evaluate(([key,old])=>localStorage.setItem(key,JSON.stringify(old)),[storageKey,{...empty,last:'lesson/1/4',guided:undefined,guideDone:undefined,casesDone:undefined}])
  await page.reload()
  await at('progress')
  await route('')
  assert.equal(await loc('.hero .btn.primary').getAttribute('href'),'#/guide/0/1')
  assert.deepEqual(errors,[])
  console.log('All 12 inspections and predictions, progress restore and legacy learner entry passed')
}catch(error){
  console.log('At',page.url(),errors,await loc('main').innerText({timeout:1000}).then(s=>s.slice(0,360)).catch(()=>''))
  await shot('guide-failure')
  throw error
}finally{await browser.close()}
