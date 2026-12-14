import {useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ArrowUpRight,ChevronDown,CircleAlert,Code2,FileCode2,Globe2,Info,Minus,MoreHorizontal,MousePointerSquareDashed,Plus,RefreshCw,Search,Square,TriangleAlert,UserRound,Wifi,X} from 'lucide-react'
import {resolveRequest} from '../manager/resolve'
import {Site} from '../browser/Site'
import {SetupTaskbar} from './Publish.jsx'
import {verificationSteps,checkVisit} from './verify.js'
import './verify.css'

function NewTab({focus}){
  return <div className="ev-new">
    <i className="wc-swirl"/>
    <strong>Microsoft Edge</strong>
    <button onClick={focus}><Search size={16}/>Enter a local web address <ArrowUpRight size={17}/></button>
    <span>WEB01 · Local simulation</span>
  </div>
}

function ErrorPage({r,choose,active}){
  if(r.status!=='404 Not Found')return <div className="ev-failure">
    <CircleAlert size={29}/>
    <strong>{r.status}</strong>
    <div>{r.message}</div>
    <code>{r.http||'No HTTP response'}</code>
  </div>
  const details=[
    ['Handler','StaticFile','The static file handler processed the request. Which field names the file on disk?'],
    ['Requested URL',r.url,'That is what the browser asked for. Look for the drive and folder on WEB01.'],
    ['Physical Path',r.root+'\\'+r.path.slice(1).split('?')[0]]
  ]
  return <div className="ev-iis-error">
    <strong>HTTP Error 404.0 – Not Found</strong>
    <div>Detailed Error Information</div>
    {details.map(([name,value,reason])=><button key={name} data-setup-target={active&&!reason||undefined}
      onClick={()=>choose(reason)}><b>{name}</b><span>{value}</span></button>)}
  </div>
}

function Headers({r,choose}){
  const headers=[
    ['Request URL',r.url,'This is the URL. Find the header that describes the response body.'],
    ['Request Method','GET','GET is the method the browser sent. Look under Response Headers.'],
    ['Status Code',r.http,'The request succeeded. A 200 response can also carry a stylesheet or an image.'],
    ...r.headers.map(h=>{
      const [name,value]=h.split(': ')
      return [name,value,name==='Content-Type'?null:'Choose the header whose value is text/html.']
    })
  ]
  return <div className="ev-headers">
    <div className="ev-heading"><ChevronDown size={14}/>Headers <span>·</span> {r.authority}</div>
    {headers.map(([name,value,reason],i)=><div key={name}>
      {i===3&&<div className="ev-heading"><ChevronDown size={14}/>Response Headers</div>}
      <button data-setup-target={!reason||undefined} onClick={()=>choose(reason)}>
        <span>{name}</span><b>{value}</b>
      </button>
    </div>)}
  </div>
}

function Network({r,world,index,choose}){
  const lookup=index===3||index===8
  const activity=[r]
  if(r.file==='index.html')activity.push(resolveRequest(world,'/app.css',{base:r.url}).result)
  const total=activity.reduce((sum,item)=>sum+item.duration,0)
  if(index===4)return <Headers r={r} choose={choose}/>
  if(index===2)return <div className="ev-recording"><Wifi size={23}/><strong>Recording network activity</strong><span>Refresh the page to see its requests.</span></div>
  return <div className="ev-network">
    <div className="ev-columns"><span>Name</span><span>Status</span><span>Type</span><span>Time</span><span>Waterfall</span></div>
    {activity.map((item,i)=><button key={item.url} className={'ev-columns'+(item.http==='200 OK'?'':' ev-red')}
      data-setup-target={lookup&&!i||undefined}
      onClick={()=>choose(!lookup?'Use the address bar or inspect the local error details on the page.':i?'app.css controls presentation. Choose the document row for the page itself.':null)}>
      <span><FileCode2 size={14}/>{item.path.slice(1)||item.authority}</span>
      <span>{item.http?.split(' ')[0]||'Failed'}</span>
      <span>{i?'stylesheet':'document'}</span>
      <span>{item.duration} ms</span>
      <span><i style={{width:item.duration/total*100+'%',marginLeft:i?r.duration/total*100+'%':0}}/></span>
    </button>)}
    <div className="ev-summary">{activity.length} request{activity.length>1?'s':''} · {total} ms simulated</div>
  </div>
}

function DevTools({world,r,index,network,openNetwork,choose}){
  return <div className="ev-panel">
    <div className="ev-tools">
      <MousePointerSquareDashed size={16}/>
      <button aria-pressed={!network} onClick={()=>choose('Elements shows the page structure. Use Network to inspect HTTP traffic.')}><Code2 size={15}/>Elements</button>
      <button aria-pressed={network} onClick={openNetwork} data-setup-target={!network||undefined}><Wifi size={15}/>Network</button>
      <span>DevTools</span>
    </div>
    {network?<Network {...{world,r,index,choose}}/>:<div className="ev-elements">
      <span>&lt;!doctype html&gt;</span>
      <code>&lt;html&gt;</code>
      <code>　&lt;head&gt;&lt;title&gt;<b>Beacon</b>&lt;/title&gt;&lt;/head&gt;</code>
      <code>　&lt;body&gt; … &lt;/body&gt;</code>
      <code>&lt;/html&gt;</code>
    </div>}
  </div>
}

