import test from 'node:test'
import assert from 'node:assert/strict'
import {bootSteps} from '../src/setup/boot.js'
import {desktopSteps} from '../src/guide/desktopSteps.js'
import {publishSteps} from '../src/setup/publish.js'
import {verificationSteps} from '../src/setup/verify.js'
import {
  advance, bindingStep, installed, localhostStep, maxScreen, phaseEnd, phases, phaseSteps,
  report, screenRoute, screens, serverSnapshot, setupCount, setupFields, setupRoute,
  setupWorld, startSetup, validPort
} from '../src/setup/model.js'
import {beacon, firstSite, folder, loopback} from '../src/manager/engine.js'
import {resolveRequest} from '../src/manager/resolve.js'

const port='49152'
const root='http://'+loopback+':'+port+'/'
const list=screens(port)
const binding=list[bindingStep-1]
const verify=list.filter(s=>s.phase===4)
const requests=verify.filter(s=>s.url)
const numbers=n=>Array.from({length:n},(_,i)=>i+1)
const at=id=>Date.UTC(2026,0,15,9,30,id)
const pass=(setup,step)=>advance(setup,step,{port,url:step.url},at(step.id))
const through=id=>list.slice(0,id).reduce(pass,startSetup())
const resolve=(world,url)=>resolveRequest(world,url).result

test('The setup routes cover each real screen once and keep the original desktop indices',()=>{
  const sources=[bootSteps,desktopSteps.slice(0,5),desktopSteps.slice(5),publishSteps,verificationSteps(port)]
  assert.equal(phases.length,sources.length)
  assert.equal(setupCount,sources.flat().length)
  assert.deepEqual(list.map(s=>s.id),numbers(setupCount))
  for(const [i,steps] of sources.entries()){
    const group=list.filter(s=>s.phase===i)
    assert.deepEqual(group.map(s=>s.id),phaseSteps(i))
    assert.equal(group[0].id,phases[i].start)
    assert.equal(group.at(-1).id,phaseEnd(i))
    for(const [j,s] of group.entries()){
      assert.equal(s.index,i===2?j+5:j)
      assert.equal(s.title,steps[j].title)
      for(const key of ['title','screen','instruction','hint','ubuntu','why','success'])
        assert.ok(s[key]?.trim(),'Missing '+key+' on screen '+s.id)
    }
  }
  assert.equal(report,setupCount+1)
  assert.ok(setupRoute('setup'))
  for(const n of numbers(report))assert.ok(setupRoute(screenRoute(n).slice(2)))
  for(const path of ['setup/','setup/0','setup/-1','setup/01','setup/1.5','setup/1/1','setup/'+(report+1)])
    assert.equal(setupRoute(path),false,path)
})

test('Every successful screen earns one completion and survives a JSON round trip',()=>{
  let setup=startSetup()
  for(const step of list){
    const before=structuredClone(setup)
    assert.equal(setup.position,step.id)
    const next=pass(setup,step)
    assert.deepEqual(setup,before)
    assert.equal(next.position,step.id+1)
    assert.deepEqual(next.done,numbers(step.id))
    assert.deepEqual(setupFields(JSON.parse(JSON.stringify(next))),next)
    setup=next
  }
  assert.equal(setup.position,report)
  assert.equal(maxScreen(setup),report)
  assert.deepEqual(pass(setup,binding).done,setup.done)
  assert.deepEqual(pass(setup,requests[0]).done,setup.done)
  assert.deepEqual(startSetup().done,[])
})

