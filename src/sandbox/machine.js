import {initialWorld,config} from '../manager/engine.js'
import {advanceHosting,validHosting} from './hosting.js'
import {seedEntries,validDisk} from './disk.js'

export const machineKey='stacklab-windows-1'
export function newMachine(){
  const world=initialWorld(2)
  world.defaults={...world.defaults,mime:[...world.defaults.mime,['.txt','text/plain']]}
  return {entries:seedEntries(),trash:[],world,installed:true,running:true,was:true,wall:0,practice:true,badges:[]}
}
const text=s=>typeof s==='string'
function validSettings(s){
  return ['mime','headers'].every(k=>Array.isArray(s[k])&&s[k].every(row=>Array.isArray(row)&&row.length===2&&row.every(text)))&&
    ['documents','logFields','denied'].every(k=>Array.isArray(s[k])&&s[k].every(text))&&Array.isArray(s.rules)&&!s.rules.length
}
function validWorld(w){
  return w&&Number.isSafeInteger(w.pid)&&validSettings(w.defaults)&&
    (!w.certs||Array.isArray(w.certs)&&w.certs.every(text))&&
    Array.isArray(w.visits)&&w.visits.length<=40&&w.visits.every(r=>text(r.at)&&text(r.status)&&Array.isArray(r.headers))&&
    Array.isArray(w.pools)&&w.pools.length<=60&&w.pools.every(p=>text(p.name)&&typeof p.running==='boolean')&&
    Array.isArray(w.sites)&&w.sites.length<=40&&w.sites.every(s=>text(s.name)&&text(s.root)&&s.settings&&validSettings(config(w,s))&&
      w.pools.some(p=>p.name===s.pool)&&Array.isArray(s.bindings)&&s.bindings.length<=20&&
      s.bindings.every(b=>['http','https'].includes(b.type)&&[b.host,b.port,b.ip].every(text)))
}
export function decodeMachine(json){
  const value=JSON.parse(json)
  if(!validDisk(value.entries,value.trash)||!validWorld(value.world)||
    !Array.isArray(value.badges)||!value.badges.every(text)||![0,1,2].includes(value.wall)||
    ![value.installed,value.running,value.was,value.practice].every(x=>typeof x==='boolean'))throw Error('Invalid playground data.')
  if(!validHosting(value.hosting))delete value.hosting
  return value
}
export function loadMachine(){
  try{
    const raw=localStorage.getItem(machineKey)
    return raw?decodeMachine(raw):newMachine()
  }catch{return {...newMachine(),unavailable:true}}
}
export function updateMachine(machine,patch){
  const next={...machine,...patch}
  const last=patch.world?.last
  if(last&&last!==machine.world.last){
    const badges=new Set(machine.badges)
    if(last.status.startsWith('200 ')){
      if(last.protocol==='https')badges.add('https')
      if(last.site!=='Default Web Site')badges.add('publish')
      if(machine.failedURL===last.url)badges.add('repair')
    }else if(last.status.startsWith('503 ')){
      badges.add('unavailable')
      next.failedURL=last.url
    }
    next.badges=[...badges]
  }
  return advanceHosting(next,last&&last!==machine.world.last?{type:'request',result:last}:undefined)
}

// In this lab WAS starts worker processes. Stopping it also stops its
// dependent publishing service. Reinstallation retains the practice files.
export function serviceChange(machine,service,operation){
  const {world}=machine
  const running=operation!=='stop'
  if(service==='role'&&running)return {installed:true,running:true,was:true}
  if(!machine.installed)throw Error('Install Web Server (IIS) in Server Manager first.')
  const patch=service==='role'?{installed:false,running:false,was:false}:
    service==='WAS'?{was:running,running:running&&operation!=='restart'&&machine.running}:
    {running,was:running||machine.was}
  if(service!=='W3SVC'&&(!running||operation==='restart')){
    patch.world={...world,pools:world.pools.map(p=>({...p,pid:null}))}
  }
  return patch
}
