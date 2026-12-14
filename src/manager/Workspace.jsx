import {useState} from 'react'
import {
  ArrowDown,ArrowUp, ArrowUpDown, AppWindow, Blocks, Check, ChevronDown, ChevronRight, CircleAlert,
  Database, FileCog, FileKey, FileStack, FileText, Folder,Globe2, KeyRound, LayoutGrid, List, ListFilter,
  LockKeyhole, Network, Plus, Plug, RefreshCw, Rows3, ScrollText, Search, Server, Settings2, SquarePen,
  UsersRound, Waypoints, X, Play, Square
} from 'lucide-react'
import {address,server,pools,sites,catalog,certs,files} from './engine'

const icons={
  [server]:[Server,'#4a6988'],[sites]:[Folder,'#bd8214'],[pools]:[Blocks,'#2867ad'],
  'Authentication':[UsersRound,'#a06915'],'Compression':[ArrowUpDown,'#476888'],'Default Document':[FileText,'#33749a'],
  'Directory Browsing':[Folder,'#c98b15'],'Error Pages':[CircleAlert,'#be5913'],'Handler Mappings':[Waypoints,'#0085ab'],
  'HTTP Response Headers':[Rows3,'#337eb4'],'ISAPI Filters':[Plug,'#537080'],'Logging':[ScrollText,'#526c87'],
  'MIME Types':[FileStack,'#047cad'],'Modules':[Blocks,'#8354b8'],'Output Caching':[Database,'#39668d'],
  'Request Filtering':[ListFilter,'#b54135'],'Server Certificates':[FileKey,'#9e6e10'],'SSL Settings':[LockKeyhole,'#268256'],
  'URL Rewrite':[Network,'#1d83b7'],'Worker Processes':[AppWindow,'#52699d'],'Configuration Editor':[FileCog,'#4b688c'],
  'Feature Delegation':[KeyRound,'#a76a18'],'Content View':[Folder,'#b17b1f']
}
export function FeatureIcon({label,size=29}){
  const [Icon,color]=icons[label]||[Globe2,'#1684bd']
  return <Icon aria-hidden="true" color={color} size={size} fill={color+'1a'} strokeWidth={1.65}/>
}
function PanelTitle({children}){return <div className="iis-heading">{children}</div>}
export function Connections({ctx}){
  const {w,node,open,focus}=ctx
  const [closed,toggle]=useState([])
  const item=(key,depth,branch=false,running=true)=>{
    const isClosed=closed.includes(key)
    return <div key={key} style={{paddingLeft:depth*13}} className="iis-node">
      {branch?<button aria-label={(isClosed?'Expand ':'Collapse ')+key} aria-expanded={!isClosed} onClick={()=>toggle(isClosed?closed.filter(x=>x!==key):[...closed,key])}>{isClosed?<ChevronRight/>:<ChevronDown/>}</button>:<i/>}
      <button className={node===pools&&ctx.m.id===4&&depth===2?'':focus(key)} aria-current={node===key?'true':undefined} onClick={()=>open(key)}>
        <FeatureIcon size={17} label={key}/>{key}{!running&&<Square size={10} color="#ae352a" fill="#ae352a"/>}
      </button>
    </div>
  }
  return <div className="iis-tree">
    <PanelTitle>Connections</PanelTitle>
    <div className="iis-tree-body">
      {item(server,0,true)}
      {!closed.includes(server)&&<>
        {item(pools,1)}
        {item(sites,1,true)}
        {!closed.includes(sites)&&w.sites.map(s=>item(s.name,2,false,s.running))}
      </>}
    </div>
  </div>
}
function Grid({ctx}){
  const {site,node,focus,open}=ctx
  const [search,filter]=useState('')
  const [view,mode]=useState('Icons')
  const groups={
    IIS:['Authentication','Compression','Default Document','Directory Browsing','Error Pages','Handler Mappings','HTTP Response Headers','ISAPI Filters','Logging','MIME Types','Modules','Output Caching','Request Filtering',...site?[]:['Server Certificates'],'SSL Settings','URL Rewrite',...site?[]:['Worker Processes']],
    Management:['Configuration Editor',...site?[]:['Feature Delegation']]
  }
  const find=key=>key.toLowerCase().includes(search.toLowerCase())
  return <>
    <div className="iis-filter"><label><Search size={14}/><input type="search" placeholder="Filter features" aria-label="Filter features" value={search} onChange={e=>filter(e.target.value)}/></label>
    {search&&<button onClick={()=>filter('')}>Show All</button>}
    <div>{['Icons','List'].map(v=><button key={v} aria-pressed={view===v} title={v} aria-label={v} onClick={()=>mode(v)}>{v==='List'?<List size={16}/>:<LayoutGrid size={16}/>}</button>)}</div></div>
    {Object.entries(groups).map(([group,features])=>features.some(find)&&<div key={group} className="iis-group">
      <div>{group}<span/></div>
      <div className={'features '+view.toLowerCase()}>{features.filter(find).map(key=><button title={catalog[key]} className={focus(key)} key={key} onClick={()=>open(node,key)}><FeatureIcon label={key} size={view==='Icons'?30:18}/>{key}</button>)}</div>
    </div>)}
    {!Object.values(groups).flat().some(find)&&<p>No features match this filter at {node}.</p>}
  </>
}
function DataTable({headers,rows,ctx,selectable=true,activate}){
  const {row,pick,record,node,page,focus}=ctx
  function select(i){
    pick(i)
    if(node===pools)record({},'pool/'+rows[i][0])
    if(page==='Content View')record({},node+'/file/'+rows[i][0])
  }
  return <div className="iis-table-wrap"><table className="iis-table">
    <thead><tr>{headers.map(k=><th key={k}>{k}</th>)}</tr></thead>
    <tbody>{rows.map((cells,i)=><tr key={i} className={selectable&&i===row?'iis-selected':''} onClick={()=>selectable&&select(i)} onDoubleClick={()=>activate?.(i)}>
      {cells.map((text,n)=><td key={n}>
        {n===0&&selectable?<button className={focus(text)} onKeyDown={e=>{if(e.key==='Enter'&&row===i)activate?.(i)}}>{text}</button>:text}
      </td>)}
    </tr>)}</tbody>
  </table>{!rows.length&&<p>No entries configured.</p>}</div>
}
const loggingFields={'date':'Date','time':'Time','cs-method':'Method','cs-uri-stem':'URI Stem','sc-status':'Protocol Status','sc-substatus':'Protocol Substatus','sc-win32-status':'Win32 Status','time-taken':'Time Taken'}
function Settings({page,draft,edit}){
  const [fields,toggle]=useState(false)
  const check=(k,text)=><label><input type="checkbox" checked={draft[k]} onChange={e=>edit({...draft,[k]:e.target.checked})}/>{text}</label>
  if(page==='Logging')return <div className="iis-options">
    <strong>Log File</strong>
    <label>Format <select value={draft.logFormat} onChange={e=>edit({...draft,logFormat:e.target.value})}><option>W3C</option><option>IIS</option><option>NCSA</option></select></label>
    <button className="win-button" disabled={draft.logFormat!=='W3C'} onClick={()=>toggle(!fields)}>Select Fields…</button>
    {fields&&draft.logFormat==='W3C'&&<fieldset><legend>W3C Logging Fields</legend>
      {Object.entries(loggingFields).map(([id,label])=><label key={id}><input type="checkbox" checked={draft.logFields.includes(id)} onChange={e=>edit({...draft,logFields:e.target.checked?[...draft.logFields,id]:draft.logFields.filter(k=>k!==id)})}/>{label} ({id})</label>)}
      <button className="win-button" onClick={()=>toggle(false)}>OK</button>
    </fieldset>}
    <div>Directory<br/><code>%SystemDrive%\inetpub\logs\LogFiles</code></div>
    <div>Log File Rollover · Daily</div>
  </div>
  return <div className="iis-options">
    {page==='Compression'?<>{check('static','Enable static content compression')}{check('dynamic','Enable dynamic content compression')}</>:check('ssl','Require SSL')}
  </div>
}

