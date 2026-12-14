import { useRef, useEffect, useState, useContext, createContext } from 'react'
import { Check, X, Bookmark, ArrowUpRight, ChevronRight, CheckCircle2, Circle, BookOpen, FlaskConical, Brain, Copy, Clock3, MonitorCog, Globe2, Microscope } from 'lucide-react'
import { pad } from './model'
import {moduleRoutes,routeDone} from './guide/plan'

// Coalesce queued focus and scroll requests, and cancel them on route teardown.
export function useNextFrame(){
  const frame=useRef()
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[])
  return callback=>{
    cancelAnimationFrame(frame.current)
    frame.current=requestAnimationFrame(callback)
  }
}

export const Context = createContext(null)
export const useCourse = () => useContext(Context)
export const go = route => { window.location.hash = '/'+route }
const sheets = ['./art/sheet-1.webp','./art/sheet-2.webp','./art/sheet-3.webp']
export const Art = ({id}) => <span aria-hidden="true" className={'art palette-'+(id-1)%4}>
  <span style={{backgroundImage:'url('+sheets[Math.floor((id-1)/4)]+')',backgroundPosition:((id-1)%2)*100+'% '+(Math.floor((id-1)/2)%2)*100+'%'}} />
</span>

export function Modal({children,onClose,label,className=''}) {
  const dialog = useRef(null)
  useEffect(()=>{
    const el = dialog.current
    el.showModal()
    el.querySelector('input[type=search]')?.focus()
    document.body.classList.add('modal-open')
    return ()=>{el.close();document.body.classList.remove('modal-open')}
  },[])
  return <dialog aria-label={label} className={'modal '+className} ref={dialog} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget) onClose()}}>
    <div className="modal-in">
      <button type="button" className="icon close" aria-label="Close" onClick={onClose}><X size={20}/></button>
      {children}
    </div>
  </dialog>
}
export function SaveButton({path}) {
  const {data,update,notify} = useCourse()
  const saved = data.saved.includes(path)
  const title = saved?'Remove bookmark':'Bookmark'
  return <button title={title} aria-label={title} aria-pressed={saved} className={'icon save '+(saved?'selected':'')} onClick={()=>{
    update({saved:saved?data.saved.filter(k=>k!==path):[path,...data.saved]})
    notify(saved?'Bookmark removed':'Saved to bookmarks')
  }}><Bookmark size={18} fill={saved?'currentColor':'none'}/></button>
}
export function Reference({source}) {
  return <a href={source[1]} target="_blank" rel="noopener noreferrer" className="reference"><BookOpen size={16}/> {source[0]} <ArrowUpRight size={15}/></a>
}
export function Code({label,code,copy=true}) {
  const [copied,setCopied]=useState(false)
  const {notify}=useCourse()
  const timeout=useRef()
  useEffect(()=>()=>clearTimeout(timeout.current),[])
  async function handleCopy(event){
    const button=event.currentTarget
    try {
      await navigator.clipboard.writeText(code)
      if(!button.isConnected)return
      clearTimeout(timeout.current)
      setCopied(true)
      timeout.current=setTimeout(()=>setCopied(false),1800)
    } catch {notify('Select the code and copy it with your keyboard.')}
  }
  return <div className="code">
    <div><span>{label}</span>{copy&&<button className="icon" title={copied?'Copied':'Copy code'} aria-label="Copy code" onClick={handleCopy}>{copied?<Check/>:<Copy/>}</button>}</div>
    <pre><code>{code}</code></pre>
  </div>
}
export function PageHead({kicker,title,description,children}) {
  return <div className="page-head">
    <div><div className="eyebrow"><i/>{kicker}</div><h1>{title}<span className="lime">.</span></h1><p>{description}</p></div>
    {children}
  </div>
}
export function Meter({value,max}) {
  return <div className="meter" role="progressbar" aria-label="Progress" aria-valuemax={max} aria-valuemin={0} aria-valuenow={value}><span style={{width:value/max*100+'%'}}/></div>
}
const stepLabels={manager:'IIS Manager task',browser:'Browser check',lab:'Interactive lab',dive:'Deep dive',quiz:'Module quiz'}
const stepIcons={manager:MonitorCog,browser:Globe2,lab:FlaskConical,dive:Microscope,quiz:Brain,lesson:Circle}
export function ModuleSteps({m,current=''}) {
  const {data}=useCourse()
  return <div className={data.guided?'steps guided':'steps'}>
    {moduleRoutes(data,m).map((key,i)=>{
      const kind=key.split('/')[0]
      const done=routeDone(data,key)
      const Icon=done?CheckCircle2:stepIcons[kind]
      return <a key={key} href={'#/'+key} className={(key===current?'current ':'')+(done?'completed':'')}>
        <Icon size={17} aria-label={done?'Complete':undefined}/><span>{stepLabels[kind]||m.lessons[i].title}</span>
        {kind==='lesson'?<small>{m.lessons[i].minutes} min</small>:<ChevronRight size={15}/>}
      </a>
    })}
  </div>
}
export function ModuleDialog({m,onClose}){
  const {data}=useCourse()
  const routes=moduleRoutes(data,m)
  const next=routes.find(p=>!routeDone(data,p))
  return <Modal onClose={onClose} label={m.title} className="module-dialog">
    <div className="module-banner"><Art id={m.id}/><div className="eyebrow">Module {pad(m.id)} · {m.level}</div><h2>{m.title}</h2><div className="meta"><span><Clock3/>{m.minutes} min of lessons</span></div></div>
    <p>{m.summary}</p>
    <ModuleSteps m={m}/>
    <a className="btn primary full" href={'#/'+(next||routes[0])}>{!next?'Review':next===routes[0]?'Start':'Continue'} module <ChevronRight/></a>
  </Modal>
}
