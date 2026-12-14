import {useState} from 'react'
import { ArrowRight, ArrowUpRight, BookOpen, Bookmark, Brain, ChartNoAxesColumnIncreasing, Check, CheckCircle2, ChevronDown, ChevronRight, CirclePlay, Clock3, FlaskConical, Layers, LayoutGrid, List, ListFilter, MonitorCog, Trophy, Zap } from 'lucide-react'
import {modules,levels,stats,resume,pad,activityLabel,path} from './model'
import {Art,SaveButton,ModuleDialog,PageHead,Meter,useCourse} from './ui'
import './progress.css'
import {SetupLink} from './setup/SetupLink'
import {HomeRoad} from './guide/Guide'
import {plan,moduleRoutes,routeDone} from './guide/plan'

export function ActivityMeter({steps,label,current=-1,showCount=false}){
  const count=steps.filter(s=>s===true||s==='missed').length
  return <span className="activity-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={count}>
    <span className="activity-track">{steps.map((state,i)=>
      <span key={i} className={state==='missed'?'missed':state?'finished':current===i?'active':''}/>
    )}</span>
    {showCount&&<span className="activity-count">{count}/{steps.length}</span>}
  </span>
}

export function SectionProgress({title,keys,verb='activities',children}){
  const {data}=useCourse()
  const count=keys.filter(k=>routeDone(data,k)).length
  return <div className="section-title track-heading">
    <div className="track-title"><h2>{title}</h2>
      <a href="#/progress" className="track-total" title="View progress">
        <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="none" stroke="#42474f"/>
          <circle cx="10" cy="10" r="8" fill="none" stroke="var(--lime)" pathLength="100" strokeDasharray={100*count/keys.length+' 100'} transform="rotate(-90 10 10)"/>
        </svg>
        {count} of {keys.length} {verb}
      </a>
    </div>
    {children}
  </div>
}

function managerRoute(data){
  const done=data.managerDone||[]
  const last=data.managerLast||1
  const remaining=modules.filter(m=>!done.includes(m.id))
  const id=remaining.find(m=>m.id>=last)?.id||remaining[0]?.id||last
  return '#/manager/'+id
}

