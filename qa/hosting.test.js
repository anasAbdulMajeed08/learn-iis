import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blankBinding,newSite,newPool,replaceByName} from '../src/manager/engine.js'
import {mkdir,writeFile} from '../src/sandbox/disk.js'
import {addressChecks,advanceHosting,hostingContext,hostingGuide,hostingSteps,startHosting} from '../src/sandbox/hosting.js'
import {decodeMachine,newMachine,updateMachine} from '../src/sandbox/machine.js'
import {hostingTask} from '../src/sandbox/hostingTasks.js'
import {reviews} from '../src/sandbox/releaseReview.js'
import {visit} from '../src/sandbox/serve.js'

const root='C:\\Sites\\Orbit'
const file=root+'\\index.html'
const http='http://orbit.test:8082/'
const https='https://orbit.test/'
const binding={...blankBinding,ip:'*',host:'orbit.test',port:'8082'}
const secure={...binding,type:'https',port:'443',cert:binding.host,sni:true}
const reload=m=>decodeMachine(JSON.stringify(m))
const start=m=>updateMachine(m,{hosting:{position:0,active:true}})
const request=(m,url,options)=>updateMachine(m,{world:visit(m,url,options).world})
const patchWorld=(m,changes)=>updateMachine(m,{world:{...m.world,...changes}})
const current=m=>hostingSteps[m.hosting.position]?.id

test('Starting a second project preserves existing work and old saves without a guide',()=>{
  const m=newMachine()
  m.entries=writeFile(mkdir(m.entries,root),file,'Personal project')
  m.world.pools.push(newPool('Orbit2'))
  assert.equal(reload(m).hosting,undefined)
  const guide=startHosting(m)
  const saved=reload(updateMachine(m,{hosting:guide}))
  const c=hostingContext(saved)
  assert.equal(c.name,'Orbit3')
  assert.equal(c.http,'http://orbit3.test:8084')
  assert.equal(c.folder,false)
  assert.deepEqual(saved.entries,m.entries)
  const damaged=reload({...saved,hosting:{...guide,position:99}})
  assert.equal(damaged.hosting,undefined)
  assert.deepEqual(damaged.entries,m.entries)
})

test('A saved visit, an unrelated change and actions while paused cannot satisfy a live checkpoint',()=>{
  const previous=reload(request(newMachine(),'localhost'))
  let m=start(previous)
  assert.equal(current(m),'server')
  m=advanceHosting(m,{type:'server'})
  assert.equal(current(m),'localhost')
  m=patchWorld(m,{})
  assert.equal(current(m),'localhost')
  m=updateMachine(m,{hosting:{...m.hosting,active:false}})
  m=reload(request(m,'localhost'))
  assert.equal(m.hosting.active,false)
  assert.equal(current(m),'localhost')
  m=updateMachine(m,{hosting:{...m.hosting,active:true}})
  assert.equal(current(m),'localhost')
  m=request(m,'localhost')
  assert.equal(current(m),'services')
  assert.equal(current(advanceHosting(m,{type:'sites'})),'services')
  assert.equal(current(advanceHosting(m,{type:'services'})),'sites')
})

test('Orbit needs saved content, the matching local preview, a binding and its own successful request',()=>{
  let m=request(advanceHosting(start(newMachine()),{type:'server'}),'localhost')
  m=advanceHosting(advanceHosting(m,{type:'services'}),{type:'sites'})
  assert.equal(current(m),'folder')
  m=updateMachine(m,{entries:mkdir(m.entries,root)})
  assert.equal(current(m),'file')
  m=updateMachine(m,{entries:writeFile(m.entries,file,'')})
  assert.equal(current(m),'file')
  m=updateMachine(m,{entries:writeFile(m.entries,file,'<h1>Orbit</h1>')})
  assert.equal(current(m),'preview')
  assert.equal(current(advanceHosting(m,{type:'preview',path:'C:\\inetpub\\wwwroot\\index.html'})),'preview')
  m=advanceHosting(m,{type:'preview',path:file})
  assert.equal(current(m),'site')
  m=patchWorld(m,{sites:[...m.world.sites,newSite('Orbit',root,binding)],pools:[...m.world.pools,newPool('Orbit')]})
  assert.equal(current(m),'http')
  const unrelated=request(m,'localhost')
  assert.equal(current(unrelated),'http')
  m=request(unrelated,http+'missing.html')
  assert.equal(current(m),'http')
  m=request(m,http)
  assert.equal(current(m),'inspect')
  assert.equal(current(advanceHosting(m,{type:'inspect',result:unrelated.world.last})),'inspect')
  m=advanceHosting(m,{type:'inspect',result:m.world.last})
  assert.equal(current(m),'tls')

  const reviseSite=changes=>patchWorld(m,{sites:replaceByName(m.world.sites,'Orbit',changes)})
  m=reviseSite({bindings:[binding,{...secure,sni:false}]})
  assert.equal(current(m),'tls')
  m=reviseSite({bindings:[binding,secure]})
  assert.equal(current(m),'https')
  assert.equal(current(request(m,http)),'https')
  m=request(m,https)
  assert.equal(current(m),'ssl')
  m=reviseSite({settings:{ssl:true}})
  assert.equal(current(m),'reject')
  m=request(m,http)
  assert.equal(m.world.last.status,'403.4 SSL required')
  assert.equal(current(m),'logging')
  const settings={ssl:true,logFormat:'W3C',logFields:[...m.world.defaults.logFields,'time-taken']}
  m=reviseSite({settings})
  assert.equal(current(m),'compress')
  m=reviseSite({settings:{...settings,static:true}})
  assert.equal(current(m),'evidence')
  m=request(m,https,{gzip:false})
  assert.equal(m.world.last.status,'200 OK')
  assert.equal(current(m),'evidence')
  m=request(m,https,{gzip:true})
  assert.equal(current(m),'stop')

  const runPool=running=>patchWorld(m,{pools:replaceByName(m.world.pools,'Orbit',{running,pid:null})})
  m=runPool(false)
  assert.equal(current(m),'outage')
  m=reload(request(m,https))
  assert.equal(m.world.last.status,'503 Service Unavailable')
  assert.equal(current(m),'restart')
  m=runPool(true)
  assert.equal(current(m),'recovery')
  assert.equal(current(request(m,'localhost')),'recovery')
  m=request(m,https)
  assert.equal(current(m),reviews[0].id)
})

