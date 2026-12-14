import {test} from 'node:test'
import assert from 'node:assert/strict'
import {
  basename, desktopPath, drive, findEntry, isFolder, listDir, maxChars, mkdir, normalizePath,
  parentPath, recycle, restore, seedEntries, sitesPath, transfer, validDisk, webroot, writeFile
} from '../src/sandbox/disk.js'

const root = sitesPath + '\\Contoso'
const path = root + '\\index.html'

test('Virtual paths use a single case-insensitive drive and preserve stored names', () => {
  const seed = seedEntries()
  assert.equal(validDisk(seed, []), true)
  assert.equal(normalizePath('c:/Sites/Contoso/..'), sitesPath)
  assert.equal(normalizePath('../../..', webroot), drive)
  assert.equal(normalizePath('index.html', root), path)
  assert.equal(normalizePath('\\Sites', webroot), sitesPath)
  assert.equal(parentPath(root), sitesPath)
  assert.equal(parentPath(sitesPath), drive)
  assert.equal(parentPath(drive), drive)
  assert.equal(basename(path), 'index.html')
  assert.equal(isFolder(findEntry(seed, desktopPath)), true)
  assert.equal(isFolder(findEntry(seed, 'c:/inetpub/WWWROOT/INDEX.HTML')), false)
  assert.equal(findEntry(seed, 'D:/Sites'), undefined)
  assert.equal(findEntry(seed, 'C:/Sites').path, sitesPath)
  assert.equal(listDir(seed, 'C:/sites').length, 0)
  for (const bad of ['C:/CON', 'C:/prn.txt','C:/LPT9.html','//server/share', 'D:/sites', 'C:/foo.', 'C:/bad|name', 'C:/a?b', 'C:/a:b', 'C:/bad ', 'C:/'+ 'x'.repeat(257)]) {
    assert.throws(() => normalizePath(bad), bad)
  }
})

test('Writes never mutate snapshots or duplicate files with case variations', () => {
  const seed = seedEntries()
  const dirs = mkdir(seed, root)
  const created = writeFile(dirs, path, '')
  const updated = writeFile(created, path.toUpperCase(), 'Hi')
  assert.equal(findEntry(seed, root), undefined)
  assert.equal(findEntry(created, path).text, '')
  assert.equal(findEntry(updated, path).text, 'Hi')
  assert.equal(findEntry(updated, path).path, path)
  assert.equal(listDir(updated, root).length, 1)
  assert.throws(() => mkdir(updated, path))
  assert.throws(() => mkdir(updated, root.toUpperCase()))
  assert.throws(() => writeFile(updated, root, ''))
  assert.throws(() => writeFile(seed, path, ''))
  assert.throws(() => writeFile(created, path, 'x'.repeat(maxChars + 1)))
  assert.equal(validDisk(updated, []), true)
})

test('Nested copy, move and case-only rename preserve descendants and reject cycles', () => {
  const entries = writeFile(mkdir(seedEntries(), root), path, 'content')
  const dest = root + '-copy'
  const copied = transfer(entries, root, dest, true)
  assert.equal(findEntry(copied, path).text, 'content')
  assert.equal(findEntry(copied, dest + '/index.html').text, 'content')
  const renamed = transfer(copied, dest, sitesPath + '\\CONTOSO-copy')
  assert.equal(findEntry(renamed, dest + '/index.html').path, sitesPath + '\\CONTOSO-copy\\index.html')
  const moved = transfer(renamed, root, desktopPath + '/new')
  assert.equal(findEntry(moved, path), undefined)
  assert.equal(findEntry(moved, desktopPath + '/new/index.html').text, 'content')
  assert.throws(() => transfer(entries, root, root + '/cycle'))
  assert.throws(() => transfer(entries, sitesPath, root + '/copy', true))
  assert.throws(() => transfer(entries, root, root, true))
  assert.throws(() => transfer(entries, root, webroot))
  assert.equal(validDisk(moved, []), true)
})

test('Recycle and restore are atomic with nested trees, collisions and missing parents', () => {
  const entries = writeFile(mkdir(seedEntries(), root), path, 'Hi')
  const deleted = recycle(entries, [], root)
  assert.equal(findEntry(deleted.entries, path), undefined)
  assert.equal(validDisk(deleted.entries, deleted.trash), true)
  assert.throws(() => restore(mkdir(deleted.entries, root), deleted.trash, 0))
  assert.throws(() => recycle(entries, [], drive))
  const missing = recycle(deleted.entries, deleted.trash, sitesPath)
  assert.throws(() => restore(missing.entries, missing.trash, 1))
  const parent = restore(missing.entries, missing.trash, 0)
  const restored = restore(parent.entries, parent.trash, 0)
  assert.equal(findEntry(restored.entries, path).text, 'Hi')
  assert.equal(validDisk(restored.entries, restored.trash), true)
})

test('Persisted drive rejects corrupt, incomplete, inconsistent or oversize trees', () => {
  const entries = seedEntries()
  assert.equal(validDisk([{path: drive}], []), true)
  for (const invalid of [null, [], [null], [{path: drive,text:''}], [...entries, {path}], [...entries,{path:'c:/Sites'}], [...entries,{path:'C:\\SITES'}], [...entries,{path:root, text:42}], [...entries,{path:root, text:'x'.repeat(maxChars+1)}]]) {
    assert.equal(validDisk(invalid, []), false)
  }
  assert.equal(validDisk(entries, [{path:root, entries:[{path}]}]), false)
  assert.equal(validDisk(entries, [{path:drive, entries}]), false)
  assert.equal(validDisk(entries, Array.from({length:299}, () => ({path,entries:[{path,text:''}]}))), false)
})
