import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
import shots from '../src/course/screenshots.js'
import {storageKey} from '../src/model.js'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1366,height:980}})
await mkdir('qa/screens',{recursive:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
page.setDefaultTimeout(9000)
const loc=s=>page.locator(s)
const button=(name,scope='body')=>loc(scope).getByRole('button',{name,exact:typeof name==='string'})
const click=(name,scope)=>button(name,scope).click()
const tree=name=>click(name,'.iis-tree')
const action=name=>click(name,'.iis-actions')
const center=name=>click(name,'.iis-work')
const dialog=name=>click(name,'.win-popup')
const ok=()=>dialog('OK')
const close=()=>click('Close','.win-actions')
const field=label=>page.getByLabel(label,{exact:true})
const fill=(label,text)=>field(label).fill(text)
const select=(label,v)=>page.getByRole('combobox',{name:label,exact:true}).selectOption(v)
const shot=name=>page.screenshot({path:'qa/screens/'+name+'.png'})
const go=async key=>{
  await page.evaluate(key=>{location.hash='/'+key},key)
  await loc('main[data-route="'+key+'"]').waitFor()
}
const checkScreen=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+page.url())
const progress=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey)
const preview=async(path)=>{
  await action(/^Browse /)
  if(path){
    await fill('Request path',path)
    await dialog('Send')
  }
  await close()
}
const binding=async(secure=false)=>{
  await action('Bindings…')
  await dialog('Add…')
  if(secure)await select('Type','https')
  await select('IP address','127.0.0.1')
  if(!secure)await fill('Port','8088')
  await fill('Host name',secure?'shop.beacon.test':'docs.beacon.test')
  if(secure){await field('Require Server Name Indication').check();await select('SSL certificate','shop.beacon.test')}
  await ok()
  await close()
  await action(secure?/^Browse https:/ : /Browse http:\/\/docs/)
  await close()
}
try{
  const url=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
  if(url.startsWith('file:'))await page.context().setOffline(true)
  await page.goto(url)
  await click('Course preview')
  await click('Pause trace')
  const time=await field('Trace playback position').inputValue()
  await page.waitForTimeout(240)
  assert.equal(await field('Trace playback position').inputValue(),time)
  await click('Play trace')
  await page.waitForTimeout(340)
  assert.ok(+await field('Trace playback position').inputValue()>+time)
  await click('w3wp.exe')
  await shot('trace-new')
  await page.keyboard.press('Escape')
  await go('lesson/1/4')
  await click('Expand screenshot')
  const picker=field('Choose a screenshot')
  await click('Zoom in')
  await shot('gallery')
  await click('Fit screenshot')
  for(let i=0;i<shots.length;i++){
    await picker.selectOption(String(i))
    await loc('.iis-gallery .shot-canvas[aria-busy=false] img').waitFor()
    assert.ok(await loc('.iis-gallery img').evaluate(img=>img.naturalWidth>0))
  }
  await page.keyboard.press('Escape')
  console.log('All '+shots.length+' screenshots decoded, player and gallery passed')
  for(let id=1;id<=12;id++){
    await go('manager/'+id)
    await checkScreen()
    if(id===1){
      await shot('manager')
      await click('Real screenshots')
      await page.keyboard.press('Escape')
      await click('Focus mode')
      await click('Exit focus mode')
    }
    if(id!==2&&id!==4)await tree('Beacon')
    switch(id){
      case 1:
        await center('Content View');await center('index.html')
        await action('Browse');await close();break
      case 2:
        await tree('Sites');await action('Add Website…')
        await fill('Site name','Beacon');await fill('Physical path','C:\\Sites\\Beacon')
        await ok()
        assert.match(await loc('.win-popup [role=alert]').innerText(),/already exists/)
        await select('IP address','127.0.0.1')
        await fill('Port','8088')
        await ok();await preview();break
      case 3:await binding();break
      case 4:
        await tree('Application Pools');await center('Beacon')
        await action('Recycle…');await dialog('Recycle');await tree('WEB01');await center('Worker Processes');break
      case 5:await center('Default Document');await center('home.html');await action('Move Up');await tree('Beacon');await preview();break
      case 6:
        await center('MIME Types');await action('Add…')
        await fill('File name extension','.glb');await fill('MIME type','model/gltf-binary')
        await ok();await center('Content View');await center('planet.glb');await action('Browse');await close();break
      case 7:
        await center('Authentication');await center('Windows Authentication');await action('Enable')
        await center('Anonymous Authentication');await action('Disable')
        await tree('Beacon');await preview();break
      case 8:await binding(true);break
      case 9:
        await center('URL Rewrite');await action('Add Rule…')
        await fill('Name','Books');await select('Pattern','^books/([0-9]+)$')
        await select('Rewrite URL','detail.aspx?id={R:1}');await ok()
        await tree('Beacon');await preview('/books/42');break
      case 10:
        await center('Logging');await center('Select Fields…')
        await page.getByLabel(/Time Taken/).check();await page.getByLabel(/Protocol Substatus/).check()
        await center('OK');await action('Apply');await tree('Beacon');await preview();break
      case 11:
        await center('Compression');await field('Enable static content compression').check();await action('Apply')
        await tree('Beacon');await preview();break
      case 12:
        for(const suffix of ['-v2','']){
          await action('Basic Settings…')
          await fill('Physical path','C:\\Sites\\Beacon'+suffix)
          await ok();await preview()
        }
    }
    await page.getByText('Task complete',{exact:true}).waitFor()
    await page.waitForFunction(([key,id])=>JSON.parse(localStorage.getItem(key)).managerDone.includes(id),[storageKey,id])
    assert.equal((await progress()).managerDone.length,id)
    console.log('Task',id,'passed')
  }
  await page.reload()
  await loc('.coach-step').waitFor()
  assert.equal((await progress()).managerDone.length,12)
  assert.equal((await progress()).done.length,0)
  await click('Reset practice')
  await dialog('Reset')
  assert.equal((await progress()).managerDone.length,12)
  for(const w of [1024,820,768,390,320]){
    await page.setViewportSize({width:w,height:844})
    await go('manager/1')
    await checkScreen()
    await go('lesson/1/1')
    await checkScreen()
    await go('progress')
    await checkScreen()
  }
  await go('manager/3')
  if(!await loc('.iis-tree').isVisible())await click('Connections')
  await tree('Beacon');await click('Actions');await action('Bindings…')
  await dialog('Add…')
  await page.waitForTimeout(330)
  await checkScreen()
  assert.ok(await loc('.win-popup').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await shot('mobile-binding')
  await loc('.win-example summary').click()
  await loc('.win-example img').waitFor()
  assert.ok(await loc('.win-example img').evaluate(el=>el.naturalWidth>0))
  await dialog('Cancel')
  await close()
  await go('manager/1')
  await click('Reset practice');await dialog('Reset')
  await tree('Beacon')
  await click('Show me')
  await center('Content View');await center('index.html')
  await click('Show me')
  await action('Browse')
  await close()
  await page.getByText('Task complete',{exact:true}).waitFor()
  await go('lab/1')
  await click('Windows lab')
  await field('Mark step 1 complete').check()
  await page.reload()
  await click('Windows lab')
  assert.ok(await field('Mark step 1 complete').isChecked())
  assert.deepEqual(errors,[])
  console.log('Manager persistence, mobile navigation and optional Windows exercise progress passed')
}catch(e){
  console.log(page.url(),errors)
  await shot('manager-failure')
  throw e
}finally{await browser.close()}
