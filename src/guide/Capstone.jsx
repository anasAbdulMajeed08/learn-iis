import {useLayoutEffect,useRef,useState} from 'react'
import {Activity,ArrowRight,ArrowUpRight,BookOpen,Check,CheckCircle2,ChevronLeft,CircleAlert,FileSearch,Globe2,KeyRound,Layers3,MonitorCog,RotateCcw,Server,ShieldCheck,Terminal,Trophy,Undo2} from 'lucide-react'
import {activityLabel,pad} from '../model'
import {useNextFrame,useCourse,go} from '../ui'
import {cases,capacityAfterFailure,evaluateDecision,nextCase,ready} from './cases'
import './capstone.css'

const icons=[Globe2,KeyRound,FileSearch,Activity,Layers3]
const initialValue=step=>step.kind==='sequence'||step.kind==='form'?[]:step.kind==='capacity'?2:null
const start=item=>({index:0,value:initialValue(item.steps[0]),feedback:null,missed:[],score:0})

function CasePath({completed,item,select}){
  return <div className="case-path" role="group" aria-label="Migration cases">
    {cases.map((c,i)=>{
      const done=completed.includes(c.id)
      const Icon=done?CheckCircle2:icons[i]
      return <button key={c.id} aria-current={item?.id===c.id?'step':undefined} onClick={()=>select(c)}
        aria-label={'Case '+c.id+' · '+c.title+(done?' · resolved':'')} data-done={done} data-number={pad(c.id)}>
        <span><Icon size={18}/></span><strong>{c.title}</strong>
      </button>
    })}
  </div>
}

function Capacity({step,value,change,solved}){
  const delta=capacityAfterFailure(step,value)-step.demand
  return <div className="case-capacity">
    <label>Total nodes <b>{value}</b>
      <input type="range" min={2} max={step.max} aria-label="Total nodes" value={value} disabled={solved}
        onChange={e=>change(Number(e.target.value))}/>
    </label>
    <div className="case-machines" aria-hidden="true">{Array.from({length:step.max},(_,i)=>
      <span key={i} data-state={i>=value?'standby':i===value-1?'down':'up'}><Server size={20}/>{i>=value?'—':i===value-1?'Out':step.perNode+'/s'}</span>
    )}</div>
    <p aria-live="polite">After failure · {capacityAfterFailure(step,value)} requests/s available</p>
    <strong className={delta<0?'bad-text':'lime'}>{delta<0?'Shortfall':'Spare capacity'} · {Math.abs(delta)} requests/s</strong>
  </div>
}

function Evidence({step,value,change,solved}){
  const selectLine=step.kind==='line'
  return <div className="case-evidence">
    <div><Terminal size={17}/><strong>{step.source}</strong></div>
    <div>{step.evidence?.map((line,i)=><code key={i}>{line}</code>)}
      {selectLine&&<div role="group" aria-label="Choose an evidence line">
        {step.options.map(([text],i)=><button key={i} data-response={i} disabled={solved} aria-pressed={value===i} onClick={()=>change(i)}>
          <span>{value===i?<Check size={14}/>:pad(i+1)}</span><code>{text}</code>
        </button>)}
      </div>}
    </div>
  </div>
}

function Decision({step,value,change,feedback,solved}){
  if(step.kind==='line')return <div className="case-selection">
    <FileSearch size={18}/>{value===null?'Select a numbered line in the evidence.':'Selected line '+pad(value+1)}
  </div>
  if(step.kind==='capacity')return <Capacity {...{step,value,change,solved}}/>
  if(step.kind==='form')return <div className="case-fields">
    {step.fields.map(([name,choices],i)=><label key={name}>{name}
      <select value={value[i]??''} disabled={solved} aria-invalid={feedback?.field===i} onChange={e=>{
        const next=value.slice()
        next[i]=Number(e.target.value)
        change(next)
      }}>
        <option value="" disabled>Choose…</option>
        {choices.map((choice,j)=><option key={j} value={j}>{choice}</option>)}
      </select>
    </label>)}
  </div>
  const order=step.kind==='sequence'
  const indices=step.options.map((_,i)=>i)
  const visible=order?[...value,...indices.filter(i=>!value.includes(i))]:indices
  return <div className="case-options">
    {order&&<div><span>Select each action in order</span>
      <button type="button" disabled={!value.length||solved} onClick={()=>change(value.slice(0,-1))}><Undo2 size={14}/>Undo</button>
      <button type="button" disabled={!value.length||solved} onClick={()=>change([])}>Clear</button></div>}
    {visible.map(i=>{
      const picked=order?value.includes(i):value===i
      return <button key={i} aria-pressed={picked} data-response={i} disabled={solved}
        className={order&&feedback?.field===value.indexOf(i)?'out-of-order':''}
        onClick={()=>change(order?(picked?value.filter(j=>j!==i):[...value,i]):i)}>
        <span>{order?(picked?value.indexOf(i)+1:'+'):'ABC'[i]}</span>{step.options[i][0]}
      </button>
    })}
  </div>
}