test('Prepared checkpoints enable practice without awarding skipped screens',()=>{
  const start=startSetup()
  assert.equal(maxScreen(start),bindingStep)
  const prepared=setupWorld(start,bindingStep)
  assert.deepEqual(prepared.sites.map(s=>s.name),[firstSite])
  assert.deepEqual(prepared.journal,[])
  assert.deepEqual(start.done,[])
  assert.deepEqual(pass(start,list[bindingStep]),start)
  assert.deepEqual(pass(start,verify[0]),start)
  const configured=pass(start,binding)
  assert.deepEqual(configured.done,[bindingStep])
  assert.equal(maxScreen(configured),verify[0].id)
  assert.deepEqual(pass(configured,verify[1]),configured)
  const tested=verify.reduce(pass,configured)
  assert.equal(maxScreen(tested),report)
  assert.deepEqual(tested.done,[bindingStep,...phaseSteps(4)])
  assert.ok(tested.done.length<setupCount)
  assert.deepEqual(setupFields(tested),tested)
  assert.ok(setupWorld(tested).journal.every(entry=>entry.result.site===beacon))
})

test('Import drops invalid entries, duplicate credit, unearned tests and out-of-range positions',()=>{
  for(const value of [null,[],{},42,{done:'1'},{done:{1:true}}])
    assert.deepEqual(setupFields(value),startSetup())
  const input={done:[0,-1,report,1,1,'2',2.2,null,{},bindingStep,...phaseSteps(4)],port:'80',position:report,times:{1:-1,2:123}}
  assert.deepEqual(setupFields(input),{position:bindingStep,done:[1],port:'',times:{}})
  const gap={...input,port,done:[...phaseSteps(4).slice(2),verify[0].id,bindingStep,bindingStep],
    times:{[bindingStep]:at(bindingStep),[verify[0].id]:8640000000000000,[verify[2].id]:at(verify[2].id)}}
  assert.deepEqual(setupFields(gap),{
    position:verify[1].id,done:[bindingStep,verify[0].id],port,times:{[bindingStep]:at(bindingStep)}
  })
  assert.deepEqual(setupFields({position:-1,done:phaseSteps(4),port}),startSetup())
})

test('IIS starts the default listener after installation and starts a worker on the first request',()=>{
  const setup=through(localhostStep)
  const before=setupWorld(setup,installed)
  assert.equal(before.sites.length,0)
  assert.equal(before.pools.length,0)
  assert.equal(resolve(before,'http://localhost/').http,undefined)
  const ready=setupWorld(setup,localhostStep)
  assert.equal(ready.sites.length,1)
  assert.equal(ready.sites[0].bindings[0].port,'80')
  assert.equal(ready.pools[0].pid,null)
  assert.deepEqual(ready.journal,[])
  const checked=setupWorld(setup,localhostStep+1)
  assert.ok(checked.pools[0].pid>0)
  assert.equal(checked.journal.length,1)
  assert.equal(checked.last.site,firstSite)
  assert.equal(checked.last.file,'iisstart.htm')
  assert.equal(checked.last.http,'200 OK')
  assert.equal(checked.journal[0].pid,checked.pools[0].pid)
  assert.equal(checked.journal[0].at,at(localhostStep))
})

test('Only normalized lab ports are stored and the new loopback site stays separate from port 80',()=>{
  for(const candidate of ['',undefined,8088,'80','1023','65536','8088.0','08088','8e3',' 8088','-8088']){
    assert.equal(validPort(candidate),false)
    assert.deepEqual(advance(startSetup(),binding,{port:candidate}),startSetup())
  }
  for(const p of ['1024',port,'65535']){
    assert.equal(validPort(p),true)
    const setup=advance(startSetup(),binding,{port:p})
    const endpoint='http://'+loopback+':'+p+'/'
    assert.equal(resolve(setupWorld(setup,bindingStep),endpoint).http,undefined)
    const world=setupWorld(setup,bindingStep+1)
    const site=world.sites.find(s=>s.name===beacon)
    assert.equal(site.root,folder)
    assert.equal(site.bindings[0].ip,loopback)
    assert.equal(site.bindings[0].port,p)
    assert.equal(world.pools.find(pool=>pool.name===site.pool).pid,null)
    assert.equal(resolve(world,endpoint).site,beacon)
    assert.equal(resolve(world,'http://localhost/').site,firstSite)
    assert.equal(resolve(world,'http://127.0.0.1:8088/').http,undefined)
  }
})

