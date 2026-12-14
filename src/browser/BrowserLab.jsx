import {useState,useLayoutEffect,useRef,useEffect} from 'react'
import {ArrowRight,ArrowLeft,ArrowUpRight,Globe2,LockKeyhole,ListTree,BookOpen,Radio,Server,SlidersHorizontal,MonitorCog,ChevronDown,RotateCw,ChevronRight,FileText,Unplug,FileWarning,Lightbulb} from 'lucide-react'
import {Modal,useCourse,go,Meter} from '../ui'
import {pad} from '../model'
import {address,beacon,pools} from '../manager/engine'
import {tasks} from '../manager/tasks'
import {Site} from './Site'
import {Flow} from './Flow'
import {Inspector} from './Inspector'
import {useInspection,BrowserCheck} from '../guide/Practice'
import {LocalPreview} from './LocalPreview'
import './window.css'
import './browser.css'

const defaults={dns:true,gzip:true,identity:false}
const experiments=[
  ['File or folder?', 'Compare a request for the root with an explicit file and a missing page. Which stages still run on a 404?', ['/','/index.html','/lost.html']],
  ['Publish your first site','Visit port 8088 before and after creating Beacon. Compare the new worker’s first request with its second.', ['http://127.0.0.1:8088/','http://localhost/']],
  ['Name resolution','Add the named binding, then switch off simulated DNS in Client. Compare the host name with a direct IP.', ['http://docs.beacon.test:8088/','http://127.0.0.1:8088/']],
  ['Stop, start, recycle','Stop the Beacon application pool and reload. Start it and compare the worker ID before and after a recycle.', ['/','/home.html']],
  ['Choose a landing page','Move home.html above index.html in Default Document. Does a direct request for index.html also change?', ['/','/index.html','/home.html']],
  ['Files and MIME types','Request the model before and after adding its mapping. Compare the IIS diagnosis for a missing file and a denied extension.', ['/planet.glb','/lost.html','/web.config']],
  ['Challenge and response','Configure Windows Authentication. When you see the challenge, enable a simulated identity in Client. Compare the headers.', ['/','/index.html']],
  ['TLS and SNI','Create the HTTPS binding in Manager. Compare the host name with an IP address on the same port. Look for the TLS stage.', ['https://shop.beacon.test/','https://127.0.0.1/']],
  ['Rewrite inside IIS','Compare a friendly address with a direct request. Add the Books rule, then test which path reaches the handler.', ['/books/42','/detail.aspx?id=42','/books/sky']],
  ['Read the evidence','Request a missing file and a blocked file, then open Logs. Add Protocol Substatus and Time Taken to W3C logging and retry.', ['/lost.html','/web.config','/']],
  ['Negotiate compression','Enable static compression. Compare a stylesheet with a dynamic page, then switch off gzip in Client and recheck Headers.', ['/app.css','/detail.aspx?id=42','/']],
  ['Test a release','Switch Beacon to the v2 folder in Basic Settings. Compare the root and /home.html. Roll back and verify both addresses.', ['/','/home.html']]
]
function SitePicker({w,navigate,onClose}){
  return <Modal label="Configured sites" className="lab-dialog" onClose={onClose}>
    <div className="eyebrow"><Server size={16}/>WEB01</div>
    <h2>Configured sites</h2>
    <p>Choose a binding to visit. Each address comes from the current IIS Manager task.</p>
    <div className="lab-pick">{w.sites.map((s,i)=><div key={i}>
      <strong><Globe2 size={17}/>{s.name}<small>{s.running?'Started':'Stopped'}</small></strong>
      {s.bindings.map((b,j)=><button key={j} onClick={()=>{onClose();navigate(address(b)+'/')}}>
        {address(b)}/ <ArrowUpRight size={16}/></button>)}
    </div>)}</div>
    <small>Named bindings get a simulated DNS entry. Real sites need a separate DNS record or hosts entry.</small>
  </Modal>
}
function Client({options,save,onClose}){
  const [draft,set]=useState(options)
  return <Modal label="Client settings" className="lab-dialog" onClose={onClose}>
    <div className="eyebrow"><SlidersHorizontal size={16}/>Browser lab</div><h2>Client settings</h2>
    <p>Change what the simulated browser sends. The server configuration stays the same.</p>
    {[
      ['dns','Resolve configured names','Map named bindings to the lab server. Switch off to reproduce a DNS failure.'],
      ['gzip','Accept gzip','Advertise gzip support in the Accept-Encoding header.'],
      ['identity','Use a Windows identity','Respond to a Windows Authentication challenge with a simulated user. No password is involved.']
    ].map(([key,label,description])=><label className="lab-pref" key={key}>
      <input type="checkbox" checked={draft[key]} onChange={e=>set({...draft,[key]:e.target.checked})}/>
      <span>{label}<small>{description}</small></span>
    </label>)}
    <button className="btn primary" onClick={()=>save(draft)}>Apply and reload <RotateCw/></button>
  </Modal>
}
function Problem({result:r,reload,pick}){
  const Icon=r.http?FileWarning:Unplug
  return <div className="browser-problem">
    <Icon size={34}/><h3>{r.http||r.status}</h3>
    {r.http&&r.http!==r.status&&<code>IIS · {r.status}</code>}
    <p>{r.message}</p>
    <div><button onClick={reload}><RotateCw size={14}/>Retry</button><button onClick={pick}>Configured sites<ChevronRight size={14}/></button></div>
  </div>
}
function Practice({ctx,task,index,current,navigate,manage}){
  const {m,w}=ctx
  const [name,text,paths]=experiments[m.id-1]
  const demo=w.sites.find(s=>s.name===beacon)
  const origin=demo?address(demo.bindings[0]):'http://127.0.0.1:8088'
  return <section className="lab-practice lab-box">
    <div>
      <div className="eyebrow"><Lightbulb size={16}/>{m.level} experiment</div>
      <h3>{name}</h3><p>{text}</p>
      <div className="experiment-links">{paths.map(path=><button key={path} onClick={()=>navigate(path.startsWith('/')?origin+path:path,true)}>{path}<ArrowUpRight size={14}/></button>)}</div>
    </div>
    <div>
      <div className="eyebrow">{current?'Manager task '+pad(m.id):'Task complete'}<Meter value={index} max={task.steps.length}/></div>
      <h3>{task.title}</h3><p>{current?.text||task.why}</p>
      <div className="practice-links">
        {current?<button onClick={()=>manage()}>Go to Manager <ArrowRight size={15}/></button>:<a href={m.id===12?'#/progress':'#/browser/'+(m.id+1)}>{m.id===12?'Progress':'Next experiment'}<ArrowRight size={15}/></a>}
        <a href={'#/lesson/'+m.id+'/'+task.lesson}><BookOpen size={15}/>Related lesson</a>
      </div>
    </div>
  </section>
}

