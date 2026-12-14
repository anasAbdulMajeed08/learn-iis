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
const licenses=['@fontsource-variable/plus-jakarta-sans','@fontsource/ibm-plex-mono','lucide-react','react','react-dom','scheduler']
  .map(name=>name+'\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8'))
// GSAP ships the notice in each plugin header instead of a separate LICENSE file.
const gsapNotice=readFileSync('node_modules/gsap/ScrollToPlugin.js','utf8').match(/^\/\*![\s\S]*?\*\//)
assert(gsapNotice,'Missing GSAP notice')
const notices=[...licenses,'GSAP, CSSPlugin, Observer and ScrollToPlugin\n'+gsapNotice[0]].join('\n\n')
writeFileSync('dist/THIRD-PARTY.txt',notices)
// Finish editing the shell before inserting the bundle. Notepad templates
// inside the JavaScript contain their own </body> and </html> strings.
const noticeText=notices.replaceAll('&','&amp;').replaceAll('<','&lt;')
const moduleText=js.replace(/<\/script/gi,'<\\/script')
html=html.replace('./stack.svg',data('stack.svg'))
  .replace(styleLink,'')
  .replace(scriptTag,'')
  .replace(/<\/body>\s*<\/html>\s*$/,()=>[
    '<style>'+css+'</style>',
    '<template id="third-party-notices">'+noticeText+'</template>',
    '<script type="module">'+moduleText+'</script>',
    '</body></html>'
  ].join('\n'))
const root=html.indexOf('id="root"')
const credits=html.indexOf('id="third-party-notices"')
assert(root>=0&&credits>root&&html.indexOf('<script type="module">',credits)>credits,'Invalid standalone shell')
writeFileSync('IIS Mastery.html',html)
console.log('Standalone course written to IIS Mastery.html')
