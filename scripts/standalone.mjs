import {build} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import screenshots from '../src/course/screenshots.js'

// Web routes load on demand. A second in-memory build embeds all routes so
// the standalone file has no fetches or file:// module dependencies.
const {output}=await build({logLevel:'error',build:{write:false,cssCodeSplit:false,rolldownOptions:{output:{codeSplitting:false}}}})
const read=name=>{
  const asset=output.find(item=>item.fileName===name)
  assert(asset,'Missing inline asset '+name)
  return asset.code??asset.source
}
const imageTypes={svg:'svg+xml',jpg:'jpeg',png:'png',webp:'webp'}
const data=name=>'data:image/'+imageTypes[name.split('.').at(-1)]+';base64,'+readFileSync('dist/'+name).toString('base64')
let html=read('index.html')
const [styleLink,stylePath]=html.match(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)">/)
const [scriptTag,scriptPath]=html.match(/<script [^>]*src="\.\/([^"]+)"><\/script>/)
const css=read(stylePath)
let js=read(scriptPath)
for(const image of ['stack.svg','art/server.webp','art/desktop.webp','art/profile.webp','art/sheet-1.webp','art/sheet-2.webp','art/sheet-3.webp',...screenshots.map(s=>s.file.slice(2))]){
  assert(js.includes('./'+image),'Missing '+image)
  js=js.replaceAll('./'+image,data(image))
}
assert(!css.includes('url(./assets/'),'Fonts must be embedded')
const notices=['@fontsource-variable/plus-jakarta-sans','@fontsource/ibm-plex-mono','lucide-react','react','react-dom','scheduler']
  .map(name=>name+'\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8')).join('\n\n')
writeFileSync('dist/THIRD-PARTY.txt',notices)
html=html.replace('./stack.svg',data('stack.svg'))
  .replace(styleLink,()=>'<style>'+css+'</style>')
  .replace(scriptTag,()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('</body>',()=>'<template id="third-party-notices">'+notices.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>\n  </body>')
writeFileSync('IIS Mastery.html',html)
console.log('Standalone course written to IIS Mastery.html')