function Hero(){
  const {data,setDialog}=useCourse()
  const guided=data.guided||(!data.done.length&&!data.guideDone.length)
  const {target}=plan(data)
  const next=guided?target?.route||'progress':resume(data)
  const started=guided?target?.route!=='guide/0/1':!!data.last||data.done.length>0
  const action=next==='progress'?'View progress':guided?(started?'Resume guide':'Start at step 0'):(started?'Continue learning':'Start learning')
  const nextTitle=guided?target?.title||'Path complete':activityLabel(next)
  return <section className="hero">
    <div className="hero-scene" aria-hidden="true"><img src="./art/server.webp" alt=""/><div className="sparkles">{Array.from({length:20},(_,i)=><i key={i} style={{left:(i*137)%95+3+'%', top:(i*83)%90+4+'%',animationDelay:(-i*.71)+'s'}}/>)}</div></div>
    <div className="hero-copy">
      <div className="eyebrow"><i/>Ubuntu VPS to Windows Server</div>
      <h1>IIS Mastery<span className="lime">.</span></h1>
      <p>Bring your Linux hosting skills to Windows. Learn the desktop, publish your first IIS site and keep it running in production.</p>
      <div className="hero-stats meta">
        <span><Layers/>12 modules</span><span><BookOpen/>48 lessons</span><span><FlaskConical/>12 labs</span><span><Brain/>12 quizzes</span>
      </div>
      <div className="actions">
        <a href={'#/'+next} className="btn primary" title={nextTitle}>{action} <ArrowRight size={20}/></a>
        <button className="btn ghost" onClick={()=>setDialog('preview')}><CirclePlay size={19}/>Course preview</button>
      </div>
      {started&&target&&next!=='progress'&&<a className="next-activity" href={'#/'+next}><span>Up next</span>{nextTitle}<ChevronRight size={15}/></a>}
    </div>
    <a href="#/setup" className="open-manager" title="Setup simulator · Install Windows Server and test your first website">
      <span><MonitorCog size={17}/>{data.setup?.done.length?'Resume setup':'Setup simulator'}<ArrowUpRight size={16}/></span>
    </a>
  </section>
}
export function Filters({level,setLevel,view,setView}){
  return <div className="filters">
    <label className="select"><ListFilter size={17}/>{level}<ChevronDown size={15}/>
      <select aria-label="Filter by level" value={level} onChange={e=>setLevel(e.target.value)}>
        {['All levels',...levels].map(l=><option key={l}>{l}</option>)}
      </select>
    </label>
    {setView&&<div className="switcher">
      {[['grid',LayoutGrid],['list',List]].map(([v,Icon])=><button key={v} onClick={()=>setView(v)} aria-label={v+' view'} aria-pressed={view===v} className="icon"><Icon size={17}/></button>)}
    </div>}
  </div>
}
function Module({m,onSelect}) {
  const {data}=useCourse()
  const steps=moduleRoutes(data,m).map(p=>routeDone(data,p))
  return <article className={'module palette-'+(m.id-1)%4}>
    <Art id={m.id}/>
    <div className="module-index">{pad(m.id)}</div>
    <SaveButton path={'module/'+m.id}/>
    <div className="module-info">
      <div className="level"><ChartNoAxesColumnIncreasing size={14} strokeWidth={2.8}/>{m.level}
        <ActivityMeter steps={steps} label={m.title+' activities complete'} showCount/>
      </div>
      <h3><button onClick={onSelect}>{m.title}</button></h3>
      <p>{m.summary}</p>
      <div className="meta">
        <span><BookOpen/>4 lessons</span><span><Clock3/>{m.minutes} min</span>
      </div>
    </div>
    <div className="module-arrow">{steps.every(Boolean)?<Check className="lime"/>:<ArrowUpRight/>}</div>
  </article>
}
export function Home(){
  const {data,update,dialog,setDialog}=useCourse()
  const [level,setLevel]=useState('All levels')
  const visible=modules.filter(m=>m.level===level||level==='All levels')
  return <>
    <Hero/>
    <a href="#/sandbox" className="play-launch">
      <span className="play-preview" style={{backgroundImage:'url(./art/desktop.webp)'}} aria-hidden="true"><i/></span>
      <div><strong>Windows Playground</strong><em>Free play</em>
        <p>Create files, configure IIS and browse your sites on a simulated desktop.</p></div>
      <span className="btn ghost">Launch desktop<ArrowUpRight size={17}/></span>
    </a>
    <HomeRoad/>
    <section className="path">
      <SectionProgress title="All modules" keys={visible.flatMap(m=>moduleRoutes(data,m))}>
        <Filters level={level} setLevel={setLevel} view={data.view} setView={v=>update({view:v})}/>
      </SectionProgress>
      <div className={'modules '+data.view}>{visible.map(m=><Module key={m.id} m={m} onSelect={()=>setDialog(m)}/>)}</div>
    </section>
    <section className="deep-path">
      <div className="section-title"><h2>Deep dives</h2><small>{data.guided?'Scenario checks':'Optional reading'}</small></div>
      <div className="deep-links">{visible.map(m=><a key={m.id} className="panel" href={'#/dive/'+m.id}>
        <Art id={m.id}/><span>{m.extra.title}</span><ChevronRight size={17}/>
      </a>)}</div>
    </section>
    {dialog?.id&&<ModuleDialog m={dialog} onClose={()=>setDialog(null)}/>}
  </>
}

function ConsoleProgress(){
  const {data}=useCourse()
  const done = modules.map(m=>data.managerDone?.includes(m.id)??false)
  const count = done.filter(Boolean).length
  return <section className="panel console-summary">
    <div className="console-icon"><MonitorCog size={24}/></div>
    <div>
      <h3>IIS Manager practice</h3>
      <p>{count} of {done.length} guided tasks complete · Tracked separately from course XP</p>
      <ActivityMeter steps={done} label="IIS Manager tasks complete"/>
    </div>
    <a className="btn ghost" href={managerRoute(data)}>{count===done.length?'Review tasks':count||data.managerLast?'Resume practice':'Open IIS Manager'}<ArrowRight/></a>
  </section>
}

