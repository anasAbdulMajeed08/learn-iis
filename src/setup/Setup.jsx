import {useState,useEffect,useRef,useLayoutEffect} from 'react'
import {
  ArrowRight,ArrowUpRight,Check,CheckCircle2,ChevronDown,ChevronLeft,ChevronRight,
  CircleAlert,CircleCheck,Disc3,Globe2,Images,Info,Lightbulb,ListChecks,Maximize2,Minimize2,
  Monitor,MonitorCog,MousePointerClick,NotebookText,Radio,RotateCcw,Server,
  Terminal,Trophy,Waypoints
} from 'lucide-react'
import {useCourse,go,Meter,Modal} from '../ui'
import {pad} from '../model'
import {WindowsDesktop} from '../guide/Desktop'
import {Boot} from './Boot.jsx'
import {Publish} from './Publish.jsx'
import {Verify} from './Verify.jsx'
import {
  screens,phases,phaseSteps,setupCount,report,advance,setupWorld,installed,
  maxScreen,bindingStep,startSetup
} from './model'
import './setup.css'

const icons=[Disc3,Monitor,Server,MonitorCog,Globe2]
const machines=[Boot,WindowsDesktop,WindowsDesktop,Publish,Verify]
const descriptions=[
  'Start with an empty virtual disk and install Windows Server 2022 with Desktop Experience.',
  'Start with a prepared Windows VPS. Connect to WEB01 and inspect the files on disk.',
  'Start in Server Manager. Add the web server role, test localhost and open IIS Manager.',
  'Start with IIS installed. Create a separate website and configure a loopback binding.',
  'Use Edge to verify the published site. Trace the response and repair a missing page.'
]

function Phases({active,setup,select}){
  return <div className="setup-phases" role="group" aria-label="Setup phases">
    {phases.map(({title,short,tone,start},i)=>{
      const items=phaseSteps(i)
      const done=items.filter(n=>setup.done.includes(n)).length
      const target=items.find(n=>!setup.done.includes(n))||start
      const Icon=done===items.length?Check:icons[i]
      return <button key={title} aria-current={active===i?'step':undefined} aria-label={title+' · '+done+' of '+items.length}
        style={{'--phase':tone}} onClick={()=>select(target)} title={descriptions[i]}>
        <i><Icon size={18}/></i>
        <span><b>{title}</b><em>{short}</em><small>{done} / {items.length}</small></span>
        <span className="setup-line"><span style={{width:100*done/items.length+'%'}}/></span>
      </button>
    })}
  </div>
}
function ScreenList({list,position,setup,close,select}){
  return <Modal className="sim-list" label="All setup screens" onClose={close}>
    <div className="eyebrow"><ListChecks size={16}/>Setup simulator</div>
    <h2>All screens</h2>
    <p>You can jump to a prepared checkpoint. Only actions you perform earn credit. Create your binding to unlock browser testing.</p>
    {phases.map((s,i)=>{
      const group=phaseSteps(i)
      const count=group.filter(n=>setup.done.includes(n)).length
      const Icon=icons[i]
      return <details key={i} open={group.includes(position)||i===4&&position===report}>
        <summary style={{'--phase':s.tone}}><Icon size={17}/>{s.title}<small>{count} / {group.length}</small><ChevronDown size={16}/></summary>
        <p>{descriptions[i]}</p>
        {group.map(n=><button key={n} aria-current={n===position?'step':undefined} disabled={n>maxScreen(setup)} onClick={()=>{close();select(n)}}>
          <small>{pad(n)}</small>{list[n-1].title}{setup.done.includes(n)?<CheckCircle2 size={15} className="lime" aria-label="Complete"/>:<ChevronRight size={15}/>}
        </button>)}
      </details>
    })}
    {maxScreen(setup)===report&&<button className="btn primary" onClick={()=>{close();select(report)}}>View test results<ArrowRight/></button>}
  </Modal>
}

