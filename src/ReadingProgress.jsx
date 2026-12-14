import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,ChevronDown,List} from 'lucide-react'
import {useCourse} from './ui'
import {pad} from './model'
import './reading.css'

// On tall screens, the last few headings may never reach the sticky bar.
// Spread their anchors over the available scroll distance so each is reachable.
function anchors(bar,blocks){
  const offset=window.scrollY-bar.offsetHeight-18
  const points=blocks.map(block=>block.getBoundingClientRect().top+offset)
  points[0]=0
  const limit=Math.max(0,document.documentElement.scrollHeight-window.innerHeight)
  if(limit>=points.at(-1))return points
  const pivot=Math.max(0,limit-window.innerHeight*.5)
  const scale=(limit-pivot)/(points.at(-1)-pivot)
  return points.map(top=>top<=pivot?top:pivot+(top-pivot)*scale)
}

function locate(blocks,points,y,previous){
  const last=points.length-1
  const end=points[last]
  if(end<points.length){
    // If the entire article fits, follow the section selected from the menu.
    const focused=blocks.indexOf(document.activeElement)
    const index=focused>=0?focused:Math.max(0,previous)
    return {index,fraction:index/last}
  }
  const index=points.findLastIndex((top,i)=>{
    // Light a heading just before it reaches the bar.
    const lead=i&&i!==last?Math.min(64,(top-points[i-1])*.2):1
    return y>=top-lead
  })
  return {index,fraction:index===last?1:y/end}
}

// Reading position is local to the article. Quizzes and guided checks own completion.
function useReadingPosition(bar,targets){
  const [position,setPosition]=useState({index:0,percent:0})
  useLayoutEffect(()=>{
    const element=bar.current
    const article=element.closest('article')
    const blocks=[...article.querySelectorAll(':scope > .study-title, :scope > section')]
    targets.current=blocks
    const last=blocks.length-1
    let frame=0, index=-1, percent=-1
    function measure(){
      frame=0
      const y=Math.max(0,window.scrollY)
      const {index:next,fraction}=locate(blocks,anchors(element,blocks),y,index)
      const value=next===last?100:Math.min(99,Math.round(fraction*100))
      element.style.setProperty('--read-position',(fraction*100).toFixed(2)+'%')
      if(next!==index||value!==percent){
        if(next!==index){
          blocks[index]?.removeAttribute('data-reading-current')
          blocks[next].dataset.readingCurrent='true'
        }
        index=next
        percent=value
        setPosition({index,percent})
      }
    }
    function schedule(){
      if(!frame)frame=requestAnimationFrame(measure)
    }
    measure()
    article.addEventListener('focusin',schedule)
    const resize=new ResizeObserver(schedule)
    resize.observe(article)
    resize.observe(document.body)
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule)
    return ()=>{
      resize.disconnect()
      article.removeEventListener('focusin',schedule)
      window.removeEventListener('scroll',schedule)
      window.removeEventListener('resize',schedule)
      cancelAnimationFrame(frame)
      blocks[index]?.removeAttribute('data-reading-current')
    }
  },[bar,targets])
  return position
}

export function ReadingProgress({sections,deep=false}){
  const {data}=useCourse()
  const bar=useRef(null),targets=useRef([]),trigger=useRef(null)
  const {index,percent}=useReadingPosition(bar,targets)
  const [menu,showMenu]=useState(null)
  const titles=['Overview',...sections.map(s=>s.title),...(deep?['Test your understanding']:['Worked example','Knowledge check'])]
  const last=titles.length-1

  function jump(to){
    showMenu(null)
    const target=targets.current[to]
    const smooth=data.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior=smooth?'smooth':'instant'
    target.focus({preventScroll:true})
    window.scrollTo({top:anchors(bar.current,targets.current)[to],behavior})
  }
  function placeMenu(){
    const rect=bar.current.getBoundingClientRect()
    showMenu(rect.top>innerHeight-rect.bottom?'above':'below')
  }
  // Release focus listeners before the next route focuses its main element.
  useLayoutEffect(()=>{
    if(!menu)return
    const element=bar.current
    function dismiss(e){
      if(!element.contains(e.target))showMenu(null)
    }
    function escape(e){
      if(e.key!=='Escape')return
      showMenu(null)
      trigger.current.focus({preventScroll:true})
    }
    window.addEventListener('scroll',placeMenu,{passive:true})
    window.addEventListener('resize',placeMenu)
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('focusin',dismiss)
    document.addEventListener('keydown',escape)
    return ()=>{
      window.removeEventListener('scroll',placeMenu)
      window.removeEventListener('resize',placeMenu)
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('focusin',dismiss)
      document.removeEventListener('keydown',escape)
    }
  },[menu])

  return <div ref={bar} className="reader-bar" data-end={index===last}>
    <button className="reader-trigger" ref={trigger} aria-label="Jump to section" title="Jump to section"
      aria-expanded={!!menu} aria-controls="reading-sections" onClick={()=>menu?showMenu(null):placeMenu()}>
      <List size={17}/><span key={index}>{titles[index]}</span><ChevronDown size={14}/>
    </button>
    <div id="reading-sections" className="reader-menu" role="group" aria-label="Reading sections" hidden={!menu} data-place={menu}>
      {titles.map((title,i)=><button key={i} onClick={()=>jump(i)} aria-current={index===i?'location':undefined}>
        <span aria-hidden="true">{pad(i)}</span>{title}
      </button>)}
    </div>
    <span className="reader-value" aria-hidden="true"><span>Reading</span> {percent}%</span>
    <div className="reader-actions">
      <button disabled={!index} onClick={()=>jump(index-1)} aria-label="Previous section" title={titles[index-1]}><ArrowUp size={15}/></button>
      <button disabled={index===last} onClick={()=>jump(index+1)} aria-label="Next section" title={titles[index+1]}><ArrowDown size={15}/></button>
    </div>
    <div className="reading-progress" role="progressbar" aria-label="Reading position" aria-valuemin="0" aria-valuemax="100"
      aria-valuenow={percent} aria-valuetext={titles[index]+' · '+percent+'%'}><i/></div>
  </div>
}