export function Progress({savedOnly=false}){
  const {data,dialog,setDialog}=useCourse()
  const {percent,lessons,labs,quizzes,xp}=stats(data)
  const target=data.guided&&plan(data).target
  const totals=stats({done:path})
  const cards=[
    [Trophy,percent+'%','Core course',data.done.length,path.length,'#/'],
    [BookOpen,lessons+' / '+totals.lessons,'Lesson checks',lessons,totals.lessons,'#/'],
    [FlaskConical,labs+' / '+totals.labs,'Labs solved',labs,totals.labs,'#/labs'],
    [Brain,quizzes+' / '+totals.quizzes,'Quizzes passed',quizzes,totals.quizzes,'#/quizzes'],
    [Zap,xp,'XP earned',xp,totals.xp,'#/']
  ]
  return <div className="page">
    {savedOnly?<PageHead title="Bookmarks" kicker="Your library" description="Revisit the modules and lessons you’ve saved."/>:<>
      <PageHead title="Your progress" kicker={data.name||'Learning dashboard'} description="Finish a lesson check, solve a lab or pass a module quiz to earn XP.">
        <a className="btn primary" href={target?'#/'+target.route:percent===100?'#/':'#/'+resume(data)}>{target?'Resume guide':percent===100?'Review course':data.last?'Continue learning':'Start learning'}<ArrowRight/></a>
      </PageHead>
      {percent===100&&<div className="success-box"><Trophy/> Core course complete! You’ve finished all 72 core activities.</div>}
      <div className="stats">
        {cards.map(([Icon,value,label,count,total,href])=>
          <a href={href} className="panel stat-tile" key={label} title={count+' of '+total+' · '+label}>
            <Icon/><strong>{value}</strong><span>{label}</span>
            <Meter value={count} max={total}/>
          </a>
        )}
      </div>
      <HomeRoad compact/>
      <SetupLink/>
      <ConsoleProgress/>
      {data.missed.length>0&&<a href="#/mistakes" className="review-jump"><Brain size={17}/>Review {data.missed.length} missed {data.missed.length===1?'question':'questions'}<ArrowRight size={16}/></a>}
      <div className="section-title"><h2>Module progress</h2></div>
      <div className="panel rows">
        {modules.map(m=>{
          const routes=moduleRoutes(data,m)
          const n=routes.filter(k=>routeDone(data,k)).length
          return <button key={m.id} onClick={()=>setDialog(m)} className="row"><Art id={m.id}/><b>{m.title}</b><Meter value={n} max={routes.length}/><small>{n} / {routes.length}</small>{n===routes.length?<CheckCircle2 className="lime"/>:<ChevronRight/>}</button>
        })}
      </div>
      <div className="section-title"><h2>Bookmarks</h2></div>
    </>}
    {!data.saved.length?<div className="empty panel"><Bookmark/><p>Use the bookmark icon on a module or lesson to save it here.</p><a href="#/" className="btn ghost">Browse modules <ArrowRight/></a></div>:
      <div className="panel rows">{data.saved.map(key=>{
        const [kind,id]=key.split('/')
        return <div className="row" key={key}>
          <Art id={+id}/><button className="row-main" onClick={()=>kind==='module'?setDialog(modules[id-1]):window.location.hash='/'+key}><small>{kind} · {pad(+id)}</small><b>{activityLabel(key)}</b></button>
          {kind==='module'?<ActivityMeter steps={moduleRoutes(data,modules[id-1]).map(p=>routeDone(data,p))} label="Saved module progress" showCount/>:data.done.includes(key)&&<CheckCircle2 aria-label="Completed" className="lime"/>}
          <SaveButton path={key}/>
        </div>
      })}</div>
    }
    {dialog?.id&&<ModuleDialog m={dialog} onClose={()=>setDialog(null)}/>}
  </div>
}
