import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,ChevronRight,CloudOff,HardDrive,Maximize,Minimize,Monitor,Palette,RotateCcw,Search,Target,X,PanelBottom,ExternalLink} from 'lucide-react'
import {AppWindow,programs} from './Window'
import {AppIcon,RecycleBinShortcut} from './Icons'
import {desktopPath,drive,sitesPath,basename,findEntry,isFolder,listDir} from './disk.js'
import {loadMachine,newMachine,updateMachine,machineKey} from './machine.js'
import {useFileDrop} from './useFileDrop.js'
import {advanceHosting,hostingGuide,hostingSteps,startHosting} from './hosting.js'
import {HostingButton,HostingGuide,HostingMap} from './HostingGuide'
import {GuideMe} from './GuideMe'
import {Practice} from './Practice'
import './desktop.css'

const ids=Object.keys(programs)
const pinned=ids.slice(0,5)
const shortcuts=[
  ['pc','This PC','explorer',drive],['explorer','File Explorer','explorer'],['iis','IIS Manager','iis'],
  ['edge','Microsoft Edge','edge'],['editor','Notepad','editor'],['powershell','PowerShell','powershell'],
  ['server','Server Manager','server']
]
const aliases={inetmgr:'iis',notepad:'editor',msedge:'edge',explorer:'explorer',powershell:'powershell','services.msc':'services',servermanager:'server'}
const themes=['Azure','Aurora','Violet']
const iconSize=17

function Clock(){
  const [date,tick]=useState(()=>new Date())
  useEffect(()=>{
    let timer
    const update=()=>{
      clearTimeout(timer)
      if(document.hidden)return
      tick(new Date())
      timer=setTimeout(update,60000-Date.now()%60000+50)
    }
    update()
    document.addEventListener('visibilitychange',update)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',update)}
  },[])
  return <time title={date.toLocaleDateString(undefined,{dateStyle:'full'})}>
    {date.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}<br/>{date.toLocaleDateString()}
  </time>
}

function Start({api,show}){
  const [query,set]=useState('')
  const term=query.trim().toLowerCase().replace(/\.exe$/,'')
  const programsFound=ids.filter(id=>programs[id][0].toLowerCase().includes(term)||aliases[term]===id)
  const results=term?api.entries.filter(e=>e.path.toLowerCase().includes(term)).slice(0,8):[]
  const open=e=>api.launch(isFolder(e)?'explorer':'editor',e.path)
  function run(e){
    e.preventDefault()
    if(term.startsWith('http://')||term.startsWith('https://')||term.startsWith('localhost'))api.launch('edge',query.trim())
    else if(programsFound.length)api.launch(programsFound[0])
    else if(results.length)open(findEntry(api.entries,query.trim())||results[0])
    else api.notify('No matching app or file on WEB01.')
  }
  return <div className="desk-start desk-flyout" role="region" aria-label="Start menu">
    <form onSubmit={run}><Search size={17}/><input type="search" autoFocus aria-label="Search apps and files" placeholder="Search apps, files or type inetmgr" value={query} onChange={e=>set(e.target.value)}/></form>
    {!!programsFound.length&&<><strong>{term?'Apps':'Pinned'}</strong>
      <div className="desk-appgrid">{programsFound.map(id=><button key={id} onClick={()=>api.launch(id)}><AppIcon id={id} size={35}/>{programs[id][0]}</button>)}</div></>}
    {!term&&<><strong>Quick access</strong>
      <div className="desk-quick">
        {[[sitesPath,'Sites'],[desktopPath,'Desktop'],[drive,'This PC']].map(([path,title])=>
          <button key={path} onClick={()=>api.launch('explorer',path)}><AppIcon id={path===drive?'pc':'folder'} size={24}/>{title}</button>)}
        <RecycleBinShortcut count={api.trash.length} size={24} onClick={()=>api.launch('explorer','recycle')}/>
      </div></>}
    {term&&<div className="desk-results">{results.map(e=><button key={e.path} onClick={()=>open(e)}>
      <AppIcon id={isFolder(e)?'folder':'file'} size={20}/>{e.path}</button>)}
      {!results.length&&!programsFound.length&&<p>{/^(https?:\/\/|localhost)/.test(term)?'Press Enter to open this address in Edge.':'No matching apps or files.'}</p>}</div>}
    <div className="desk-start-end"><span>Admin · WEB01</span><button onClick={()=>show('run')}><AppIcon id="run" size={19}/>Run…</button></div>
  </div>
}
function Run({api,hide}){
  const [error,fail]=useState('')
  return <form className="desk-flyout desk-run" aria-label="Run" onSubmit={e=>{
    e.preventDefault()
    const raw=new FormData(e.currentTarget).get('target').trim()
    const app=aliases[raw.toLowerCase().replace(/\.exe$/,'')]
    const entry=findEntry(api.entries,raw)
    if(Object.hasOwn(aliases,raw.toLowerCase().replace(/\.exe$/,'')))api.launch(app)
    else if(entry)api.launch(isFolder(entry)?'explorer':'editor',entry.path)
    else if(/^(https?:\/\/|localhost)/i.test(raw))api.launch('edge',raw)
    else fail('Try inetmgr, explorer, notepad, powershell, services.msc or a path on C:.')
  }}>
    <strong>Run</strong>
    <p>Type an app name, a folder path or a local web address.</p>
    <label>Open<input name="target" autoFocus required placeholder="inetmgr" maxLength={260}/></label>
    {error&&<p role="alert">{error}</p>}
    <div><button className="desk-action">OK</button><button type="button" onClick={hide}>Cancel</button></div>
  </form>
}

