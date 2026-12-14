import test from 'node:test'
import assert from 'node:assert/strict'
import {initialWorld,request,validateBinding,blankBinding,certs,config} from '../src/manager/engine.js'
import {tasks,taskProgress} from '../src/manager/tasks.js'
import screenshots from '../src/course/screenshots.js'
import {modules} from '../src/model.js'
import {existsSync} from 'node:fs'

test('Each module has screenshots, a runnable task and a linked lesson',()=>{
  assert.equal(new Set(screenshots.map(s=>s.id)).size,screenshots.length)
  assert.equal(screenshots.length,33)
  for(const shot of screenshots){
    assert.ok(existsSync('public/'+shot.file))
    assert.equal(new URL(shot.source).hostname,'learn.microsoft.com')
    assert.ok(shot.caption.length>30)
  }
  assert.equal(tasks.length,modules.length)
  tasks.forEach((t,i)=>{
    assert.ok(modules[i].lessons[t.lesson-1])
    assert.ok(screenshots.some(s=>s.modules.includes(i+1)))
    assert.equal(taskProgress(t,initialWorld(i+1)),0)
  })
})
test('A missing MIME type and a denied extension share HTTP 404 but log separate substatuses',()=>{
  const w=initialWorld(6),s=w.sites[1]
  s.settings.logFields=['cs-uri-stem','sc-status','sc-substatus']
  for(const [url,substatus] of [['/planet.glb',3],['/web.config',7],['/lost.html',0]]){
    const r=request(w,s,s.bindings[0],url+'?v=2')
    assert.equal(r.http,'404 Not Found')
    assert.equal(r.log.split('\n')[1],url+' 404 '+substatus)
  }
  s.settings.mime=[...w.defaults.mime,['.glb','model/gltf-binary']]
  assert.equal(request(w,s,s.bindings[0],'/planet.glb').http,'200 OK')
  assert.equal(request(initialWorld(6),initialWorld(6).sites[1],blankBinding,'/planet.glb').http,'404 Not Found')
})
test('A client cannot get a normal response from a stopped site or mismatched certificate',()=>{
  const w=initialWorld(7),s=w.sites[1],b=s.bindings[0]
  assert.equal(request(w,s,b).http,'200 OK')
  const failure=request(w,s,{...b,cert:certs[1]})
  assert.equal(failure.http,undefined)
  assert.equal(failure.log,undefined)
  w.pools[1].running=false
  assert.equal(request(w,s,b).http,'503 Service Unavailable')
  s.running=false
  assert.equal(request(w,s,b).http,undefined)
})
test('Bindings are unique by endpoint with case-insensitive names',()=>{
  const w=initialWorld(7),b=w.sites[1].bindings[0]
  assert.match(validateBinding(w,{...b,host:b.host.toUpperCase()}),/already exists/)
  assert.equal(validateBinding(w,{...b},b),'')
  assert.equal(validateBinding(w,{...b,port:'4433'}),'')
  assert.match(validateBinding(w,{...b,port:'65536'}),/port/)
  assert.match(validateBinding(w,{...b,host:''}),/host/)
})
test('A site override stays local and changing the parent affects inherited settings',()=>{
  const w=initialWorld(5),s=w.sites[1]
  w.defaults={...w.defaults,static:true}
  s.settings={static:false,documents:['home.html','index.html']}
  assert.equal(config(w,w.sites[0]).static,true)
  assert.equal(config(w,s).static,false)
  assert.equal(request(w,s,s.bindings[0]).file,'home.html')
  assert.equal(w.defaults.documents[0],'index.html')
})
