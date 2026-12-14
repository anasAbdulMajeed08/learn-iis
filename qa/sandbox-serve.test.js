import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initialWorld, blankBinding, newSite, newPool} from '../src/manager/engine.js'
import {seedEntries, mkdir, writeFile, recycle} from '../src/sandbox/disk.js'
import {visit} from '../src/sandbox/serve.js'

function machine() {
  const world = initialWorld(2)
  const root = 'C:\\Sites\\Library'
  const binding = {...blankBinding, host:'library.test', port:'80'}
  world.sites.push(newSite('Library', root, binding))
  world.pools.push(newPool('Library'))
  const entries = mkdir(seedEntries(), root)
  return {world, entries, root}
}

test('Desktop IIS resolves actual nested files and directory defaults on the virtual disk', () => {
  const m = machine()
  const request = path => visit(m,'library.test'+path)
  assert.equal(visit(m,'localhost').filePath, 'C:\\inetpub\\wwwroot\\index.html')
  assert.equal(request('/').result.status, '403.14 Forbidden')
  m.entries = mkdir(m.entries, m.root+'\\Recipes')
  m.entries = writeFile(m.entries, m.root+'\\Recipes\\INDEX.HTML', '<h1>Saffron</h1>')
  m.entries = writeFile(m.entries, m.root+'\\Recipes\\Home Page.html', 'Welcome')
  const run = request('/recipes/')
  assert.equal(run.body, '<h1>Saffron</h1>')
  assert.equal(run.filePath, m.root+'\\Recipes\\INDEX.HTML')
  assert.equal(run.result.site, 'Library')
  assert.ok(run.pool.pid)
  assert.equal(m.world.pools[1].pid, null, 'visit does not mutate the input machine')
  assert.equal(request('/recipes/index.html?preview=1').body, run.body)
  assert.equal(request('/recipes/home%20page.html').body, 'Welcome')
  assert.equal(request('/recipes/index.html/').result.status, '404 Not Found')
  m.world.sites[1].settings.documents = ['home page.html']
  assert.equal(request('/recipes/').body, 'Welcome')
  m.entries = recycle(m.entries, [], m.root).entries
  assert.equal(request('/recipes/').result.status, '404 Not Found')
})

test('Desktop requests reflect auth, headers, log settings, MIME, filtering and TLS', () => {
  const m = machine()
  m.entries = writeFile(m.entries, m.root+'\\page.foo', 'Found')
  const request = options => visit(m,'library.test/page.foo', options)
  const settings = m.world.sites[1].settings
  assert.equal(request().result.status,'404.3 MIME restriction')
  settings.mime = [['.foo','text/plain']]
  settings.headers = [['X-Powered-By','Test']]
  settings.static = true
  settings['Anonymous Authentication'] = false
  settings['Windows Authentication'] = true
  assert.equal(request().result.status, '401 Unauthorized')
  const identity = {identity:true}
  assert.deepEqual(request(identity).result.headers, ['Content-Type: text/plain','X-Powered-By: Test','Content-Encoding: gzip'])
  assert.equal(request({...identity,gzip:false}).result.headers.length,2)
  settings.denied = ['.foo']
  assert.equal(request(identity).result.status,'404.7 File extension denied')
  settings.denied = []
  settings.ssl = true
  assert.equal(request(identity).result.status,'403.4 SSL required')
  m.world.sites[1].bindings.push({...blankBinding,type:'https',host:'library.test',port:'443',cert:'library.test',sni:true})
  const tls = visit(m,'https://library.test/page.foo',identity)
  assert.equal(tls.body,'Found')
  assert.match(tls.result.log,/GET \/page.foo 200/)
})

test('Desktop request history stays bounded and omits bodies, including after errors', () => {
  const m = machine()
  m.entries = writeFile(m.entries,m.root+'\\index.html','ONLY_ON_DISK')
  for (let i=0; i<75; i++) m.world = visit(m,'library.test/?n='+i).world
  assert.equal(m.world.visits.length,40)
  assert.equal(m.world.visits[0].path,'/?n=35')
  assert.equal(m.world.last.status,'200 OK')
  assert.ok(!JSON.stringify(m.world).includes('ONLY_ON_DISK'))
  assert.equal(visit(m,'example.invalid').result.status,'DNS failed')
  assert.equal(visit({...m,installed:false},'localhost').result.status,'Connection refused')
  assert.equal(visit({...m,running:false},'library.test').result.status,'Connection refused')
  m.world.pools[1].running=false
  assert.equal(visit(m,'library.test').result.status,'503 Service Unavailable')
  m.world.sites[1].running=false
  assert.equal(visit(m,'library.test').result.site,'Default Web Site')
})
