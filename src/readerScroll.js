import {useLayoutEffect,useRef,useState} from 'react'
import {gsap} from 'gsap'
import {ScrollToPlugin} from 'gsap/ScrollToPlugin'

gsap.registerPlugin(ScrollToPlugin)

// Menus, the syllabus, horizontally scrolling code and dialogs keep native input.
function ownsWheel(event){
  if(event.defaultPrevented||!event.cancelable||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return false
  if(Math.abs(event.deltaY)<=Math.abs(event.deltaX)||document.body.classList.contains('modal-open'))return false
  if(document.getElementById('sl-launch')?.hidden===false)return false
  for(let node=event.target;node instanceof Element&&node!==document.body;node=node.parentElement){
    if(node.matches('input,select,textarea,dialog,[contenteditable=true],.reader-menu'))return false
    if(node.scrollHeight>node.clientHeight&&/auto|scroll/.test(getComputedStyle(node).overflowY))return false
  }
  return true
}

function createScroll(){
  let tween=null, destination=0, direction=0
  function stop(){
    tween?.kill()
    tween=null
    direction=0
  }
  function move(y,step){
    stop()
    destination=y
    direction=step
    const distance=Math.abs(y-window.scrollY)
    if(distance<1){
      window.scrollTo({top:y,behavior:'instant'})
      return
    }
    tween=gsap.to(window,{
      duration:step?Math.min(.38,.14+distance/1400):Math.min(.78,.32+distance/5200),
      ease:step?'power2.out':'power2.inOut',
      scrollTo:{y,autoKill:true},
      onComplete:()=>{tween=null},
      onInterrupt:()=>{tween=null}
    })
  }
  function wheel(event){
    if(!ownsWheel(event))return
    const unit=event.deltaMode===1?parseFloat(getComputedStyle(document.body).lineHeight)||18:
      event.deltaMode===2?window.innerHeight:1
    const delta=event.deltaY*unit
    const step=Math.sign(delta)
    // Accumulate quick wheel ticks, but reverse from the visible position.
    const from=tween&&step===direction?destination:window.scrollY
    const limit=document.documentElement.scrollHeight-window.innerHeight
    const y=gsap.utils.clamp(0,Math.max(0,limit),from+delta)
    if(!tween&&y===from)return
    event.preventDefault()
    if(y!==from||step!==direction)move(y,step)
  }

  const events=new AbortController()
  const {signal}=events
  window.addEventListener('wheel',wheel,{passive:false,signal})
  for(const type of ['pointerdown','touchstart','keydown','resize','blur']){
    window.addEventListener(type,stop,{passive:true,signal})
  }
  document.addEventListener('visibilitychange',stop,{signal})
  return {
    jump:y=>move(y,0),
    dispose(){
      events.abort()
      stop()
    }
  }
}

export function useReaderScroll(enabled){
  const controller=useRef(null)
  useLayoutEffect(()=>{
    if(!enabled)return
    const scroll=createScroll()
    controller.current=scroll
    return ()=>{
      controller.current=null
      scroll.dispose()
    }
  },[enabled])
  return y=>{
    if(controller.current)controller.current.jump(y)
    else window.scrollTo({top:y,behavior:'instant'})
  }
}

// The last anchor is the assessment. A manual action always takes priority.
export function useAutoScroll(bar,enabled,end){
  const [playing,play]=useState(false)
  const [speed,setSpeed]=useState(1)
  useLayoutEffect(()=>{
    if(!playing)return
    const pause=()=>play(false)
    const distance=end-window.scrollY
    if(!enabled||distance<=1){
      pause()
      return
    }
    const pace=bar.current.offsetWidth<500?28:17
    const tween=gsap.to(window,{
      duration:distance/(pace*speed),ease:'none',
      scrollTo:{y:end,autoKill:true,onAutoKill:pause},
      onComplete:pause
    })
    const events=new AbortController()
    const options={signal:events.signal,capture:true,passive:true}
    function takeOver(event){
      if(event.target.closest?.('.reader-auto select')&&event.key!=='Escape'&&event.key!=='Tab')return
      if(event.target.closest?.('.reader-auto button')&&(!event.key||['Enter',' '].includes(event.key)))return
      pause()
    }
    window.addEventListener('pointerdown',takeOver,options)
    window.addEventListener('keydown',takeOver,options)
    window.addEventListener('wheel',pause,options)
    window.addEventListener('blur',pause,{signal:events.signal})
    document.addEventListener('visibilitychange',pause,options)
    return ()=>{
      events.abort()
      tween.kill()
    }
  },[playing,speed,enabled,end,bar])
  return {playing,play,speed,setSpeed}
}