// The parent remounts this window at each checkpoint. Reconstruct the screen
// from the saved binding, and run all navigation through the IIS simulator.
export function Verify({index,hint,onSuccess,onMistake,world,port}){
  const guide=verificationSteps(port)
  const goal=guide[index].url
  const entry=index===0?'':guide[index===8?7:index>=6?5:0].url
  const original=()=>entry?(world.last?.url===entry?world.last:resolveRequest(world,entry).result):null
  const [r,show]=useState(original)
  const [value,type]=useState(entry)
  const [network,selectNetwork]=useState(index>=3)
  const [menu,context]=useState(false)
  const input=useRef(null)
  const addressStep=!!goal&&index!==2
  const addressHint=addressStep&&hint&&value===entry
  const away=!addressStep&&r?.url!==entry
  const docked=index>=2&&!away
  const inspect=index===1&&!away
  const capture=index===2&&!away&&network
  const restore=()=>{type(entry);show(original());onMistake('');context(false)}
  const focus=()=>{input.current?.focus();input.current?.select()}
  function choose(reason){
    if(away)return restore()
    if(reason)return onMistake(reason)
    onSuccess()
  }
  function navigate(raw){
    context(false)
    const next=resolveRequest(world,raw,{base:r?.url||entry}).result
    if(goal){
      const reason=checkVisit(next,goal)
      if(!reason&&(index!==2||network))return onSuccess({url:next.url})
      onMistake(reason||'Open Network before refreshing so the request appears in the list.')
    }else if(next.url!==entry){
      onMistake('You visited another address. Use Back to return to the test page.')
    }else onMistake('')
    show(next)
    type(next.url||raw)
  }
  const inspectAction=()=>{context(false);choose()}
  return <div className={'win-classroom ev-edge'+(hint?' ev-hint':'')} role="group" aria-label="Microsoft Edge simulation">
    <div className="wc-desktop">
      <div className="ev-title">
        <i className="wc-swirl"/>
        <div><Globe2 size={14}/><span>{r?r.http==='200 OK'?r.site:r.status:'New tab'}</span><X size={13}/></div>
        <Plus size={15}/><span/><Minus size={13}/><Square size={11}/><X size={14}/>
      </div>
      <form className="ev-bar" onSubmit={e=>{e.preventDefault();navigate(value)}}>
        <button className="ev-back" aria-label="Back" title="Back to test page" type="button" disabled={!r||r.url===entry} data-setup-target={away||undefined} onClick={restore}><ArrowLeft size={16}/></button>
        <button aria-label="Refresh" title="Refresh" type="button" data-setup-target={capture||undefined} disabled={!r?.url} onClick={()=>navigate(r.url)}><RefreshCw size={16}/></button>
        <div className={'ev-address'+(addressStep?' ev-enter':'')}>
          {r?.protocol==='http'?<span title="This lab address uses plain HTTP"><TriangleAlert size={14}/>Not secure</span>:<Info size={14}/>}
          <input spellCheck={false} autoCapitalize="off" autoComplete="off" aria-label="Browser address" inputMode="url" enterKeyHint="go" placeholder="Enter web address" value={value} title={value||'Browser address'} data-setup-target={addressHint||undefined}
            onFocus={e=>e.target.select()} onChange={e=>type(e.target.value)} maxLength={240}/>
          <button title="Go" aria-label="Go" data-setup-target={addressStep&&!addressHint||undefined}><ArrowRight size={16}/></button>
        </div>
        {inspect&&<button type="button" aria-label="Inspect" className="ev-inspect" title="Inspect" onClick={inspectAction} data-setup-target={!menu||undefined}><MousePointerSquareDashed size={16}/>Inspect</button>}
        <UserRound size={16}/><MoreHorizontal size={19}/>
        {r?.url&&<i key={r.url} className="ev-loaded"/>}
      </form>
      <div className={'ev-document'+(docked?' ev-docked':'')} key={r?.url} onContextMenu={e=>{
        if(inspect){e.preventDefault();context(true)}
      }}>
        {!r?<NewTab focus={focus}/>:r.http==='200 OK'?<Site result={r} navigate={navigate}/>:<ErrorPage r={r} choose={choose} active={index===6&&!away}/>}
        {menu&&<div className="ev-menu" onKeyDown={e=>{if(e.key==='Escape')context(false)}}>
          <button onClick={()=>context(false)}>Cancel</button>
          <button autoFocus data-setup-target="true" onClick={inspectAction}><MousePointerSquareDashed size={15}/>Inspect</button>
        </div>}
      </div>
      {docked&&<DevTools {...{world,r,index,network,choose}} openNetwork={()=>{selectNetwork(true);onMistake('')}}/>}
      <SetupTaskbar edge onMistake={onMistake}/>
    </div>
  </div>
}
