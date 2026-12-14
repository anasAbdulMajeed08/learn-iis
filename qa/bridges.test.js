import test from 'node:test'
import assert from 'node:assert/strict'
import {modules} from '../src/model.js'
import {bridges} from '../src/guide/bridges.js'

const lessons=modules.flatMap(module=>module.lessons)

test('Every IIS lesson has a distinct Ubuntu comparison and a complete, self-contained prediction',()=>{
  assert.deepEqual(bridges.map(b=>b.path),lessons.map(l=>l.path))
  for(const field of ['ubuntu','windows','tryIt','observe','trap']){
    const entries=bridges.map(b=>b[field])
    assert.equal(new Set(entries).size,lessons.length,field+' duplicates')
    for(const b of bridges){
      assert.equal(typeof b[field],'string')
      assert.ok(b[field].trim().length>0,b.path+' '+field)
      assert.doesNotMatch(b[field],/[\x00-\x1f]/,b.path+' '+field+' contains a control character')
    }
  }
})

// A curriculum edit can invalidate a prediction even if the route still exists.
// Check the identifier, condition or value that each prediction relies on.
test('Predictions still refer to evidence in the corresponding worked example',()=>{
  const anchors=[
    ['/weather.html','WAS,W3SVC','missing-beacon.txt','inetmgr'],
    ['-WhatIf','InstallState','Default Web Site','Beacon is online'],
    ['list vdir','8090:beacon.test','--resolve beacon.test:8090:127.0.0.1','show sslcert'],
    ['list wp','icacls','29:00:00','StartTime'],
    ['search config','welcome.htm','windowsAuthentication','list backups'],
    ['system.webServer/modules','system.webServer/handlers','.labtxt','inprocess'],
    ['Negotiate','security/authorization','icacls','6291456'],
    ['HasPrivateKey','Get-WebBinding','max-age=300','-ExpiringInDays 30'],
    ['appendQueryString="false"','value="/guide"','/catalog/items/7','/catalog/login'],
    ['1680','guide.xyz 404 3','EXECUTE_REQUEST_HANDLER','12:00:36.200'],
    ['view=requestq','currency=SAR','72000','180 requests/s'],
    ['list wps','Compare-Object','Catalog.SetParameters.xml','list backups']
  ].flat()
  assert.equal(anchors.length,lessons.length)
  lessons.forEach((lesson,index)=>assert.ok(lesson.example.code.includes(anchors[index]),lesson.path+' prediction needs review'))
})