test('Every URL-bearing screen requires its own endpoint, path and expected response',()=>{
  assert.deepEqual(requests.map(s=>s.url),[root,root,root+'missing.html',root+'index.html'])
  let setup=through(verify[0].id-1)
  for(const step of verify){
    if(step.url){
      const world=setupWorld(setup,step.id)
      for(const wrong of [undefined,'http://localhost/','http://127.0.0.1:8088/','https://127.0.0.1:'+port+'/',root+'app.css',root+'wrong.html']){
        assert.deepEqual(advance(setup,step,{url:wrong}),setup)
      }
      const result=resolve(world,step.url)
      assert.equal(result.site,beacon)
      if(step.url.endsWith('/missing.html'))assert.equal(result.http,'404 Not Found')
      else {
        assert.equal(result.http,'200 OK')
        assert.equal(result.file,'index.html')
      }
    }
    setup=pass(setup,step)
    assert.equal(setup.position,step.id+1)
  }
  assert.equal(setup.position,report)
})

test('The site handoff preserves the worker, HTTP evidence and UTC log for every confirmed document',()=>{
  const setup=through(setupCount)
  const {world,location,client}=serverSnapshot(setup)
  assert.equal(location.node,beacon)
  assert.equal(client.next,root)
  assert.equal(resolve(world,client.next).file,'index.html')
  const entries=world.journal.filter(entry=>entry.result.site===beacon).reverse()
  assert.deepEqual(entries.map(entry=>entry.result.url),requests.map(s=>s.url))
  const pid=world.pools.find(p=>p.name===beacon).pid
  assert.ok(pid>0)
  assert.notEqual(pid,world.pools.find(p=>p.name==='DefaultAppPool').pid)
  assert.ok(entries[0].result.timeTaken>entries[1].result.timeTaken)
  for(const [i,entry] of entries.entries()){
    assert.equal(entry.pid,pid)
    assert.equal(entry.at,at(requests[i].id))
    const time=new Date(entry.at).toISOString().slice(0,19).replace('T',' ')
    const expected=[time,'GET',entry.result.path,entry.result.http.slice(0,3)].join(' ')
    assert.equal(entry.result.log.split('\n')[1],expected)
  }
  assert.equal(world.last.path,'/index.html')
  assert.deepEqual(setupWorld(setup),world)
})

test('Changing the binding clears stale verification and request timestamps, keeping the default test',()=>{
  const original=through(setupCount)
  const changed=advance(original,binding,{port:'9009'},at(report))
  assert.equal(original.port,port)
  assert.equal(changed.port,'9009')
  assert.deepEqual(changed.done,numbers(bindingStep))
  assert.equal(changed.position,bindingStep+1)
  assert.equal(maxScreen(changed),verify[0].id)
  assert.equal(changed.times[bindingStep],at(report))
  assert.ok(requests.every(s=>!(s.id in changed.times)))
  const {world,client}=serverSnapshot(changed)
  assert.deepEqual(world.journal.map(entry=>entry.result.site),[firstSite])
  assert.equal(world.journal[0].at,at(localhostStep))
  assert.equal(world.pools.find(p=>p.name===beacon).pid,null)
  assert.equal(resolve(world,root).http,undefined)
  assert.equal(client.next,'http://127.0.0.1:9009/')
  const step=screens(changed.port)[verify[0].id-1]
  assert.deepEqual(advance(changed,step,{url:root}),changed)
  assert.ok(advance(changed,step,{url:client.next}).done.includes(step.id))
})

test('Replay keeps original request evidence and an explicit loopback IP is preserved',()=>{
  const full=through(setupCount)
  const replay=advance(full,requests[0],{url:requests[0].url},at(report))
  assert.deepEqual(setupWorld(replay).journal,setupWorld(full).journal)
  const ip=advance(through(localhostStep-1),list[localhostStep-1],{url:'127.0.0.1:80/'})
  assert.equal(setupWorld(setupFields(ip)).last.url,'http://127.0.0.1/')
})