const info={
  'Error Pages':[['400','Bad Request'],['401','Unauthorized'],['403','Forbidden'],['404','Not Found'],['500','Internal Server Error'],['503','Service Unavailable']],
  'Handler Mappings':[['PageHandlerFactory-Integrated','*.aspx'],['StaticFile','*']],
  'Modules':[['StaticFileModule','Native'],['RequestFilteringModule','Native'],['DefaultDocumentModule','Native'],['RewriteModule','Native'],['AnonymousAuthenticationModule','Native']],
  'ISAPI Filters':[],'Output Caching':[],'Directory Browsing':[['Directory Browsing','Disabled']],
  'Feature Delegation':[['Default Document','Read / Write'],['MIME Types','Read / Write'],['Directory Browsing','Read Only']]
}
export function Workspace({ctx}){
  const {w,cfg,site,node,page,focus,row,pick,record,open,save,show,browse,override,changeSite,changePool,note}=ctx
  const [draft,edit]=useState(()=>({...cfg}))
  const title=page||(site||node===server?node+' Home':node)
  const actions=[]
  const action=(title,fn,Icon=SquarePen,disabled=false,guide=title)=>actions.push({title,fn,Icon,disabled,guide})
  const group=title=>actions.push({title})
  const popup=(type,props)=>show({type,...props})
  function table(headers,rows,selectable,activate){
    return <DataTable {...{ctx,headers,rows,selectable,activate}}/>
  }
  const features=()=>open(node)
  function siteActions(s){
    if(!s)return
    group('Edit Site')
    action('Bindings…',()=>{record({},s.name+'/bindings');popup('Site Bindings',{site:s})},Network)
    action('Basic Settings…',()=>popup('Basic Settings',{site:s}),Settings2)
    group('Manage Website')
    action('Restart',()=>changeSite(s.name,{running:true},'Website restarted'),RefreshCw,!s.running)
    action('Start',()=>changeSite(s.name,{running:true},'Website started'),Play,s.running)
    action('Stop',()=>changeSite(s.name,{running:false},'Website stopped'),Square,!s.running)
    group('Browse Website')
    for(const b of s.bindings){
      const wanted=ctx.m.id===3?b.host==='docs.beacon.test':ctx.m.id===8?b.host===certs[0]&&b.type==='https':true
      action('Browse '+address(b),()=>browse(s,b),Globe2,!s.running,wanted?'Browse':'')
    }
  }
  function body(){
    if(node===sites){
      group('Sites')
      action('Add Website…',()=>popup('Add Website'),Plus)
      if(override)action('Open Site',()=>open(override.name),Globe2)
      siteActions(override)
      return table(['Name','ID','Status','Binding','Path'],w.sites.map((s,i)=>[s.name,i+1,s.running?'Started':'Stopped',s.bindings.map(address).join(', '),s.root]),true,i=>open(w.sites[i].name))
    }
    if(node===pools){
      const pool=w.pools[row]
      group('Application Pools')
      action('Add Application Pool…',()=>popup('Add Application Pool'),Plus)
      if(pool){
        group('Application Pool Tasks')
        action('Start',()=>changePool(pool.name,{running:true}),Play,pool.running)
        action('Stop',()=>changePool(pool.name,{running:false,pid:null}),Square,!pool.running)
        action('Recycle…',()=>popup('Recycle Application Pool',{pool}),RefreshCw,!pool.running)
        action('Advanced Settings…',()=>popup('Advanced Settings',{pool}),Settings2)
        action('View Applications',()=>popup('View Applications',{pool}),List)
      }
      return table(['Name','Status','.NET CLR Version','Pipeline Mode','Identity','Applications'],w.pools.map(p=>[p.name,p.running?'Started':'Stopped',p.runtime,p.mode,p.identity,w.sites.filter(s=>s.pool===p.name).length]),true,i=>popup('Advanced Settings',{pool:w.pools[i]}))
    }
    if(!page){
      if(site)siteActions(site)
      else{
        group('Manage Server')
        action('View Application Pools',()=>open(pools),Blocks)
        action('View Sites',()=>open(sites),Folder)
        action('View Worker Processes',()=>open(server,'Worker Processes'),AppWindow)
        action('Server Certificates',()=>open(server,'Server Certificates'),FileKey)
      }
      return <Grid ctx={ctx}/>
    }
    const add=(type,props)=>action('Add…',()=>popup(type,props),Plus)
    if(page==='Content View'){
      const rows=files(site)
      group('Content')
      if(!rows.length)action('Add sample files',()=>{changeSite(site.name,{sample:true},'Added sample files to this simulated site');ctx.switchPanel('center')},Plus)
      action('Browse',()=>browse(site,site.bindings[0],'/'+rows[row]),Globe2,!rows[row]||!site.running)
      if(!rows.length)return <p>This simulated folder is empty. Choose Add sample files in Actions to publish a demo website here.</p>
      return table(['Name','Type','Location'],rows.map(f=>[f,f.split('.').pop().toUpperCase()+' File',site.root]),true,i=>{record({},node+'/file/'+rows[i]);browse(site,site.bindings[0],'/'+rows[i])})
    }
    group(page)
    if(page==='Worker Processes')return table(['Application Pool Name','Process ID','State'],w.pools.filter(p=>p.pid).map(p=>[p.name,p.pid,'Running']),false)
    if(page==='Server Certificates')return table(['Name','Issued To','Issued By','Store'],certs.map(c=>[c,c,'Lab CA','Personal']),false)
    if(page==='Authentication'){
      const names=['Anonymous Authentication','Windows Authentication']
      const name=names[row]
      action(cfg[name]?'Disable':'Enable',()=>save({[name]:!cfg[name]}),cfg[name]?X:Check)
      return table(['Name','Status','Scope'],names.map(n=>[n,cfg[n]?'Enabled':'Disabled',node]))
    }
    if(page==='Default Document'){
      const docs=[...cfg.documents]
      function move(to){
        docs.splice(to,0,docs.splice(row,1)[0])
        save({documents:docs});pick(to)
      }
      add('Add Default Document')
      action('Move Up',()=>move(row-1),ArrowUp,row===0)
      action('Move Down',()=>move(row+1),ArrowDown,row>=docs.length-1)
      return table(['Name','Entry Type'],docs.map(d=>[d,site&&!site.settings.documents?'Inherited':'Local']))
    }
    if(page==='MIME Types'||page==='HTTP Response Headers'||page==='Request Filtering'){
      const kind=page==='MIME Types'?'mime':page==='Request Filtering'?'denied':'headers'
      const rows=cfg[kind]
      add(({mime:'Add MIME Type',headers:'Add Custom HTTP Response Header',denied:'Deny File Name Extension'})[kind],{kind})
      if(kind!=='denied')action('Edit…',()=>popup(kind==='mime'?'Edit MIME Type':'Edit Header',{kind,index:row}))
      return table(({mime:['Extension','MIME Type'],headers:['Name','Value'],denied:['File Name Extension','Allowed']})[kind],kind==='denied'?rows.map(ext=>[ext,'No']):rows)
    }
    if(page==='URL Rewrite'){
      action('Add Rule…',()=>popup('Add Inbound Rule'),Plus)
      if(cfg.rules.length)action('Edit…',()=>popup('Edit Inbound Rule',{index:row}))
      return table(['Name','Pattern','Action','Rewrite URL'],cfg.rules.map(r=>[r.name,r.match,'Rewrite',r.target]))
    }
    if(['Logging','Compression','SSL Settings'].includes(page)){
      const keys=page==='Logging'?['logFormat','logFields']:page==='Compression'?['static','dynamic']:['ssl']
      action('Apply',()=>save(Object.fromEntries(keys.map(k=>[k,draft[k]]))),Check,page==='Logging'&&draft.logFormat==='W3C'&&!draft.logFields.length)
      action('Revert',()=>{edit({...cfg});note('Showing last applied settings')},RefreshCw)
      return <Settings {...{page,draft,edit}}/>
    }
    if(page==='Configuration Editor'){
      const fields=Object.entries(cfg).map(([k,v])=>[k,typeof v==='object'?JSON.stringify(v):String(v),site&&Object.hasOwn(site.settings,k)?'Site':'Server'])
      return table(['Setting','Effective value','Source'],fields,false)
    }
    return table(['Name',page==='Handler Mappings'?'Path':'Value'],info[page]||[],false)
  }
  const content=body()
  if(page){group('Navigation');action('Back to Features View',features,LayoutGrid)}
  return <>
    <div className="iis-work">
      <div className="iis-title"><FeatureIcon label={page||node}/>{title}</div>
      {catalog[page]&&<div className="iis-description">{catalog[page]}</div>}
      <div className="iis-scroll">{content}</div>
      {(site||node===server)&&<div className="iis-views">
        <button aria-pressed={page!=='Content View'} onClick={features}><LayoutGrid size={15}/>Features View</button>
        {site&&<button aria-pressed={page==='Content View'} onClick={()=>open(node,'Content View')} className={focus('Content View')}><Folder size={15}/>Content View</button>}
      </div>}
    </div>
    <div className="iis-actions">
      <PanelTitle>Actions</PanelTitle>
      {actions.map(({title,fn,Icon,disabled,guide},i)=>fn?<button key={i} disabled={disabled} onClick={fn} className={disabled?'':focus(guide)}><Icon size={15}/>{title}</button>:<strong key={i}>{title}</strong>)}
    </div>
  </>
}
