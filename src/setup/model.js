import {desktopSteps} from '../guide/desktopSteps.js'
import {bootSteps} from './boot.js'
import {publishSteps} from './publish.js'
import {verificationSteps} from './verify.js'
import {initialWorld,blankBinding,newSite,newPool,beacon,folder,firstSite} from '../manager/engine.js'
import {resolveRequest} from '../manager/resolve.js'

const desktopNames=[
  'Remote Desktop','Windows desktop','File Explorer','File Explorer','Start menu','Server Manager',
  'Before you begin','Installation type','Server selection','Server roles','Required features',
  'Server roles','Features','Web Server Role','Role services','Confirmation','Results',
  'Server Manager','Microsoft Edge','Run'
]
const desktop=desktopSteps.map((step,i)=>({...step,screen:desktopNames[i]}))
desktop[14].hint='You can turn each component off to see its purpose. Restore all five checkmarks, then select Next.'
const installGuide='https://learn.microsoft.com/en-us/windows-server/'
const docs='https://learn.microsoft.com/en-us/'
export const phases=[
  {title:'Windows Server',short:'Windows',tone:'#65d4ff',link:installGuide+'get-started/install-windows-server',start:1},
  {title:'Desktop',short:'Desktop',tone:'#af99ff',link:installGuide+'administration/server-manager/add-remove-roles-features',start:bootSteps.length+1},
  {title:'Install IIS',short:'IIS',tone:'#bafb46',link:installGuide+'networking/core-network-guide/cncg/server-certs/install-the-web-server-web1',start:bootSteps.length+6},
  {title:'Publish site',short:'Publish',tone:'#ffbb6a',link:docs+'iis/get-started/getting-started-with-iis/create-a-web-site',start:bootSteps.length+desktop.length+1},
  {title:'Browser test',short:'Test',tone:'#5ee8cf',link:docs+'microsoft-edge/devtools/network/',start:bootSteps.length+desktop.length+publishSteps.length+1}
]
export const setupCount=phases[4].start+verificationSteps('8088').length-1
export const report=setupCount+1
export const installed=phases[1].start+15
export const localhostStep=phases[1].start+18
export const bindingStep=phases[3].start+2
export const validPort=p=>typeof p==='string'&&/^[1-9]\d{3,4}$/.test(p)&&+p>=1024&&+p<=65535
export const startSetup=()=>({position:1,done:[],port:'',times:{}})
export const phaseEnd=i=>i===4?setupCount:phases[i+1].start-1
export function screens(port){
  const groups=[bootSteps,desktop.slice(0,5),desktop.slice(5),publishSteps,verificationSteps(port||'8088')]
  return groups.flatMap((steps,phase)=>steps.map((s,i)=>({
    ...s,phase,id:phases[phase].start+i,index:phase===2?i+5:i
  })))
}
const range=n=>Array.from({length:n},(_,i)=>i+1)
export const phaseSteps=i=>range(phaseEnd(i)-phases[i].start+1).map(n=>phases[i].start+n-1)
export function maxScreen(setup){
  // The installation and desktop support independent practice with prepared lab states.
  // Testing requires an actual configured binding and evidence from the preceding requests.
  if(!setup.port)return bindingStep
  return phaseSteps(4).find(n=>!setup.done.includes(n))||report
}
export function setupFields(value){
  if(!value||!Array.isArray(value.done))return startSetup()
  const setup=startSetup()
  for(const i of range(setupCount)){
    if(!value.done.includes(i)||i>maxScreen(setup))continue
    if(i===bindingStep){
      if(!validPort(value.port))continue
      setup.port=value.port
    }
    const time=value.times?.[i]
    if(Number.isSafeInteger(time)&&time>0&&time<8640000000000000)setup.times[i]=time
    setup.done.push(i)
  }
  if(Number.isInteger(value.position)&&value.position>=1)setup.position=Math.min(maxScreen(setup),value.position)
  if(value.defaultIP===true&&setup.done.includes(localhostStep))setup.defaultIP=true
  return setup
}
export function setupWorld(setup,position=report){
  let world=initialWorld(2)
  const online=position>installed
  world={...world,journal:[],sites:online?world.sites:[],pools:online?[newPool('DefaultAppPool')]:[]}
  if(setup.port&&position>bindingStep){
    world.sites.push(newSite(beacon,folder,{...blankBinding,port:setup.port}))
    world.pools.push(newPool(beacon))
  }
  function record(id,url){
    if(position<=id||!setup.done.includes(id))return
    const at=setup.times[id]||Date.UTC(2026,0,15,9,30,id)
    const {result,patch,pool,events}=resolveRequest(world,url,{now:at})
    world={...world,...patch,visits:[...new Set([...world.visits,...events])],
      journal:[{result,at,origin:'Setup',pool:pool?.name,pid:pool?.pid},...world.journal]}
  }
  record(localhostStep,setup.defaultIP?'http://127.0.0.1/':'http://localhost/')
  if(setup.port)verificationSteps(setup.port).forEach((s,i)=>{if(s.url)record(phases[4].start+i,s.url)})
  world.journal.sort((a,b)=>b.at-a.at)
  return world
}
export function advance(setup,step,payload={},now=Date.now()){
  if(step.id>maxScreen(setup))return setup
  let {done,port,times}=setup
  if(step.id===bindingStep){
    if(!validPort(payload.port))return setup
    if(port!==payload.port){
      done=done.filter(n=>n<bindingStep)
      times=Object.fromEntries(Object.entries(times).filter(([n])=>+n<bindingStep))
      port=payload.port
    }
  }
  if(step.url){
    const result=resolveRequest(setupWorld(setup,step.id),payload.url).result
    if(result.url!==step.url||result.site!==beacon||result.http!==(step.url.endsWith('/missing.html')?'404 Not Found':'200 OK'))return setup
  }
  let defaultIP=setup.defaultIP
  if(step.id===localhostStep){
    const {result}=resolveRequest(setupWorld(setup,step.id),payload.url||'http://localhost/')
    if(result.site!==firstSite||result.http!=='200 OK')return setup
    if(!done.includes(step.id))defaultIP=result.host==='127.0.0.1'
  }
  // Preserve the first successful request for each checkpoint when reviewing a screen.
  if(!done.includes(step.id)&&(step.id===bindingStep||step.id===localhostStep||step.url))times={...times,[step.id]:now}
  if(!done.includes(step.id))done=[...done,step.id].sort((a,b)=>a-b)
  return {position:step.id+1,done,port,times,...(defaultIP?{defaultIP:true}:{})}
}
export const screenRoute=n=>'#/setup/'+n
export const setupRoute=r=>r==='setup'||(/^setup\/[1-9]\d?$/.test(r)&&+r.slice(6)<=report)
export function serverSnapshot(setup){
  const world=setupWorld(setup)
  const home='http://127.0.0.1:'+setup.port+'/'
  return {world,location:{node:beacon,page:''},client:{next:home},row:0}
}