function RequestLog({world}){
  const [chosen,set]=useState(0)
  const item=world.journal[chosen]||world.journal[0]
  return <div className="setup-log">
    <div className="eyebrow"><Radio size={16}/>Document requests</div>
    {!item?<p>Test localhost or Beacon to see the requests, worker process and IIS log here.</p>:<>
      {world.journal.map(({at,result:r},i)=><button key={i} aria-pressed={item===world.journal[i]} onClick={()=>set(i)}>
        <span className={r.http==='200 OK'?'lime':'setup-error'}>{r.http.split(' ')[0]}</span>
        <span>GET {r.authority}{r.path}</span><small>{new Date(at).toISOString().slice(11,19)} UTC</small>
      </button>)}
      <div className="setup-record">
        <b>{item.result.site} · {item.result.http}</b>
        <p>{item.result.root}\{item.result.file||item.result.path.slice(1)}</p>
        <p>{item.pool} · w3wp.exe · PID {item.pid}</p>
        <pre>{item.result.log}</pre>
      </div>
    </>}
  </div>
}
function MachineDetails({world,close,position}){
  return <Modal className="setup-details" label="Server details" onClose={close}>
    <div className="eyebrow"><Server size={16}/>Virtual machine</div>
    <h2>WEB01</h2>
    <p>{position<9?'The training server has a 100 GB virtual disk. Boot from the mounted ISO and finish Windows Setup.':'Windows Server 2022 Standard · Desktop Experience'}</p>
    {world.sites.length?<div className="setup-sites">{world.sites.map(site=>{
      const b=site.bindings[0]
      return <div key={site.name}>
        <b>{site.name}</b><code>{b.type} · {b.ip}:{b.port}</code>
        <small>{site.root} · {site.pool}</small>
      </div>
    })}</div>:<p>The IIS role has yet to be installed. No site is listening.</p>}
    <RequestLog world={world}/>
  </Modal>
}
function Results({world,setup,list,select}){
  const missing=list.find(s=>!setup.done.includes(s.id))
  const endpoint='http://127.0.0.1:'+setup.port+'/'
  return <div className="setup-report">
    <div className="setup-recap">
      <div className="setup-wave"><Trophy size={42}/></div>
      <div className="eyebrow"><CircleCheck size={15}/>Local test passed</div>
      <h2>Beacon is online<span className="lime">.</span></h2>
      <code>{endpoint}</code>
      <p>WEB01 served index.html, returned a 404 for missing.html and served the corrected address. This verifies the local site. Public access needs its own test.</p>
      <div className="actions">
        <a className="btn primary" href="#/browser/setup">Open Browser Lab<ArrowRight/></a>
        <a className="btn ghost" href="#/manager/setup">IIS Manager<ArrowUpRight/></a>
      </div>
      <p>These tools share a practice copy of the site in this tab. Try stopping the Beacon pool, reloading the page and starting the pool again.</p>
      {missing?<button className="reference" onClick={()=>select(missing.id)}>Finish skipped screens · {missing.title}<ArrowRight size={15}/></button>:
        <a className="reference" href="#/guide/1">Continue to PowerShell<ArrowRight size={16}/></a>}
    </div>
    <RequestLog world={world}/>
  </div>
}

