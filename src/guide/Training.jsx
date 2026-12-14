import {useState,useRef,useEffect} from 'react'
import {ArrowRight,ArrowLeft,CheckCircle2,ChevronDown,Map,Lightbulb,Terminal,Monitor,Check,SquareTerminal,ArrowDownToLine,CornerDownLeft,TriangleAlert,RotateCcw,BookOpen} from 'lucide-react'
import {useCourse,go} from '../ui'
import {pad} from '../model'
import {desktopSteps} from './desktopSteps'
import {WindowsDesktop} from './Desktop'
import {shellSteps,promptFor,checkCommand} from './shell'
import {nextGuide,stages} from './plan'
import './training.css'
import {screenRoute,phases} from '../setup/model'

function TerminalLab({index,step,pass,mistake,answered}){
  const [command,set]=useState('')
  const [output,write]=useState([])
  const [ran,setRan]=useState(false)
  const [wrong,missed]=useState(null)
  const prompt=useRef(null),shell=useRef(null)
  const prefix=i=>'PS '+promptFor(i)+'> '
  const insert=()=>{set(step.command);prompt.current.focus()}
  function enter(e){
    e.preventDefault()
    const error=checkCommand(step,command)
    write(list=>[...list.slice(-3),{line:command,output:error||step.output,error:!!error}])
    if(!error){setRan(true);mistake('')}
    else {mistake(error);prompt.current.select()}
  }
  useEffect(()=>{if(shell.current)shell.current.scrollTop=shell.current.scrollHeight},[output])
  return <div className="shell-lab">
    <div className="ps-title"><SquareTerminal size={17}/>Administrator · Windows PowerShell <span>WEB01</span></div>
    <div className="ps-window" ref={shell}>
      <strong>Windows PowerShell 5.1</strong>
      <p>Training console · Sample output only</p>
      {output.map(({line,output,error},i)=><div key={i}><span>{prefix(index)}</span><b>{line}</b>
        {output&&<pre className={error?'ps-error':''}>{output}</pre>}</div>)}
      {!ran?<form onSubmit={enter}>
        <label><span>{prefix(index)}</span><input ref={prompt} aria-label="PowerShell command" spellCheck="false" autoComplete="off" value={command} maxLength={200} onChange={e=>set(e.target.value)}/></label>
        <button title="Run command" aria-label="Run command"><CornerDownLeft size={18}/></button>
      </form>:<div><span>{prefix(Math.min(index+1,shellSteps.length-1))}</span><i/></div>}
    </div>
    {!ran?<div className="ps-command"><span>Try this command</span><code>{step.command}</code>
      <div><button onClick={insert}><ArrowDownToLine size={16}/>Insert command</button><button onClick={enter}>Run<CornerDownLeft size={15}/></button></div>
    </div>:<div className="ps-question">
      <strong>{step.question}</strong>
      {step.choices.map((choice,i)=><button key={i} disabled={answered} className={answered&&i===step.answer?'ps-right':wrong===i?'ps-wrong':''} onClick={()=>{
        if(i===step.answer){missed(null);pass()}else{missed(i);mistake('Check the output above. '+step.why)}
      }}><span>{'ABC'[i]}</span>{choice}{answered&&i===step.answer&&<Check size={16}/>}</button>)}
    </div>}
  </div>
}

