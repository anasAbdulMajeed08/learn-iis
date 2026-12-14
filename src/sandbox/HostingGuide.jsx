import {useLayoutEffect,useRef,useState} from 'react'
import {
  ArrowRight,ArrowUpRight,Check,CheckCircle2,ChevronDown,ChevronUp,Copy,ExternalLink,
  LocateFixed,Map,MapPin,Monitor,Network,Pause,Route,Server,ShieldCheck,SquareTerminal,Trophy,X
} from 'lucide-react'
import {Monument} from '../guide/Guide'
import {hostingStages as stages,hostingSteps as steps,hostingContext,startHosting} from './hosting.js'
import {hostingTask,troubleshooting} from './hostingTasks.js'
import {reviews} from './releaseReview.js'
import './hosting.css'

const icons=[Monitor,SquareTerminal,Server,ShieldCheck,Network,Trophy]
const two=n=>String(n).padStart(2,'0')
const percent=n=>Math.round(100*n/steps.length)
const inStage=i=>steps.filter(s=>s.stage===i)
const currentStage=n=>steps[n]?.stage??stages.length-1
const doneInStage=(n,i)=>steps.slice(0,n).filter(s=>s.stage===i).length
const appLabels={server:'Server Manager',services:'Services',edge:'Microsoft Edge',iis:'IIS Manager',powershell:'PowerShell',editor:'Notepad',explorer:'File Explorer'}

function Text({children}){
  return children.split('*').map((part,i)=>i%2?<strong key={i}>{part}</strong>:part)
}

export function HostingButton({hosting,onClick,showing}){
  const value=percent(hosting?.position??0)
  return <button type="button" className="hosting-toggle" data-toggle aria-label="Guided path"
    aria-haspopup="dialog" aria-expanded={showing} data-active={!!hosting?.active}
    title={'Guided path · '+value+'% complete'} onClick={onClick}>
    <Route size={16}/><span>Guided path</span><b>{value}%</b>
  </button>
}

function Progress({position}){
  return <div className="hg-progress" role="progressbar" aria-label="Hosting guide progress"
    aria-valuenow={position} aria-valuemin={0} aria-valuemax={steps.length}>
    {stages.map(({color},i)=><span key={i} style={{flex:inStage(i).length}}>
      <i style={{background:color,width:100*doneInStage(position,i)/inStage(i).length+'%'}}/>
    </span>)}
  </div>
}

function Stations({position,selected,pick,mini=false}){
  const here=currentStage(position)
  return <div className={mini?'hg-mini':'hg-stations'} role="group" aria-label={mini?'Hosting mini-map':'Hosting stages'}>
    {stages.map(({title,color},i)=>{
      const n=doneInStage(position,i)
      const count=inStage(i).length
      const done=n===count
      const Icon=done?Check:icons[i]
      const current=here===i&&position<steps.length
      return <button key={title} onClick={()=>pick(i)} style={{'--stage':color}} data-done={done}
        aria-label={title+' · '+n+' of '+count+' steps'} title={title+' · '+n+'/'+count}
        aria-current={current?'step':undefined} aria-pressed={mini?undefined:selected===i}>
        {mini?<span><Icon size={16}/></span>:<>
          {current&&<span className="hg-here"><MapPin size={11}/>You are here</span>}
          <Monument stage={{id:i}} done={done}/>
          <strong>{title}</strong><small>{done?'Complete':n+' / '+count}</small>
        </>}
      </button>
    })}
  </div>
}

function Values({values,notify}){
  if(!values?.length)return null
  async function copy(value,element){
    try{
      await navigator.clipboard.writeText(value)
      notify('Copied to clipboard')
    }catch{
      if(!element.isConnected)return
      const range=document.createRange()
      range.selectNodeContents(element)
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
      notify('Text selected. Press Ctrl+C or ⌘C to copy.')
    }
  }
  return <div className="hg-values">{values.map(([label,value])=>
    <div key={label}><span>{label}</span><code>{value}</code>
      <button aria-label={'Copy '+label} title={'Copy '+label} onClick={e=>copy(value,e.currentTarget.previousElementSibling)}><Copy size={14}/></button>
    </div>
  )}</div>
}

