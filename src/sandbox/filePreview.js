import {address as bindingAddress} from '../manager/engine.js'
import {findEntry, isFolder} from './disk.js'

// These addresses are display and history keys only. Resolve them against
// WEB01's virtual disk without giving the host browser a URL to load.
export function fileURL(path) {
  return 'file:///C:/' + path.slice(3).split('\\').map(encodeURIComponent).join('/')
}

export function readFileURL(entries, input) {
  try {
    const url = new URL(input)
    if (url.protocol !== 'file:' || url.host || !/^\/c:\//i.test(url.pathname) ||
        /%2f|%5c/i.test(url.pathname) || url.pathname.endsWith('/')) return
    const entry = findEntry(entries, decodeURIComponent(url.pathname.slice(1)))
    if (entry && !isFolder(entry)) return entry
  } catch { /* An invalid escape or URL is an unavailable virtual file. */ }
}

// An IIS binding maps a URL to the same virtual file. Nested sites take
// priority over their parent directory when a learner previews from Notepad.
export function publishedURL(api, item) {
  if (!api.installed || !item) return
  const sites = api.world.sites.filter(site => {
    if (!site.bindings.length) return false
    const root = site.root.toLowerCase()
    const path = item.path.toLowerCase()
    return path === root || path.startsWith(root.endsWith('\\') ? root : root + '\\')
  })
  const site = sites.sort((a,b) => b.root.length - a.root.length)[0]
  if (!site) return
  const relative = item.path.slice(site.root.length).split('\\').filter(Boolean)
  return bindingAddress(site.bindings[0]) + '/' + relative.map(encodeURIComponent).join('/') +
    (isFolder(item) && relative.length ? '/' : '')
}
