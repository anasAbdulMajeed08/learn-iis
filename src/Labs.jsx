import {useState, useRef} from 'react'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,CheckCircle2,ChevronDown,ChevronUp,CircleX,FlaskConical,GripVertical,Lightbulb,Monitor,MonitorCog,Play,RotateCcw,SquareTerminal} from 'lucide-react'
import {useNextFrame,useCourse,PageHead,Reference,Art,Code} from './ui'
import {modules,pad} from './model'
import {Filters,ActivityMeter,SectionProgress} from './Home'
import labs,{capacity} from './course/labs'
import {NextGuide} from './guide/Practice'
import fieldwork from './course/fieldwork'

const checkCounts=labs.map(lab=>lab.test(lab.fields.map(f=>f.start)).length)
const exerciseKeys=fieldwork.map((field,i)=>field.steps.map((_,j)=>(i+1)+'/'+(j+1)))

function LabLog({id}){
  const {data}=useCourse()
  const solved=data.done.includes('lab/'+id)
  const task=data.managerDone?.includes(id)
  const steps=exerciseKeys[id-1]
  const complete=steps.filter(key=>data.practicalDone?.includes(key)).length
  return <div className="lab-log">
    <span className={solved?'lime':''}><FlaskConical/>{solved?'Solved':checkCounts[id-1]+' checks'}</span>
    <span className={task?'lime':''}><MonitorCog/>{task?'Task done':'Manager task'}</span>
    <span className={complete===steps.length?'lime':''}><Monitor/>{complete}/{steps.length} steps</span>
  </div>
}

