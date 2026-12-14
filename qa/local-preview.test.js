import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { localPreview } from '../scripts/local-preview.mjs'
import { initialWorld } from '../src/manager/engine.js'

const host = '127.0.0.1'
const token = 'test-course-0000001'
async function listen(server) {
  server.listen(0, host)
  await once(server, 'listening')
  return server.address().port
}
async function setup(t) {
  const server = createServer()
  t.after(() => {
    server.close()
    server.closeAllConnections()
  })
  localPreview().configureServer({
    httpServer: server,
    middlewares: { use: handler => server.on('request', (req, res) => handler(req, res, () => res.end('next'))) }
  })
  const origin = 'http://' + host + ':' + await listen(server)
  const temp = createServer()
  const port = await listen(temp)
  temp.close()
  await once(temp, 'close')
  const world = initialWorld(1)
  world.sites[1].bindings[0].port = String(port)
  async function control(action, data = {}, headers = {}) {
    const response = await fetch(origin + '/__iis-preview', {
      method: 'POST', headers: { 'content-type': 'application/json', origin, ...headers },
      body: JSON.stringify({ token, port, action, ...data })
    })
    return { status: response.status, ...await response.json() }
  }
  return { control, world, port, origin }
}

test('Local preview requires explicit same-origin sync, a local high port and a separate lease per tab', async t => {
  const { control, world, port, origin } = await setup(t)
  assert.equal((await fetch(origin + '/')).status, 200)
  assert.equal((await control('poll')).status, 404)
  assert.equal((await control('sync', { world }, { origin: 'https://unrelated.test' })).status, 403)
  assert.equal((await control('sync', { world }, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await control('sync', { world, port: 80 })).status, 400)
  assert.equal((await control('sync', { world: initialWorld(2) })).status, 400)
  assert.equal((await control('sync', { world, token: 'x' })).status, 400)
  const started = await control('sync', { world })
  assert.equal(started.url, 'http://' + host + ':' + port + '/')
  assert.equal(started.seq, 0)
  assert.equal((await control('sync', { world, token: token + 'other' })).status, 409)
  assert.equal((await control('stop', { token: token + 'other' })).status, 409)
  assert.equal((await control('stop')).active, false)
  assert.equal((await control('poll')).status, 404)
  await assert.rejects(fetch(started.url))
})

test('Real loopback navigation honors applied IIS settings and reports ordered traffic', async t => {
  const { control, world } = await setup(t)
  const site = world.sites[1]
  site.settings.headers = [['X-Custom', 'no']]
  site.settings.static = true
  site.name = '<site>'
  const { url } = await control('sync', { world })
  let response = await fetch(url)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('x-custom'), null)
  assert.equal(response.headers.get('content-encoding'), 'gzip')
  const body = await response.text()
  assert.match(body, /Explore new worlds\./)
  assert.ok(body.includes('&lt;site&gt;') && !body.includes('<site>'))
  assert.match(await (await fetch(url + 'home.html')).text(), /Meet Selene/)
  assert.equal((await fetch(url + 'lost.html')).status, 404)
  assert.equal((await fetch(url + 'planet.glb')).status, 404)
  assert.equal((await fetch(url + 'web.config')).status, 404)
  assert.equal((await fetch(url + 'favicon.ico')).status, 204)
  assert.equal((await fetch(url, { method: 'POST' })).status, 405)
  assert.equal((await fetch(url, { method: 'HEAD' })).status, 200)
  const poll = await control('poll', { since: 3 })
  assert.equal(poll.seq, 5)
  assert.deepEqual(poll.events.map(({seq,url})=>({seq,url})), [{ seq: 4, url: url + 'planet.glb' }, { seq: 5, url: url + 'web.config' }])
  assert.equal(poll.events[0].run.result.status,'404.3 MIME restriction')
  assert.equal(poll.events[1].run.result.status,'404.7 File extension denied')
  site.settings.documents = ['home.html', 'index.html']
  await control('sync', { world })
  assert.match(await (await fetch(url)).text(), /Meet Selene/)
  world.pools[1].running = false
  await control('sync', { world })
  assert.equal((await fetch(url)).status, 503)
  world.pools[1].running = true
  site.running = false
  await control('sync', { world })
  assert.equal((await fetch(url)).status, 503)
  await control('stop')
})

test('A busy preview port fails cleanly without changing the existing listener', async t => {
  const { control, world, port } = await setup(t)
  const other = createServer((req, res) => res.end('occupied'))
  other.listen(port, host)
  await once(other, 'listening')
  t.after(() => other.close())
  assert.equal((await control('sync', { world })).status, 409)
  assert.equal(await (await fetch('http://' + host + ':' + port + '/')).text(), 'occupied')
  assert.equal((await control('poll')).status, 404)
})