export function Training({stage,index}){
  const {route,data,mark}=useCourse()
  const list=stage?shellSteps:desktopSteps
  const step=list[index]
  const [success,setSuccess]=useState(false)
  const [feedback,mistake]=useState('')
  const [hint,show]=useState(false)
  const [attempt,reset]=useState(0)
  const status=useRef(null)
  const next=nextGuide(data,route)
  const [replay]=useState(()=>data.guideDone.includes(route))
  const href=route=> '#/'+route
  function pass(){
    setSuccess(true);mistake('');show(false);mark(route)
  }
  function retry(){
    reset(attempt+1);setSuccess(false);mistake('');show(false)
  }
  useEffect(()=>{
    if((feedback||success)&&window.innerWidth<=860)status.current?.scrollIntoView({block:'nearest'})
  },[success,feedback])
  const Icon=stage?Terminal:Monitor
  const stepRoute=i=>'guide/'+stage+'/'+(i+1)
  const previous=index?stepRoute(index-1):stage?'guide/0/'+desktopSteps.length:'guide'
  const stageDone=list.every((_,i)=>data.guideDone.includes(stepRoute(i)))
  const after=replay&&index<list.length-1?stepRoute(index+1):next.route
  const nextLabel=after.startsWith('guide/'+stage+'/')?'Next step':after.startsWith('guide/1/')?'Open PowerShell':after.startsWith('lesson/')?'Continue to IIS':after==='guide'?'View your path':'Next activity'
  return <div className="training" style={{'--tone':stages[stage].color}}>
    <div className="train-bar">
      <a href={'#/guide/'+stage}><Map size={16}/>Guided path</a>
      <div><span>Stage {pad(stage)}</span><strong>{stages[stage].label}</strong></div>
      <label>Step {pad(index+1)} / {list.length}<ChevronDown size={14}/>
        <select aria-label="Choose a step" value={index} onChange={e=>go(stepRoute(+e.target.value))}>
          {list.map((s,i)=><option key={i} value={i}>{pad(i+1)} · {s.title}{data.guideDone.includes(stepRoute(i))?' ✓':''}</option>)}
        </select>
      </label>
    </div>
    <div className="train-track">{list.map((s,i)=><a key={i} href={href(stepRoute(i))} className={data.guideDone.includes(stepRoute(i))?'passed':''} aria-current={index===i?'step':undefined} title={s.title} aria-label={'Step '+(i+1)+' · '+s.title}/>)}</div>
    <div className="train-layout">
      <section className="train-coach">
        <div className="eyebrow"><Icon size={16}/>{stage?'Command practice':'Desktop practice'}</div>
        <h1>{step.title}</h1>
        <p>{step.instruction}</p>
        <div className="os-compare">
          <div><strong><span>›_</span>On Ubuntu</strong><p>{step.ubuntu}</p></div>
          <div><strong><i/>On Windows</strong><p>{step.why}</p></div>
        </div>
        {!stage&&!success&&<button className="guide-hint" onClick={()=>show(!hint)} aria-pressed={hint}><Lightbulb size={16}/>{hint?'Hide hint':'Show me where'}</button>}
        {hint&&<p className="hint-copy">{step.hint}</p>}
      </section>
      <section className="train-machine" aria-label="Practice computer">
        {stage?<TerminalLab key={attempt} {...{index,step,pass,mistake}} answered={success}/>:
          <WindowsDesktop key={attempt} index={index} onSuccess={pass} onMistake={mistake} hint={hint||index===0}/>}
      </section>
      <div className={'train-result'+(success?' solved':feedback?' again':'')} ref={status}>
        <div aria-live="polite">
          {success?<><CheckCircle2/><p><b>{stageDone?stages[stage].label+' complete · '+list.length+' / '+list.length:'Step complete'}</b>{step.success}</p></>:feedback?<><TriangleAlert/><p>{feedback}</p></>:
            <><Icon/><p>{replay?'You have already completed this step. Practice again or move on.':stage?'Run the example, then answer the question about the output.':'Use the simulated desktop to complete the action. No changes are made to your computer.'}</p></>}
        </div>
        <div>
          <a className="icon" aria-label="Previous step" title="Previous step" href={href(previous)}><ArrowLeft size={18}/></a>
          <button className="icon" onClick={retry} aria-label="Restart step" title="Restart step"><RotateCcw size={17}/></button>
          {success||replay?<a className="btn primary" href={href(after)}>{nextLabel}<ArrowRight/></a>:
            <button className="btn primary" disabled>Next step<ArrowRight/></button>}
        </div>
      </div>
    </div>
    <div className="train-foot"><a className="reference" href={stage?'https://learn.microsoft.com/en-us/powershell/scripting/learn/ps101/04-pipelines':'https://learn.microsoft.com/en-us/windows-server/administration/server-manager/add-remove-roles-features'} target="_blank" rel="noreferrer"><BookOpen size={15}/>Microsoft Learn · {stage?'PowerShell pipelines':'Server roles'}</a>
      {!stage&&<a className="lime" href={screenRoute(index===0?1:index===19&&success?phases[3].start:phases[1].start+index)}><Monitor size={16}/>{index===0?'Full setup simulator':index===19&&success?'Publish and test Beacon':'Open this screen in Setup'}</a>}
      <a href={stage?'#/lesson/1/1':'#/guide/1/1'}>Skip to {stage?'IIS Fundamentals':'PowerShell'} <ArrowRight size={14}/></a>
    </div>
  </div>
}