export function Capstone(){
  const {data,update,route}=useCourse()
  const completed=data.casesDone||[]
  const remaining=nextCase(completed)
  const requested=cases.find(c=>c.id===Number(route.split('/')[1]))
  const [item,pick]=useState(()=>requested||remaining)
  // Stay on the solved decision until the learner explicitly advances.
  useLayoutEffect(()=>{pick(requested||remaining)},[route])
  const [attempts,store]=useState({})
  const focus=useRef(null)
  const response=useRef(null)
  const nextFrame=useNextFrame()
  const attempt=item&&(attempts[item.id]||start(item))
  const {index,value,feedback,score,missed}=attempt||{}
  const step=item?.steps[index]
  const solved=feedback?.ok
  const lastStep=item&&index===item.steps.length-1
  const finished=solved&&lastStep
  function edit(changes){
    store(prev=>({...prev,[item.id]:{...attempt,...changes}}))
  }
  function change(v){edit({value:v,feedback:null})}
  function check(){
    const outcome=evaluateDecision(step,value)
    const firstTry=!missed.includes(index)
    edit({feedback:outcome,missed:!outcome.ok&&firstTry?[...missed,index]:missed,
      score:score+(outcome.ok&&firstTry?1:0)})
    if(lastStep&&outcome.ok&&!completed.includes(item.id))update({casesDone:[...completed,item.id]})
    nextFrame(()=>response.current?.scrollIntoView({block:'nearest'}))
  }
  function refocus(){
    nextFrame(()=>{
      focus.current?.scrollIntoView({block:'start'})
      focus.current?.focus({preventScroll:true})
    })
  }
  function select(c){
    if(remaining||route!=='capstone')go(c?'capstone/'+c.id:'capstone')
    pick(c)
    refocus()
  }
  function advance(){
    if(lastStep){select(remaining);return}
    edit({index:index+1,feedback:null,value:initialValue(item.steps[index+1])})
    refocus()
  }
  function replay(){
    edit(start(item))
    refocus()
  }
  return <div className="capstone">
    {!data.guided&&<div className="case-intro">
      <a href="#/guide"><ChevronLeft size={16}/>Guided path</a>
      <div><ShieldCheck size={16}/>{completed.length} / {cases.length} cases resolved</div>
    </div>}
    <div className="case-title">
      <div className="eyebrow"><i/>Final assessment</div>
      <h1>Move Beacon to IIS<span className="lime">.</span></h1>
      <p>Take a shop from Ubuntu and nginx to a Windows web farm. Read the simulated evidence and make three decisions per case. Retry until each one works.</p>
    </div>
    <CasePath completed={completed} item={item} select={select}/>
    <div ref={focus} tabIndex={-1} className="case-station">
      {item?<div className="case-cards" key={item.id+'-'+index}>
        <div className="case-file">
          <div className="eyebrow"><MonitorCog size={16}/>Case {pad(item.id)} · {item.title}</div>
          <h2>{item.headline}</h2>
          <p>{item.brief}</p>
          {step.kind==='line'&&<p className="case-prompt-mobile">{step.prompt}</p>}
          <Evidence {...{step,value,change,solved}}/>
          <div className="case-bridge"><span>From Ubuntu</span><p>{item.bridge}</p></div>
        </div>
        <div className="case-console">
          <div className="case-readout">
            <span>Decision {pad(index+1)} / {pad(item.steps.length)}</span>
            <div>{item.steps.map((_,i)=><i key={i} data-active={i<index||i===index&&solved}/>)}</div>
          </div>
          <h3 className={step.kind==='line'?'case-prompt-wide':''}>{step.prompt}</h3>
          <Decision {...{step,value,change,feedback,solved}}/>
          <div ref={response} className="case-action">
            <div role="status" aria-live="polite">
              {feedback&&<div className={'case-feedback '+(solved?'is-solved':'')}>
                {solved?<CheckCircle2 size={18}/>:<CircleAlert size={18}/>}
                <div><strong>{finished?'Case resolved':solved?'Correct decision':'Try again'}</strong><p>{feedback.text}</p>
                  {finished&&<p>{item.outcome}</p>}
                </div>
              </div>}
            </div>
            {finished&&<div className="case-score"><span>First try · {score} / {item.steps.length}</span><button onClick={replay}><RotateCcw size={14}/>Replay case</button></div>}
            {solved?<button className="btn primary" onClick={advance} data-advance>{!finished?'Next decision':remaining?'Next case':'View results'}<ArrowRight/></button>:
            <button className="btn primary" onClick={check} disabled={!ready(step,value)||Boolean(feedback)} data-check>Check decision <ArrowRight/></button>}
          </div>
        </div>
      </div>:<section className="case-award">
        <Trophy size={42}/><h2>Beacon is back online.</h2>
        <p>You resolved all five cases, from choosing the HTTPS certificate to recovering a failed release. Select a case above to revisit it, or go back to your guided path.</p>
        <a className="btn primary" href="#/guide">Return to guide <ArrowRight/></a>
      </section>}
    </div>
    {item&&<div className="case-help">
      <a href={'#/'+item.lesson}><BookOpen size={16}/>{activityLabel(item.lesson)}</a>
      <a href={item.reference[1]} target="_blank" rel="noopener noreferrer">{item.reference[0]} · Microsoft Learn <ArrowUpRight size={15}/></a>
    </div>}
  </div>
}
