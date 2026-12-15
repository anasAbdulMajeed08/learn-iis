import {useLayoutEffect, useRef} from 'react'
import {MousePointerClick, X} from 'lucide-react'
import {hostingTask, troubleshooting} from './hostingTasks.js'
import {hostingSteps} from './hosting.js'
import './guideMe.css'

const tipId='guide-me-tip'
const clamp=(n,min,max)=>Math.min(Math.max(min,n),Math.max(min,max))

function visible(node){
  return node&&!node.closest('[inert],[hidden],[aria-hidden=true]')&&!node.matches(':disabled')&&
    node.getClientRects().length&&getComputedStyle(node).visibility==='visible'
}

// The next action belongs to the foreground app, including its own dialogs.
// A covered app must first be brought to the front using the taskbar.
function nextMove(desk,{sheet,review,app,repair,why,action}){
  const guide=desk.querySelector('.hosting-guide')
  const expand=guide.querySelector('.hg-collapse')
  const open=expand.getAttribute('aria-expanded')==='true'
  const front=desk.querySelector('.desk-window.front')
  const control=front&&Array.from(front.querySelectorAll('[data-cue]')).find(visible)
  const inApp=control&&(!repair||front.dataset.app===repair||repair==='explorer'&&front.dataset.app==='editor')
  const target=review?guide.querySelector('.hg-review [data-cue]'):inApp&&control
  if(target&&(!sheet||review))return [target,target.dataset.cue,target.dataset.cueDetail]
  if(review)return [expand,'Open the review','Expand the guide to answer a question about a real deployment.']
  if(sheet&&inApp)return [expand,'Return to the desktop','Collapse the guide to see the highlighted control. Your tips will stay on.']

  const dock=desk.querySelector('.desk-launchers [data-id="'+app+'"]')
  if(!sheet&&app!==front?.dataset.app&&visible(dock)&&app!=='editor'){
    return [dock,'Open '+dock.title,why]
  }
  if(!open)return [expand,'Expand the guide','Use the shortcut in this step to open the right tool.']
  const help=guide.querySelector('.hg-problem button')
  if(help&&repair)return [help,help.textContent,why]
  return [guide.querySelector('.hg-cta'),action,why]
}

function describe(node,show){
  const ids=(node.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tipId)
  if(show){
    ids.push(tipId)
    node.setAttribute('data-guided-target','')
  }else node.removeAttribute('data-guided-target')
  if(ids.length)node.setAttribute('aria-describedby',ids.join(' '))
  else node.removeAttribute('aria-describedby')
}

// Prefer a side that leaves the next row of a form readable. Keep the arrow
// directly opposite the target even when the card hits the viewport edge.
function position(tip,frame,node,desk){
  const r=node.getBoundingClientRect()
  const viewport=window.visualViewport
  const left=viewport?.offsetLeft||0, top=viewport?.offsetTop||0
  const right=left+(viewport?.width||desk.clientWidth), bottom=top+(viewport?.height||desk.clientHeight)
  const centerX=r.left+r.width/2, centerY=r.top+r.height/2
  const hit=document.elementsFromPoint(centerX,centerY).find(el=>!el.closest('.gm-layer'))
  if(!hit||(!node.contains(hit)&&!hit.contains(node)))return false

  Object.assign(frame.style,{left:r.left-4+'px',top:r.top-4+'px',width:r.width+8+'px',height:r.height+8+'px'})
  const gap=19, edge=10
  const w=tip.offsetWidth, h=tip.offsetHeight
  const work=desk.querySelector('.desk-space').getBoundingClientRect()
  const taskbar=node.closest('.desk-dock')
  const inWindow=node.closest('.desk-window')
  const limit=inWindow?Math.min(right,work.right):right
  const ceiling=inWindow?Math.max(work.top,top):top
  const floor=inWindow?Math.min(work.bottom,bottom):bottom
  let side,x,y
  const leftRoom=r.left-left-gap-edge
  const rightRoom=limit-r.right-gap-edge
  const avoidLabel=node.type==='checkbox'&&node.closest('label')
  if(taskbar){
    // The folded guide sits between the work area and the taskbar. Leave its
    // switch and progress available, even when the next move changes apps.
    side=desk.querySelector('.hosting-guide[data-expanded=false]')?'taskbar':'above'
    x=clamp(centerX-w/2,left+edge,right-w-edge)
    y=work.bottom-h-gap
    tip.style.setProperty('--anchor',clamp(centerX-x,15,w-15)+'px')
  }else if(leftRoom>=w||rightRoom>=w&&!avoidLabel){
    side=leftRoom>=w&&(avoidLabel||leftRoom>=rightRoom)?'left':'right'
    x=side==='right'?r.right+gap:r.left-w-gap
    y=clamp(centerY-h/2,ceiling+edge,floor-h-edge)
    tip.style.setProperty('--anchor',clamp(centerY-y,15,h-15)+'px')
  }else{
    const above=r.top-ceiling-gap-edge
    const below=floor-r.bottom-gap-edge
    side=above>=h||above>below?'above':'below'
    x=clamp(centerX-w/2,left+edge,limit-w-edge)
    y=side==='below'?r.bottom+gap:r.top-h-gap
    tip.style.setProperty('--anchor',clamp(centerX-x,15,w-15)+'px')
  }
  tip.dataset.side=side
  tip.style.left=x+'px'
  tip.style.top=clamp(y,top+edge,bottom-h-edge)+'px'
  return true
}

