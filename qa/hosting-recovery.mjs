import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {newMachine,machineKey} from '../src/sandbox/machine.js'
import {mkdir as folder,writeFile} from '../src/sandbox/disk.js'
import {newSite,newPool,blankBinding} from '../src/manager/engine.js'

const url=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
const button=(scope,name)=>scope.getByRole('button',{name,exact:true})
const marked=async control=>{
  assert.equal(await control.getAttribute('data-next'),'true','Missing guide highlight for '+control)
  await control.and(control.page().locator('[data-guided-target]')).waitFor()
  await control.page().locator('#guide-me-tip').waitFor()
}

// Recreate saved WEB01 configurations without touching the learner's profile.
// From here on, only the actual Windows Playground controls can advance a step.
async function resume({variant=1,mode,position=10}){
  const name=variant===1?'Orbit':'Orbit'+variant
  const host=name.toLowerCase()+'.test'
  const port=String(8081+variant)
  const root='C:\\Sites\\'+name
  const http={...blankBinding,host,port,ip:'*'}
  const https={...blankBinding,host,type:'https',port:'443',cert:host,sni:mode!=='sni'}
  const site=newSite(name,root,http)
  if(mode==='onlyHttps')site.bindings=[https]
  if(mode==='sni')site.bindings.push(https)
  if(mode==='duplicate')site.bindings.push({...https,ip:'*'},{...https,cert:'localhost'})
  if(mode==='rename')site.name=site.pool='Orbi'
  const m=newMachine()
  m.hosting={variant,active:true,position}
  m.entries=writeFile(folder(m.entries,root),root+'\\index.html','<h1>'+name+'</h1>')
  m.world.sites.push(site)
  m.world.pools.push(newPool(site.pool))
  m.world.certs=[host]
  const page=await browser.newPage({viewport:{width:1640,height:975},reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  if(!process.env.BASE)await page.context().setOffline(true)
  await page.addInitScript(([key,value])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(value))
  },[machineKey,m])
  const guide=page.locator('.hosting-guide')
  const iis=page.locator('.sb-iis')
  const field=label=>iis.getByLabel(label,{exact:true})
  const certificate=iis.getByRole('combobox',{name:/^SSL certificate/})
  const act=label=>button(iis,label).click()
  const capture=label=>page.screenshot({path:'qa/screens/hosting-recovery-'+label+'.png'})
  const binding=async()=>{
    await button(guide,'Open '+name+' in IIS').click()
    await marked(button(iis,'Bindings…'))
    await act('Bindings…')
  }
  const verify=async()=>{
    await page.locator('.hosting-guide[data-step=https]').waitFor()
    await button(iis,'http://'+host+':'+port).waitFor()
    await button(iis,'https://'+host).first().waitFor()
    await page.reload()
    await button(guide,'Test in Edge').click()
    await page.locator('.edge-status').getByText('200 OK',{exact:true}).waitFor()
    await page.locator('.hosting-guide[data-step=ssl]').waitFor()
    const data=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),machineKey)
    const rows=data.world.sites.find(s=>s.name===name).bindings
    assert.deepEqual(data.world.certs,[host])
    assert.equal(rows.length,mode==='duplicate'?3:2)
    assert.deepEqual(rows.find(b=>b.type==='http'),http)
    const secure=rows.find(b=>b.type==='https'&&(mode!=='duplicate'||b.ip==='127.0.0.1'))
    assert.equal(secure.sni,true)
    assert.equal(secure.cert,host)
    if(mode==='onlyHttps')assert.deepEqual(secure,https)
    assert.deepEqual(data.entries,m.entries)
  }
  try{
    await page.goto(url+'#/sandbox')
    await guide.locator('.hg-lines').waitFor()
    await guide.getByRole('switch',{name:'Guide me'}).click()
    const text=await guide.locator('.hg-lines').innerText()
    assert.doesNotMatch(text,/Issue lab certificate/)
    if(mode==='rename'){
      await button(guide,'Open Orbi in IIS').click()
      await marked(button(iis,'Basic Settings…'))
      await act('Basic Settings…')
      assert.equal(await field('Site name').inputValue(),'Orbi')
      await field('Site name').fill('Orbit')
      await iis.getByRole('combobox',{name:/^Application pool/}).selectOption({label:'Create a pool with the site name'})
      await act('OK')
      await page.locator('.hosting-guide[data-step=http]').waitFor()
      await button(guide,'Test in Edge').click()
      await page.locator('.hosting-guide[data-step=inspect]').waitFor()
      await page.locator('.edge-status').getByText('200 OK',{exact:true}).waitFor()
      console.log('Verified site name and pool repair without creating a conflicting binding')
      return
    }
    if(mode==='onlyHttps'){
      assert.match(text,/Keep the HTTPS binding/)
      assert.match(text,/Add…/)
      await guide.getByText('Restore the HTTP binding',{exact:true}).waitFor()
      assert.deepEqual(await guide.locator('.hg-values code').allTextContents(),[host,port])
      await button(guide,'View path').click()
      await page.locator('.hg-preview').getByText('Restore the HTTP binding',{exact:true}).waitFor()
      await button(page.locator('.hosting-map'),'Resume guide').click()
      await binding()
      await marked(button(iis,'Add…'))
      await act('Edit…')
      assert.equal(await certificate.inputValue(),host)
      assert.doesNotMatch(await certificate.textContent(),/Issue lab certificate/)
      await marked(button(iis,'Cancel'))
      await guide.locator('.hg-feedback[data-ready=false]').getByText(/Keep HTTPS/).waitFor()
      if(position===10)await capture('keep-https')
      await act('Cancel')
      await act('Add…')
      assert.equal(await iis.getByRole('combobox',{name:/^Type/}).inputValue(),'http')
      await field('Host name').fill(host)
      await field('Port').fill('443')
      await guide.locator('.hg-feedback[data-ready=false]').getByText('Set port '+port).waitFor()
      await field('Port').fill(port)
      await guide.locator('.hg-feedback[data-ready=true]').waitFor()
      if(position===10)await capture('restore-http')
    }else{
      assert.match(text,/certificate already exists/i)
      assert.ok(text.includes(host))
      await binding()
      if(mode==='sni'||mode==='duplicate'){
        assert.ok(text.includes('127.0.0.1'))
        const row=iis.locator('tr').filter({has:button(page,'https://'+host)}).filter({hasText:'127.0.0.1'})
        await marked(button(row,'Edit…'))
        await button(row,'Edit…').click()
        if(mode==='sni')await guide.getByText('Enable Server Name Indication',{exact:true}).first().waitFor()
      }else{
        await marked(button(iis,'Add…'))
        await act('Add…')
        await iis.getByRole('combobox',{name:/^Type/}).selectOption({label:'https'})
        await field('Host name').fill(host)
      }
      await field('Require Server Name Indication').check()
      await certificate.selectOption({label:'localhost'})
      await marked(certificate)
      const hint=await page.locator('#guide-me-tip').innerText()
      assert.doesNotMatch(hint,/Issue lab certificate/)
      assert.ok(hint.includes(host),hint)
      await guide.locator('.hg-feedback[data-ready=false]').getByText('Select '+host).waitFor()
      await certificate.selectOption({label:host})
      assert.doesNotMatch(await certificate.textContent(),/Issue lab certificate/)
      await guide.locator('.hg-feedback[data-ready=true]').waitFor()
      await capture(mode)
    }
    await marked(button(iis,'OK'))
    await act('OK')
    await verify()
    console.log('Verified '+name+', step '+(position+1)+', '+mode+', saved bindings and HTTPS 200 after reload')
  }catch(error){
    await capture('failure')
    throw error
  }finally{await page.close()}
}
try{
  await mkdir('qa/screens',{recursive:true})
  await resume({mode:'onlyHttps'})
  await resume({mode:'reuse'})
  await resume({mode:'sni',variant:2})
  await resume({mode:'onlyHttps',position:11,variant:2})
  await resume({mode:'duplicate',position:11})
  await resume({mode:'rename',position:7})
  assert.deepEqual(errors,[])
}finally{await browser.close()}
