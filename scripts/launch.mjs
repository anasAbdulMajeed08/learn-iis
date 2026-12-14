import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const path=file=>fileURLToPath(new URL('../'+file,import.meta.url))
const read=file=>readFileSync(path(file),'utf8').trim()
const inputs=['src/launch/screen.css','src/launch/server.svg','src/launch/start.js','public/stack.svg','package.json']

// Keep the first paint independent of React, network fonts and route chunks.
// The same small shell stays available for later Suspense transitions.
export function launchScreen(){
  return {
    name:'stacklab-launch',
    handleHotUpdate({file,server}){
      if(inputs.some(input=>path(input)===file)){
        server.ws.send({type:'full-reload'})
        return []
      }
    },
    transformIndexHtml:{
      order:'post',
      handler(html){
        const [css,server,script,brand,manifest]=inputs.map(read)
        const parts={
          style:'<style>'+css+'</style>',
          brand,server,
          version:JSON.parse(manifest).version,
          script:'<script>'+script+'</script>'
        }
        // The shell enables this deferred stylesheet before revealing #root.
        return html.replace('<link rel="stylesheet"','<link rel="stylesheet" media="print" data-course-style')
          .replace(/<!-- launch:(\w+) -->/g,(_,key)=>parts[key])
      }
    }
  }
}
