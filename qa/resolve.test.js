import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initialWorld, blankBinding, certs, release, pattern, destination, validateBinding,
  newSite, newPool, folder
} from '../src/manager/engine.js'
import {resolveRequest} from '../src/manager/resolve.js'
import {tasks, taskProgress} from '../src/manager/tasks.js'

const origin='http://127.0.0.1:8088'
const ids=trace=>trace.steps.map(s=>s.id)
const response=(w,input,options)=>resolveRequest(w,input,options).result

test('The address bar uses the configured site, document order and Windows file names',()=>{
  const w=initialWorld(1)
  const trace=resolveRequest(w,' 127.0.0.1:8088 ')
  assert.deepEqual(ids(trace),['browser','tcp','binding','queue','worker','pipeline','handler','response'])
  assert.equal(trace.site,w.sites[1])
  assert.equal(trace.binding,w.sites[1].bindings[0])
  assert.equal(trace.pool,w.pools[1])
  assert.equal(trace.result.url,origin+'/')
  assert.equal(trace.result.file,'index.html')
  assert.equal(trace.result.authority,'127.0.0.1:8088')
  assert.equal(trace.result.duration,trace.steps.reduce((t,s)=>t+s.ms,0))
  assert.ok(trace.steps.every(s=>s.title&&s.label&&s.detail&&!s.error))
  assert.equal(response(w,'localhost').file,'iisstart.htm')
  w.sites[1].settings.documents=['MISSING.html','HOME.html','index.html']
  assert.equal(response(w,'localhost:8088').file,'home.html')
  const direct=response(w,'/INDEX.html?view=green#title',{base:origin})
  assert.equal(direct.file,'index.html')
  assert.equal(direct.path,'/INDEX.html?view=green')
  assert.ok(direct.url.endsWith('#title'))
})

test('Network and client failures stop at the responsible layer and never send HTTP',()=>{
  const w=initialWorld(1)
  for(const [input,id,status] of [
    ['','browser','Invalid address'],
    ['ftp://localhost','browser','Invalid address'],
    ['http://localhost:70000','browser','Invalid address'],
    ['https://user:private-sentinel@localhost/','browser','Invalid address'],
    ['http://unconfigured.test:8088','dns','DNS failed'],
    ['https://localhost:8088','tls','Protocol mismatch'],
    ['http://192.0.2.1','tcp','Connection refused'],
    ['http://localhost:8001','tcp','Connection refused']
  ]){
    const trace=resolveRequest(w,input)
    assert.equal(trace.result.status,status,input)
    assert.equal(trace.steps.at(-1).id,id)
    assert.equal(trace.steps.at(-1).error,true)
    assert.equal(trace.result.http,undefined)
    assert.equal(trace.result.log,undefined)
    assert.equal(trace.result.requestHeaders.length,0)
    assert.ok(trace.result.hint)
    assert.ok(!JSON.stringify(trace.result).includes('private-sentinel'))
  }
})

test('Named bindings route before the blank host fallback, independent of DNS',()=>{
  const w=initialWorld(3)
  const b={...blankBinding,host:'docs.beacon.test'}
  const site=newSite('Docs',release,b)
  w.sites.push(site)
  w.pools.push(newPool('Docs',5824))
  const named='http://DOCS.beacon.test:8088'
  const trace=resolveRequest(w,named)
  assert.equal(trace.site.name,'Docs')
  assert.equal(trace.result.host,b.host)
  assert.equal(trace.result.requestHeaders[0],'Host: docs.beacon.test:8088')
  assert.equal(trace.result.root,release)
  assert.equal(response(w,named,{dns:false}).status,'DNS failed')
  assert.equal(response(w,origin,{dns:false}).site,'Beacon')
  assert.equal(response(w,'localhost:8088',{dns:false}).site,'Beacon')
  site.running=false
  assert.equal(response(w,named).site,'Beacon')
  site.running=true
  w.sites[1].running=false
  const rejected=resolveRequest(w,origin)
  assert.equal(rejected.result.http,'400 Bad Request')
  assert.deepEqual(ids(rejected).slice(-2),['binding','response'])
  assert.equal(rejected.result.log,undefined)
})

test('TLS certificate matching runs before host routing and Windows sign-in',()=>{
  const w=initialWorld(7),site=w.sites[1],b=site.bindings[0]
  site.settings={'Anonymous Authentication':false,'Windows Authentication':true}
  for(const input of [certs[0],certs[0]+':443','https://'+certs[0]]){
    const trace=resolveRequest(w,input)
    assert.equal(trace.result.http,'401 Unauthorized')
    assert.ok(trace.result.headers.includes('WWW-Authenticate: Negotiate'))
    assert.deepEqual(ids(trace),['browser','dns','tcp','tls','binding','queue','worker','pipeline','response'])
    assert.equal(trace.steps.find(s=>s.error).id,'pipeline')
    const success=response(w,input,{identity:true})
    assert.equal(success.authenticated,true)
    assert.equal(success.status,'200 OK')
  }
  assert.equal(response(w,'http://'+certs[0]+':443').status,'Protocol mismatch')
  assert.equal(response(w,'https://127.0.0.1').status,'TLS handshake failed')
  b.cert=certs[1]
  const mismatch=resolveRequest(w,certs[0])
  assert.equal(mismatch.result.status,'TLS name mismatch')
  assert.equal(mismatch.steps.at(-1).id,'tls')
  assert.equal(mismatch.result.http,undefined)
  b.sni=false
  assert.match(validateBinding(w,{...b,host:'other.test',cert:certs[0]}),/SNI/)
})