function LearnLink({href,label='Microsoft Learn'}){
  return href&&<a href={href} target="_blank" rel="noreferrer" className="hg-source">{label}<ExternalLink size={12}/></a>
}

function Instructions({task}){
  return <ol className="hg-lines">{task.lines.map((s,i)=><li key={i}><span><Text>{s}</Text></span></li>)}</ol>
}

function Review({review,signal}){
  const [wrong,setWrong]=useState(null)
  return <div className="hg-review">
    <p>{review.question}</p>
    {review.options.map((text,option)=><button key={text} data-wrong={option===wrong}
      onClick={()=>{if(option!==review.answer)setWrong(option);else signal({type:'answer',id:review.id,option})}}>
      <b>{'ABC'[option]}</b><span>{text}</span>
    </button>)}
    {wrong!==null&&<p role="status"><b>Try again. </b>{review.explain}</p>}
    <LearnLink href={review.link} label={review.label}/>
  </div>
}

function Finish({api,pause}){
  const {https}=hostingContext(api)
  return <div className="hg-finish">
    <Trophy size={34}/><h2>Hosting path complete</h2>
    <p>You served a static site over HTTPS, checked its logs and recovered from a stopped pool on WEB01.</p>
    <button className="hg-cta" onClick={()=>api.launch('edge',https)}>Recheck {https}<ArrowUpRight size={16}/></button>
    <h3>Before a real launch</h3>
    <p>This lab uses simulated DNS, certificates and services. Verify public DNS, firewall rules and a trusted certificate with renewal on the real host.</p>
    {reviews.map(r=><details key={r.id}><summary>{r.title}</summary><p>{r.explain}</p><LearnLink href={r.link} label={r.label}/></details>)}
    <button className="hg-done" onClick={pause}>Return to free practice<ArrowRight size={16}/></button>
  </div>
}

function StepBody({api,step,position,launch,active}){
  const task=step.review?null:hostingTask(api,step)
  const problem=task&&troubleshooting(api,step)
  const previous=steps[position-1]
  const app=task?.launch[0]
  return <>
    <div className="hg-inner">
      <div className="hg-eyebrow">Step {two(position+1)} / {steps.length}</div>
      <h2>{step.title}</h2>
      {task&&<div className="hg-tool"><span data-on={app===active}/>{appLabels[app]}{app===active?' · Active':''}</div>}
      {step.review?<Review review={step.review} signal={api.signal}/>:<>
        <Instructions task={task}/>
        <Values values={task.values} notify={api.notify}/>
        {problem&&<div className="hg-problem"><p>{problem[0]}</p>
          <button onClick={()=>launch(...problem.slice(1))}>Open {appLabels[problem[1]]}<ArrowUpRight size={14}/></button></div>}
        <div className="hg-goal"><LocateFixed size={16}/><div><b>Success check</b>{task.goal}</div></div>
        <details className="hg-why"><summary>Why this matters</summary><p>{task.why}</p><LearnLink href={task.link}/></details>
      </>}
      {previous&&<div className="hg-last"><CheckCircle2 size={14}/><div>{previous.review?'Correct · ':'Verified · '}{previous.title}
        {previous.review&&<p>{previous.review.explain}</p>}</div></div>}
    </div>
    {task&&<div className="hg-action">
      <button className="hg-cta" onClick={()=>launch(...task.launch)}>{task.action}<ArrowUpRight size={17}/></button>
      <small>Progress updates as you work</small>
    </div>}
  </>
}