test('Knowledge checks stay on incorrect answers, reject repeated answers and persist completion',()=>{
  const position=hostingSteps.findIndex(step=>step.id===reviews[0].id)
  assert.ok(position>0)
  let m=updateMachine(newMachine(),{hosting:{position,active:true}})
  for(const review of reviews){
    assert.equal(current(m),review.id)
    const answer={type:'answer',id:review.id,option:review.answer}
    m=advanceHosting(m,{...answer,option:(review.answer+1)%review.options.length})
    assert.equal(current(m),review.id)
    m=advanceHosting(m,answer)
    const next=m.hosting.position
    m=advanceHosting(m,answer)
    assert.equal(m.hosting.position,next)
  }
  assert.equal(reload(m).hosting.position,hostingSteps.length)
})

test('Checking an Edge draft accepts the same Orbit URLs as a request without visiting them',()=>{
  const {world}=newMachine()
  world.sites.push({...newSite('Orbit',root,binding),bindings:[binding,secure]})
  const before=structuredClone(world)
  const check=(id,draft)=>addressChecks({world,guide:{id,http:http.slice(0,-1),https:https.slice(0,-1)}},draft)
  assert.deepEqual(check('localhost','localhost:80/'),[true])
  assert.deepEqual(check('reject','Orbit.test:8082/index.html'),[true])
  assert.deepEqual(check('https','https://orbit.test:443/'),[true])
  assert.deepEqual(check('evidence','orbit.test:443'),[true])
  assert.deepEqual(check('recovery',https+'missing.html'),[false])
  assert.deepEqual(check('http','https://orbit.test:8082'),[false])
  assert.equal(check('inspect',http),null)
  assert.deepEqual(world,before)
})

function projectAt(id){
  const m=newMachine()
  m.hosting={active:true,position:hostingSteps.findIndex(step=>step.id===id),variant:1}
  m.entries=writeFile(mkdir(m.entries,root),file,'<h1>Orbit</h1>')
  m.world.pools.push(newPool('Orbit'))
  m.world.sites.push(newSite('Orbit',root,binding))
  return m
}

test('A missing HTTP binding requires repair before later evidence can be credited',()=>{
  const m=projectAt('https')
  const step=hostingSteps[m.hosting.position]
  const site=m.world.sites.at(-1)
  site.bindings=[secure]
  m.world.certs=[binding.host]
  assert.equal(addressChecks({world:m.world,guide:hostingGuide(m,step)},https),null)
  assert.equal(current(request(m,https)),'https')
  assert.equal(hostingTask(m,step).repair,'Restore the HTTP binding')
  site.bindings.push(binding)
  assert.deepEqual(addressChecks({world:m.world,guide:hostingGuide(m,step)},https),[true])
  assert.equal(current(request(m,https)),'ssl')
  m.hosting.position=hostingSteps.findIndex(s=>s.id==='logging')
  site.settings={logFormat:'W3C',logFields:['time-taken','sc-status']}
  site.bindings=[binding,{...secure,sni:false}]
  assert.equal(current(advanceHosting(m)),'logging')
  site.bindings=[binding,secure]
  assert.equal(current(advanceHosting(m)),'compress')
})

test('The live repair and the map distinguish new, existing and pre-issued certificates',()=>{
  const m=projectAt('tls')
  const instructions=()=>hostingTask(m,hostingSteps[m.hosting.position]).lines.join(' ')
  assert.match(instructions(),/Issue lab certificate for orbit\.test/)
  m.world.certs=['orbit.test']
  assert.doesNotMatch(instructions(),/Issue lab certificate/)
  assert.match(instructions(),/Add…/)
  m.world.sites.at(-1).bindings.push({...secure,cert:'localhost'})
  assert.match(instructions(),/Edit…/)
  assert.match(instructions(),/All Unassigned/)
  m.world.sites.at(-1).bindings=[secure]
  assert.match(instructions(),/Keep the HTTPS binding/)
  assert.doesNotMatch(instructions(),/SSL certificate|Edit…/)
})

test('Conflicting file and folder names have a reachable rename path',()=>{
  const m=projectAt('folder')
  m.entries=writeFile(newMachine().entries,root,'keep this file')
  const task=()=>hostingTask(m,hostingSteps[m.hosting.position])
  assert.match(task().lines[0],/Rename/)
  assert.deepEqual(task().launch,['explorer','C:\\Sites'])
  m.entries=mkdir(mkdir(newMachine().entries,root),file)
  m.hosting.position++
  assert.match(task().lines[0],/Rename/)
  assert.deepEqual(task().launch,['explorer',root])
})
