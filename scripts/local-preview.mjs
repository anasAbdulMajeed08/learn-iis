import { createServer } from 'node:http'
import { gzipSync } from 'node:zlib'
import { resolveRequest } from '../src/manager/resolve.js'
import { renderPage } from './preview-page.mjs'

const loopback = '127.0.0.1'
const maxBytes = 256 * 1024
const idleTime = 15 * 60 * 1000
const safeHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
}

function reply(res, status, body) {
  res.writeHead(status, { ...safeHeaders, 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}
function error(res, status, message) {
  reply(res, status, { ok: false, error: message })
}

// Control requests must originate in the local course and target that same origin.
function localControl(req) {
  const { remoteAddress, localPort } = req.socket
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remoteAddress)) return false
  const host = req.headers.host
  return [loopback, 'localhost'].some(name => host === name + ':' + localPort)
    && req.headers.origin === 'http://' + host
}
async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) return null
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}
function localAddress(world, port) {
  if (!Array.isArray(world?.sites) || !Array.isArray(world.pools) || !world.defaults) return null
  const match = world.sites.flatMap(s => s?.bindings || []).find(b =>
    b?.type === 'http' && +b.port === port && ['*', loopback].includes(b.ip)
    && ['', loopback, 'localhost'].includes(b.host))
  return match && 'http://' + (match.host || loopback) + ':' + port + '/'
}

function touch(lease) {
  clearTimeout(lease.timer)
  lease.timer = setTimeout(lease.close, idleTime)
  lease.timer.unref()
}

// This port only serves fixed demo pages. No arbitrary headers, files, or upstream connections.
function serve(lease, req, res) {
  const host = req.headers.host
  if (![loopback, 'localhost'].some(name => host === name + ':' + lease.port))
    return error(res, 403, 'Use the local preview address.')
  if (!['GET', 'HEAD'].includes(req.method))
    return error(res, 405, 'This simulation only serves pages.')
  if (!req.url.startsWith('/') || req.url.startsWith('//') || req.url.includes('\\') || req.url.length > 2048)
    return error(res, 400, 'Use a local request path.')
  if (req.url === '/favicon.ico') return res.writeHead(204, safeHeaders).end()
  const url = 'http://' + host + req.url
  const gzip = (req.headers['accept-encoding'] || '').split(',').some(value => value.trim() === 'gzip')
  try {
    const at = Date.now()
    const { result, patch, steps, events, binding, pool, site } = resolveRequest(lease.world, url, { now: at, gzip })
    const status = Number(result.http?.slice(0, 3)) || 503
    const { type, body } = renderPage(result)
    const headers = { ...safeHeaders, 'Content-Type': type + '; charset=utf-8', Vary: 'Accept-Encoding' }
    const encoded = gzip && result.headers.includes('Content-Encoding: gzip')
    if (encoded) headers['Content-Encoding'] = 'gzip'
    const bytes = encoded ? gzipSync(body) : Buffer.from(body)
    headers['Content-Length'] = bytes.length
    if (req.method === 'GET') {
      lease.world = { ...lease.world, ...patch }
      // Preserve the route that actually served this visit, even if Manager
      // changes the configuration between this response and the next poll.
      lease.events.push({ seq: ++lease.seq, url, at, run: {
        result, steps, events, binding, pool, site, startedPid: patch.pid
      } })
      if (lease.events.length > 32) lease.events.shift()
      touch(lease)
    }
    res.writeHead(status, headers)
    res.end(req.method === 'HEAD' ? undefined : bytes)
  } catch {
    error(res, 400, 'This training configuration could not be rendered. Sync again in Browser.')
  }
}

function mount(vite) {
  const leases = new Map()
  vite.httpServer?.once('close', () => {
    for (const lease of leases.values()) lease.close()
  })
  async function control(req, res) {
    if (!localControl(req)) return error(res, 403, 'Use the local course to control previews.')
    if (req.method !== 'POST') return error(res, 405, 'POST required.')
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
      return error(res, 415, 'JSON required.')
    if (+req.headers['content-length'] > maxBytes) return error(res, 413, 'Training configuration too large.')
    const data = await readBody(req)
    if (!data || typeof data !== 'object') return error(res, 400, 'Invalid preview request.')
    const { token, world, action, since = 0 } = data
    const port = Number(data.port)
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(token)
      || !['sync', 'poll', 'stop'].includes(action) || !Number.isSafeInteger(since) || since < 0)
      return error(res, 400, 'Invalid preview request.')
    if (!/^\d{4,5}$/.test(String(data.port)) || port < 1024 || port > 65535)
      return error(res, 400, 'Use a local HTTP binding on port 1024 through 65535.')
    let lease = leases.get(port)
    if (lease && lease.token !== token) return error(res, 409, 'This port is in use by another preview.')
    if (action === 'stop') {
      lease?.close()
      return reply(res, 200, { ok: true, active: false, port, url: '', seq: 0, events: [] })
    }
    if (action === 'sync') {
      const url = localAddress(world, port)
      if (!url) {
        lease?.close()
        return error(res, 400, 'Add an HTTP binding on this port with a blank host, localhost or 127.0.0.1.')
      }
      if (!lease) {
        const http = createServer((req, res) => serve(lease, req, res))
        lease = { port, url, token, world, events: [], seq: 0, close() {
          if(leases.get(port)!==lease)return
          clearTimeout(lease.timer)
          leases.delete(port)
          http.close()
          http.closeAllConnections()
        }}
        leases.set(port, lease)
        try {
          await new Promise((resolve, reject) => {
            http.once('error', reject)
            http.listen({ host: loopback, port, exclusive: true }, ()=>{
              http.off('error',reject)
              resolve()
            })
          })
        } catch {
          lease.close()
          return error(res, 409, 'Port ' + port + ' is unavailable. Choose a different binding in IIS Manager.')
        }
      }
      if(leases.get(port)!==lease)return error(res, 409, 'Preview stopped while starting.')
      lease.world = world
      lease.url = url
      touch(lease)
    }
    if (!lease) return error(res, 404, 'Preview stopped or expired. Start the preview again.')
    reply(res, 200, {
      ok: true, active: true, port, url: lease.url, seq: lease.seq,
      events: lease.events.filter(event => event.seq > since)
    })
  }
  vite.middlewares.use((req, res, next) => {
    if (req.url !== '/__iis-preview') return next()
    control(req, res).catch(() => error(res, 400, 'Invalid local preview configuration.'))
  })
}

export function localPreview() {
  return { name: 'iis-local-preview', configureServer: mount, configurePreviewServer: mount }
}
