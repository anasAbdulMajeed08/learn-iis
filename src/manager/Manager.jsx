import {useState,useEffect,useRef} from 'react'
import {ArrowRight,Check,ChevronDown,ChevronLeft,ChevronRight, Images, Lightbulb, Maximize2,Minimize2,Monitor,RefreshCw, RotateCcw, BookOpen, FlaskConical, Globe2} from 'lucide-react'
import {useNextFrame,useCourse,Meter} from '../ui'
import {pad} from '../model'
import {initialWorld,replaceByName,config,address,server,pools,sites,beacon,release,files} from './engine'
import {resolveRequest} from './resolve'
import './manager.css'
import {serverSnapshot} from '../setup/model'
import {BrowserLab} from '../browser/BrowserLab'
import {useLocalPreview} from '../browser/LocalPreview'
import {NextGuide} from '../guide/Practice'
import {tasks,taskProgress} from './tasks'
import {Connections,Workspace,FeatureIcon} from './Workspace'
import {Popup} from './Popup'

const home={node:server,page:''}
const panePhotos={
  [pools]:'pools',[sites]:'add-site','Default Document':'add-default','MIME Types':'mime-types',
  'Authentication':'auth','Logging':'logging-site','Compression':'compression','URL Rewrite':'rule',
  'Handler Mappings':'handlers','Request Filtering':'filtering','Configuration Editor':'config-editor',
  'Server Certificates':'certificates','SSL Settings':'ssl-bind','Feature Delegation':'delegation'
}
function cached(id,setup){
  const stamp=setup&&JSON.stringify(setup.times)
  try{
    const saved=JSON.parse(sessionStorage.getItem('iis-console-1-'+id))
    if(saved?.world?.sites&&saved?.location?.node&&(!setup||saved.stamp===stamp&&saved.port===setup.port))return saved
  }catch{}
  return setup?serverSnapshot(setup):{world:initialWorld(id),location:home}
}
export function Manager({m,browser,setup}){
  const {data,update,setDialog}=useCourse()
  const task=tasks[m.id-1]
  const labId=setup?'setup':m.id
  const [saved]=useState(()=>cached(labId,setup))
  const [w,write]=useState(saved.world)
  const [client,setClient]=useState(saved.client||{})
  const [exchange,setExchange]=useState(null)
  const [loc,setLoc]=useState(saved.location)
  const [row,pick]=useState(saved.row??0)
  const [dialog,show]=useState(null)
  const [panel,switchPanel]=useState(saved.world.visits.length?'center':'tree')
  const [past,back]=useState([])
  const [future,forward]=useState([])
  const [message,tell]=useState('Ready')
  const [large,expand]=useState(false)
  const [guided,guide]=useState(true)
  const [revision,refresh]=useState(0)
  const history=useRef(null)
  const nextFrame=useNextFrame()
  const {node,page}=loc
  const site=w.sites.find(s=>s.name===node)
  const override=node===sites?w.sites[row]:site
  const cfg=config(w,site)
  const index=taskProgress(task,w)
  const current=setup?null:task.steps[index]
  const passed=!current
  const done=data.managerDone.includes(m.id)
  function capture(run,origin,at){
    const {result,patch,events,pool,steps,startedPid}=run
    const item={at,origin,result,pool:pool?.name,pid:steps.some(s=>s.id==='worker')?pool?.pid:undefined}
    write(old=>{
      const wake=startedPid>old.pid&&old.pools.some(p=>p.name===pool?.name&&p.running&&!p.pid)
      const worker=wake?{pools:replaceByName(old.pools,pool.name,{pid:startedPid}),pid:startedPid}:{}
      return {...old,...patch,...worker,last:result,journal:[item,...(old.journal||[])].slice(0,32),
        visits:[...new Set([...old.visits,...events])]}
    })
    setExchange({...run,origin,at})
    tell(result.status+' · '+result.url)
    return result
  }
  function send(url,options={},origin='Browser'){
    const at=Date.now()
    return capture(resolveRequest(w,url,{...options,now:at}),origin,at)
  }
  const local=useLocalPreview(w,event=>capture(event.run,'Local tab',event.at))
  function openSelected(){
    if(!override)return launchBrowser()
    const root=address(override.bindings[0])
    const file=page==='Content View'&&files(override)[row]
    const last=client.stack?.[client.pos]
    const retry=page&&override.bindings.some(b=>last?.startsWith(address(b)+'/'))
    launchBrowser(file?root+'/'+file:retry?last:root+'/')
  }
  const launchBrowser=(url)=>{
    setClient(c=>({...c,next:url}))
    show(null)
    expand(false)
    window.location.hash='/browser/'+labId
  }
  const note=text=>tell(text)
  const open=(node,page='',slot=0)=>{
    if(node!==loc.node||page!==loc.page){back([...past,loc].slice(-40));forward([])}
    visit({node,page},slot)
  }
  function record(changes={},...events){
    write(old=>({...old,...changes,visits:[...new Set([...old.visits,...events.filter(Boolean)])]}))
  }
  function visit(where,slot=0){
    setLoc(where);pick(slot);show(null);tell('Ready')
    const {node,page}=where
    const worker=page==='Worker Processes'&&w.visits.includes('recycled/Beacon')&&w.pools.find(p=>p.name===beacon)?.pid
    record({},node,page&&node+'/'+page,worker&&'verified-recycle')
    switchPanel('center')
  }
  function changeSite(name,patch,description='Settings saved'){
    record({sites:replaceByName(w.sites,name,patch),last:null},name===beacon&&patch.root?.toLowerCase()===release.toLowerCase()&&patch.pool===beacon&&'v2')
    note(description)
  }
  function changePool(name,patch,recycle=false){
    record({pools:replaceByName(w.pools,name,patch),last:null,...patch.pid?{pid:patch.pid}:{}},recycle&&'recycled/'+name)
    note(recycle?'Recycled '+name+' · new worker PID '+patch.pid:'Updated '+name)
  }
  function save(patch){
    if(site) changeSite(site.name,{settings:{...site.settings,...patch}})
    else {record({defaults:{...w.defaults,...patch},last:null});note('Server defaults updated')}
  }
  function browse(s,b=s.bindings[0],url='/'){
    const result=send(address(b)+url,{},'Manager')
    show({type:'Browse',site:s,b,path:url,result})
  }
  useEffect(()=>{
    try{sessionStorage.setItem('iis-console-1-'+labId,JSON.stringify({world:w,location:loc,row,client,stamp:setup&&JSON.stringify(setup.times),port:setup?.port}))}catch{}
    if(!setup&&passed&&!done)update({managerDone:[...data.managerDone,m.id]})
  },[w,loc,row,client,passed,done])
  useEffect(()=>{
    if(!large)return
    const escape=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))expand(false)}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[large])
  const reset=()=>{
    const defaults=setup?serverSnapshot(setup):{world:initialWorld(m.id),location:home}
    setClient(defaults.client||{});setExchange(null)
    write(defaults.world);setLoc(defaults.location);pick(0);show(null);back([]);forward([]);refresh(x=>x+1)
    switchPanel('tree');note('Practice environment reset. Your completed tasks are saved.')
  }
  const fileName=m.id===6?'planet.glb':'index.html'
  function reveal(){
    const control=history.current?.querySelector('.iis-focus')
    if(!control)return false
    switchPanel(control.closest('.iis-actions')?'right':control.closest('.iis-tree')?'tree':'center')
    nextFrame(()=>{
      control.scrollIntoView({block:'nearest'})
      control.focus({preventScroll:true})
    })
    return true
  }
  const suggest=()=>{
    if(!current)return
    guide(true)
    if(reveal())return
    const target=current.target
    refresh(x=>x+1)
    if(target===sites||target==='Add Website…') open(sites)
    else if(target===pools||target==='Recycle…')open(pools,'',Math.max(0,w.pools.findIndex(p=>p.name===beacon)))
    else if(target===server) open(server)
    else if(['Move Up','Add…','Windows Authentication','Anonymous Authentication','Apply','Add Rule…'].includes(target))
      open(beacon,task.steps[1].target)
    else if(target==='Browse'&&[1,6].includes(m.id))open(beacon,'Content View',Math.max(0,files(w.sites.find(s=>s.name===beacon)).indexOf(fileName)))
    else if(w.sites.some(s=>s.name===beacon))open(beacon)
    else open(sites)
    nextFrame(reveal)
  }
  function focus(key){
    if(!guided||!current)return ''
    const target=current.target
    const wanted=target==='WEB01'&&node===server?'Worker Processes':
      target==='Application Pools'&&node===pools?'Beacon':
      target==='Recycle…'&&node===pools&&w.pools[row]?.name!==beacon?'Beacon':
      target==='Content View'&&page==='Content View'?fileName:
      target==='Browse'&&node!==beacon?'Beacon':
      target==='Browse'&&[1,6].includes(m.id)?(page!=='Content View'?'Content View':files(site)[row]!==fileName?fileName:'Browse'):
      target==='Browse'&&page?'Beacon':
      target==='Browse'&&!site.running?'Start':
      target==='Move Up'&&cfg.documents[row]!=='home.html'?'home.html':
      target==='Windows Authentication'&&row===1?'Enable':
      target==='Anonymous Authentication'&&row===0?'Disable':target
    return wanted===key?'iis-focus':''
  }
  const context={m,w,setup,labId,node,page,site,override,cfg,row,pick,focus,open,record,note,show,browse,launchBrowser,changePool,changeSite,save,reset,switchPanel}
  if(browser)return <BrowserLab ctx={context} {...{local,client,setClient,exchange,send,current,task,index}}/>
  const gallery=()=>setDialog({gallery:m.id,initialId:panePhotos[page||node]||(!page&&site?(m.id===3?'bindings':m.id===8?'ssl-bind':'features'):undefined)})
  const crumb=[server,...site?[sites,site.name]:node===server?[]:[node]]
  return <div className={'manager'+(large?' expanded':'')}>
    <div className="manager-top">
      <div><h1>IIS Manager</h1><span className="sandbox"><i/>Simulator</span></div>
      <div className="manager-tools">
        <button className="to-browser" onClick={openSelected}><Globe2/>{local.active?'Browser · live':'Open browser'}</button>
        <button onClick={gallery} title="Real screenshots" aria-label="Real screenshots"><Images/>Real screenshots</button>
        <button aria-label="Reset practice" title="Reset practice" onClick={()=>show({type:'Reset practice'})}><RotateCcw/></button>
        <button aria-label={large?'Exit focus mode':'Focus mode'} title="Focus mode" onClick={()=>expand(!large)}>{large?<Minimize2/>:<Maximize2/>}</button>
      </div>
    </div>
    {setup?<div className="setup-workspace"><span>Setup simulator · Practice copy of WEB01</span>
      <a href="#/setup">Return to setup <ArrowRight size={16}/></a></div>:<div className="coach">
      <div className="coach-select">
        <div className="eyebrow">Task {pad(m.id)} / 12 {done&&<Check size={15}/>}</div>
        <label>{task.title}<ChevronDown size={16}/><select aria-label="Choose practice task" value={m.id} onChange={e=>window.location.hash='/manager/'+e.target.value}>
          {tasks.map((t,i)=><option key={i} value={i+1}>{pad(i+1)} · {t.title}{data.managerDone.includes(i+1)?' ✓':''}</option>)}
        </select></label>
      </div>
      <div className="coach-step" aria-live="polite">
        <div><b>{passed?'Task complete':'Step '+(index+1)+' of '+task.steps.length}</b><Meter value={index} max={task.steps.length}/></div>
        <p>{passed?task.why:guided?current.text:'Explore the console. Turn on guidance for the next step.'}</p>
      </div>
      <div className="coach-controls">
        {passed?data.guided?<NextGuide label="Next activity"/>:<a className="btn primary" href={m.id===12?'#/progress':'#/manager/'+(m.id+1)}>{m.id===12?'Progress':'Next task'}<ArrowRight/></a>:<>
          {guided&&<button className="locate" onClick={suggest}><Lightbulb size={16}/>Show me</button>}
          <label><input type="checkbox" checked={guided} onChange={e=>guide(e.target.checked)}/>Guidance</label>
        </>}
      </div>
    </div>}
    <div className="iis-window" ref={history}>
      <div className="iis-caption"><Monitor size={15}/>Internet Information Services (IIS) Manager</div>
      <div className="iis-bar">
        <button aria-label="Back in console" disabled={!past.length} onClick={()=>{visit(past.at(-1));back(past.slice(0,-1));forward([loc,...future])}}><ChevronLeft/></button>
        <button aria-label="Forward in console" disabled={!future.length} onClick={()=>{visit(future[0]);forward(future.slice(1));back([...past,loc])}}><ChevronRight/></button>
        <div className="iis-address"><FeatureIcon label={node} size={16}/>{crumb.map(c=><button key={c} onClick={()=>open(c)}><ChevronRight size={12}/>{c}</button>)}{page&&<><ChevronRight size={12}/><span>{page}</span></>}</div>
        <button aria-label="Refresh pane" title="Refresh pane" onClick={()=>{refresh(x=>x+1);note('Refreshed · showing applied settings')}}><RefreshCw size={16}/></button>
      </div>
      <div className="iis-switch">{[['tree','Connections'],['center','Workspace'],['right','Actions']].map(([id,text])=><button key={id} aria-pressed={panel===id} onClick={()=>switchPanel(id)}>{text}</button>)}</div>
      <div className={'iis-body mobile-'+panel}>
        <Connections ctx={context}/>
        <Workspace key={node+'-'+page+'-'+revision} ctx={context}/>
      </div>
      <div className="iis-status" role="status"><span>{message}</span><span>Local simulation · no server changes</span></div>
    </div>
    <div className="manager-foot">
      <a href={'#/lesson/'+m.id+'/'+task.lesson}><BookOpen/>Related lesson · {m.lessons[task.lesson-1].title}</a><a href={'#/lab/'+m.id}><FlaskConical/>Module lab<ArrowRight/></a>
    </div>
    {dialog&&<Popup key={dialog.type} ctx={context} spec={dialog} guide={current?.text} guided={guided}/>}
  </div>
}
