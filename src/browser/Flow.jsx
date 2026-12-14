import {useState,useEffect,useRef} from 'react'
import {Activity,AppWindow,Globe2,Network,ShieldCheck,Server,Layers3,Cpu,Workflow,FileCode2,Send,Pause,Play,RotateCcw,ChevronLast,ChevronLeft,ChevronRight,ChevronDown} from 'lucide-react'
import {pad} from '../model'
import {useCourse} from '../ui'

const icons={browser:AppWindow,dns:Globe2,tcp:Network,tls:ShieldCheck,binding:Server,queue:Layers3,worker:Cpu,pipeline:Workflow,handler:FileCode2,response:Send}
export function Flow({run,speed,onSpeed,challenge}){
  const {data}=useCourse()
  const {steps,result}=run
  const last=steps.length-1
  const reduce=!data.motion||window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [index,select]=useState(()=>reduce?(steps.findIndex(s=>s.error)>=0?steps.findIndex(s=>s.error):last):0)
  const [playing,play]=useState(!reduce&&last>0)
  const [showTiming,setTiming]=useState(false)
  const rail=useRef(null)
  const step=steps[index]
  const end=index===last
  useEffect(()=>{
    if(!playing||end)return
    const id=setTimeout(()=>{
      if(index+1===last)play(false)
      select(index+1)
    },(step.error?1450:620)/speed)
    return ()=>clearTimeout(id)
  },[index,playing,speed])
  useEffect(()=>{
    const el=rail.current,target=el.children[index]
    if(!target)return
    function follow(){
      if(target.offsetLeft<el.scrollLeft||target.offsetLeft+target.offsetWidth>el.scrollLeft+el.clientWidth)
        el.scrollTo({left:target.offsetLeft+(target.offsetWidth-el.clientWidth)/2,behavior:reduce?'instant':'smooth'})
    }
    follow()
    window.addEventListener('resize',follow)
    return ()=>window.removeEventListener('resize',follow)
  },[index,reduce])
  function jump(n){select(n);play(false)}
  function toggle(){
    if(end)select(0)
    play(!playing)
  }
  const button=(Icon,text,fn,disabled=false)=> <button aria-label={text} title={text} onClick={fn} disabled={disabled}><Icon size={17}/></button>
  return <section className="flow-pane lab-box" aria-label="Request flow">
    <div className="flow-top">
      <div><Activity size={18}/><h2>Request flow</h2><span>{pad(index+1)} / {pad(steps.length)}</span></div>
      <div className="flow-controls">
        <button aria-pressed={showTiming} className="flow-timing" onClick={()=>setTiming(!showTiming)}>Timings</button>
        <label>{speed}×<ChevronDown size={13}/><select aria-label="Flow speed" value={speed} onChange={e=>onSpeed(Number(e.target.value))}>
          {[0.25,0.5,1,2,4].map(s=><option key={s} value={s}>{s}×</option>)}
        </select></label>
        {button(ChevronLeft,'Previous stage',()=>jump(index-1),!index)}
        {button(playing?Pause:end?RotateCcw:Play,playing?'Pause flow':end?'Replay flow':'Play flow',toggle,!last)}
        {button(ChevronRight,'Next stage',()=>jump(index+1),end)}
        {button(ChevronLast,'Jump to response',()=>jump(last),end)}
      </div>
    </div>
    <div className={'flow-rail'+(playing?' rolling':'')} ref={rail} style={{'--pace':(step.error?1450:620)/speed+'ms'}}>
      {steps.map((s,i)=>{
        const Icon=icons[s.id]
        return <button key={s.id} className={(i<=index?'passed ':'')+(s.error?'fault ':'')+(s.id==='response'&&result.http!=='200 OK'?'fault':'')}
          aria-pressed={i===index} data-inspect-target={challenge.focus(s.label)} onClick={()=>{jump(i);challenge.select(s.label)}} title={s.title}>
          <span><Icon size={22}/></span>
          <strong>{s.label}</strong>
          {i<last&&<i><b/></i>}
          {showTiming&&<small>{s.ms} ms</small>}
        </button>
      })}
    </div>
    <div className="flow-copy">
      <div><strong>{step.title}</strong><span>{step.ms} ms</span></div>
      <p>{step.detail}</p>
    </div>
    {showTiming&&<div className="flow-waterfall">
      <strong>Simulated timeline · {result.duration} ms</strong>
      {steps.map((s,i)=><button key={i} onClick={()=>jump(i)} aria-pressed={index===i}><span>{s.label}</span>
        <span><i style={{left:steps.slice(0,i).reduce((a,b)=>a+b.ms,0)/result.duration*100+'%',width:s.ms/result.duration*100+'%',background:s.error?'var(--red)':undefined}}/></span>
        <span>{s.ms} ms</span>
      </button>)}
      <p>Stage durations illustrate where the time goes. Playback stretches the trace so you can follow it. Replay leaves the site and its logs unchanged.</p>
    </div>}
  </section>
}