export function BrowserLab({ctx,client,setClient,exchange:run,send,local,current,task,index}){
  const {w,m,override,open}=ctx
  const challenge=useInspection(m,run,w)
  const {data}=useCourse()
  const [modal,show]=useState(null)
  const [typed,type]=useState('')
  const [badAddress,setBadAddress]=useState(false)
  const top=useRef(null)
  const toolbar=useRef(null)
  const stack=client.stack||[]
  const pos=client.pos??-1
  const opts=client.options||defaults
  const defaultSite=override||w.sites.find(s=>s.name===beacon)||w.sites[0]
  const home=address(defaultSite.bindings[0])+'/'
  const lastURL=stack[pos]
  function move(url,slot){
    setClient(c=>{
      const stack=c.stack||[]
      if(slot!=null)return {...c,next:null,pos:slot}
      if(!url||stack[c.pos]===url)return {...c,next:null}
      const next=[...stack.slice(0,(c.pos??-1)+1),url].slice(-40)
      return {...c,stack:next,pos:next.length-1,next:null}
    })
  }
  function visit(input,slot,options=opts){
    const r=send(input,{...options,base:run?.result.url||lastURL||home})
    type(r.url||input)
    setBadAddress(!r.url)
    move(r.url,slot)
  }
  function navigate(input,reveal=false){
    visit(input)
    if(reveal)top.current?.scrollIntoView({block:'start',behavior:data.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'})
  }
  useLayoutEffect(()=>{
    if(!client.next&&run?.origin==='Local tab'&&w.last===run.result)return
    visit(client.next||w.last?.url||lastURL||home)
  },[])
  useEffect(()=>{
    if(run?.origin==='Local tab'){
      type(run.result.url);move(run.result.url);setBadAddress(false)
      show(open=>open==='local'?null:open)
    }
  },[run])
  function manage(node,page=''){
    if(node){
      const poolRow=node===pools?w.pools.findIndex(p=>p.name===run.site?.pool):0
      open(node,page,Math.max(0,poolRow))
    }
    go('manager/'+ctx.labId)
  }
  if(!run)return null
  const r=run.result
  const ok=r.http==='200 OK'
  const reload=()=>navigate(r.url||typed)
  const settings=()=>show('client')
  const pick=()=>show('sites')
  const icon=(Icon,label,action,disabled=false)=><button type="button" title={label} aria-label={label} onClick={action} disabled={disabled}><Icon size={17}/></button>
  return <div ref={top} className="browser-lab">
    <div className="browser-top">
      <div><h1>Browser lab</h1><div className="sandbox"><i/>Simulator</div></div>
      <div className="browser-tools">
        {!ctx.setup&&<label className="choose-env" title={task.title}><Server size={15}/><span>Task {pad(m.id)} <span>· {task.title}</span></span><ChevronDown size={15}/>
          <select value={m.id} aria-label="Choose browser task" onChange={e=>go('browser/'+e.target.value)}>{tasks.map((t,i)=>
            <option value={i+1} key={i}>{pad(i+1)} · {t.title}{data.managerDone.includes(i+1)?' ✓':''}</option>)}</select>
        </label>}
        <button onClick={()=>show('local')} className={local.active?'local-on':''}><Radio size={16}/>{local.active?'Live · '+local.port:'Local preview'}</button>
        <button className="to-manager" onClick={()=>manage()}><MonitorCog size={16}/>IIS Manager<ArrowUpRight size={15}/></button>
      </div>
    </div>
    {local.error&&!modal&&<p className="lab-problem" role="alert">{local.error}</p>}
    {ctx.setup?<div className="setup-workspace"><span>Setup simulator · Practice copy of WEB01</span>
      <a href="#/setup">Return to setup <ArrowRight size={16}/></a></div>:<BrowserCheck {...{m,run,navigate,challenge}}/>}
    <div className="browser-layout">
      <section className="lab-box lab-window" aria-label="Simulated browser">
        <div className="tab-strip">
          <div className="lab-lights" aria-hidden="true"><i/><i/><i/></div>
          <div className="tab-name"><Globe2 size={14}/><span>{r.site||run.site?.name||r.host||'Browser'}</span></div>
          <button onClick={pick} title="Configured sites" aria-label="Configured sites"><ListTree size={16}/>Sites<ChevronDown size={13}/></button>
          <button onClick={settings} title="Client settings" aria-label="Client settings" className={Object.keys(defaults).some(k=>opts[k]!==defaults[k])?'tuned':''}><SlidersHorizontal size={15}/>Client</button>
        </div>
        <form className="browser-bar" ref={toolbar} onSubmit={e=>{e.preventDefault();visit(typed);toolbar.current.querySelector('input').blur()}}>
          {icon(ArrowLeft,'Browser back',()=>visit(stack[pos-1],pos-1),pos<=0)}
          {icon(ArrowRight,'Browser forward',()=>visit(stack[pos+1],pos+1),pos>=stack.length-1)}
          {icon(RotateCw,'Reload page',reload)}
          <label>{r.protocol==='https'&&r.http?<LockKeyhole size={15}/>:<Globe2 size={15}/>}
            <input aria-label="Website address" placeholder="Type a site address" spellCheck="false" autoComplete="off" inputMode="url" maxLength={1000}
              value={typed} onChange={e=>type(e.target.value)} onFocus={e=>e.target.select()} onKeyDown={e=>{if(e.key==='Escape'){type(r.url||'');e.target.blur()}}}/>
          </label>
          <button type="submit" aria-label="Go" title="Visit this address">Go <ArrowRight size={16}/></button>
        </form>
        <div className="browser-viewport" key={run.at}>
          {ok?<Site result={r} navigate={navigate}/>:<Problem result={r} reload={reload} pick={pick}/>}
        </div>
        <div className="browser-status">
          <span className={ok?'':'lab-problem'} role="status"><i/>{r.http||r.status}</span>
          {r.http&&<span><FileText size={14}/>{r.file||r.path}</span>}
          <small>{run.origin==='Local tab'?'Local tab':badAddress?'Check URL':r.http?'HTTP/1.1':'No HTTP response'}</small>
        </div>
      </section>
      <Inspector {...{run,w,navigate,settings,manage,challenge}}/>
      <Flow run={run} challenge={challenge} key={run.at} speed={client.speed||1} onSpeed={speed=>setClient(c=>({...c,speed}))}/>
      {!ctx.setup&&<Practice {...{ctx,task,index,current,navigate,manage}}/>}
    </div>
    <p className="browser-note">{ctx.setup?'Try the saved binding, change it in Manager or inspect the setup requests in Logs. This practice copy lasts for this tab.':'Each task uses its own practice server. Enter a URL or select Sites to try a configured address.'} Request times are simulated.</p>
    {modal==='client'&&<Client options={opts} onClose={()=>show(null)} save={options=>{setClient(c=>({...c,options}));show(null);visit(r.url||typed,null,options)}}/>}
    {modal==='sites'&&<SitePicker w={w} navigate={navigate} onClose={()=>show(null)}/>}
    {modal==='local'&&<LocalPreview local={local} onClose={()=>show(null)}/>}
  </div>
}
