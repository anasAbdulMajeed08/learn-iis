import {useState,useRef,useEffect} from 'react'
import {useGuideChecks,typingChecks} from './useGuideChecks.js'
import {Check,Settings,Power,RotateCw,ArrowUpRight,HelpCircle} from 'lucide-react'
import {runCommand} from './commands.js'
import {serviceChange} from './machine.js'
import {cue} from './cue.js'
import {AppIcon} from './Icons'

export function PowerShell({api}){
  const [cwd,dir]=useState('C:\\')
  const [rows,set]=useState([])
  const [input,type]=useState('')
  const [index,select]=useState(0)
  const target=api.guide?.id==='services'?'Get-Service':api.guide?.id==='sites'?'Get-Website':''
  useGuideChecks(api,'powershell',typingChecks(input.trim(),target,'Press Enter to run'))
  const ready=target&&input.trim().toLowerCase()===target.toLowerCase()
  const prompt='PS '+cwd+'> '
  const box=useRef(null),field=useRef(null)
  useEffect(()=>{
    if(!rows.length||document.activeElement===field.current)field.current.focus({preventScroll:true})
    box.current.scrollTop=box.current.scrollHeight
  },[rows])
  function execute(command){
    let result
    try{
      result=runCommand(api,cwd,command)
      if(result.exit)return api.close('powershell')
      if(/^get-service$/i.test(command.trim()))api.signal({type:'services'})
      if(/^get-website$/i.test(command.trim()))api.signal({type:'sites'})
      if(result.patch)api.commit(result.patch)
      if(result.cwd)dir(result.cwd)
      if(result.open)api.launch(...result.open)
    }catch(e){result={text:e.message,error:true}}
    const text=result.text||''
    const next=result.clear?[]:[...rows.slice(-59),{prompt,command,error:result.error,
      text:text.length>4096?text.slice(0,4096)+'\n… Output truncated. Open the file in Notepad for the full text.':text}]
    set(next);select(next.length);type('')
  }
  return <div className="desk-ps" ref={box} onClick={()=>{if(!getSelection()?.toString())field.current.focus()}}>
    <strong>Windows PowerShell</strong>
    <div>WEB01 · Simulated commands only. <button onClick={()=>execute('help')}><HelpCircle size={13}/> Show commands</button></div>
    {rows.map((r,i)=><div key={i}><span>{r.prompt}</span>{r.command}
      {r.text&&<div style={{color:r.error?'#ffa599':undefined}}>{r.text}</div>}</div>)}
    <form onSubmit={e=>{e.preventDefault();execute(input)}}>
      <span>{prompt}</span>
      <input {...cue(target,ready?'Press Enter to run '+target:'Type '+target,
        target==='Get-Service'?'Look for W3SVC and WAS in the list. They handle publishing and worker processes.':
          'This lists each IIS website with its state, folder and bindings.')}
        aria-label="PowerShell command" ref={field} value={input} onChange={e=>type(e.target.value)} maxLength={2048}
        spellCheck={false} autoCapitalize="off" autoComplete="off" onKeyDown={e=>{
          if(['ArrowUp','ArrowDown'].includes(e.key)){
            e.preventDefault()
            const i=Math.max(0,Math.min(rows.length,index+(e.key==='ArrowDown'?1:-1)))
            select(i);type(rows[i]?.command||'')
          }
        }}/>
    </form>
  </div>
}
export function Server({api}){
  const {installed,running,world,entries,launch}=api
  const [confirm,ask]=useState(false)
  function change(){
    if(installed&&!confirm)return ask(true)
    api.commit(serviceChange(api,'role',installed?'stop':'start'))
    ask(false)
    api.notify(installed?'Web Server role removed. Site settings retained.':'IIS installed on WEB01.')
  }
  return <div className="desk-server">
    <div className="desk-server-head"><AppIcon id="server" size={34}/>Server Manager <span>›</span> WEB01</div>
    <div className="desk-server-body">
      <strong>Local server</strong>
      <div className="desk-stats">{[['Sites',world.sites.length],['Application pools',world.pools.length],['Files',entries.filter(e=>e.text!==undefined).length],['Requests kept',world.visits.length]].map(([label,value])=><div key={label}>{label}<b>{value}</b></div>)}</div>
      <strong>Roles and features</strong>
      <div className="desk-role">
        <AppIcon id="iis" size={40}/>
        <div><b>Web Server (IIS)</b><div>{installed?'Installed · '+(running?'Running':'Service stopped'):'Available to install'}</div></div>
        <button {...cue(api.guide&&!installed,'Install the IIS role','This adds the web server tools to WEB01 and starts the publishing service.')}
          data-next={!installed&&api.guide?.id==='localhost'} onClick={change} className={installed?'':'blue'}>{installed?confirm?'Confirm removal':'Remove role':'Install role'}</button>
        {installed&&confirm&&<button {...cue(api.guide,'Keep IIS installed','Cancel removal to continue hosting on this server.')} onClick={()=>ask(false)}>Cancel</button>}
      </div>
      <p>{installed&&confirm?'Removal stops every website and closes IIS Manager. Reinstalling restores this lab’s files and configuration.':'The simulated role includes static content, default documents, logging and IIS Manager. Use Services to control web publishing.'}</p>
      <div className="desk-links">
        {installed&&<button onClick={()=>launch('iis')}>IIS Manager<ArrowUpRight/></button>}
        <button {...cue(api.guide&&installed&&!running,'Open Services','Find the service that publishes your sites.')} onClick={()=>launch('services')}>Services<ArrowUpRight/></button>
        <button {...cue(api.guide?.id==='localhost'&&installed&&running,'Test localhost','Open the default site in Edge. Look for 200 OK in the status bar.')}
          data-next={api.guide?.id==='localhost'&&installed&&running} onClick={()=>launch('edge','http://localhost/')}>Test localhost<ArrowUpRight/></button>
      </div>
    </div>
  </div>
}
export function Services({api}){
  return <div className="desk-server">
    <div className="desk-server-head"><Settings/>Services (Local)</div>
    <div className="desk-server-body">
      {!api.installed?<><p>Install the web role to manage its services on WEB01.</p><button onClick={()=>api.launch('server')}>Open Server Manager</button></>:
        [['W3SVC','World Wide Web Publishing Service',api.running,'Publishes configured sites over HTTP and HTTPS. Starting it also starts WAS.'],
        ['WAS','Windows Process Activation Service',api.was,'Manages worker processes. Stopping or restarting WAS also stops W3SVC in this lab. Start W3SVC again to serve requests.']].map(([id,display,on,detail])=>
        <div className="desk-svc" key={id}>
          <strong>{display}</strong>
          <p>{id} · {on?'Running':'Stopped'}</p>
          <p>{detail}</p>
          <div className="desk-links">{(on?['stop','restart']:['start']).map(action=><button key={action}
            {...cue(api.guide&&id==='W3SVC'&&!on,'Start W3SVC','Start the publishing service to let IIS receive requests again.')} onClick={()=>{
            api.commit(serviceChange(api,id,action))
            api.notify(id+' '+({start:'started',stop:'stopped',restart:'restarted'})[action])
          }}>{action==='restart'?<RotateCw/>:on?<Power/>:<Check/>}{action[0].toUpperCase()+action.slice(1)}</button>)}</div>
        </div>)}
    </div>
  </div>
}
