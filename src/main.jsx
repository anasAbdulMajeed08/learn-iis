import {Component,Suspense,lazy,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowRight,BookOpen,BookText,Bookmark,Brain,ChartNoAxesCombined,Check,ChevronDown,Download,FlaskConical,Search,Upload,Zap,MonitorCog,Globe2,Disc3} from 'lucide-react'
import './style.css'
import './study.css'
import {tasks} from './manager/tasks'
import {Preview} from './Trace'
import {Gallery} from './Examples'
import fieldwork from './course/fieldwork'
import {stats,modules,storageKey,empty,path,pad,activityLabel,bank} from './model'
import {Context,Modal,useCourse,go} from './ui'
import glossary from './course/glossary'
import {Home,Progress} from './Home'
import {Lesson,DeepDive} from './Study'
import {Quizzes,QuizPage} from './Quiz'
import {Labs,LabPage} from './Labs'
import {Roadmap,GuideRibbon} from './guide/Guide'
import {guideRoutes,guideKeys,guideFields,mapRoutes,plan} from './guide/plan'
import {desktopSteps} from './guide/desktopSteps'
import {shellSteps} from './guide/shell'
import {cases} from './guide/cases'
import {bridges} from './guide/bridges'
import {setupRoute,setupFields,screens,setupCount,bindingStep} from './setup/model'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/ibm-plex-mono/latin-500.css'

const Sandbox=lazy(()=>import('./sandbox/Sandbox.jsx'))
const Setup=lazy(()=>import('./setup/Setup').then(m=>({default:m.Setup})))
const Manager=lazy(()=>import('./manager/Manager').then(m=>({default:m.Manager})))
const Training=lazy(()=>import('./guide/Training').then(m=>({default:m.Training})))
const Capstone=lazy(()=>import('./guide/Capstone').then(m=>({default:m.Capstone})))
class WorkspaceBoundary extends Component{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){window.stackLaunch.failed()}
  render(){
    if(!this.state.failed)return this.props.children
    return <div role="alert" className="workspace-error">
      <h2>Couldn’t open the workspace</h2>
      <p>Reload to try again. Saved progress stays in this browser.</p>
      <div className="actions"><button className="btn primary" onClick={()=>location.reload()}>Reload</button><a className="btn ghost" href="#/">Back to course</a></div>
    </div>
  }
}
function Opening({route}){
  useLayoutEffect(()=>{window.stackLaunch.pending(route)},[route])
  return null
}
function Opened({route,animations}){
  useLayoutEffect(()=>{window.stackLaunch.mounted(route,animations)},[route,animations])
  return null
}

