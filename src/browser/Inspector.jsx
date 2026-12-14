import {useState} from 'react'
import {ScanLine,Server,Network,Layers3,Cpu,FileCode2,FolderOpen,ArrowUpRight,ChevronRight,Clock3,CheckCircle2,CircleAlert,RotateCw,Unplug,GitCompareArrows} from 'lucide-react'
import {config,pools,sites,files} from '../manager/engine'

function target(run){
  const {site,result:r}=run
  if(!site)return [sites,sites,'']
  const open=(label,page=label)=>[label,site.name,page]
  if(!site.running)return open('site controls','')
  if(r.status.startsWith('503'))return [pools,pools,'']
  if(!r.http||r.status.startsWith('403.4'))return open('site bindings','')
  if(r.status.startsWith('401')||r.authenticated)return open('Authentication')
  if(r.status.startsWith('404.7'))return open('Request Filtering')
  if(r.status.startsWith('404.3'))return open('MIME Types')
  if(r.rewrite||r.path.startsWith('/books/'))return open('URL Rewrite')
  if(r.headers.includes('Content-Encoding: gzip'))return open('Compression')
  if(r.path==='/'&&files(site).length)return open('Default Document')
  return open('Content View')
}
function Route({run,settings,manage}){
  const {site,pool,binding,result:r}=run
  const [label,node,page]=target(run)
  const row=(Icon,key,value,fn)=> <button disabled={!fn} onClick={fn}><Icon size={15}/><span>{key}</span><b title={String(value)}>{value}</b>{fn&&<ChevronRight size={13}/>}</button>
  return <div className="inspect-route">
    <div>
      {row(Server,'Site',site?.name||'No match',()=>manage(site?.name||sites))}
      {row(Network,'Binding',binding?binding.ip+':'+binding.port+(binding.host?' · '+binding.host:''):'—',site&&(()=>manage(site.name)))}
      {row(Layers3,'App pool',pool?.name||'—',site&&(()=>manage(pools)))}
      {row(Cpu,'Worker',run.steps.some(s=>s.id==='worker')?'w3wp.exe · '+pool.pid:'No worker used',()=>manage('WEB01','Worker Processes'))}
      {row(FolderOpen,'Root',site?.root||'—',site&&(()=>manage(site.name,'Content View')))}
      {row(FileCode2,r.rewrite?'Rewrite':'File',r.rewrite||r.file||'—',site&&(()=>manage(site.name,r.rewrite?'URL Rewrite':'Content View')))}
    </div>
    <div className={'inspect-tip'+(r.http==='200 OK'?'':' issue')}>
      <p>{r.hint}</p>
      {r.status==='401 Unauthorized'?<button onClick={settings}>Open client settings <ArrowUpRight size={15}/></button>:
      <button onClick={()=>manage(node,page)}>Open {label} <ArrowUpRight size={15}/></button>}
    </div>
  </div>
}
function Headers({result:r}){
  if(!r.http)return <div className="inspect-empty"><Unplug/>No HTTP exchange<p>{r.message}</p></div>
  return <div className="inspect-headers">
    <h3>Request</h3><pre>{['GET '+r.path+' HTTP/1.1',...r.requestHeaders].join('\n')}</pre>
    <h3>Response</h3><pre>{['HTTP/1.1 '+r.http,...r.headers].join('\n')}</pre>
    {r.rewrite&&<p>Internal path · {r.rewrite}</p>}
    {r.status!==r.http&&<p>IIS diagnosis · {r.status}</p>}
    <p>Selected simulated headers. The local preview sends its own limited set of headers.</p>
  </div>
}
const stamp=at=>new Date(at).toTimeString().slice(0,8)
function compareFields({result:r,pool,pid}){
  return {
    'Status':r.status,'Address':r.url,'Site':r.site,'Application pool':pool,'Worker PID':pid,
    'Content folder':r.root,'File':r.file,'Internal URL':r.rewrite,
    'Request headers':r.requestHeaders?.join('\n'),'Response headers':r.headers.join('\n'),
    'W3C fields':r.log?.split('\n')[0].replace('#Fields: ',''),
    'Simulated time':r.duration+' ms'
  }
}
function Compare({journal}){
  const [latest,...earlier]=journal
  const [selection,set]=useState('')
  if(!earlier.length)return <div className="inspect-empty"><GitCompareArrows/>Make a second request<p>Change a setting in Manager and reload this URL to see what changed. You can also follow a link on the page.</p></div>
  const previous=earlier.find(row=>row.at===Number(selection))||earlier.find(row=>row.result.url===latest.result.url)||earlier[0]
  const before=compareFields(previous)
  const after=compareFields(latest)
  const changed=Object.keys(after).filter(k=>before[k]!==after[k])
  return <div className="inspect-compare">
    <label>Compare the current request with
      <select value={previous.at} onChange={e=>set(e.target.value)}>
        {earlier.map(({at,result:r},i)=><option key={i} value={at}>{stamp(at)} · {r.http?.slice(0,3)||r.status} · {r.url||'Invalid address'}</option>)}
      </select>
    </label>
    {!changed.length?<p>The route, response and timing match. Try changing a setting in Manager and reload.</p>:
      <><div><b>Earlier</b><b>Current</b></div>
        {changed.map(key=><div key={key}>
          <strong>{key}</strong>
          <span>{before[key]||'—'}</span><span>{after[key]||'—'}</span>
        </div>)}
      </>}
  </div>
}
function Journal({run,w,logMode,navigate}){
  const journal=w.journal||[]
  const logged=journal.filter(item=>item.result.log)
  if(logMode)return <div className="inspect-headers">
    {!run.result.log&&<p>{run.site&&config(w,run.site).logFormat!=='W3C'?'Select W3C in Logging to capture these fields.':'No W3C entry for this request. The request stopped before site logging.'}</p>}
    <h3>W3C · UTC</h3>
    {logged.map(({at,result:r},i)=><div key={i} className="inspect-log">
      <span>{r.site} · {r.status}</span>
      <pre>{r.log}</pre>
    </div>)}
    <p>The #Fields line names each column in the row below. Enable Protocol Substatus in Logging for the detailed IIS error code.</p>
  </div>
  return <div className="inspect-history">
    <p>Retry any of the last {journal.length} visits with the current settings.</p>
    {journal.map(({at,origin,result:r},i)=>
      <button key={i} onClick={()=>navigate(r.url)} disabled={!r.url}>
        {r.http==='200 OK'?<CheckCircle2 className="lime"/>:<CircleAlert className="lab-problem"/>}
        <span><b>{r.url||'Invalid address'}</b><small>{stamp(at)} · {origin} · {r.status}</small></span>
        <RotateCw size={14}/>
      </button>)}
  </div>
}
export function Inspector({run,w,navigate,settings,manage,challenge}){
  const [tab,choose]=useState('Route')
  return <section className="lab-box inspector">
    <div className="inspect-title"><ScanLine size={18}/><h2>Inspector</h2><small title="Illustrative total request time"><Clock3 size={14}/>{run.result.duration} ms</small></div>
    <div className="inspect-tabs">{['Route','Headers','Logs','History','Compare'].map(t=>
      <button key={t} data-inspect-target={challenge.focus(t)} aria-pressed={t===tab} onClick={()=>{choose(t);challenge.select(t)}}>{t}</button>)}</div>
    <div className="inspect-body" key={tab} tabIndex={0}>
      {tab==='Route'?<Route {...{run,settings,manage}}/>:tab==='Headers'?<Headers result={run.result}/>:tab==='Compare'?<Compare journal={w.journal||[]}/>:<Journal {...{w,run,navigate}} logMode={tab==='Logs'}/>}
    </div>
  </section>
}
