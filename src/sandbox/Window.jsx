import {useState,useRef,useLayoutEffect} from 'react'
import {Copy,Minus,Square,X,PanelLeft,PanelRight} from 'lucide-react'
import {AppIcon} from './Icons'
import {Explorer,Editor} from './Explorer'
import {Edge} from './Edge'
import {IIS} from './IIS'
import {PowerShell,Server,Services} from './Tools'

export const programs={
  explorer:['File Explorer',Explorer,855,545],
  iis:['IIS Manager',IIS,1040,652],
  edge:['Microsoft Edge',Edge,959,631],
  editor:['Notepad',Editor,740,516],
  powershell:['Windows PowerShell',PowerShell,735,453],
  server:['Server Manager',Server,757,545],
  services:['Services',Services,655,545]
}
const clamp=(v,max,min=0)=>Math.min(max,Math.max(min,v))
function fit({x,y,w,h},{width,height}){
  w=clamp(w,width,Math.min(width,365));h=clamp(h,height,Math.min(height,325))
  return {x:clamp(x,width-w),y:clamp(y,height-h),w,h}
}
function position(id,size,index){
  const [,,w,h]=programs[id]
  const dx=[0,43,-56,86,-87,30,-25][index]
  return fit({x:(size.width-w)/2+dx,y:(size.height-h)/2+dx*.55,w:Math.min(w,size.width-32),h:Math.min(h,size.height-27)},size)
}
export function AppWindow({id,item,size,active,rank,api,focus,minimize}){
  const [title,Program]=programs[id]
  const [rect,move]=useState(()=>position(id,size,rank))
  const [mode,setMode]=useState('free')
  const [menu,show]=useState(false)
  const drag=useRef()
  const small=size.width<700||size.height<410
  const place=small?'max':mode
  const {x,y,w,h}=fit(rect,size)
  function resize(next){show(false);setMode(next)}
  function maximize(){resize(mode==='max'?'free':'max')}
  function down(e,edge=''){
    if(e.button!==0||small||e.target.closest('button'))return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={edge,x:e.clientX,y:e.clientY,initial:{x,y,w,h}}
  }
  function track(e){
    const d=drag.current
    if(!d||!e.currentTarget.hasPointerCapture(e.pointerId))return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    const {initial:r,edge}=d
    if(!edge){
      if(mode!=='free'){
        if(Math.abs(dx)+Math.abs(dy)<6)return
        const point=e.currentTarget.closest('.desk-space').getBoundingClientRect()
        d.x=e.clientX;d.y=e.clientY
        d.initial=fit({x:e.clientX-point.left-w/2,y:e.clientY-point.top-15,w,h},size)
        move(d.initial);resize('free')
      }else move(fit({...r,x:r.x+dx,y:r.y+dy},size))
      return
    }
    const left=edge.includes('w')?clamp(r.x+dx,r.x+r.w-365):r.x
    const top=edge.includes('n')?clamp(r.y+dy,r.y+r.h-325):r.y
    move(fit({x:left,y:top,w:r.w+r.x-left+(edge.includes('e')?dx:0),h:r.h+r.y-top+(edge.includes('s')?dy:0)},size))
  }
  function done(e){
    if(drag.current&&!drag.current.edge&&e.type==='pointerup'&&Math.abs(drag.current.x-e.clientX)+Math.abs(drag.current.y-e.clientY)>10){
      const box=e.currentTarget.closest('.desk-space').getBoundingClientRect()
      if(e.clientY<=box.top+6)resize('max')
      else if(e.clientX<=box.left+6)resize('left')
      else if(e.clientX>=box.right-6)resize('right')
    }
    drag.current=null
  }
  useLayoutEffect(()=>{if(!active)show(false)},[active])
  const trackEvents={onPointerMove:track,onPointerUp:done,onPointerCancel:done,onLostPointerCapture:done}
  const style=place==='free'?{left:x,top:y,width:w,height:h}:{top:0,bottom:0,left:place==='right'?'50%':0,width:place==='max'?'100%':'50%'}
  const control=mode==='max'?'Restore':'Maximize'
  return <section role="region" aria-label={title} data-app={id}
    className={'desk-window '+place+(active?' front':'')} hidden={item.minimized||small&&!active}
    style={{...style,zIndex:rank+2}} onPointerDownCapture={e=>{focus(id);if(!e.target.closest('.desk-window-menu,.desk-caption button'))show(false)}} onFocusCapture={()=>focus(id)}>
    <div className="desk-caption" onPointerDown={e=>down(e)} {...trackEvents} onDoubleClick={e=>{if(!small&&!e.target.closest('button'))maximize()}}>
      <button title="Window menu" aria-label={title+' window menu'} onClick={()=>show(!menu)}><AppIcon id={id} size={19}/></button>
      <span>{id==='editor'&&api.dirty?'● ':''}{title}</span>
      <button onClick={()=>minimize(id)} title="Minimize" aria-label={'Minimize '+title}><Minus size={16}/></button>
      {!small&&<button title={control} aria-label={control+' '+title} onClick={maximize}>{mode==='max'?<Copy size={13}/>:<Square size={13}/>}</button>}
      <button className="desk-close" title="Close" aria-label={'Close '+title} onClick={()=>api.close(id)}><X size={17}/></button>
    </div>
    {menu&&<div className="desk-window-menu" onKeyDown={e=>{if(e.key==='Escape')show(false)}}>
      {!small&&<><button onClick={()=>resize('left')}><PanelLeft/>Snap left</button><button onClick={()=>resize('right')}><PanelRight/>Snap right</button>
        <button onClick={maximize}><Square/>{control}</button></>}
      <button onClick={()=>minimize(id)}><Minus/>Minimize</button>
      <button onClick={()=>api.close(id)}><X/>Close</button>
    </div>}
    <div className="desk-program"><Program api={api} intent={item.intent}/></div>
    {place==='free'&&['n','e','s','w','nw','ne','sw','se'].map(edge=><div key={edge} className={'desk-grip '+edge}
      onPointerDown={e=>down(e,edge)} {...trackEvents}/>)}
  </section>
}