// A single light trail connects the locator to the re-focused control.
function trace(panel,target){
  const source=panel.parentElement.querySelector('.hg-locate')||panel.parentElement.querySelector('.hg-switch')
  const a=source.getBoundingClientRect(), b=target.getBoundingClientRect()
  const x=a.left+a.width/2, y=a.top+a.height/2
  const endX=b.left+b.width/2, endY=b.top+b.height/2
  const mid=(x+endX)/2
  panel.querySelector('.gm-ray path').setAttribute('d','M '+x+' '+y+' C '+mid+' '+y+' '+mid+' '+endY+' '+endX+' '+endY)
}

function launchHint(app,task,guide){
  switch(app){
    case 'server':return 'Find Web Server (IIS) under Roles and features on WEB01.'
    case 'services':return 'Start the World Wide Web Publishing Service so IIS can serve your site.'
    case 'powershell':return guide.id==='services'?'Run Get-Service to check the Windows services behind IIS.':
      'Run Get-Website to check which sites IIS can serve.'
    case 'edge':return 'Test '+task.launch[1]+' in the simulated browser.'
    case 'editor':return 'Edit index.html and save your changes to the virtual drive.'
    case 'explorer':return guide.id==='preview'?'Preview index.html directly from disk before testing it through IIS.':
      'Use the Sites shortcut to find your project folder at '+guide.root+'.'
    case 'iis':return task.why
  }
}

export function GuideMe({api,step,sheet,locateRequest}){
  const layer=useRef(null)
  const task=step.review?null:hostingTask(api,step)
  const problem=task&&troubleshooting(api,step)
  const repair=problem?.[1]
  const app=repair||task?.launch[0]
  const action=task?.action
  const why=problem?.[0]||launchHint(app,task,api.guide)
  const lastRequest=useRef(locateRequest)

  useLayoutEffect(()=>{
    const panel=layer.current
    const desk=panel.parentElement
    const frame=panel.querySelector('.gm-focus')
    const tip=panel.querySelector('.gm-tip')
    const title=tip.querySelector('strong')
    const detail=tip.querySelector('p')
    let current,job,hidden=false
    const refresh=()=>{if(!job)job=requestAnimationFrame(draw)}
    const sizing=new ResizeObserver(refresh)
    function clear(){
      if(current){
        describe(current,false)
        sizing.unobserve(current)
        current=null
      }
      panel.querySelector('.gm-ray path').removeAttribute('d')
      panel.hidden=true
    }
    function draw(){
      job=0
      const [target,move,explain]=nextMove(desk,{sheet,review:step.review,app,repair,why,action})
      if(!visible(target))return clear()
      const changed=target!==current||move!==title.textContent||explain!==detail.textContent
      if(changed){
        clear()
        current=target
        title.textContent=move
        detail.textContent=explain
        tip.querySelector('.gm-source').textContent=target.closest('.desk-dock')?'Taskbar ↓':'Next move'
        hidden=false
        target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
        if(locateRequest!==lastRequest.current){
          lastRequest.current=locateRequest
          target.focus({preventScroll:true})
          trace(panel,target)
        }
        sizing.observe(target)
      }
      if(hidden)return
      panel.hidden=false
      if(!position(tip,frame,target,desk)){
        panel.hidden=true
        describe(target,false)
        return
      }
      if(!target.hasAttribute('data-guided-target'))describe(target,true)
    }
    function dismiss(e){
      if(!current||e.type==='keydown'&&e.key!=='Escape')return
      hidden=true
      panel.hidden=true
      describe(current,false)
    }

    // Only measure when something moves. No idle animation loop or polling.
    const mutations=new MutationObserver(records=>{
      if(records.some(({target,attributeName})=>!panel.contains(target)&&
        (attributeName!=='style'||target.matches('.desk-window'))))refresh()
    })
    mutations.observe(desk,{subtree:true,childList:true,attributeFilter:[
      'data-cue','data-cue-detail','inert','hidden','disabled','class','data-panel','data-expanded','style'
    ]})
    const root=desk.closest('#root')
    if(root)mutations.observe(root,{attributeFilter:['inert']})
    sizing.observe(desk)
    sizing.observe(tip)
    const events=new AbortController()
    const opts={signal:events.signal,capture:true,passive:true}
    for(const type of ['animationend','transitionend','scroll'])desk.addEventListener(type,refresh,opts)
    for(const type of ['resize','scroll'])window.visualViewport?.addEventListener(type,refresh,opts)
    desk.addEventListener('keydown',dismiss,opts)
    panel.querySelector('.gm-dismiss').addEventListener('click',dismiss,opts)
    draw()
    return ()=>{
      events.abort()
      mutations.disconnect()
      sizing.disconnect()
      cancelAnimationFrame(job)
      clear()
    }
  },[step,app,sheet,action,why,repair,locateRequest])

  return <div className="gm-layer" ref={layer} hidden>
    <div className="gm-focus" aria-hidden="true"/>
    <svg className="gm-ray" aria-hidden="true"><path pathLength="1" fill="none"/></svg>
    <div className="gm-tip">
      <div id={tipId} role="tooltip" aria-live="polite" aria-atomic="true">
        <div className="gm-label"><MousePointerClick size={15}/><b className="gm-source"/>
          <span>{String(api.hosting.position+1).padStart(2,'0')} / {hostingSteps.length}</span>
        </div>
        <strong/><p/>
      </div>
      <button type="button" className="gm-dismiss" data-toggle aria-label="Dismiss tip" title="Dismiss tip (Esc)"><X size={15}/></button>
    </div>
  </div>
}