function Header({active,workspace}){
  const {data,setDialog}=useCourse()
  const {xp}=stats(data)
  const percent=active==='setup'?Math.round(100*(data.setup?.done.length||0)/setupCount):data.guided?plan(data).percent:stats(data).percent
  const lab=workspace?'setup':data.managerLast||1
  return <header><div className="wrap top">
    <a className="brand" href="#/" aria-label="StackLab home"><img src="./stack.svg" alt=""/>StackLab</a>
    <nav aria-label="Main">
      {[['','Learn',BookOpen],['setup','Setup',Disc3],['manager/'+lab,'Manager',MonitorCog],['browser/'+lab,'Browser',Globe2],['labs','Labs',FlaskConical],['quizzes','Quizzes',Brain],['progress','Progress',ChartNoAxesCombined]].map(([url,title,Icon])=>
        <a key={title} href={'#/'+url} aria-current={url.split('/')[0]===active?'page':undefined}><Icon/>{title}{url==='progress'&&<small className="header-percent" title={active==='setup'?'Setup progress':data.guided?'Guided path progress':'Core course progress'}>{percent}%</small>}</a>
      )}
    </nav>
    <div className="utility">
      <button className="icon" title="Search course (⌘ K)" aria-label="Search course" onClick={()=>setDialog('search')}><Search size={21}/></button>
      <a className="icon bookmark-link" href="#/bookmarks" aria-label="Bookmarks" title="Bookmarks"><Bookmark size={20}/></a>
      <div className="line"/>
      <a className="xp" href="#/progress" title="Experience points"><Zap size={18} fill="currentColor"/>{xp} XP</a>
      <button className="profile" title="Learner profile" aria-label="Learner profile" onClick={()=>setDialog('profile')}><img src="./art/profile.webp" alt=""/><ChevronDown size={14}/></button>
    </div>
  </div></header>
}
const comparisons=new Map(bridges.map(b=>[b.path,b.ubuntu+' '+b.windows]))
const courseSearch=[
  ['Windows Playground','Free play · Windows desktop','sandbox','File Explorer Notepad IIS Manager Browser PowerShell Sandbox'],
  ['Setup simulator','Windows Server to a working IIS website','setup','Installation wizard, boot, localhost, port'],
  ...screens().filter(s=>s.phase===0||s.phase===3&&s.index<=2).map(s=>[s.title,'Setup simulator · '+s.screen,'setup/'+s.id,s.instruction+' '+s.why]),
  ['Your guided path','Ubuntu VPS to IIS','guide','Start at step 0 Windows Server'],
  ...[desktopSteps,shellSteps].flatMap((steps,id)=>steps.map((s,i)=>[
    s.title,(id?'PowerShell':'Windows desktop')+' · Step '+pad(i+1),'guide/'+id+'/'+(i+1),
    [s.ubuntu,s.why,s.instruction,s.command,s.hint].join(' ')
  ])),
  ...modules.flatMap(m=>[...m.lessons,{...m.extra,path:'dive/'+m.id}].map(l=>[
    l.title,(l.id?'Module ':'Deep dive ')+pad(m.id)+' · '+m.title,l.path,
    [l.lead,l.example?.code,comparisons.get(l.path),...l.sections.map(s=>s.title+' '+s.body)].join(' ')
  ])),
  ...cases.map(c=>[c.headline,'Final challenge · '+c.title,'capstone/'+c.id,c.brief+' '+c.bridge])
]
function SearchBox({close,term}){
  const [tab,setTab]=useState(term!=null?'Glossary':'Course')
  const [value,set]=useState(term||'')
  const query=value.toLowerCase().trim()
  const match = s=>s.toLowerCase().includes(query)
  const results = tab==='Manager'?tasks.map((t,i)=>[t.title,'Task '+pad(i+1)+' · '+modules[i].title,'manager/'+(i+1),t.steps.map(s=>s.text).join(' ')]):tab==='Course'?courseSearch
    :glossary.map(([t,d,i,l])=>[t,d,'lesson/'+i+'/'+l,''])
  const filtered=results.filter(([t,s,p,body])=>match(t+' '+s+' '+body)).sort(([a,x],[b,y])=>(Number(b.toLowerCase()===query)-Number(a.toLowerCase()===query))*4+Number(match(b))*2+Number(match(y))-Number(match(a))*2-Number(match(x)))
  const visit = key=>{close();go(key)}
  return <Modal onClose={close} label="Search course" className="search-dialog">
    <div className="search-field"><Search/><input autoFocus type="search" placeholder={tab==='Course'?'Find a lesson, subject or command…':tab==='Manager'?'Find a practice task…':'Look up an IIS term…'} aria-label="Search" value={value} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&filtered.length)visit(filtered[0][2])}}/></div>
    <div className="tabs">{['Course','Glossary','Manager'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}<small>{filtered.length} results</small></div>
    <div className="search-results" key={query+tab}>
      {filtered.map(([t,d,p])=><button key={t} onClick={()=>visit(p)}>
        <div><b>{t}</b><span>{d}</span>{tab==='Glossary'&&<em>Lesson · {activityLabel(p)}</em>}</div><ArrowRight/>
      </button>)}
      {!filtered.length&&<p className="empty">No matches. Try another term or switch tabs.</p>}
    </div>
  </Modal>
}
function validate(input) {
  const d={...empty,...input}
  const validKeys=path.concat(modules.map(m=>'module/'+m.id))
  if(!Array.isArray(input.done)||!Array.isArray(input.saved)||!Array.isArray(d.missed)||typeof d.name!=='string'||!['grid','list'].includes(d.view)||typeof d.last!=='string'||
    !d.done.every(k=>path.includes(k))||!d.saved.every(k=>validKeys.includes(k))||
    ![d.scores,d.attempts].every(x=>x && typeof x==='object' && Object.values(x).every(n=>Number.isInteger(n)&&n>=0))) throw Error('Invalid progress')
  const missed=[...new Set(d.missed)].filter(p=>bank.some(q=>q.prompt===p))
  const practical=fieldwork.flatMap((f,i)=>f.steps.map((_,j)=>(i+1)+'/'+(j+1)))
  const ids=modules.map(m=>m.id)
  const managerDone=ids.filter(id=>Array.isArray(d.managerDone)&&d.managerDone.includes(id))
  const managerLast=ids.includes(d.managerLast)?d.managerLast:null
  const practicalDone=practical.filter(id=>Array.isArray(d.practicalDone)&&d.practicalDone.includes(id))
  return {...d,...guideFields(d),setup:setupFields(d.setup),managerDone,managerLast,practicalDone,missed,done:[...new Set(d.done)],saved:[...new Set(d.saved)],name:d.name.slice(0,30)}
}
function Profile({close}){
  const {data,update,setDialog,notify}=useCourse()
  const [imported,setImported]=useState()
  const [error,setError]=useState(false)
  const download=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
    link.download='stacklab-iis-progress.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  return <Modal onClose={close} label="Learner profile" className="settings">
    <img src="./art/profile.webp" alt=""/><h2>Learner profile</h2>
    <label>Display name<input type="text" value={data.name} placeholder="Your name" maxLength={30} onChange={e=>update({name:e.target.value})}/></label>
    <label className="toggle"><input type="checkbox" checked={data.motion} onChange={e=>update({motion:e.target.checked})}/>Interface animations</label>
    <div className="settings-links">
      <button onClick={()=>setDialog('glossary')}><BookText/>Glossary</button>
      <a href="#/bookmarks" onClick={close}><Bookmark/>Bookmarks</a>
    </div>
    <p>Your progress is saved in this browser. Export a copy before switching browsers, moving the course file or clearing site data.</p>
    <div className="actions"><button className="btn ghost" onClick={download}><Download/>Export</button>
    <label className="btn ghost"><Upload/>Import<input type="file" accept=".json" onChange={async e=>{
      const file=e.target.files[0]
      if(!file) return
      try{ setImported(validate(JSON.parse(await file.text())));setError(false) }
      catch{ setError(true);setImported(null) }
      e.target.value=''
    }}/></label></div>
    {error&&<p role="alert">Choose a valid StackLab progress file.</p>}
    {imported&&<><p>Replace current progress with {plan(imported).finished} guided steps, {imported.setup.done.length} setup screens and {imported.saved.length} bookmarks?</p><button className="btn primary" onClick={()=>{update(imported);close();notify('Progress imported')}}>Replace progress<Check/></button></>}
  </Modal>
}
function current(){
  const route=window.location.hash.replace(/^#\/?/,'')
  if(route==='sandbox'||setupRoute(route)||route==='manager/setup'||route==='browser/setup')return route
  if(route==='guide'||route==='capstone'||mapRoutes.has(route)||guideRoutes.has(route))return route
  if(route==='manager'||route==='browser')return route+'/'+(load().managerLast||1)
  return [...path,...modules.flatMap(m=>['dive/'+m.id,'manager/'+m.id,'browser/'+m.id]),'labs','quizzes','progress','bookmarks','review','mistakes'].includes(route)?route:''
}
function load(){
  try{const json=localStorage.getItem(storageKey);return json?validate(JSON.parse(json)):empty}catch{return empty}
}
function App(){
  const [route,setRoute]=useState(current)
  const [dialog,setDialog]=useState(null)
  const [data,setData]=useState(load)
  const [message,setMessage]=useState('')
  const [storageError,setStorageError]=useState(false)
  const timer=useRef()
  const previousRoute=useRef()
  const leavePlayground=useRef()
  useEffect(()=>{previousRoute.current=route},[route])
  const notify=msg=>{clearTimeout(timer.current);setMessage(msg);timer.current=setTimeout(()=>setMessage(''),2600)}
  const update=changes=>setData(d=>({...d,...changes}))
  const mark=key=>setData(d=>!guideKeys.includes(key)||d.guideDone.includes(key)?d:{...d,guideDone:[...d.guideDone,key]})
  function complete(key,extra={}){
    setData(d=>({...d,...extra,done:d.done.includes(key)?d.done:[...d.done,key]}))
    if(!data.done.includes(key)) notify('+'+(key.startsWith('lesson')?20:50)+' XP earned')
  }
  useEffect(()=>{
    const onHash=()=>{
      const next=current()
      if(next!=='sandbox'&&leavePlayground.current){
        leavePlayground.current(next)
        history.replaceState(null,'','#/sandbox')
        return
      }
      setDialog(null)
      setRoute(next)
    }
    const onKey=e=>{if(previousRoute.current!=='sandbox'&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setDialog('search')}}
    window.addEventListener('hashchange',onHash)
    document.addEventListener('keydown',onKey)
    return ()=>{clearTimeout(timer.current);window.removeEventListener('hashchange',onHash);document.removeEventListener('keydown',onKey)}
  },[])
  useEffect(()=>{
    try{localStorage.setItem(storageKey,JSON.stringify(data))}catch{setStorageError(true)}
    document.documentElement.classList.toggle('reduce',!data.motion)
  },[data])
  useLayoutEffect(()=>{
    const title=path.includes(route)||route.startsWith('dive/')?activityLabel(route):({sandbox:'Windows Playground',progress:'Your progress',quizzes:'Quizzes',labs:'Interactive labs',bookmarks:'Bookmarks',review:'Mixed practice',mistakes:'Review mistakes'})[route]
    document.title=(route.startsWith('manager/')?'IIS Manager · ':route.startsWith('browser/')?'Browser lab · ':title?title+' · ':'')+'IIS Mastery · StackLab'
    if(/^(guide|capstone)(\/|$)/.test(route)){
      document.title=(route.startsWith('guide')?'Guided path':'Beacon migration')+' · IIS Mastery · StackLab'
      update({guided:true})
    }
    if(/^setup(\/|$)/.test(route))document.title='Setup simulator · IIS Mastery · StackLab'
    if(/^(browser|manager)\/\d+$/.test(route))update({managerLast:Number(route.split('/')[1])})
    if(route.startsWith('setup/')&&previousRoute.current?.startsWith('setup'))return
    if(path.includes(route))update({last:route})
    window.scrollTo(0,0)
    document.querySelector('main')?.focus({preventScroll:true})
  },[route])
  const [kind,id,num]=route.split('/')
  const workspace=id==='setup'&&!!data.setup?.port
  const m=workspace?modules[1]:modules[id-1]
  const consoleView=kind==='manager'||kind==='browser'
  const active=({guide:'',capstone:'',lesson:'',dive:'',lab:'labs',quiz:'quizzes',review:'quizzes',mistakes:'quizzes'})[kind]??kind
  const close=()=>setDialog(null)
  const loading=<Opening route={route}/>
  const opened=<Opened route={route} animations={data.motion}/>
  if(kind==='sandbox')return <WorkspaceBoundary><Suspense fallback={loading}><Sandbox leave={leavePlayground}/>{opened}</Suspense></WorkspaceBoundary>
  return <Context.Provider value={{data,update,complete,notify,setDialog,dialog,route,mark}}>
    <Header active={active} workspace={workspace||kind==='setup'&&data.setup?.port}/>
    {storageError&&<p className="storage-warning">Browser storage is unavailable. Export progress from your profile before closing.</p>}
    <main className="wrap" data-route={route} key={consoleView?'server/'+id+(workspace?data.setup.port+'-'+data.setup.times[bindingStep]:''):kind==='capstone'||kind==='setup'?kind:route} tabIndex={-1}>
      <WorkspaceBoundary key={consoleView?id:kind}><Suspense fallback={loading}>
      {!kind&&<Home/>}
      {(kind==='setup'||id==='setup'&&!workspace)&&<Setup/>}
      <GuideRibbon/>
      {kind==='guide'&&(num?<Training stage={+id} index={+num-1}/>:<Roadmap/>)}
      {kind==='capstone'&&<Capstone/>}
      {consoleView&&m&&<Manager m={m} browser={kind==='browser'} setup={workspace?data.setup:null}/>}
      {kind==='lesson'&&<Lesson m={m} lesson={m.lessons[num-1]}/>}
      {kind==='dive'&&<DeepDive m={m}/>}
      {kind==='lab'&&<LabPage m={m}/>}
      {kind==='labs'&&<Labs/>}
      {kind==='quizzes'&&<Quizzes/>}
      {['quiz','review','mistakes'].includes(kind)&&<QuizPage m={m}/>}
      {['progress','bookmarks'].includes(kind)&&<Progress savedOnly={kind==='bookmarks'}/>}
      {opened}
      </Suspense></WorkspaceBoundary>
    </main>
    <footer className="wrap"><span>StackLab &nbsp; / &nbsp; Microsoft IIS 10.0</span><button onClick={()=>setDialog('glossary')}><BookText size={16}/>IIS glossary</button></footer>
    {dialog==='preview'&&<Preview close={close}/>}
    {dialog?.gallery&&<Gallery m={modules[dialog.gallery-1]} initialId={dialog.initialId} onClose={close}/>}
    {dialog==='profile'&&<Profile close={close}/>}
    {(dialog==='search'||dialog==='glossary'||dialog?.term)&&<SearchBox key={dialog?.term||dialog} close={close} term={dialog==='glossary'?'':dialog?.term}/>}
    <div role="status" className={message?'toast show':'toast'}>{message&&<><Check size={18}/>{message}</>}</div>
  </Context.Provider>
}
window.stackLaunch.start()
createRoot(document.getElementById('root')).render(<WorkspaceBoundary><App/></WorkspaceBoundary>)