export function Labs(){
  const {data}=useCourse()
  const [level,filter]=useState('All levels')
  const visible=modules.filter(m=>level==='All levels'||level===m.level)
  const next=visible.find(m=>!data.done.includes('lab/'+m.id)&&data.last==='lab/'+m.id)||visible.find(m=>!data.done.includes('lab/'+m.id))
  return <div className="page">
    <PageHead kicker="Hands-on practice" title="Interactive labs" description="Test IIS settings in your browser, practice in IIS Manager or follow a guided Windows Server exercise.">
      {next?<a className="btn primary" href={'#/lab/'+next.id}>Start lab {pad(next.id)}<ArrowRight/></a>:<a href="#/quizzes" className="btn primary">Review quizzes<ArrowRight/></a>}
    </PageHead>
    <SectionProgress title="Lab library" keys={visible.map(m=>'lab/'+m.id)} verb="solved"><Filters level={level} setLevel={filter}/></SectionProgress>
    <div className="lab-grid">
      {visible.map(m=><a key={m.id} href={'#/lab/'+m.id} className="panel lab-card">
        <div className="spaced"><Art id={m.id}/>{data.done.includes('lab/'+m.id)?<CheckCircle2 className="lime"/>:<ArrowRight/>}</div>
        <div className="eyebrow">Lab {pad(m.id)} · {m.level}</div>
        <h3>{labs[m.id-1].title}</h3><p>{m.title}</p>
        <LabLog id={m.id}/>
      </a>)}
    </div>
  </div>
}
function Control({field:f,value,onChange}){
  const dragged=useRef()
  if(f.type==='order'){
    const move=(from,to)=>{
      if(!Number.isInteger(from)||from<0||from>=value.length||to<0||to>=value.length)return
      const copy=value.slice()
      copy.splice(to,0,copy.splice(from,1)[0])
      onChange(copy)
    }
    return <div className="reorder"><div className="control-label">{f.name}</div>{value.map((s,i)=>
      <div key={s} className="stage" draggable onDragStart={()=>dragged.current=i} onDragEnd={()=>dragged.current=null} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(dragged.current,i)}}>
        <GripVertical size={16}/><small>{pad(i+1)}</small><span>{s}</span>
        <button className="icon" aria-label={'Move '+s+' up'} onClick={()=>move(i,i-1)} disabled={i===0}><ChevronUp size={17}/></button>
        <button className="icon" aria-label={'Move '+s+' down'} onClick={()=>move(i,i+1)} disabled={i===value.length-1}><ChevronDown size={17}/></button>
      </div>
    )}</div>
  }
  if(f.type==='text')return <label className="control-label">{f.name}<input className="text-control" value={value} maxLength={90} spellCheck="false" onChange={e=>onChange(e.target.value)}/></label>
  if(f.type==='range')return <label className="control-label"><span className="spaced">{f.name}<strong className="lime">{value}</strong></span><input type="range" value={value} step={f.step} min={f.min} max={f.max} onChange={e=>onChange(Number(e.target.value))}/></label>
  return <div><span className="control-label">{f.name}</span><div role="group" aria-label={f.name} className="choices">
    {f.choices.map(c=><button key={c} onClick={()=>onChange(c)} aria-pressed={c===value}>{c}</button>)}
  </div></div>
}
function Farm({values}){
  const [nodes]=values
  const {effective,fail}=capacity(values)
  const limit=(nodes-1)*80
  return <div className="panel farm">
    <div className="spaced"><h3>After one failure</h3><strong className={fail?'bad-text':'lime'}>{fail?'Overloaded':'Stable'}</strong></div>
    <div className="nodes">{Array.from({length:nodes},(_,i)=><div key={i} className={i===nodes-1?'offline':''}>
      <Art id={1}/><span>{i===nodes-1?'Down':'80/s'}</span>
    </div>)}</div>
    <div className="spaced"><small>Incoming load</small><small>{effective} req/s</small></div>
    <div className="meter"><span style={{width:effective/320*100+'%',background:fail?'var(--red)':'var(--lime)'}}/></div>
    <div className="spaced"><small>Available capacity</small><small>{limit} req/s</small></div>
    <div className="meter"><span style={{width:limit/320*100+'%'}}/></div>
  </div>
}
function Practical({field,id}){
  const {data,update}=useCourse()
  const done=data.practicalDone||[]
  const keys=exerciseKeys[id-1]
  const completed=keys.map(key=>done.includes(key))
  return <section className="practical panel">
    <h2>{field.title}</h2>
    <p>{field.requires}</p>
    <div className="practical-log">
      <strong>{completed.every(Boolean)?'Windows exercise complete':'Check off each step as you go'}</strong>
      <ActivityMeter steps={completed} label="Windows exercise steps complete" showCount/>
    </div>
    {field.steps.map((step,i)=><div key={i} className="practical-step">
      <label className="eyebrow">
        <input type="checkbox" checked={completed[i]} aria-label={'Mark step '+(i+1)+' complete'} onChange={e=>update({practicalDone:e.target.checked?[...done,keys[i]]:done.filter(key=>key!==keys[i])})}/>
        Step {pad(i+1)}{completed[i]?' · Done':''}
      </label><p>{step.task}</p>
      <details><summary>What to look for</summary><p>{step.observe}</p></details>
    </div>)}
    <h3>Reflect</h3><p>{field.reflection}</p>
    <Reference source={field.reference}/>
  </section>
}
export function LabPage({m}){
  const {complete,data}=useCourse()
  const lab=labs[m.id-1]
  const initial=()=>lab.fields.map(f=>f.start)
  const [values,change]=useState(initial)
  const [hint,toggle]=useState(false)
  const [practical,tab]=useState(false)
  const [result,set]=useState()
  const feedback=useRef(null)
  const nextFrame=useNextFrame()
  const done=data.done.includes('lab/'+m.id)
  const passed=result?.every(([ok])=>ok)
  const checks=lab.test(values)
  const matched=checks.filter(([ok])=>ok).length
  const run=()=>{
    set(checks)
    if(checks.every(([ok])=>ok)) complete('lab/'+m.id)
    nextFrame(()=>feedback.current?.scrollIntoView({block:'nearest'}))
  }
  return <div className="page lab">
    <a className="back" href="#/labs"><ArrowLeft/>All labs</a>
    <PageHead kicker={'Lab '+pad(m.id)+' · '+m.title} title={lab.title} description={practical?'Optional practice for a disposable Windows Server VM. Complete the browser simulation for course credit.':lab.goal}>
      {done&&<div className="lime completed-lab"><CheckCircle2 size={18}/>Completed</div>}
    </PageHead>
    <div className="tabs lab-tabs">
      <button aria-pressed={!practical} onClick={()=>tab(false)}><FlaskConical size={17}/>Simulation</button>
      <button aria-pressed={practical} onClick={()=>tab(true)}><Monitor size={17}/>Windows lab</button>
      <a href={'#/manager/'+m.id}><MonitorCog size={17}/>IIS Manager<ArrowUpRight size={14}/></a>
    </div>
    {practical?<Practical field={fieldwork[m.id-1]} id={m.id}/>:<>
      <div className="lab-workspace">
        <div className="panel controls">
          <div className="spaced"><h3>{lab.fields[0].type==='order'?'Arrange the steps':'Lab controls'}</h3>
            <button className="reset" onClick={()=>{change(initial());set(null);toggle(false)}}><RotateCcw size={15}/> Reset</button>
          </div>
          {lab.fields.map((f,i)=><Control field={f} key={i} value={values[i]} onChange={value=>{change(values.map((v,j)=>j===i?value:v));set(null)}}/>)}
          <div className="criteria">
            <div aria-live="polite"><strong>{matched} of {checks.length}</strong> conditions matched</div>
            <ActivityMeter steps={checks.map(([ok])=>ok)} label="Lab conditions matched"/>
            {!result&&matched===checks.length&&<small>Run checks to verify your solution.</small>}
          </div>
          <div className="actions">
            <button className="btn primary" onClick={run}><Play/>Run checks</button>
            <button className="btn ghost" aria-expanded={hint} onClick={()=>toggle(!hint)}><Lightbulb/>{hint?'Hide hint':'Hint'}</button>
          </div>
          {hint&&<p className="hint">{lab.hint}</p>}
        </div>
        <div className="output">
          {m.id===11&&<Farm values={values}/>}
          <Code label={<><SquareTerminal size={18}/>{m.id===10?'Server log':'Live preview'}</>} code={lab.preview(values)} copy={false}/>
          <p>Simulated locally. No commands run on your machine.</p>
          <div ref={feedback} aria-live="polite">
            {result&&<section className="panel lab-checks">
              <h3 className={passed?'lime':''}>{passed?'Lab complete':result.filter(([ok])=>ok).length+' / '+result.length+' checks passed'}</h3>
              {result.map(([ok,reason],i)=><div key={i}>{ok?<CheckCircle2 size={18} className="lime"/>:<CircleX size={18} className="bad-text"/>}{reason}</div>)}
              {passed?data.guided?<NextGuide/>:<a className="btn primary" href={'#/quiz/'+m.id}>Take module quiz <ArrowRight/></a>:<p>Adjust the settings and run the checks again.</p>}
            </section>}
          </div>
        </div>
      </div>
    </>}
    <a className="reference" href={'#/lesson/'+m.id+'/'+lab.lesson}><BookOpen size={16}/>Related lesson · {m.lessons[lab.lesson-1].title}<ArrowRight size={15}/></a>
  </div>
}
