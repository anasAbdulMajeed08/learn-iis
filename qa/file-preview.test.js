import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fileURL, publishedURL, readFileURL} from '../src/sandbox/filePreview.js'
import {seedEntries, webroot, writeFile} from '../src/sandbox/disk.js'
import {newMachine} from '../src/sandbox/machine.js'

test('Virtual file addresses round-trip Windows names and resolve relative links', () => {
  const html = webroot + '\\صورة 100% #1.HTML'
  const entries = writeFile(writeFile(seedEntries(), html, ''), webroot+'\\Site.css', 'h1 {color:blue}')
  const url = fileURL(html)
  assert.match(url, /^file:\/\/\/C:\/inetpub\/wwwroot\/.*%20100%25%20%231\.HTML$/)
  assert.equal(readFileURL(entries, url+'?v=1#top').text, '')
  const relative = new URL('./site.css', url)
  assert.equal(readFileURL(entries, relative).text, 'h1 {color:blue}')
  assert.equal(readFileURL(entries, 'file:///c:/INETPUB/wwwroot/INDEX.HTML').path, webroot+'\\index.html')
})

test('Only virtual files on the local C drive are available', () => {
  const entries = seedEntries()
  for (const url of [
    'file:///C:/Sites', 'file:///C:/inetpub/wwwroot/index.html/',
    'file:///C:/missing.html', 'file:///D:/inetpub/wwwroot/index.html',
    'file://server/C:/inetpub/wwwroot/index.html', 'file:///etc/hosts',
    'file:///C:/inetpub%2fwwwroot/index.html', 'file:///C:/inetpub%5cwwwroot/index.html',
    'file:///C:/%fe', 'https://example.test/C:/inetpub/wwwroot/index.html', 'invalid'
  ]) assert.equal(readFileURL(entries, url), undefined, url)
})

test('Open via IIS maps files to the closest configured site and encodes the relative path', () => {
  const machine = newMachine()
  const index = readFileURL(machine.entries, 'file:///C:/inetpub/wwwroot/index.html')
  assert.equal(publishedURL(machine, index), 'http://localhost/index.html')
  assert.equal(publishedURL(machine, {path:webroot+'-copy\\index.html'}), undefined)
  const site = machine.world.sites[0]
  machine.world.sites.push({...site, root:webroot+'\\docs', bindings:[{...site.bindings[0],port:'8088'}]})
  const item = {path:webroot+'\\Docs\\css #1.css', text:''}
  assert.equal(publishedURL(machine, item), 'http://localhost:8088/css%20%231.css')
  machine.installed = false
  assert.equal(publishedURL(machine, item), undefined)
  assert.equal(readFileURL(machine.entries, fileURL(index.path)), index)
})
