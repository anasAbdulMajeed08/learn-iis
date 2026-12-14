import {useState} from 'react'
import {ArrowRight,ChevronDown,Check,CheckCircle2,Lightbulb,Monitor,Terminal,ScanLine,MousePointerClick} from 'lucide-react'
import {useCourse} from '../ui'
import {bridges} from './bridges'
import {predictions,inspections} from './checks'
import {nextGuide} from './plan'
import './practice.css'

const byPath=new Map(bridges.map(item=>[item.path,item]))
export function LessonBridge({predict=false}){
  const {route,data}=useCourse()
  const item=byPath.get(route)
  const [expanded,set]=useState(data.guided)
  const [shown,reveal]=useState(false)
  if(!item)return null
  if(predict)return <div className="guide-prediction">
    <strong><Lightbulb size={17}/>Predict the result</strong>
    <p>{item.tryIt}</p>
    <button className="reference" aria-expanded={shown} onClick={()=>reveal(!shown)}>{shown?'Hide answer':'Check your prediction'}<ChevronDown size={15}/></button>
    {shown&&<div><p>{item.observe}</p><p><b>Watch for this</b> {item.trap}</p></div>}
  </div>
  return <div className="lesson-bridge">
    <button aria-expanded={expanded} onClick={()=>set(!expanded)}>
      <Terminal size={16}/>Ubuntu VPS<ArrowRight size={15}/><Monitor size={16}/>Windows Server<ChevronDown size={16}/>
    </button>
    {expanded&&<div><p>{item.ubuntu}</p><p>{item.windows}</p></div>}
  </div>
}

export function DiveCheck({m}){
  const {route,data,mark}=useCourse()
  const [answer,set]=useState(null)
  const [options,correct]=predictions[m.id-1]
  const passed=answer===correct
  return <div className="dive-check">
    {options.map((v,i)=><button key={i} disabled={passed} aria-pressed={i===answer} className={i===answer?(passed?'solved':'wrong'):''} onClick={()=>{
      set(i);if(i===correct)mark(route)
    }}><span>{'ABC'[i]}</span>{v}{i===answer&&passed&&<Check size={18}/>}</button>)}
    {answer!=null&&<div role="status">
      {passed?<><b className="lime">Correct</b><p>{m.extra.explanation}</p><NextGuide/></>:<p>Try again. Review the evidence in the question and choose the explanation it supports.</p>}
    </div>}
    {answer==null&&data.guideDone.includes(route)&&<small>Already complete · Answer again to review</small>}
  </div>
}
export function NextGuide({label}){
  const {route,data}=useCourse()
  const next=nextGuide(data,route)
  return <a className="btn primary" href={'#/'+next.route}>{label||'Next · '+next.title}<ArrowRight/></a>
}

export function BrowserCheck({m,run,navigate,challenge}){
  const {data,route}=useCourse()
  if(!data.guided)return null
  const check=inspections[m.id-1]
  const done=data.guideDone.includes(route)
  const ready=challenge.ready
  return <div className={'verify-request'+(done?' solved':'')}>
    {done?<CheckCircle2/>:<ScanLine/>}
    <div aria-live="polite"><b>{done?'Browser check complete':check.title}</b>
      <p>{done?check.why:ready?'Select '+check.action+' in '+(check.inspector?'the Inspector':'Request flow below')+' to verify this request.':
        'Visit '+check.url+' in the simulated browser.'+(m.id===12?' Make at least two requests to compare.':'')}</p>
      {!done&&!ready&&run?.result.url===check.url&&m.id!==12&&<p>Unexpected result? Check Client settings and the site in <a className="lime" href={'#/manager/'+m.id}>Manager</a>. Use Reset practice there to restore this task’s starting configuration.</p>}
    </div>
    {done?<NextGuide label="Next activity"/>:ready?<button className="btn ghost" onClick={challenge.locate}><MousePointerClick/>Show me</button>:
      <button className="btn ghost" onClick={()=>navigate(check.url)}>Try URL <ArrowRight/></button>}
  </div>
}
export function useInspection(m,run,w){
  const {data,route,mark}=useCourse()
  const check=inspections[m.id-1]
  const ready=Boolean(route!=='browser/setup'&&data.guided&&run&&!data.guideDone.includes(route)&&check.accept(run.result,w.journal?.length||0))
  const focus=key=>ready&&check.action===key
  return {ready,focus,select:key=>{if(focus(key))mark(route)},locate:()=>{
    const el=document.querySelector('[data-inspect-target="true"]')
    el?.focus({preventScroll:true});el?.scrollIntoView({block:'center'})
  }}
}