function ServerBar({position,world,open}){
  const rows=[
    ['System',position<9?'Windows Setup':'Server 2022'],
    ['IIS',position>installed?'Installed':position===installed?'Ready to install':'Pending'],
    ['Sites',String(world.sites.length)],
    ['Requests',String(world.journal.length)]
  ]
  return <button className="setup-telemetry" onClick={open} aria-label="Server details and request log">
    {rows.map(([label,value],i)=><span key={label}>{label}<b className={i===1&&world.sites.length?'lime':''}>{value}</b></span>)}
    <NotebookText size={16}/><ChevronRight size={15}/>
  </button>
}
function Guide({step,setup,hint,toggleHint,error,more,scrollToMonitor}){
  const {setDialog}=useCourse()
  const [tab,pick]=useState(0)
  const phase=phases[step.phase]
  const shot=step.phase===2?(step.index===19?'server':'roles'):step.phase===3?['server','add-site','add-site','bindings','features','features','features'][step.index]:step.phase===4?'version':null
  const prior=step.id>1&&setup.done.includes(step.id-1)
  return <div className="setup-coach">
    <div className="setup-direct">
      <div className="eyebrow"><MousePointerClick size={16}/>Step {pad(step.id)} / {setupCount}</div>
      <h2>{step.title}</h2>
      {step.id===bindingStep?<div className="setup-binding">
        <p>Set up a local HTTP site. Keep the proposed pool and start the site immediately.</p>
        <dl>
          <dt>Site name</dt><dd>Beacon</dd>
          <dt>Physical path</dt><dd>C:\Sites\Beacon</dd>
          <dt>IP address</dt><dd>127.0.0.1</dd>
          <dt>Port</dt><dd>{setup.port||'8088'}</dd>
          <dt>Host name</dt><dd>Leave blank</dd>
        </dl>
        <p>Use any lab port from 1024 to 65535, then choose OK.{setup.port?' Changing the port resets later checks.':''}</p>
      </div>:<p>{step.instruction}</p>}
      <div className="setup-controls">
        <button className="setup-show" aria-pressed={hint} onClick={toggleHint}><Lightbulb size={16}/>{hint?'Hide hint':'Show me'}</button>
        <button className="setup-small" onClick={more}><ListChecks size={16}/>All screens</button>
      </div>
      {hint&&<p className="setup-tip">{step.hint} <button onClick={scrollToMonitor}>Locate <ArrowUpRight size={13}/></button></p>}
      {error&&<div role="alert" className="setup-caution"><CircleAlert size={17}/>{error}</div>}
      {!prior&&step.id>1&&!error&&!setup.done.includes(step.id)&&<small className="setup-checkpoint">Prepared checkpoint · Earlier steps stay open.</small>}
    </div>
    <div className="setup-notes">
      <div className="setup-tabs">
        <button aria-pressed={tab===0} onClick={()=>pick(0)}><Info size={15}/>This screen</button>
        <button aria-pressed={tab===1} onClick={()=>pick(1)}><Terminal size={16}/>On Ubuntu</button>
      </div>
      <p>{tab?step.ubuntu:step.why}</p>
      <div className="setup-sources">
        <a href={phase.link} target="_blank" rel="noreferrer">Microsoft Learn<ArrowUpRight size={14}/></a>
        {shot&&<button onClick={()=>setDialog({gallery:2,initialId:shot})}><Images size={15}/>Reference image</button>}
      </div>
    </div>
  </div>
}

