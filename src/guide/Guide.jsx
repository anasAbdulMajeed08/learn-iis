import {useState} from 'react'
import {Monitor,SquareTerminal,Server,ShieldCheck,Network,Trophy,ArrowRight,ChevronDown,ChevronRight,Check,Map,BookOpen,Globe2,FlaskConical,Brain,Microscope,MonitorCog,Pause,CheckCircle2,Route} from 'lucide-react'
import {useCourse,Meter} from '../ui'
import {modules,pad} from '../model'
import {stages,guideItems,plan,isComplete,nextGuide} from './plan'
import './guide.css'
import {SetupLink} from '../setup/SetupLink'

const icons=[Monitor,SquareTerminal,Server,ShieldCheck,Network,Trophy]
const types={Lesson:BookOpen,Manager:MonitorCog,Browser:Globe2,Lab:FlaskConical,'Deep dive':Microscope,Quiz:Brain,Case:Trophy,Terminal:SquareTerminal,Desktop:Monitor}
export function Monument({stage:s,done}){
  const Icon=done?Check:icons[s.id]
  return <span className="route-symbol" aria-hidden="true">
    <svg viewBox="0 0 102 78" fill="none">
      <path d="M4 55l47 20 47-20-47-19z" fill="currentColor" fillOpacity=".07" stroke="currentColor" strokeOpacity=".27"/>
      <path d="M7 47v6l44 19 44-19v-6" stroke="currentColor" strokeOpacity=".45" fill="#10151b"/>
      <path d="M7 47l44 19 44-19-44-18z" stroke="currentColor" strokeOpacity=".7" fill="currentColor" fillOpacity=".18"/>
      <path d="M16 46l35 15 35-15-35-14z" stroke="currentColor" strokeOpacity=".44"/>
      <path d="M39 64l12 5 12-5" stroke="currentColor" strokeWidth="2.4"/>
      <path d="M23 45V6h56v39L51 57z" fill="currentColor" fillOpacity=".06"/>
      <path d="M23 45V13m56 32V13" stroke="currentColor" strokeDasharray="1 4" strokeOpacity=".5"/>
    </svg>
    <Icon size={34} strokeWidth={1.65}/>
  </span>
}
function Road({selected}){
  const {data}=useCourse()
  const {target}=plan(data)
  return <div className="route-stations">
    {stages.map(s=>{
      const entries=guideItems.filter(i=>i.stage===s.id)
      const n=entries.filter(i=>isComplete(data,i)).length
      const done=n===entries.length
      return <a key={s.id} style={{'--tone':s.color}} href={'#/guide/'+s.id}
        aria-current={selected===s.id?'step':undefined} className={(target?.stage===s.id?'here ':'')+(done?'ready':'')}>
        <Monument stage={s} done={done}/>
        <div><strong>{s.label}</strong><small>{done?'Complete':n?n+' / '+entries.length:'Stage '+pad(s.id)}</small></div>
      </a>
    })}
  </div>
}
export function HomeRoad({compact=false}){
  const {data}=useCourse()
  const {target,finished,total}=plan(data)
  return <section className={'pathboard'+(compact?' compact':'')} aria-label="Guided path">
    <div className="route-lead">
      <div><div className="eyebrow"><Route size={15}/>Guided path</div><h2>{target?finished?'Continue your path':'From Ubuntu VPS to IIS':'All stages complete'}</h2>
        <p>{finished?finished+' of '+total+' steps complete'+(target?' · Next up, '+target.title:''):'New to Windows? Start on a simulated desktop and learn by doing.'}</p>
      </div>
      <div className="route-links">
        <a className="btn ghost" href="#/guide"><Map/>View path</a>
        {(compact||!data.guided&&!!finished)&&target&&<a className="btn primary" href={'#/'+(data.guided||target.stage<2?target.route:'guide')}>{target.route==='guide/0/1'?'Start at step 0':'Resume guide'}<ArrowRight/></a>}
      </div>
    </div>
    {compact?<Meter value={finished} max={total}/>:<Road/>}
  </section>
}
function EntryList({entries}){
  const {data}=useCourse()
  const next=entries.find(i=>!isComplete(data,i))
  return <div className="stage-actions">
    {entries.map(e=>{
      const Icon=types[e.kind]
      const done=isComplete(data,e)
      return <a key={e.route} href={'#/'+e.route} className={done?'achieved':e===next?'up-next':''}>
        {done?<CheckCircle2 aria-label="Complete" size={17}/>:<Icon size={17}/>}
        <small>{e.stage<2?pad(e.id):e.kind}</small><b>{e.title}</b><ChevronRight size={16}/>
      </a>
    })}
  </div>
}
export function Roadmap(){
  const {data,route,update}=useCourse()
  const {finished,total,target,percent}=plan(data)
  const id=Number(route.split('/')[1]??target?.stage??5)
  const stage=stages[id]
  const list=guideItems.filter(i=>i.stage===id)
  const remaining=list.filter(i=>!isComplete(data,i))
  const next=remaining[0]||target
  const goNext=next?.route||'progress'
  const group=id>=2&&id<=4
  const [open,toggle]=useState(remaining[0]?.id||list[0].id)
  return <div className="roadmap" style={{'--tone':stage.color}}>
    <div className="map-heading"><div><div className="eyebrow"><Route size={16}/>Ubuntu VPS to IIS</div>
      <h1>{target?'Your guided path':'Path complete'}<span className="lime">.</span></h1></div>
      <div><b>{finished} / {total} steps</b><span>{percent}%</span><Meter value={finished} max={total}/></div>
    </div>
    <Road selected={id}/>
    {id===0&&<SetupLink/>}
    <div className="road-details">
      <aside><div className="eyebrow">Stage {pad(id)} · {list.length-remaining.length}/{list.length}</div>
        <h2>{stage.title}</h2><p>{stage.description}</p>
        <a className="btn primary" href={'#/'+goNext}>{!next?'See progress':!remaining.length?'Continue path':remaining.length===list.length?'Start stage':'Continue stage'}<ArrowRight/></a>
        {next&&<small>Next · {next.title}</small>}
        <a className="back" href="#/" onClick={()=>update({guided:false})}><Pause/>Pause guide and browse freely</a>
      </aside>
      <div className="road-list">
        {group?modules.filter(m=>list.some(i=>i.id===m.id)).map(m=>{
          const entries=list.filter(i=>i.id===m.id)
          return <div className="road-module" key={m.id}>
            <button onClick={()=>toggle(m.id===open?0:m.id)} aria-expanded={open===m.id}>
              <small>{pad(m.id)}</small><strong>{m.title}</strong>
              <span>{entries.filter(i=>isComplete(data,i)).length}/{entries.length}</span><ChevronDown size={18}/>
            </button>
            {open===m.id&&<EntryList entries={entries}/>}
          </div>
        }):<div className="road-module"><EntryList entries={list}/></div>}
      </div>
    </div>
  </div>
}
export function GuideRibbon(){
  const {data,route,update}=useCourse()
  if(!data.guided||route.startsWith('guide'))return null
  const here=guideItems.find(i=>i.route===route)
  if(!here&&!route.startsWith('capstone'))return null
  const stage=here?.stage??5
  const entries=guideItems.filter(i=>i.stage===stage)
  const count=entries.filter(i=>isComplete(data,i)).length
  const done=stage===5?count===entries.length:isComplete(data,here)
  const next=stage===5?{route:'guide',title:'View your path'}:nextGuide(data,route)
  return <div className="guide-ribbon" style={{'--tone':stages[stage].color}}>
    <a href={'#/guide/'+stage}><Map size={16}/>Guided path<ChevronRight size={14}/><b>{stages[stage].label}</b></a>
    <span>{count} / {entries.length}</span><Meter value={count} max={entries.length}/>
    {done&&<a className="ribbon-next" href={'#/'+next.route}>Next · {next.title}<ArrowRight size={15}/></a>}
    <button onClick={()=>update({guided:false})} title="Pause guide" aria-label="Pause guide"><Pause size={15}/></button>
  </div>
}
