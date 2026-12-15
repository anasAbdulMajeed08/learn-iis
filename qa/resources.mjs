import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
const browser=await chromium.launch({channel:'chrome'})
const base=process.env.BASE||new URL('../IIS Mastery.html',import.meta.url).href
try{
  const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  await page.addInitScript(()=>{
    const timers=new Set(),intervals=new Set(),frames=new Set()
    const defer=window.setTimeout.bind(window),cancel=window.clearTimeout.bind(window)
    const repeat=window.setInterval.bind(window),end=window.clearInterval.bind(window)
    const request=window.requestAnimationFrame.bind(window),stop=window.cancelAnimationFrame.bind(window)
    window.setTimeout=(fn,ms,...args)=>{
      const id=defer(()=>{timers.delete(id);fn(...args)},ms)
      timers.add(id)
      return id
    }
    window.clearTimeout=id=>{timers.delete(id);cancel(id)}
    window.setInterval=(...args)=>{const id=repeat(...args);intervals.add(id);return id}
    window.clearInterval=id=>{intervals.delete(id);end(id)}
    window.requestAnimationFrame=fn=>{const id=request(t=>{frames.delete(id);fn(t)});frames.add(id);return id}
    window.cancelAnimationFrame=id=>{frames.delete(id);stop(id)}
    window.getResources=()=>({timers:timers.size,intervals:intervals.size,frames:frames.size})
  })
  await page.goto(base+'#/bookmarks')
  const loc=s=>page.locator(s)
  async function sample(){
    await page.waitForTimeout(220)
    await cdp.send('HeapProfiler.collectGarbage')
    await cdp.send('HeapProfiler.collectGarbage')
    const counters=await cdp.send('Memory.getDOMCounters')
    const report=await cdp.send('Performance.getMetrics')
    const heap=report.metrics.find(item=>item.name==='JSHeapUsedSize').value
    return {...counters,...await page.evaluate(()=>window.getResources()),heap}
  }
  // Optional heap breakdown stays in the test process. Never save raw snapshots.
  async function heapGroups(){
    const chunks=[]
    const collect=({chunk})=>chunks.push(chunk)
    cdp.on('HeapProfiler.addHeapSnapshotChunk',collect)
    try{await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false})}
    finally{cdp.off('HeapProfiler.addHeapSnapshotChunk',collect)}
    const {nodes,snapshot:{meta}}=JSON.parse(chunks.join(''))
    const groups={}
    for(let i=0;i<nodes.length;i+=meta.node_fields.length){
      const kind=meta.node_types[0][nodes[i]]
      groups[kind]=(groups[kind]||0)+nodes[i+meta.node_fields.indexOf('self_size')]
    }
    return groups
  }
  async function cycle(){
    await page.evaluate(()=>location.hash='/sandbox')
    await loc('.desk-shortcuts').waitFor()
    await loc('.hosting-toggle').click()
    await loc('.hosting-map .hg-cta').click()
    const hints=page.getByRole('switch',{name:'Guide me'})
    if(await hints.getAttribute('aria-checked')==='false')await hints.click()
    await loc('[data-guided-target]').waitFor()
    await loc('.hg-mini button').last().click()
    await loc('.hosting-map button[aria-label="Close map"]').click()
    await page.evaluate(async()=>{
      const draw=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      for(const top of document.querySelectorAll('.desk-shortcuts button')){
        top.click()
        await draw()
      }
      document.querySelector('[data-id=edge]').click()
      await draw()
      document.querySelector('.edge-sitelist button').click()
      await draw()
      for(let i=0;i<6;i++){
        document.querySelector('.edge-toolbar [title=Refresh]').click()
        await draw()
      }
    })
    const address=page.getByLabel('Address bar',{exact:true})
    await address.fill('file:///C:/Users/Admin/Documents/Starter.html')
    await address.press('Enter')
    await loc('.edge-preview h1').getByText('Hello from IIS!').waitFor()
    await loc('[data-id=editor]').click()
    await page.getByLabel('Notepad text').fill('temporary draft')
    await loc('.desk-bar a').click()
    await loc('.desk-confirm button:last-child').click()
    await loc('.play-launch').waitFor()
    // Navigate away with a live scroll tween and then an open menu.
    await page.emulateMedia({reducedMotion:'no-preference'})
    for(const path of ['lesson/1/1','dive/1']){
      await page.evaluate(path=>location.hash='/'+path,path)
      const reader=loc('main[data-route="'+path+'"] .reader-bar')
      if(path.startsWith('lesson')){
        await reader.getByRole('button',{name:'Start auto-scroll'}).click()
        await reader.getByRole('button',{name:'Pause auto-scroll'}).waitFor()
        await page.waitForFunction(()=>window.scrollY>1)
        continue
      }
      await reader.locator('.reader-trigger').click()
      await reader.locator('.reader-menu').waitFor()
      // Leave the deep dive while a wheel glide and the section menu are active.
      await reader.evaluate(node=>node.closest('article').dispatchEvent(
        new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:350})))
    }
    await page.evaluate(()=>location.hash='/bookmarks')
    await loc('main[data-route=bookmarks]').waitFor()
    await page.emulateMedia({reducedMotion:'reduce'})
  }
  for(let i=0;i<6;i++)await cycle()
  const start=await sample()
  const groups=process.argv.includes('--profile')?await heapGroups():null
  const reports={start}
  const batches=process.argv.includes('--extended')?4:1
  for(let n=1;n<=batches;n++){
    for(let i=0;i<20;i++)await cycle()
    reports[n*20+' cycles']=await sample()
  }
  const end=Object.values(reports).at(-1)
  console.table(reports)
  if(groups){
    const after=await heapGroups()
    console.table(Object.fromEntries(Object.entries(groups).map(([kind,before])=>[kind,{before,after:after[kind],change:after[kind]-before}])))
  }
  assert.deepEqual(errors,[])
  assert.equal(end.documents,start.documents)
  for(const key of ['timers','intervals','frames'])assert.equal(end[key],0,key)
  assert.ok(end.nodes<=start.nodes+25,'DOM nodes kept growing')
  assert.ok(end.jsEventListeners<=start.jsEventListeners+5,'Event listeners kept growing')
  assert.ok(end.heap<start.heap+2_000_000,'Retained heap grew by over 2 MB')
}finally{await browser.close()}