test('A stopped site, stopped pool and idle pool have different effects',()=>{
  const w=initialWorld(4)
  const site=w.sites[1],pool=w.pools[1]
  site.running=false
  assert.equal(response(w,origin).status,'Site stopped')
  site.running=true
  pool.pid=null
  pool.running=false
  const stopped=resolveRequest(w,origin)
  assert.equal(stopped.result.http,'503 Service Unavailable')
  assert.equal(stopped.result.log,undefined)
  assert.equal(stopped.steps.find(s=>s.error).id,'queue')
  assert.ok(!ids(stopped).includes('worker'))
  assert.equal(stopped.patch.pools,undefined)
  pool.running=true
  const snapshot=structuredClone(w)
  const cold=resolveRequest(w,origin)
  assert.deepEqual(w,snapshot)
  assert.deepEqual(cold,resolveRequest(w,origin))
  assert.equal(cold.pool.pid,w.pid+4)
  assert.equal(cold.patch.pools[1].pid,cold.pool.pid)
  const warm=resolveRequest({...w,...cold.patch},origin)
  assert.equal(warm.pool.pid,cold.pool.pid)
  assert.ok(cold.result.duration>warm.result.duration)
  assert.equal(warm.patch.pid,undefined)
})

test('Diagnostics explain IIS substatuses and honor selected W3C fields with UTC times',()=>{
  const w=initialWorld(10),site=w.sites[1]
  site.settings.logFields=['time','date','cs-uri-stem','sc-status','sc-substatus','time-taken']
  const now='2026-05-10T02:30:15+03:00'
  for(const [path,substatus,phase] of [['/lost.html',0,'handler'],['/planet.glb',3,'handler'],['/web.config',7,'pipeline']]){
    const trace=resolveRequest(w,origin+path+'?mode=small',{now})
    const r=trace.result
    assert.equal(r.http,'404 Not Found')
    assert.equal(trace.steps.find(s=>s.error).id,phase)
    assert.equal(r.log.split('\n')[1],'23:30:15 2026-05-09 '+path+' 404 '+substatus+' '+r.timeTaken)
    assert.ok(r.duration>r.timeTaken)
    assert.ok(r.hint)
  }
  site.settings.logFormat='IIS'
  assert.equal(response(w,origin).log,undefined)
  site.settings.ssl=true
  assert.equal(response(w,origin).status,'403.4 SSL required')
})

test('MIME changes, URL rewrites, compression and headers alter later responses',()=>{
  const w=initialWorld(9),s=w.sites[1]
  s.settings={
    mime:[...w.defaults.mime,['.glb','model/gltf-binary']],
    rules:[{name:'Books',match:pattern,target:destination}],static:true,
    headers:[['X-Lab','West']]
  }
  const glb=response(w,origin+'/planet.glb')
  assert.ok(glb.headers.includes('Content-Type: model/gltf-binary'))
  assert.ok(!glb.headers.includes('Content-Encoding: gzip'))
  assert.ok(response(w,origin).headers.includes('Content-Encoding: gzip'))
  assert.ok(!response(w,origin,{gzip:false}).headers.includes('Content-Encoding: gzip'))
  const page=response(w,origin+'/books/42')
  assert.equal(page.path,'/books/42')
  assert.equal(page.rewrite,'detail.aspx?id=42')
  assert.equal(page.message,'Book 42')
  assert.ok(page.headers.includes('X-Lab: West'))
  assert.ok(!page.headers.includes('Content-Encoding: gzip'))
  s.settings.dynamic=true
  assert.ok(response(w,origin+'/books/42').headers.includes('Content-Encoding: gzip'))
})

test('A new custom site can serve sample content and existing Manager tasks consume request results',()=>{
  const w=initialWorld(2)
  const custom=newSite('Lab','C:\\Lab',{...blankBinding,port:'8089'})
  w.sites.push(custom)
  w.pools.push(newPool('Lab'))
  const empty=response(w,'localhost:8089')
  assert.equal(empty.status,'403.14 Forbidden')
  assert.match(empty.hint,/Add sample files/)
  custom.sample=true
  assert.equal(response(w,'localhost:8089').file,'index.html')
  const beacon=newSite('Beacon',folder,blankBinding)
  w.sites.push(beacon)
  w.pools.push(newPool('Beacon'))
  w.visits=['Sites']
  const first=resolveRequest(w,origin)
  assert.equal(taskProgress(tasks[1],{...w,...first.patch}),tasks[1].steps.length)
  beacon.root=release
  const update=resolveRequest(w,origin)
  assert.deepEqual(update.events,['v2-test'])
  assert.equal(update.patch.last.message,'Welcome to Beacon · Release 2')
})