export function Setup(){
  const {data,update,route,mark,dialog}=useCourse()
  const setup=data.setup||startSetup()
  const list=screens(setup.port)
  const position=Math.min(Number(route.split('/')[1])||setup.position,maxScreen(setup))
  const step=list[position-1]
  const active=step?.phase??4
  const Machine=machines[active]
  const world=setupWorld(setup,position)
  const [modal,show]=useState('')
  const [focus,expand]=useState(false)
  const [hint,setHint]=useState(false)
  const [error,mistake]=useState('')
  const [attempt,retry]=useState(0)
  const [last,record]=useState(null)
  const monitor=useRef(null)
  const work=useRef(null)
  const count=setup.done.length
  const select=n=>{
    if(n>maxScreen(setup))return show('locked')
    go('setup/'+n)
  }
  const close=()=>show('')
  const scrollToMonitor=()=>{
    const box=monitor.current
    const target=box?.querySelector('.wc-inputhint,.ev-enter input')||box?.querySelector('[data-setup-target="true"]')
    target?.scrollIntoView({block:'nearest',inline:'nearest'})
    target?.focus({preventScroll:true})
  }
  useEffect(()=>{
    if(!focus||modal||dialog)return
    const exit=e=>{if(e.key==='Escape')expand(false)}
    document.addEventListener('keydown',exit)
    return ()=>document.removeEventListener('keydown',exit)
  },[focus,modal,dialog])
  useLayoutEffect(()=>{
    mistake('');setHint(false);close()
    if(route.startsWith('setup/')&&position!==setup.position)update({setup:{...setup,position}})
    if(position===report){window.scrollTo(0,0);return}
    if(last&&position!==last.id+1)record(null)
    if(last&&work.current?.getBoundingClientRect().top<0)work.current.scrollIntoView({block:'start'})
    monitor.current?.focus({preventScroll:true})
  },[position,route])
  useLayoutEffect(()=>{
    if(hint)scrollToMonitor()
  },[hint])
  useEffect(()=>{
    const warning=work.current?.querySelector('.setup-caution')
    if(error&&warning?.getBoundingClientRect().top<0)warning.scrollIntoView({block:'nearest'})
  },[error])
  function pass(payload){
    const next=advance(setup,step,payload)
    if(next===setup)return mistake('Check the configured address and try this screen again.')
    if(active===1||active===2)mark('guide/0/'+(step.index+1))
    record(step)
    update({setup:next,...(!data.guideDone.length&&!data.done.length&&!data.last?{guided:true}:{})})
    go('setup/'+next.position)
  }
  const previous=()=>select(position-1)
  function reset(){
    close()
    record(null)
    update({setup:startSetup()})
    retry(n=>n+1)
    go('setup/1')
  }
  const feedback=last?.id===position-1?last.success:''
  const tools=[
    ['Server details and logs',Server,()=>show('server')],
    ['Restart setup',RotateCcw,()=>show('reset')],
    [focus?'Exit focus mode':'Focus mode',focus?Minimize2:Maximize2,()=>expand(!focus)]
  ]
  return <div className={'setup-lab'+(focus?' in-focus':'')} style={{'--tone':phases[active].tone}} data-screen={position}>
    <div className="setup-head">
      <div><h1>Setup simulator<span className="lime">.</span></h1><span className="setup-caption">Windows Server 2022 <i/> IIS 10</span></div>
      <div className="setup-tools">
        <button className="setup-total" onClick={()=>show('list')} title="Setup progress" aria-label={'Setup progress · '+count+' of '+setupCount}>
          <span><b>{count}</b> / {setupCount}</span> <Meter value={count} max={setupCount}/>
        </button>
        {tools.map(([name,Icon,action])=><button key={name} title={name} aria-label={name} className="icon" onClick={action}><Icon size={17}/></button>)}
      </div>
    </div>
    <Phases {...{active,setup,select}}/>
    {step?<div className="setup-work" ref={work}>
      <div className="setup-vm">
        <div className="setup-chrome">
          <span className="setup-signal"><i/>WEB01</span><ChevronRight size={13}/><strong>{step.screen}</strong>
          <div>
            <button title="Previous screen" aria-label="Previous screen" onClick={previous} disabled={position===1}><ChevronLeft size={18}/></button>
            <button title="Retry this screen" aria-label="Retry this screen" onClick={()=>{retry(n=>n+1);mistake('');setHint(false)}}><RotateCcw size={14}/></button>
            <button title="Next completed screen" aria-label="Next completed screen" onClick={()=>select(position+1)} disabled={!setup.done.includes(position)}><ChevronRight size={18}/></button>
          </div>
        </div>
        <div className="setup-monitor" ref={monitor} role="group" aria-label={step.screen} tabIndex={-1}>
          <Machine key={position+'-'+attempt} index={step.index} {...{world,hint}} previous={()=>select(step.index===11?position-3:position-1)}
            port={setup.port||'8088'} onSuccess={pass} onMistake={mistake}/>
        </div>
        <ServerBar {...{world,position}} open={()=>show('server')}/>
      </div>
      <Guide key={position} {...{setup,step,error,hint,scrollToMonitor}} toggleHint={()=>setHint(!hint)} more={()=>show('list')}/>
      <div className="setup-feedback" aria-live="polite">
        {feedback?<><CheckCircle2 size={17}/><span>{feedback}</span></>:<><Radio size={17}/><span>Practice inside the simulated screen. Your computer stays unchanged.</span></>}
        <a href="#/sandbox"><Monitor size={15}/>Windows Playground<ArrowUpRight size={14}/></a>
        <a href="#/guide/0"><Waypoints size={15}/>Guided path<ArrowRight size={14}/></a>
      </div>
    </div>:<Results {...{setup,world,list,select}}/>}
    {modal==='list'&&<ScreenList {...{position,setup,list,select,close}}/>}
    {modal==='server'&&<MachineDetails {...{world,position,close}}/>}
    {modal==='reset'&&<Modal className="setup-confirm" label="Restart setup" onClose={close}>
      <h2>Restart setup?</h2><p>Clear these {count} setup screens and the practice binding. Completed course steps, XP and Manager tasks stay saved.</p>
      <div className="actions"><button className="btn ghost" onClick={close}>Cancel</button><button className="btn primary" onClick={reset}>Restart setup<RotateCcw/></button></div>
    </Modal>}
    {modal==='locked'&&<Modal className="setup-confirm" label="Publish first" onClose={close}>
      <h2>Publish Beacon first</h2><p>Edge needs the binding you create in IIS Manager. Open the publishing checkpoint to set the site name, folder and port.</p>
      <button className="btn primary" onClick={()=>{close();select(phases[3].start)}}>Publish site<ArrowRight/></button>
    </Modal>}
  </div>
}
