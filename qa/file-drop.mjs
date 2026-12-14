import {strict as assert} from 'node:assert'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {preview as serve} from 'vite'
import {machineKey, newMachine} from '../src/sandbox/machine.js'

const offline=new URL('../IIS Mastery.html',import.meta.url).href
const starter='file:///C:/Users/Admin/Documents/Starter.html'
const browser=await chromium.launch({channel:'chrome'})

async function exercise(url){
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  page.on('request',request=>{
    const target=new URL(request.url())
    if(target.href.startsWith('file:///C:')||(/^https?:$/.test(target.protocol)&&target.origin!==new URL(url).origin))errors.push(target.href)
  })
  const loc=s=>page.locator(s)
  const shot=name=>page.screenshot({path:'qa/screens/file-drop-'+name+'.png'})
  const click=(name,scope='body')=>loc(scope).getByRole('button',{name,exact:true}).click()
  const dock=name=>click(name,'.desk-launchers')
  const toolbar=title=>loc('.edge-toolbar [title="'+title+'"]').click()
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),machineKey)
  const source=loc('.vf-entry[aria-label="Starter.html"]')
  const address=page.getByLabel('Address bar',{exact:true})
  async function preview(name){
    await loc('[data-app=edge].front').getByRole('heading',{name,exact:true}).waitFor()
    assert.equal(await address.inputValue(),starter)
    assert.equal(await loc('.edge-duration').count(),0)
  }
  try{
    if(url===offline)await page.context().setOffline(true)
    const machine=newMachine()
    machine.entries.push({path:'C:\\Users\\Admin\\Documents\\style.css',text:'h1 {color:#004488}'})
    await page.addInitScript(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[machineKey,machine])
    await page.goto(url+'#/sandbox')
    await dock('Microsoft Edge')
    await click('Microsoft Edge window menu')
    await click('Snap left')
    await dock('File Explorer')
    await click('File Explorer window menu')
    await click('Snap right')
    await click('wwwroot','.vf-shortcuts')
    await loc('.vf-entry[aria-label="index.html"]').dragTo(loc('.edge-content'))
    await loc('.edge-status').getByText('Local file').waitFor()
    assert.equal((await read()).world.visits.length,0)
    await click('Open via IIS','.edge-status')
    await loc('.edge-status').getByText('200 OK').waitFor()
    assert.equal(await address.inputValue(),'http://localhost/index.html')
    await click('Inspect','.edge-status')
    await loc('.edge-tools').waitFor()
    await toolbar('Back')
    assert.equal(await address.inputValue(),'file:///C:/inetpub/wwwroot/index.html')
    assert.equal(await loc('.edge-tools').count(),0)
    await toolbar('Home')
    await click('Close File Explorer')
    await dock('Start')
    await click('Server Manager','.desk-appgrid')
    await click('Remove role')
    await click('Confirm removal')
    await click('Close Server Manager')
    const before=await read()
    assert.equal(before.installed,false)
    assert.equal(before.world.visits.length,1)

    await dock('File Explorer')
    await click('File Explorer window menu')
    await click('Snap right')
    await click('Documents','.vf-shortcuts')
    const dismiss=loc('.desk-toast button')
    if(await dismiss.isVisible())await dismiss.click()
    await source.click()
    await source.dragTo(loc('.vf-shortcuts'))
    await loc('.edge-drop').waitFor({state:'detached'})
    assert.equal(await address.inputValue(),'')
    await shot('desktop')
    const from=await source.boundingBox()
    const to=await loc('.edge-content').boundingBox()
    await page.mouse.move(from.x+45,from.y+15)
    await page.mouse.down()
    await page.mouse.move(to.x+to.width/3,to.y+to.height/2,{steps:10})
    await loc('[data-file-drag=over] .edge-drop').getByText('Starter.html').waitFor()
    await shot('hover')
    await page.mouse.up()
    await preview('Hello from IIS!')
    assert.equal(await loc('[data-file-drag]').count(),0)
    await shot('preview')
    await toolbar('Back')
    await loc('.edge-start').waitFor()
    await toolbar('Forward')
    await preview('Hello from IIS!')

    await source.dblclick()
    await page.getByLabel('Notepad text').fill(
      '<link rel="stylesheet" href="style.css"><h1>Saved changes</h1>'+
      '<script>window.previewRan=true</script><img src="https://invalid.test/image">'+
      '<a href="./style.css">View CSS</a> <a href="missing.html">Missing page</a>'
    )
    await click('Save','[data-app=editor]')
    await click('Close Notepad')
    await toolbar('Refresh')
    await preview('Saved changes')
    assert.equal(await page.evaluate(()=>window.previewRan),undefined)
    assert.equal(await loc('.edge-preview h1').evaluate(el=>getComputedStyle(el).color),'rgb(0, 68, 136)')
    await loc('.edge-preview').getByText('View CSS').click()
    assert.equal(await loc('.edge-text').innerText(),'h1 {color:#004488}')
    await toolbar('Back')
    await loc('.edge-preview').getByText('Missing page').click()
    await loc('.edge-fault').getByText('File unavailable').waitFor()
    await toolbar('Back')
    await preview('Saved changes')

    await click('Close Microsoft Edge')
    await source.dragTo(loc('.desk-launchers [data-id=edge]'))
    await preview('Saved changes')

    await click('Close Microsoft Edge')
    await page.setViewportSize({width:390,height:800})
    await click('Actions for Starter.html')
    await shot('mobile')
    await click('Preview in Edge','.vf-panel')
    await preview('Saved changes')
    assert.deepEqual((await read()).world,before.world,'Local previews must leave the IIS state and request log untouched.')
    assert.deepEqual(errors,[])
    console.log('Passed Explorer drag, file preview without IIS, history, refresh, taskbar drop and mobile preview in '+(url===offline?'offline HTML':'web build'))
  }finally{await page.close()}
}

try{
  await mkdir('qa/screens',{recursive:true})
  await exercise(offline)
  if(process.env.BASE)await exercise(process.env.BASE)
  else {
    const server=await serve({logLevel:'error',preview:{host:'127.0.0.1',port:0,open:false}})
    try{await exercise('http://127.0.0.1:'+server.httpServer.address().port+'/')}
    finally{await server.close()}
  }
}finally{await browser.close()}
