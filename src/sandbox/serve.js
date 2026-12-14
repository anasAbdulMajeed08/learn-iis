import { resolveRequest } from '../manager/resolve.js'
import { findEntry, isFolder } from './disk.js'

const withSlash = path => path.endsWith('\\') ? path : path + '\\'
const join = (root, relative) => withSlash(root) + relative.replaceAll('/', '\\')

// An existing directory without a default document returns null. A missing
// file or folder returns undefined. Keep requests inside the selected root.
function lookup(entries, site, relative, documents) {
  if (relative.includes('\\') || relative.split('/').some(part => part === '..' || part === '.')) return
  const item = findEntry(entries, join(site.root, relative))
  if (!item) return
  const name = entry => entry.path.slice(withSlash(site.root).length).replaceAll('\\', '/')
  if (!isFolder(item)) return relative.endsWith('/') ? undefined : name(item)
  for (const file of documents) {
    if (!file || /[\\/]/.test(file)) continue
    const entry = findEntry(entries, join(item.path, file))
    if (entry && !isFolder(entry)) return name(entry)
  }
  return null
}

export function visit({world, entries, installed = true, running = true}, input, options = {}) {
  const now = Date.now()
  const url = String(input ?? '').trim()
  const online = installed && running
  const snapshot = online ? world : {...world, sites: world.sites.map(site => ({...site, running:false}))}
  const findFile = (site, relative, documents) => lookup(entries, site, relative, documents)
  const run = resolveRequest(snapshot, url.length <= 2048 ? url : '', {...options, now, findFile})
  const { result, steps, site, pool, binding, patch } = run
  if (!online && result.status === 'Site stopped') {
    result.status = 'Connection refused'
    result.message = installed ? 'The World Wide Web Publishing Service is stopped.' : 'The Web Server (IIS) role is not installed.'
    result.hint = installed ? 'Start the web service in Services, then refresh.' : 'Install the Web Server (IIS) role in Server Manager, then refresh.'
    steps.at(-1).title = result.status
    steps.at(-1).detail = result.message
  }
  if (result.status === 'Invalid address') result.hint = url.length > 2048 ?
    'Use an address of 2,048 characters or fewer.' : 'Enter a local address such as http://localhost/ or choose a binding on the home page.'
  if (result.status.startsWith('404 ')) result.hint = 'Check the physical path in IIS Manager. Open the folder in File Explorer to compare the requested name with the files on disk.'
  if (result.status.startsWith('403.14 ')) result.hint = 'Save index.html in the requested folder or add an existing file name to Default Document in IIS Manager.'
  const filePath = result.file && join(site.root, result.file)
  const body = filePath ? findEntry(entries, filePath)?.text : undefined
  // Keep a bounded journal of metadata. Saved page contents live only on disk.
  const record = {...result, at:new Date(now).toISOString()}
  const visits = [...world.visits.slice(-39), record]
  return {world:{...world, ...patch, last:record, visits}, result, steps, site, pool, binding, filePath, body}
}
