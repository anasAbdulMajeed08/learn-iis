// A flat, case-insensitive C: drive. All mutations return immutable snapshots
// shared by the sandbox apps. Nothing here accesses the host filesystem.
export const drive = 'C:\\'
export const sitesPath = drive + 'Sites'
export const webroot = drive + 'inetpub\\wwwroot'
export const desktopPath = drive + 'Users\\Admin\\Desktop'
export const maxChars = 128 * 1024
const maxItems = 300
const maxTotal = 512 * 1024
const separator = '\\'
const lower = path => path.toLowerCase()
const withSlash = path => path.endsWith(separator) ? path : path + separator
const within = (path, base) => lower(path) === lower(base) || lower(path).startsWith(lower(withSlash(base)))
const requireValue = (condition, message) => { if (!condition) throw new Error(message) }
export const isFolder = entry => !!entry && entry.text === undefined
export const basename = path => path === drive ? drive : path.slice(path.lastIndexOf(separator) + 1)
export const parentPath = path => path.slice(0, Math.max(3, path.lastIndexOf(separator)))

export function checkName(name) {
  requireValue(typeof name === 'string' && name.trim(), 'Enter a name.')
  requireValue(!/[\ud800-\udfff]/u.test(name), 'Choose a valid Unicode name.')
  requireValue(!/[<>:"/\\|?*\x00-\x1f]/.test(name), 'A name cannot contain < > : " / \\ | ? * or control characters.')
  requireValue(!/[. ]$/.test(name), 'Names cannot end in a space or period.')
  requireValue(!/^(con|prn|aux|nul|com[1-9]|lpt[1-9]) *(\.|$)/i.test(name), 'Windows reserves that name. Try another.')
  requireValue(name.length <= 255, 'Choose a shorter name.')
  return name
}

export function normalizePath(input, cwd = drive) {
  requireValue(typeof input === 'string' && input.length && input.length <= 1024, 'Enter a valid C: path.')
  const path = input.replaceAll('/', separator)
  requireValue(!path.startsWith('\\\\') && (!path.includes(':') || /^c:(\\|$)/i.test(path)), 'Only the simulated C: drive is available.')
  const parts = /^c:|^\\/i.test(path) || cwd === drive ? [] : cwd.slice(3).split(separator)
  for (const name of path.replace(/^c:/i, '').split(separator)) {
    if (!name || name === '.') continue
    if (name === '..') parts.pop()
    else parts.push(checkName(name))
  }
  const result = drive + parts.join(separator)
  requireValue(result.length <= 259, 'Use a path shorter than 260 characters.')
  return result
}

export function findEntry(entries, path) {
  let key
  try { key = lower(normalizePath(path)) } catch { return undefined }
  return entries.find(entry => lower(entry.path) === key)
}

function existing(entries, path) {
  const entry = findEntry(entries, path)
  requireValue(entry, 'The file or folder could not be found.')
  return entry
}

function folder(entries, path) {
  const entry = findEntry(entries, path)
  requireValue(isFolder(entry), 'This folder does not exist. Create it in File Explorer first.')
  return entry.path
}

export function listDir(entries, path) {
  const base = folder(entries, path)
  return entries.filter(entry => entry.path !== drive && parentPath(entry.path) === base)
}

function checkSpace(entries) {
  requireValue(entries.length <= maxItems, 'The virtual drive holds up to ' + maxItems + ' items. Remove some items or empty the Recycle Bin.')
  const chars = entries.reduce((n, entry) => n + (entry.text?.length || 0), 0)
  requireValue(chars <= maxTotal, 'The virtual drive is full. Remove some files and empty the Recycle Bin.')
  return entries
}

export function validDisk(entries, trash) {
  try {
    if (!Array.isArray(entries) || !Array.isArray(trash) || trash.length > maxItems) return false
    if (!entries.length || entries.length > maxItems || !isFolder(findEntry(entries, drive))) return false
    let count = entries.length
    function validTree(items, root) {
      const paths = new Map()
      for (const entry of items) {
        if (!entry || !within(entry.path, root) || normalizePath(entry.path) !== entry.path || paths.has(lower(entry.path))) return false
        if (Object.keys(entry).some(key => key !== 'text' && key !== 'path')) return false
        if (!isFolder(entry) && (typeof entry.text !== 'string' || entry.text.length > maxChars)) return false
        paths.set(lower(entry.path), entry)
      }
      return paths.get(lower(root))?.path === root && items.every(entry => {
        if (entry.path === root) return true
        const dir = paths.get(lower(parentPath(entry.path)))
        return isFolder(dir) && dir.path === parentPath(entry.path)
      })
    }
    if (!validTree(entries, drive)) return false
    for (const item of trash) {
      if (!item || !Array.isArray(item.entries) || item.path === drive || Object.keys(item).length !== 2) return false
      count += item.entries.length
      if (count > maxItems || !validTree(item.entries, item.path)) return false
    }
    checkSpace([...entries, ...trash.flatMap(item => item.entries)])
    return true
  } catch { return false }
}

function destination(entries, input) {
  const path = normalizePath(input)
  requireValue(path !== drive, 'Choose a name inside the drive.')
  return withSlash(folder(entries, parentPath(path))) + basename(path)
}

export function mkdir(entries, path) {
  const next = destination(entries, path)
  requireValue(!findEntry(entries, next), 'That name is already in use.')
  return checkSpace([...entries, {path: next}])
}

export function writeFile(entries, path, text) {
  requireValue(typeof text === 'string' && text.length <= maxChars, 'Files can contain up to 131,072 characters in this simulation.')
  const next = destination(entries, path)
  const file = findEntry(entries, next)
  requireValue(!isFolder(file), 'A folder already has this name.')
  return checkSpace(file ? entries.map(entry => entry === file ? {...file, text} : entry) : [...entries, {path: next, text}])
}

export function transfer(entries, source, target, copy = false) {
  const item = existing(entries, source)
  requireValue(item.path !== drive, 'The drive cannot be copied or moved.')
  const dest = destination(entries, target)
  const clash = findEntry(entries, dest)
  requireValue(!clash || (!copy && clash === item), 'That name is already in use.')
  requireValue(!within(parentPath(dest), item.path), 'A folder cannot be placed inside itself.')
  const inside = entry => within(entry.path, item.path)
  const batch = entries.filter(inside).map(entry => ({...entry, path: normalizePath(dest + entry.path.slice(item.path.length))}))
  return checkSpace([...(copy ? entries : entries.filter(entry => !inside(entry))), ...batch])
}

export function recycle(entries, trash, path) {
  const item = existing(entries, path)
  requireValue(item.path !== drive, 'The drive cannot be deleted.')
  const removed = entries.filter(entry => within(entry.path, item.path))
  return {
    entries: entries.filter(entry => !within(entry.path, item.path)),
    trash: [{path: item.path, entries: removed}, ...trash]
  }
}

export function restore(entries, trash, index) {
  const item = trash[index]
  requireValue(item, 'This item is no longer in the Recycle Bin.')
  requireValue(!findEntry(entries, item.path), 'Restore failed. Move or rename the existing item first.')
  const dest = destination(entries, item.path)
  const restored = item.entries.map(entry => ({...entry, path: dest + entry.path.slice(item.path.length)}))
  return {entries: checkSpace([...entries, ...restored]), trash: trash.filter(entry => entry !== item)}
}

export const starterPage = `<!doctype html>
<html lang="en">
<title>My first website</title>
<body>
  <main style="background:#07264b; color:white; padding:36px; border-radius:12px">
    <p style="color:#6fffe2; letter-spacing:2px">MY WEBSITE</p>
    <h1>Hello from IIS!</h1>
    <p>This page lives on my virtual C: drive.</p>
  </main>
</body>
</html>`

const welcomePage = `<!doctype html>
<html lang="en">
<title>IIS · Windows Server</title>
<body>
  <main style="background:linear-gradient(120deg, #083481, #007fc9); color:white; padding:38px">
    <p style="font-size:15px; letter-spacing:2px; color:#b4efff">WINDOWS SERVER</p>
    <h1 style="font-size:56px; margin:12px 0">IIS</h1>
    <h2>Welcome to Internet Information Services</h2>
    <p>The Default Web Site is running on this machine.</p>
    <hr>
    <p>Try changing this page in Notepad. Save it, then refresh the browser.</p>
    <code>C:\\inetpub\\wwwroot\\index.html</code>
  </main>
</body>
</html>`

export function seedEntries() {
  return [
    {path: drive},
    {path: sitesPath},
    {path: drive + 'inetpub'},
    {path: webroot},
    {path: webroot + '\\index.html', text: welcomePage},
    {path: drive + 'Users'},
    {path: drive + 'Users\\Admin'},
    {path: desktopPath},
    {path: drive + 'Users\\Admin\\Documents'},
    {path: drive + 'Users\\Admin\\Documents\\Starter.html', text: starterPage},
  ]
}
