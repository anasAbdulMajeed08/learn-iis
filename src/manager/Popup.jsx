import {useState} from 'react'
import {ArrowRight,Globe2,Monitor} from 'lucide-react'
import {Modal} from '../ui'
import screenshots from '../course/screenshots'
import {address,blankBinding,certs,loopback,newSite,newPool,validRoot,validateBinding,destination,pattern,beacon,server,sites,pools} from './engine'

const examples={
  'Add Website':'add-site','Basic Settings':'init','Site Bindings':'bindings',
  'Advanced Settings':'idle-timeout','Add Default Document':'add-default',
  'Add MIME Type':'mime-types','Edit MIME Type':'mime-types',
  'Add Inbound Rule':'rule','Edit Inbound Rule':'rule','Deny File Name Extension':'filtering'
}

function Text({label,value,set,placeholder,required=true}){
  return <label>{label}<input type="text" maxLength={120} spellCheck="false" {...{placeholder,value,required}} onChange={e=>set(e.target.value)}/></label>
}
function Select({label,value,set,list}){
  return <label>{label}<select value={value} onChange={e=>set(e.target.value)}>{list.map(item=><option key={item} value={item}>{item||'Not selected'}</option>)}</select></label>
}
function BindingFields({binding:b,change}){
  const put=(k,v)=>change({...b,[k]:v})
  return <>
    <div className="iis-fields">
      <Select label="Type" list={['http','https']} value={b.type} set={v=>change({...b,type:v,port:v==='https'?'443':'80',cert:'',sni:false})}/>
      <label>IP address<select value={b.ip} onChange={e=>put('ip',e.target.value)}><option value="*">All Unassigned</option><option>{loopback}</option></select></label>
      <Text label="Port" value={b.port} set={v=>put('port',v)}/>
    </div>
    <Text label="Host name" required={false} value={b.host} set={v=>put('host',v.trim().toLowerCase())}/>
    {b.type==='https'&&<>
      <label className="iis-check"><input type="checkbox" checked={b.sni} onChange={e=>put('sni',e.target.checked)}/>Require Server Name Indication</label>
      <Select label="SSL certificate" list={['',...certs]} value={b.cert} set={v=>put('cert',v)}/>
    </>}
  </>
}
export function Popup({spec,ctx,guide,guided}){
  const {type,site:s,pool,b,index,kind,result}=spec
  const {w,cfg,record,changeSite,changePool,show,browse,open,save,reset,note}=ctx
  const [row,choose]=useState(0)
  const [name,rename]=useState(pool?.name||'')
  const [path,setPath]=useState(spec.path||s?.root||'')
  const [poolName,assign]=useState(s?.pool||'')
  const [bind,setBind]=useState(b||{...blankBinding,ip:'*',port:'80'})
  const [active,start]=useState(true)
  const [settings,set]=useState(pool||newPool(''))
  const [pair,fill]=useState((kind&&cfg[kind]?.[index])||['',''])
  const [rule,edit]=useState(cfg.rules[index]||{name:'',match:'^/books/([0-9]+)$',target:'detail.aspx?id={R:0}'})
  const [error,fail]=useState('')
  const close=()=>show(null)
  const apply=(patch)=>set({...settings,...patch})
  const addSite=type==='Add Website'
  const isPool=type==='Add Application Pool'
  const mode=type==='Browse'||type==='Site Bindings'||type==='View Applications'
  const isBinding=type==='Add Site Binding'||type==='Edit Site Binding'
  const exampleId=isBinding?(bind.type==='https'||ctx.m.id===8?'ssl-bind':'add-binding'):examples[type]
  const example=screenshots.find(s=>s.id===exampleId)
  const validName=n=>n.length<=64&&!/[\\/:*?"<>|]/.test(n)&&n.trim()
  function submit(e){
    e.preventDefault()
    const title=addSite&&name.trim().toLowerCase()==='beacon'?beacon:name.trim()
    if(type==='Browse'){
      if(!path.startsWith('/'))return fail('Start the request path with /.')
      fail('');browse(s,b,path)
      return
    }
    if(type==='Reset practice')return reset()
    if(type==='Recycle Application Pool'){
      changePool(pool.name,{pid:w.pid+4},true)
    }else if(isPool||type==='Advanced Settings'){
      if(isPool&&(!validName(title)||w.pools.some(p=>p.name.toLowerCase()===title.toLowerCase())))return fail('Enter a unique pool name without special characters.')
      if(!Number.isInteger(+settings.idle)||+settings.idle<0||+settings.idle>43200||settings.idle==='')return fail('Idle time-out must be a whole number from 0 to 43200 minutes.')
      const value={...settings,name:title,idle:+settings.idle}
      if(isPool){record({pools:[...w.pools,value]});note('Created '+title)}
      else changePool(title,value)
    }else if(addSite||type==='Basic Settings'){
      if(!validRoot(path.trim()))return fail('Provide an absolute Windows directory such as C:\\Sites\\Beacon.')
      if(!addSite)changeSite(s.name,{pool:poolName,root:path.trim(),sample:s.root.toLowerCase()===path.trim().toLowerCase()&&s.sample})
      else{
        if(!validName(title)||[server,sites,pools,...w.sites.map(i=>i.name)].some(n=>n.toLowerCase()===title.toLowerCase()))return fail('Use a unique site name without special characters.')
        const issue=validateBinding(w,bind)
        if(issue)return fail(issue)
        const key=poolName||title
        const existing=w.pools.find(p=>p.name.toLowerCase()===key.toLowerCase())
        const site={...newSite(title,path.trim(),bind,existing?.name||key),running:active}
        record({sites:[...w.sites,site],pools:existing?w.pools:[...w.pools,newPool(key)]})
        open(title)
        note('Added '+title)
      }
    }else if(isBinding){
      const issue=validateBinding(w,bind,b)
      if(issue)return fail(issue)
      const bindings=b?s.bindings.map(old=>old===b?bind:old):[...s.bindings,bind]
      changeSite(s.name,{bindings})
      show({type:'Site Bindings',site:{...s,bindings}})
      return
    }else if(type==='Add Default Document'){
      if(!title||/[\\/:*?"<>|]/.test(title)||cfg.documents.some(d=>d.toLowerCase()===title.toLowerCase()))return fail('Enter a unique file name without a path.')
      save({documents:[title,...cfg.documents]})
    }else if(kind){
      let [k,v]=pair.map(x=>x.trim())
      if(kind!=='headers'){
        k=k.toLowerCase()
        if(!/^\.[a-z\d]+$/.test(k))return fail('Use a file extension beginning with a period.')
      }
      if(kind==='mime'&&!/^[\w+.-]+\/[\w+.-]+$/.test(v))return fail('Enter a media type like model/gltf-binary.')
      if(!k||kind!=='denied'&&!v)return fail('Please complete both fields.')
      const entries=cfg[kind].slice()
      if(entries.some((item,i)=>i!==index&&(kind==='denied'?item:item[0]).toLowerCase()===k.toLowerCase()))return fail('There is already an entry for this value.')
      entries[index??entries.length]=kind==='denied'?k:[k,v]
      save({[kind]:entries})
    }else if(type.endsWith('Inbound Rule')){
      if(!rule.name.trim()||cfg.rules.some((r,i)=>i!==index&&r.name===rule.name))return fail('Enter a unique rule name.')
      const rules=cfg.rules.slice()
      rules[index??rules.length]=rule
      save({rules})
    }
    close()
  }
  const dialogClose=()=>isBinding?show({type:'Site Bindings',site:s}):close()
  return <Modal label={type} onClose={dialogClose} className="win-popup">
    <div className="win-title"><Monitor size={16}/>{type}</div>
    {guided&&guide&&<div className="win-reminder">{guide}</div>}
    {example&&<details className="win-example">
      <summary>Compare with a real IIS screenshot</summary>
      <img src={example.file} alt={example.title}/>
      <p>{example.caption}</p>
      <a href={example.source} target="_blank" rel="noopener noreferrer">View on Microsoft Learn ↗</a>
    </details>}
    <form onSubmit={submit}>
      {type==='Reset practice'&&<p>Restore this training server to its starting configuration? Completed task credit and course progress stay saved.</p>}
      {type==='Recycle Application Pool'&&<p>Recycle {pool.name}? Its current worker {pool.pid||'is idle'}. The lab will simulate an active replacement worker.</p>}
      {type==='View Applications'&&<p>{w.sites.filter(item=>item.pool===pool.name).map(item=>item.name+'/').join(', ')||'No applications assigned to this pool.'}</p>}
      {(isPool||type==='Advanced Settings')&&<>
        {isPool?<Text label="Name" value={name} set={rename}/>:<strong>{name}</strong>}
        <Select label=".NET CLR version" value={settings.runtime} list={['v4.0','v2.0','No Managed Code']} set={runtime=>apply({runtime})}/>
        <Select label="Managed pipeline mode" value={settings.mode} list={['Integrated','Classic']} set={mode=>apply({mode})}/>
        <fieldset><legend>Process Model</legend>
          <div>Identity · {settings.identity}</div>
          <Text label="Idle Time-out (minutes)" value={String(settings.idle)} set={idle=>apply({idle})}/>
        </fieldset>
      </>}
      {(addSite||type==='Basic Settings')&&<>
        {addSite?<Text label="Site name" set={rename} value={name}/>:<strong>{s.name}</strong>}
        <label>Application pool<select value={poolName} onChange={e=>assign(e.target.value)}>
          {addSite&&<option value="">Automatic · {name||'same as site name'}</option>}
          {w.pools.map(p=><option key={p.name}>{p.name}</option>)}
        </select></label>
        <fieldset><legend>Content Directory</legend>
          <Text label="Physical path" set={setPath} value={path} placeholder="C:\Sites\Beacon"/>
          <small>Lab folders · C:\Sites\Beacon and C:\Sites\Beacon-v2</small>
        </fieldset>
        {addSite&&<>
          <fieldset><legend>Binding</legend><BindingFields binding={bind} change={setBind}/></fieldset>
          <label className="iis-check"><input type="checkbox" checked={active} onChange={e=>start(e.target.checked)}/>Start Website immediately</label>
        </>}
      </>}
      {type==='Site Bindings'&&<>
        <strong>{s.name}</strong>
        <div className="iis-table-wrap"><table className="iis-table"><thead><tr><th>Type</th><th>Host Name</th><th>Port</th><th>IP Address</th></tr></thead>
          <tbody>{s.bindings.map((item,i)=><tr key={i} className={row===i?'iis-selected':''} onClick={()=>choose(i)}><td><button type="button">{item.type}</button></td><td>{item.host}</td><td>{item.port}</td><td>{item.ip}</td></tr>)}</tbody>
        </table></div>
        <div className="iis-fields"><button type="button" className="win-button" onClick={()=>show({type:'Add Site Binding',site:s})}>Add…</button>
        <button type="button" className="win-button" onClick={()=>show({type:'Edit Site Binding',site:s,b:s.bindings[row]})}>Edit…</button></div>
      </>}
      {isBinding&&<BindingFields binding={bind} change={setBind}/>}
      {kind&&<>
        <Text label={kind==='headers'?'Name':'File name extension'} value={pair[0]} set={k=>fill([k,pair[1]])}/>
        {kind!=='denied'&&<Text label={kind==='headers'?'Value':'MIME type'} value={pair[1]} set={v=>fill([pair[0],v])}/>}
      </>}
      {type==='Add Default Document'&&<Text label="Name" value={name} set={rename}/>}
      {type.endsWith('Inbound Rule')&&<>
        <Text label="Name" value={rule.name} set={name=>edit({...rule,name})}/>
        <fieldset><legend>Match URL · regular expressions</legend>
          <Select label="Pattern" list={['^/books/([0-9]+)$',pattern,'^books/([a-z]+)$']} value={rule.match} set={match=>edit({...rule,match})}/>
          <small>Input books/42 · {rule.match===pattern?'Match, first capture is 42':'No match'}</small>
        </fieldset>
        <fieldset><legend>Action · Rewrite</legend>
          <Select label="Rewrite URL" value={rule.target} list={['detail.aspx?id={R:0}',destination]} set={target=>edit({...rule,target})}/>
        </fieldset>
      </>}
      {type==='Browse'&&<>
        <div className="test-browser"><Globe2 size={15}/><span>{address(b)}</span><input aria-label="Request path" type="text" maxLength={100} value={path} onChange={e=>setPath(e.target.value)}/><button className="win-button" type="submit">Send <ArrowRight size={14}/></button></div>
        <div aria-live="polite" className="preview-response">
          <strong className={result.status==='200 OK'?'response-ok':''}>{result.status}</strong>
          <h3>{result.message}</h3>
          {result.file&&<p>{result.root}\{result.file}</p>}
          {result.rewrite&&<p>Internal URL · {result.rewrite}</p>}
          {result.http&&<pre>{['GET '+result.path+' HTTP/1.1','Host: '+address(b).split('://')[1],'Accept-Encoding: gzip','','HTTP/1.1 '+result.http,...result.headers].join('\n')}</pre>}
          {result.log&&<><small>Simulated W3C log</small><pre>{result.log}</pre></>}
        </div>
        <small>This preview runs locally. No request is sent to the displayed address.</small>
        <button type="button" className="win-button trace-open" onClick={()=>ctx.launchBrowser(address(b)+path)}><Globe2 size={15}/>Open in browser lab <ArrowRight size={15}/></button>
      </>}
      {error&&<div role="alert">{error}</div>}
      <div className="win-actions">
        {!mode&&<button className="win-button accept" type="submit">{type==='Reset practice'?'Reset':type==='Recycle Application Pool'?'Recycle':'OK'}</button>}
        <button type="button" className="win-button" onClick={dialogClose}>{mode?'Close':'Cancel'}</button>
      </div>
    </form>
  </Modal>
}