function Confirm({action,cancel,accept}){
  const ref=useRef()
  const reset=action==='reset'
  useLayoutEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close()},[])
  return <dialog ref={ref} className="desk-confirm" onCancel={cancel} aria-labelledby="desk-confirm-title">
    <h2 id="desk-confirm-title">{reset?'Reset this playground?':'Discard unsaved edits?'}</h2>
    <p>{reset?'This replaces the virtual drive, IIS settings, hosting guide and practice tasks with a fresh machine. Your course progress and guided setup stay saved.':'Your latest changes in Notepad haven’t been saved. Cancel to keep editing.'}</p>
    <div><button autoFocus onClick={cancel}>Cancel</button><button onClick={accept}>{reset?'Reset playground':'Discard edits'}</button></div>
  </dialog>
}

export default function Sandbox({leave}){
  const [machine,save]=useState(loadMachine)
  const [saved,status]=useState(!machine.unavailable)
  const [apps,setApps]=useState({})
  const [stack,order]=useState([])
  const [message,say]=useState('')
  const [dirty,setDirty]=useState(false)
  const destination=useRef('')
  const [confirm,ask]=useState('')
  const [panel,show]=useState('')
  const [pin,setPin]=useState(false)
  const [map,setMap]=useState(null)
  const [checks,reportChecks]=useState(null)
  const [expanded,setExpanded]=useState(null)
  const [locateRequest,locate]=useState(0)
  const [full,expand]=useState(false)
  const [size,measure]=useState({width:0,height:0})
  const shell=useRef(null),space=useRef(null),seq=useRef(0),expiry=useRef()
  const active=stack.at(-1)
  const menuAt=useRef({})
  const guiding=!!machine.hosting?.active
  const step=guiding&&hostingSteps[machine.hosting.position]
  const guide=step?hostingGuide(machine,step):null
  const nextApp=guide&&guide.action!==guide.id?'iis':step?.id==='file'&&(!guide.page||isFolder(guide.page))?'explorer':step?.app
  const wide=window.innerWidth>=1080&&window.innerHeight>=610
  const guideOpen=expanded??wide
  const hints=step&&machine.guideMe===true
  function toggleHints(){
    commit({guideMe:!hints})
    if(!hints&&!wide&&!step.review)setExpanded(false)
  }
  function findMove(){
    if(!wide&&!step.review)setExpanded(false)
    locate(n=>n+1)
  }
  const practice=!guiding&&machine.practice&&size.width>=840&&size.height>=420
  const canPin=window.innerWidth>=1130&&size.height>=440
  const pinnedTasks=!guiding&&pin&&canPin&&machine.practice
  const desktop=isFolder(findEntry(machine.entries,desktopPath))?listDir(machine.entries,desktopPath):[]
  const commit=patch=>save(m=>updateMachine(m,patch))
  const hide=()=>show('')
  function notify(text){
    clearTimeout(expiry.current)
    say(text)
    expiry.current=setTimeout(()=>say(''),2800)
  }
  function focus(id){
    hide()
    order(list=>list.at(-1)===id?list:[...list.filter(key=>key!==id),id])
  }
  function launch(id,value){
    if(id==='iis'&&!machine.installed){
      notify('Install the Web Server (IIS) role first.')
      return launch('server')
    }
    const intent={value,seq:++seq.current}
    setApps(previous=>({...previous,[id]:{intent,minimized:false}}))
    focus(id)
  }
  function close(id,discard=false){
    if(id==='editor'&&dirty&&!discard)return ask('editor')
    if(id==='editor')setDirty(false)
    setApps(prev=>{const next={...prev};delete next[id];return next})
    order(list=>list.filter(k=>k!==id))
  }
  function minimize(id){
    hide()
    setApps(prev=>({...prev,[id]:{...prev[id],minimized:true}}))
    order(list=>list.filter(k=>k!==id))
  }
  function toggle(id){
    if(!apps[id])return launch(id)
    if(active===id)return minimize(id)
    setApps(prev=>({...prev,[id]:{...prev[id],minimized:false}}))
    focus(id)
  }
  function minimizeAll(){
    hide()
    setApps(prev=>Object.fromEntries(Object.entries(prev).map(([key,v])=>[key,{...v,minimized:true}])))
    order([])
  }
  const {handlers,fileDrag,dragName}=useFileDrop({entries:machine.entries,launch,notify})
  const signal=event=>{if(guiding)save(m=>advanceHosting(m,event))}
  const api={...machine,commit,notify,launch,close,dirty,setDirty,fileDrag,dragName,signal,guide,active,reportChecks}
  useEffect(()=>{
    if(guiding&&active==='server')signal({type:'server'})
  },[active,guiding])
  useLayoutEffect(()=>{
    const target=space.current
    const resize=()=>measure({width:target.clientWidth,height:target.clientHeight})
    const observer=new ResizeObserver(resize)
    resize();observer.observe(target)
    shell.current.focus()
    const sync=()=>expand(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',sync)
    return ()=>{clearTimeout(expiry.current);observer.disconnect();document.removeEventListener('fullscreenchange',sync)}
  },[])
  useEffect(()=>{
    if(!machine.installed&&apps.iis)close('iis')
    if(machine.unavailable)return
    try{localStorage.setItem(machineKey,JSON.stringify(machine));status(true)}catch{status(false)}
  },[machine])
  useEffect(()=>{
    if(!dirty)return
    leave.current=route=>{destination.current=route;ask('leave')}
    function warn(e){e.preventDefault();e.returnValue=true}
    window.addEventListener('beforeunload',warn)
    return ()=>{leave.current=null;window.removeEventListener('beforeunload',warn)}
  },[dirty,leave])
  const fullscreen=async()=>{
    try{if(full)await document.exitFullscreen();else await shell.current.requestFullscreen()}
    catch{notify('Full screen isn’t available in this browser.')}
  }
  function accept(){
    if(confirm==='reset'){
      setApps({});order([]);save(newMachine());setDirty(false);hide()
      notify('Playground reset')
    }else if(confirm==='editor')close('editor',true)
    else {leave.current=null;location.hash='/'+destination.current}
    ask('')
  }
  function shortcut(e){
    if(confirm||map||e.defaultPrevented)return
    if(e.key==='Escape')hide()
    else if(e.ctrlKey&&e.altKey){
      const key=e.key.toLowerCase()
      if(key==='r')show('run')
      else if(key==='e')launch('explorer')
      else if(key==='d')minimizeAll()
      else if(key==='i')launch('iis')
      else return
      e.preventDefault()
    }
  }
  function openMenu(e){
    if(e.target.closest('.desk-window,.desk-flyout,.desk-practice'))return
    e.preventDefault()
    const box=space.current.getBoundingClientRect()
    menuAt.current={left:Math.max(4,Math.min(size.width-235,e.clientX-box.left)),top:Math.max(4,Math.min(size.height-270,e.clientY-box.top))}
    show('context')
  }
  function viewPath(stage){
    hide()
    setMap({stage})
  }
  function openGuide(hosting){
    setMap(null)
    setPin(false)
    setExpanded(true)
    commit({hosting:hosting?{...hosting,active:true}:startHosting(machine)})
  }
  function restartGuide(){
    // Keep unsaved work open and require a fresh visit to Server Manager.
    minimizeAll()
    openGuide()
    notify('Guided path restarted at step 1')
  }
  function pauseGuide(){
    commit({hosting:{...machine.hosting,active:false}})
  }
  const practiceVisible=panel==='practice'||pinnedTasks||practice&&!active
  const togglePractice=()=>{
    if(guiding)pauseGuide()
    if(practiceVisible){setPin(false);commit({practice:false});hide()}
    else{commit({practice:true});show('practice')}
  }
  return <main className="desk" {...handlers} data-guiding={guiding&&guideOpen} data-coach={step?.id} tabIndex={-1} ref={shell} data-route="sandbox" onKeyDown={shortcut} onPointerDownCapture={e=>{
    if(!e.target.closest('.desk-flyout,.desk-practice,[data-toggle]'))hide()
    if(guiding&&!wide&&guideOpen&&!e.target.closest('.hosting-guide,.hosting-map,[data-toggle]'))setExpanded(false)
  }}>
    <div className="desk-bar">
      <a aria-label="Back to course" title="Back to course" href="#/" onClick={e=>{if(dirty){e.preventDefault();destination.current='';ask('leave')}}}>
        <ArrowLeft size={17}/><img src="./stack.svg" alt=""/><span>StackLab</span>
      </a>
      <ChevronRight size={15} className="desk-sep"/>
      <h1><span>Windows </span>Playground</h1>
      <span className={'desk-saved'+(saved?'':' warn')} title={saved?'Saved to this browser':'Storage unavailable or existing save unreadable. Reset to try saving again.'}>
        {saved?<HardDrive size={15}/>:<CloudOff size={15}/>}{saved?'Saved locally':'Session only'}</span>
      <HostingButton hosting={machine.hosting} showing={!!map} onClick={()=>viewPath()}/>
      <button data-toggle aria-pressed={practiceVisible} className="desk-tasks" title="Practice tasks" aria-label="Practice tasks" onClick={togglePractice}><Target size={16}/><span>Practice tasks</span></button>
      <button title="Reset playground" aria-label="Reset playground" onClick={()=>ask('reset')}><RotateCcw size={iconSize}/></button>
      {document.fullscreenEnabled&&<button title={full?'Exit full screen':'Full screen'} aria-label={full?'Exit full screen':'Full screen'} onClick={fullscreen}>
        {full?<Minimize size={iconSize}/>:<Maximize size={iconSize}/>}</button>}
    </div>
    <div className={'desk-wall theme'+machine.wall} style={{backgroundImage:'url(./art/desktop.webp)'}}/>
    <div className={'desk-space'+(pinnedTasks?' with-practice':'')} ref={space} onContextMenu={openMenu}>
      <div className="desk-mark" aria-hidden="true"><i/><i/><i/><i/></div>
      <div className="desk-shortcuts">
        {shortcuts.map(([icon,label,id,path])=><button key={icon} data-shortcut={id} onClick={()=>launch(id,path)} title={label}><AppIcon id={icon}/><span>{label}</span></button>)}
        <RecycleBinShortcut count={machine.trash.length} data-shortcut="explorer" onClick={()=>launch('explorer','recycle')}/>
        {desktop.map(e=><button key={e.path} {...fileDrag(e)} title={e.path} onClick={()=>launch(isFolder(e)?'explorer':'editor',e.path)}>
          <AppIcon id={isFolder(e)?'folder':'file'}/><span>{basename(e.path)}</span></button>)}
      </div>
      {ids.map(id=>apps[id]&&<AppWindow key={id} item={apps[id]} id={id} size={size} active={active===id}
        rank={stack.indexOf(id)} api={api} focus={focus} minimize={minimize}/>)}

      {panel==='start'&&<Start api={api} show={show}/>}
      {panel==='run'&&<Run api={api} hide={hide}/>}
      {panel==='context'&&<div className="desk-flyout desk-context" style={menuAt.current}>
        <button onClick={()=>launch('explorer',desktopPath)}><AppIcon id="explorer" size={20}/>Open Desktop folder</button>
        <button onClick={()=>launch('editor','new')}><AppIcon id="editor" size={20}/>New text document</button>
        <button onClick={()=>show('run')}><AppIcon id="run" size={20}/>Run…</button>
        <button onClick={minimizeAll}><PanelBottom size={18}/>Show desktop</button>
        <button onClick={()=>{commit({wall:(machine.wall+1)%3});hide()}}><Palette size={18}/>Wallpaper · {themes[(machine.wall+1)%3]}</button>
      </div>}
      {message&&<div className="desk-toast" role="status">{message}<button aria-label="Dismiss" onClick={()=>say('')}><X size={16}/></button></div>}
    </div>
    {practiceVisible&&<Practice api={api} dismiss={togglePractice} canPin={canPin} pinned={pinnedTasks} togglePin={()=>setPin(!pin)}/>}
    {guiding&&<HostingGuide api={api} toggleHints={toggleHints} locate={findMove} active={active} checks={checks&&checks.id===step?.id?checks:null} view={viewPath} pause={pauseGuide}
      expanded={guideOpen} expand={()=>setExpanded(!guideOpen)}
      launch={(...args)=>{if(!wide)setExpanded(false);launch(...args)}}/>}
    {map&&<HostingMap api={api} initial={map.stage} close={()=>setMap(null)}
      resume={()=>openGuide(machine.hosting)} restart={restartGuide}/>}
    <div className="desk-dock">
      <button className="desk-machine" title="Open Server Manager" onClick={()=>launch('server')}><Monitor size={17}/><span>WEB01</span><i className={machine.running?'on':''}/><small>{machine.running?'IIS online':machine.installed?'Service off':'IIS off'}</small></button>
      <div className="desk-launchers">
        <button aria-label="Start" title="Start" data-toggle aria-expanded={panel==='start'} onClick={()=>show(panel==='start'?'':'start')}><AppIcon id="start" size={32}/></button>
        <button aria-label="Search" title="Search apps and files" data-toggle onClick={()=>show('start')}><Search size={22}/></button>
        {ids.filter(id=>pinned.includes(id)||apps[id]||hints&&id==='server').map(id=>
          <button key={id} data-id={id} data-next={id===nextApp&&id!==active} title={programs[id][0]} aria-label={programs[id][0]} aria-pressed={active===id}
            className={apps[id]?'open':''} onClick={()=>toggle(id)}><AppIcon id={id} size={30}/></button>)}
      </div>
      <div className="desk-tray">
        <button aria-label="Run" title="Run (Ctrl + Alt + R)" data-toggle onClick={()=>show(panel==='run'?'':'run')}><ExternalLink size={16}/></button>
        <Clock/>
        <button aria-label="Show desktop" title="Show desktop" className="desk-show" onClick={minimizeAll}/>
      </div>
    </div>
    {hints&&!map&&!confirm&&!panel&&!dragName&&<GuideMe api={api} step={step}
      sheet={guideOpen&&!wide} locateRequest={locateRequest}/>}
    {confirm&&<Confirm action={confirm} accept={accept} cancel={()=>ask('')}/>}
  </main>
}
