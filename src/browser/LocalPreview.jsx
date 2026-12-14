import {useEffect,useRef,useState} from 'react'
import {ArrowUpRight,Globe2,Radio,Square} from 'lucide-react'
import {Modal} from '../ui'

const available=location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)
function previewPorts(w){
  return [...new Set(w.sites.flatMap(s=>s.bindings).filter(b=>
    b.type==='http'&&['','localhost','127.0.0.1'].includes(b.host)&&+b.port>=1024
  ).map(b=>+b.port))]
}
async function control(action,lease,world){
  const response=await fetch('/__iis-preview',{
    method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',keepalive:action==='stop',
    signal:action==='stop'?undefined:lease.controller.signal,
    body:JSON.stringify({action,port:lease.port,token:lease.token,since:lease.since,world:world&&{...world,journal:undefined,last:null,visits:[]}})
  })
  const value=await response.json().catch(()=>null)
  if(!value?.ok)throw Error(value?.error||'Use the course development server to start a local preview.')
  return value
}
function release(lease){
  lease.controller.abort()
  return control('stop',lease).catch(()=>{})
}
export function useLocalPreview(world,onVisit){
  const [live,display]=useState({})
  const [pending,wait]=useState(false)
  const [error,fail]=useState('')
  const current=useRef()
  const callback=useRef(onVisit)
  callback.current=onVisit
  const ports=previewPorts(world)
  function stop(){
    const lease=current.current
    current.current=null
    if(lease)release(lease)
    display({})
    wait(false)
  }
  function observe(data,lease){
    for(const event of data.events||[]){
      if(event.seq>lease.since){callback.current(event);lease.since=event.seq}
    }
  }
  async function sync(lease){
    try{
      const data=await control('sync',lease,world)
      if(current.current!==lease){release(lease);return}
      observe(data,lease)
      display({active:true,port:data.port,url:data.url})
    }catch(e){
      if(current.current===lease){stop();fail(e.message)}
    }finally{if(current.current===lease)wait(false)}
  }
  function start(port){
    if(current.current||!available)return
    const lease={token:crypto.randomUUID(),port:+port,since:0,controller:new AbortController()}
    current.current=lease
    wait(true);fail('');sync(lease)
  }
  useEffect(()=>{
    const lease=current.current
    if(!lease)return
    if(!ports.includes(lease.port)){
      stop()
      fail('Preview stopped because the local binding changed.')
    }else sync(lease)
  },[world.sites,world.pools,world.defaults])
  useEffect(()=>{
    if(!live.active)return
    const lease=current.current
    let checking=false
    const timer=setInterval(async()=>{
      if(checking||current.current!==lease)return
      checking=true
      try{
        const data=await control('poll',lease)
        if(current.current===lease)observe(data,lease)
      }catch(e){if(current.current===lease){stop();fail(e.message)}}
      finally{checking=false}
    },800)
    return ()=>clearInterval(timer)
  },[live.active,live.port])
  useEffect(()=>{
    function cleanup(){
      const lease=current.current
      current.current=null
      if(lease)release(lease)
    }
    window.addEventListener('pagehide',cleanup)
    return ()=>{window.removeEventListener('pagehide',cleanup);cleanup()}
  },[])
  return {...live,available,ports,start,stop,pending,error}
}
export function LocalPreview({local,onClose}){
  const [port,choose]=useState(local.ports[0])
  return <Modal className="lab-dialog" label="Local preview" onClose={onClose}>
    <div className="eyebrow"><Radio size={16}/>Local HTTP</div>
    <h2>Try a real browser tab</h2>
    <p>Serve a sample page on this computer and see visits in the lab. The preview uses your simulated site settings and listens only on 127.0.0.1.</p>
    {!local.available?<div className="lab-callout">
      <strong>Local server required</strong>
      <p>Open the project with <code>npm run dev</code> and use its localhost address. Configure the binding there. The standalone file runs the full in-app simulation offline.</p>
    </div>:local.active?<div className="lab-callout">
      <strong>Preview is live</strong>
      <a target="_blank" rel="noreferrer" href={local.url}>{local.url}<ArrowUpRight size={16}/></a>
      <p>Type this address in another browser or follow the link. Reload after changing IIS settings. Leave this task’s Browser or Manager tab open.</p>
      <button className="btn ghost" onClick={local.stop}><Square/>Stop preview</button>
    </div>:local.ports.length?<>
      <label className="lab-port">HTTP port <select value={port} onChange={e=>choose(e.target.value)}>{local.ports.map(p=><option key={p}>{p}</option>)}</select></label>
      <button className="btn primary" disabled={local.pending} onClick={()=>local.start(port)}><Globe2/>{local.pending?'Starting…':'Start local preview'}</button>
    </>:<div className="lab-callout"><strong>No compatible binding yet</strong><p>In Manager, add HTTP with a blank host name, IP 127.0.0.1 and a free port such as 8088.</p></div>}
    {local.error&&<p role="alert" className="lab-problem">{local.error}</p>}
    <small>Use the built-in address bar for custom names, HTTPS and sign-in. This temporary HTTP preview serves teaching pages only. It stops on task exit or after 15 minutes of inactivity.</small>
  </Modal>
}
