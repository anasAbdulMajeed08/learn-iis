import {useSyncExternalStore} from 'react'
import {gsap} from 'gsap'
import {Observer} from 'gsap/Observer'

gsap.registerPlugin(Observer)
const depthEase=gsap.parseEase('sine.inOut')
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

function clearLayer(node){
  node.removeAttribute('data-reading-fade')
  node.removeAttribute('data-reading-tilt')
  node.style.removeProperty('--reveal-edge')
  node.style.removeProperty('--read-depth')
}

export function watchReader(article,schedule,motion){
  if(!motion){
    window.addEventListener('scroll',schedule,{passive:true})
    return {dispose:()=>window.removeEventListener('scroll',schedule)}
  }
  const layers=Array.from(article.querySelectorAll(prose),node=>({
    node,edge:gsap.quickSetter(node,'--reveal-edge','px'),
    depth:gsap.quickSetter(node,'--read-depth'),active:false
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
      if(active){
        layer.edge(edge-top)
        // The top edge stays put in perspective, so measurement never
        // chases a moving transform. Flatten before the first line is read.
        const depth=gsap.utils.clamp(0,1,(top-edge)/(height*.20))
        layer.depth(depthEase(depth).toFixed(4))
        layer.node.toggleAttribute('data-reading-tilt',depth>0)
      }
      if(active!==layer.active){
        layer.active=active
        if(active)layer.node.setAttribute('data-reading-fade','')
        else clearLayer(layer.node)
      }
    }
  }
  return {render,dispose(){
    context.revert()
    for(const {node,active} of layers)if(active)clearLayer(node)
  }}
}
