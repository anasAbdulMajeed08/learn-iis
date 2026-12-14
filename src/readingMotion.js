import {useLayoutEffect,useState,useSyncExternalStore} from 'react'
import {gsap} from 'gsap'
import {Observer} from 'gsap/Observer'
import {ScrollToPlugin} from 'gsap/ScrollToPlugin'

gsap.registerPlugin(Observer,ScrollToPlugin)
// Let the animation clock idle promptly between reading sessions.
gsap.config({autoSleep:6})

const reduce=window.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
function listen(change){
  reduce.addEventListener('change',change)
  return ()=>reduce.removeEventListener('change',change)
}

export function useReaderMotion(enabled){
  const limited=useSyncExternalStore(listen,()=>reduce.matches)
  return enabled&&!limited
}

// A continuous mask follows the actual lines of text, including inline glossary
// buttons. No splitting, cloning or rewrapping when the reading column resizes.
const prose=[
  ':scope > .study-title > :is(h1,p)',
  ':scope > :is(.lesson-bridge,.guide-prediction,.tip,.deep-link,.sources)',
  ':scope > section:not(.challenge):not(:last-child) > *'
].join(',')

export function watchReader(article,schedule,motion){
  if(!motion){
    window.addEventListener('scroll',schedule,{passive:true})
    return {dispose:()=>window.removeEventListener('scroll',schedule)}
  }
  const layers=Array.from(article.querySelectorAll(prose),node=>({
    node,edge:gsap.quickSetter(node,'--reveal-edge','px'),active:false
  }))
  // Reuse the tracker's frame for scroll, content resizing and section jumps.
  const context=gsap.context(()=>{
    Observer.create({target:window,type:'scroll',debounce:false,onChangeY:schedule})
  })
  function render(){
    const height=window.innerHeight
    const remaining=document.documentElement.scrollHeight-height-window.scrollY
    const edge=height-gsap.utils.clamp(0,height*.25,remaining)
    const rects=layers.map(layer=>layer.node.getBoundingClientRect())
    for(const [i,layer] of layers.entries()){
      const {top,bottom}=rects[i]
      const active=top<height&&bottom>edge&&edge<height
      if(active)layer.edge(edge-top)
      if(active!==layer.active){
        layer.active=active
        layer.node.toggleAttribute('data-reading-fade',active)
        if(!active)layer.node.style.removeProperty('--reveal-edge')
      }
    }
  }
  return {render,dispose(){
    context.revert()
    for(const {node,active} of layers){
      if(active){
        node.removeAttribute('data-reading-fade')
        node.style.removeProperty('--reveal-edge')
      }
    }
  }}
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