export function HostingGuide({api,active,pause,view,expanded,expand,launch}){
  const position=api.hosting.position
  const step=steps[position]
  const stage=currentStage(position)
  const complete=!step
  const tone=stages[stage].color
  return <aside className="hosting-guide" data-step={step?.id||'complete'} data-expanded={expanded}
    aria-label="Live hosting guide" style={{'--tone':tone}}>
    <div className="hg-head">
      <button className="hg-collapse" aria-expanded={expanded} onClick={expand} title={expanded?'Collapse guide':'Expand guide'}>
        <Route size={18}/><b>{expanded?'Guided path':step?.title||'Path complete'}</b>
        {expanded?<ChevronDown size={15}/>:<ChevronUp size={15}/>}
      </button>
      <button onClick={()=>view(stage)} aria-label="View path" title="View path"><Map size={16}/><span>View path</span></button>
      <button aria-label={complete?'Close guide':'Pause guide'} title={complete?'Close guide':'Pause guide'} onClick={pause}>{complete?<X size={16}/>:<Pause size={15}/>}</button>
    </div>
    <div className="hg-location">
      <div className="hg-location-caption"><span><MapPin size={12}/>{complete?'Complete':'You are here'}</span>
        <b>{stages[stage].title}</b><small>{position}/{steps.length}</small>
      </div>
      <Stations position={position} pick={view} mini/>
      <Progress position={position}/>
    </div>
    <div className="hg-sr" aria-live="polite" aria-atomic="true">{position} of {steps.length} steps complete. {step?.title||'Path complete'}</div>
    {expanded&&(step?<StepBody key={step.id} api={api} step={step} position={position} active={active} launch={launch}/>:
      <Finish api={api} pause={pause}/>)}
  </aside>
}

export function HostingMap({api,initial,close,resume}){
  const ref=useRef(null)
  const position=api.hosting?.position??0
  const complete=position===steps.length
  const here=currentStage(position)
  const [selected,setSelected]=useState(initial??here)
  const [index,setIndex]=useState(initial===undefined||initial===here?Math.min(position,steps.length-1):steps.findIndex(s=>s.stage===initial))
  const stage=stages[selected]
  const step=steps[index]
  const display=api.hosting?api:{...api,hosting:startHosting(api)}
  const task=!step.review&&hostingTask(display,step)
  function pick(i){
    setSelected(i)
    setIndex(i===here?Math.min(position,steps.length-1):steps.findIndex(s=>s.stage===i))
  }
  useLayoutEffect(()=>{
    const node=ref.current
    node.showModal()
    return ()=>node.close()
  },[])
  return <dialog ref={ref} className="hosting-map" aria-labelledby="hg-title" style={{'--tone':stage.color}}
    onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="hg-map-body">
      <div className="hg-map-top">
        <div><div className="hg-eyebrow"><Route size={15}/>Guided path <i/> WEB01</div>
          <h2 id="hg-title">{complete?'Hosting path complete':'Host a web app on IIS'}<span className="lime">.</span></h2>
          <p>Publish a static site, secure it with HTTPS and recover from an outage in the simulator.</p>
        </div>
        <button aria-label="Close map" onClick={close}><X size={20}/></button>
      </div>
      <div className="hg-summary"><b>{percent(position)}%</b><Progress position={position}/><span>{position} of {steps.length} steps complete</span></div>
      <Stations position={position} selected={selected} pick={pick}/>
      <div className="hg-map-detail">
        <div className="hg-stage">
          <div className="hg-eyebrow">Stage {two(selected+1)} <i/> {stage.title}</div>
          <p>{stage.summary}</p>
          <div className="hg-step-list">
            {inStage(selected).map(s=>{
              const i=steps.indexOf(s)
              return <button key={s.id} onClick={()=>setIndex(i)} aria-pressed={i===index} aria-current={i===position?'step':undefined}>
                {i<position?<CheckCircle2 size={15}/>:<span>{two(i+1)}</span>}
                {s.title}{i===position?<MapPin size={14}/>:<ArrowRight size={14}/>}
              </button>
            })}
          </div>
        </div>
        <div className="hg-preview">
          <div className="hg-eyebrow">{index===position?'Current step':index<position?'Verified':'Step preview'} <i/> {two(index+1)}</div>
          <h3>{step.title}</h3>
          {task?<><Instructions task={task}/><div className="hg-preview-goal"><LocateFixed size={15}/>{task.goal}</div>
          {task.values.length>0&&<code>{task.values.map(v=>v.join(' · ')).join('\n')}</code>}</>:
            <p>{index<position?step.review.explain:step.review.question}</p>}
        </div>
      </div>
    </div>
    <div className="hg-footer">
      {index!==position&&!complete?<button onClick={()=>pick(here)}><LocateFixed size={16}/>Back to my step</button>:
        <span>{complete?'All checks passed':'Progress follows your actions on this desktop.'}</span>}
      <button className="hg-cta" onClick={resume}>{complete?'View results':api.hosting?'Resume guide':'Start guide'}<ArrowRight size={17}/></button>
    </div>
  </dialog>
}
