import {useEffect, useRef, useState} from 'react'
import {useGuideChecks,bindingChecks} from './useGuideChecks.js'
import {cue} from './cue.js'
import {ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ChevronRight, FolderOpen, Globe2, LayoutGrid,
  Network, Play, Plus, RefreshCw, Search, Settings2, Square, SquarePen, Trash2, X} from 'lucide-react'
import {certificateChoice,certificates} from './hosting.js'
import {address, blankBinding, catalog, config, loopback, newPool, newSite, pools, replaceByName,
  server, sites, validateBinding} from '../manager/engine.js'
import {FeatureIcon} from '../manager/Workspace.jsx'
import {basename, findEntry, isFolder, listDir} from './disk.js'
import './iis.css'

const features = {
  'Authentication': ['Anonymous Authentication', 'Windows Authentication'],
  'Compression': ['static'],
  'Default Document': ['documents'],
  'HTTP Response Headers': ['headers'],
  'Logging': ['logFormat', 'logFields'],
  'MIME Types': ['mime'],
  'Request Filtering': ['denied'],
  'SSL Settings': ['ssl']
}
const collections = {
  documents: ['File name'],
  headers: ['Name', 'Value'],
  mime: ['Extension', 'MIME type'],
  denied: ['Denied extension']
}
const compare = (a,b) => a.toLowerCase() === b.toLowerCase()
const status = item => item.running ? 'Started' : 'Stopped'
const countLabel = (items, noun) => items.length+' '+noun+(items.length===1?'':'s')
const emptyBinding = {...blankBinding, ip:'*', port:'80'}
const selected = (list, name) => list.find(item => item.name === name)
const nameError = name => !name || /[\\/:*?"<>|\x00-\x1f]/.test(name) || /\.$/.test(name)
  ? 'Enter a name without reserved characters or a trailing dot.' : ''
const hostError = host => !host || host.length > 253 ||
  host.split('.').some(part => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)) ||
  (/^\d+$/.test(host.split('.').at(-1)) && host !== loopback)
  ? 'Use a local host name such as portal.test, localhost or 127.0.0.1.' : ''
const actionIcons = {Start: Play, Stop: Square, 'Recycle…':RefreshCw, 'Remove…':Trash2, 'Bindings…':Network,
  'Basic Settings…': Settings2, 'Explore':FolderOpen}
function Action({children, icon:Icon=actionIcons[children] || Plus, ...props}){
  return <button type="button" {...props}><Icon size={15}/>{children}</button>
}
function Table({labels, children}){
  return <div className="im-table"><table><thead><tr>{labels.map(key=><th key={key}>{key}</th>)}</tr></thead>
    <tbody>{children}</tbody></table></div>
}
function CheckBox({label, checked, onChange, ...props}){
  return <label className="im-check" data-option={label}><input type="checkbox" checked={checked}
    onChange={e=>onChange(e.target.checked)} {...props}/>{label}</label>
}
function BindingFields({binding:b, update, world, focus, guide}){
  const names = certificates(world)
  const host = b.host.trim().toLowerCase()
  const choice=certificateChoice(world,host)
  const tls=guide?.action==='tls'
  const expectedHost=tls&&focus&&focus!=='cancel'?guide.host:null
  return <fieldset><legend>Binding</legend>
    <div className="im-endpoint">
      <label>Type<select data-next={focus==='type'} value={b.type}
        {...cue(focus==='type',tls?'Choose https':'Choose http',tls?
          'HTTPS adds a TLS connection. This reveals the certificate settings below.':
          'HTTP keeps the original address available for the access test.')} onChange={e=>{
        const type=e.target.value
        update({type, port:['80','443'].includes(b.port) ? type==='https'?'443':'80' : b.port,
          sni:type==='https' && !!host, cert:''})
      }}><option>http</option><option>https</option></select></label>
      <label>IP address<select value={b.ip} onChange={e=>update({ip:e.target.value})}>
        <option value="*">All Unassigned</option><option>{loopback}</option></select></label>
      <label>Port<input data-next={focus==='port'} value={b.port} required inputMode="numeric" maxLength={5}
        {...cue(focus==='port','Set port '+(tls?'443':guide?.port),tls?
          'Browsers use port 443 for HTTPS by default.':'This port keeps your site separate from localhost on port 80.')}
        onChange={e=>update({port:e.target.value})}/></label>
    </div>
    <label>Host name<input data-next={focus==='host'} maxLength={253} placeholder="optional, e.g. portal.test" value={b.host}
      {...cue(focus==='host','Enter '+guide?.host,tls?'The host name determines which certificate you can use.':'Use the name alone. The simulator creates its local DNS record.')}
      onChange={e=>update({host:e.target.value,cert:b.cert===':new'?'':b.cert})}/></label>
    {b.type==='https' && <>
      <CheckBox label="Require Server Name Indication" data-next={focus==='sni'} checked={b.sni}
        {...cue(focus==='sni','Enable SNI','Check this box so IIS can select a certificate using the host name sent by the browser.')}
        onChange={sni=>update({sni})}/>
      <label>SSL certificate<select data-next={focus==='cert'} value={b.cert}
        {...cue(focus==='cert','Choose “'+choice?.label+'”',choice?.value===':new'?
          'Saving this binding creates a matching certificate trusted inside the lab.':
          'A matching certificate already exists. Reuse it for this HTTPS address.')}
        onChange={e=>update({cert:e.target.value})}>
        <option value="">Select a certificate</option>
        {choice?.value===':new'&&<option value={choice.value}>{choice.label}</option>}
        {names.map(name=><option key={name}>{name}</option>)}
      </select></label>
      <p className="im-cert-hint" role="status">{expectedHost&&host!==expectedHost?'Enter '+expectedHost+' as the host name to see its certificate option.':
        !choice?'Enter a host name to see its certificate options.':
        choice.value===':new'?(b.cert===':new'?'Click OK to issue the lab certificate for '+host+'.':'Choose “'+choice.label+'” to create a matching certificate.'):
        b.cert===host?'Using the existing certificate for '+host+'.':'A certificate already exists for '+host+'. Select “'+host+'” above.'}</p>
    </>}
    <p>Named bindings get a local DNS record in this simulation. Use a different port or host name for each site.</p>
  </fieldset>
}

function Dialog({dialog, ctx, close}){
  const {api, site, pool, cfg, go, save, updateSettings, updatePool} = ctx
  const {world:w, entries} = api
  const {kind, title, binding, collection:key, index} = dialog
  const adding = kind.startsWith('add')
  const [error, fail] = useState('')
  const [folders, showFolders] = useState(false)
  const [name, setName] = useState(adding?'':kind==='pool'?pool.name:site?.name||'')
  const [path, setPath] = useState(adding?'':site?.root||'')
  const [poolName, setPool] = useState(adding?'':site?.pool||'')
  const [mode, setMode] = useState(adding?'Integrated':pool?.mode)
  const [start, setStart] = useState(true)
  const [b, setBinding] = useState(binding || emptyBinding)
  const [values, setValues] = useState(()=>key && index!=null ? [cfg[key][index]].flat() : [])
  const displayName = name.trim()
  const checks=bindingChecks(api,dialog,site,{name:displayName,path,poolName,start,binding:b})
  useGuideChecks(api,'iis',checks)
  const existingPool = w.pools.find(item=>compare(item.name, displayName))
  const g=api.guide
  const shared=g?.action==='settings'&&site!==g.site
  const expectedRoot=shared?site?.root:g?.root
  const poolOption=existingPool?'Use '+existingPool.name:'Create a pool with the site name'
  const focus=checks?.focus
  const confirm = kind.startsWith('remove')
  const siteDialog=kind==='addSite'||kind==='site'
  const poolDialog=kind==='addPool'||kind==='pool'
  const form=useRef(null)
  useEffect(()=>{
    const node=form.current
    if(!node.contains(document.activeElement)){
      const first=node.querySelector('input, select')||node.querySelector('button[type=submit]')
      first.focus({preventScroll:true})
    }
  },[])
  function keys(e){
    if(e.key==='Escape'){e.stopPropagation();close()}
    if(e.key!=='Tab')return
    const items=form.current.querySelectorAll('button:enabled, input:enabled, select:enabled')
    const first=items[0], last=items[items.length-1]
    if((e.shiftKey&&e.target===first)||(!e.shiftKey&&e.target===last)){
      e.preventDefault()
      if(e.shiftKey)last.focus()
      else first.focus()
    }
  }

  function submit(e){
    e.preventDefault()
    let patch={}
    if(siteDialog || poolDialog){
      const list=siteDialog?w.sites:w.pools
      const oldItem=adding?null:siteDialog?site:pool
      if(nameError(displayName))return fail(nameError(displayName))
      if(list.some(item=>item!==oldItem && compare(item.name,displayName)))return fail('That name is already in use.')
      if(adding && siteDialog && list.length>=40)return fail('Remove a site before adding another (limit 40).')
      if(adding && poolDialog && list.length>=60)return fail('Remove a pool before adding another (limit 60).')
    }
    let next
    if(kind==='addSite'||kind==='binding'){
      const host=b.host.trim().toLowerCase()
      if(host&&hostError(host))return fail(hostError(host))
      if(!/^\d+$/.test(b.port))return fail('Use a port from 1 through 65535.')
      next={...b,host,port:String(Number(b.port))}
      if(next.cert===':new'){
        if(!host)return fail('Enter a host name to issue a lab certificate.')
        if(w.certs?.length>=40)return fail('Remove an unused lab certificate before issuing another.')
        next.cert=host
        patch.certs=[...(w.certs||[]),host]
      }
      const problem=validateBinding(w,next,binding)
      if(problem)return fail(problem)
      if(kind==='binding' && !binding && site.bindings.length>=20)return fail('Remove a binding before adding another (limit 20).')
    }
    if(siteDialog){
      const folder=findEntry(entries,path.trim())
      if(!folder||!isFolder(folder))return fail('Choose an existing folder. Create it in File Explorer first.')
      if(poolName&&!selected(w.pools,poolName))return fail('Choose an available application pool.')
      const target=poolName||existingPool?.name||displayName
      if(!poolName&&!existingPool){
        if(w.pools.length>=60)return fail('Select an existing pool (limit 60).')
        patch.pools=[...w.pools,newPool(target)]
      }
      patch.sites=adding?[...w.sites,{...newSite(displayName,folder.path,next,target),running:start}]:
        replaceByName(w.sites,site.name,{name:displayName,pool:target,root:folder.path})
      save(patch,adding?'Website added':'Website settings saved')
      go('site',displayName)
    }else if(poolDialog){
      patch.pools=adding?[...w.pools,{...newPool(displayName),mode,running:start}]:
        replaceByName(w.pools,pool.name,{name:displayName,mode,pid:null})
      if(!adding)patch.sites=w.sites.map(item=>item.pool===pool.name?{...item,pool:displayName}:item)
      save(patch,adding?'Application pool added':'Pool updated. Its next request starts a new worker.')
      go('pools',displayName)
    }else if(kind==='removeSite'){
      save({sites:w.sites.filter(item=>item!==site)},'Website removed')
      go('sites')
    }else if(kind==='removePool'){
      if(w.sites.some(item=>item.pool===pool.name))return fail('Move sites to another pool first.')
      save({pools:w.pools.filter(item=>item!==pool)},'Application pool removed')
      go('pools')
    }else if(kind==='recycle'){
      if(!pool.running)return fail('Start the pool before recycling it.')
      const pid=pool.pid?w.pid+4:null
      updatePool({pid},'Application pool recycled',pid?{pid}:{})
    }else if(kind==='binding'||kind==='removeBinding'){
      const bindings=confirm?site.bindings.filter(item=>item!==binding):binding?
        site.bindings.map(item=>item===binding?next:item):[...site.bindings,next]
      if(!bindings.length)return fail('Keep at least one binding for this website.')
      save({...patch,sites:replaceByName(w.sites,site.name,{bindings})},confirm?'Binding removed':'Binding saved')
    }else if(kind==='addCert'){
      const host=displayName.toLowerCase()
      if(hostError(host))return fail(hostError(host))
      if(certificates(w).includes(host))return fail('This certificate already exists.')
      if(w.certs?.length>=40)return fail('Remove an unused lab certificate before issuing another.')
      save({certs:[...(w.certs||[]),host]},'Lab certificate issued')
    }else if(key){
      const rows=cfg[key]
      if(index==null && rows.length>=60)return fail('Remove an entry before adding another (limit 60).')
      let [a, value]=values.map(v=>v.trim())
      if(!a || (collections[key].length>1&&!value))return fail('Fill in all fields.')
      if((key==='mime'||key==='denied')){
        if(!/^\.[a-z0-9_-]+$/i.test(a))return fail('Include a leading dot, as in .txt.')
        a=a.toLowerCase()
      }
      if(key==='documents' && nameError(a))return fail('Enter a file name such as index.html without a folder path.')
      if(key==='mime'&&!/^[\w.+-]+\/[\w.+-]+$/.test(value))return fail('Enter a media type such as text/plain.')
      if(key==='headers'){
        if(!/^[\w-]+$/.test(a))return fail('Use letters, numbers, underscores or hyphens.')
        if(/^(content-type|content-encoding|content-length)$/i.test(a))return fail('This header is managed by the server.')
      }
      if(rows.some((item,i)=>i!==index && compare(Array.isArray(item)?item[0]:item,a)))return fail('This entry already exists.')
      const item=value?[a,value]:a
      updateSettings({[key]:index==null?[...rows,item]:rows.map((row,i)=>i===index?item:row)})
    }
    close()
  }
  return <div className="im-shade">
    <form role="dialog" aria-modal="true" aria-label={title} onSubmit={submit} onInput={()=>fail('')}
      ref={form} onKeyDown={keys}>
      <div className="im-head">{title}<button aria-label="Close dialog" type="button" onClick={close}><X size={15}/></button></div>
      <div className="im-form">
        {(siteDialog||poolDialog)&&<label>{siteDialog?'Site name':'Name'}<input autoFocus required value={name}
          {...cue(focus==='name','Enter '+(shared?site?.name:g?.name),'This is the name you will select under Sites in IIS Manager.')}
          maxLength={64} onChange={e=>setName(e.target.value)}/></label>}
        {siteDialog&&<>
          <label>Application pool<select value={poolName} onChange={e=>setPool(e.target.value)}
            {...cue(focus==='pool','Choose “'+poolOption+'”',shared?
              'Give this site its own pool before stopping the project pool.':'A dedicated pool isolates this site during the outage drill.')}>
            <option value="">{existingPool?'Use '+existingPool.name:'Create a pool with the site name'}</option>
            {w.pools.map(p=><option key={p.name}>{p.name}</option>)}
          </select></label>
          <div className="im-path">
            <label>Physical path<input required placeholder="C:\Sites\Portal" value={path}
              {...cue(focus==='path'&&!folders,'Enter '+expectedRoot,'Use the folder containing index.html. You can also find it with Browse.')}
              onChange={e=>setPath(e.target.value)} maxLength={500}/></label>
            <button type="button" className="im-btn" onClick={()=>showFolders(!folders)} aria-expanded={folders}>
              <FolderOpen size={16}/> Browse…
            </button>
          </div>
          {folders&&<div className="im-folder-list">{entries.filter(isFolder).sort((a,b)=>a.path.localeCompare(b.path))
            .map(({path})=><button type="button" key={path}
              {...cue(focus==='path'&&compare(path,expectedRoot),'Choose '+path,'IIS will serve the files in this folder.')}
              onClick={()=>{setPath(path);showFolders(false);fail('')}}>
              <FeatureIcon label={sites} size={15}/>{path}</button>)}</div>}
        </>}
        {poolDialog&&<>
          <label>Managed pipeline mode<select value={mode} onChange={e=>setMode(e.target.value)}>
            <option>Integrated</option><option>Classic</option>
          </select></label>
          <p>Choose Integrated for most sites. The request trace shows the selected pipeline. This lab serves static content.</p>
          {!adding&&<p>Saving releases the current worker. The next request starts a new one.</p>}
        </>}
        {(kind==='binding'||kind==='addSite')&&<BindingFields binding={b} world={w} focus={focus} guide={g}
          update={delta=>setBinding({...b,...delta})}/>}
        {(siteDialog||poolDialog)&&adding&&<CheckBox label={siteDialog?'Start Website immediately':'Start application pool immediately'}
          {...cue(focus==='start','Start the website','Check this so your site accepts requests as soon as you save.')}
          checked={start} onChange={setStart}/>}
        {kind==='addCert'&&<>
          <label>Host name<input required autoFocus maxLength={253} value={name} placeholder="portal.test" onChange={e=>setName(e.target.value)}/></label>
          <p>The local simulator trusts this certificate for the specified host. Select it on an HTTPS binding.</p>
        </>}
        {key&&collections[key].map((label,i)=><label key={label}>{label}<input required autoFocus={!i}
          maxLength={i?256:128} value={values[i]||''} onChange={e=>{const arr=[...values];arr[i]=e.target.value;setValues(arr)}}/></label>)}
        {kind==='removeSite'&&<p>Remove <b>{site.name}</b> and its bindings? The files on disk and the application pool will remain.</p>}
        {kind==='removePool'&&<p>Remove <b>{pool.name}</b> and its worker process?</p>}
        {kind==='removeBinding'&&<p>Remove <b>{address(binding)}</b> from {site.name}?</p>}
        {kind==='recycle'&&<p>Recycle <b>{pool.name}</b>? {pool.pid?'The current process '+pool.pid+' will be replaced.':'The next request will start a worker.'}</p>}
      </div>
      {checks?.focus==='cancel'&&!error&&<div className="im-warning" role="status">{checks.issue}</div>}
      {error&&<div role="alert">{error}</div>}
      <div className="im-buttons">
        <button className={'im-btn '+(confirm?'im-red':'im-blue')} type="submit" data-next={focus==='ok'}
          {...cue(focus==='ok'&&!error,'Click OK',kind==='binding'?'Save this binding and keep the other addresses in place.':
            adding?'Connect the folder to the new site and start it.':'Apply the updated settings to this site.')}>
          {confirm?'Remove':kind==='recycle'?'Recycle':'OK'}</button>
        <button autoFocus={confirm} type="button" className="im-btn" data-next={focus==='cancel'} onClick={close}
          {...cue(focus==='cancel'||(g&&!checks)||error&&focus==='ok','Cancel this dialog',error||checks?.issue||'Return to the guide without changing this configuration.')}>Cancel</button>
      </div>
    </form>
  </div>
}

function HomeView({ctx}){
  const {site, api:{world:w}, feature} = ctx
  const [query, setQuery] = useState('')
  const items = [...Object.keys(features), ...(!site?['Server Certificates','Worker Processes']:[]), 'Configuration Editor']
    .filter(label=>label.toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <div className="im-filter"><label><Search size={15}/><input aria-label="Filter features" type="search" value={query}
      {...cue(ctx.guideFeature&&!items.includes(ctx.guideFeature),'Clear the filter','Delete the search text to reveal '+ctx.guideFeature+'.')}
      onChange={e=>setQuery(e.target.value)} placeholder="Filter features"/></label>
      <span>{site ? site.pool : countLabel(w.sites,'site')+' · '+countLabel(w.pools,'pool')}</span>
    </div>
    <div className="im-group">IIS</div>
    <div className="im-grid">{items.map(label=><button key={label} title={catalog[label]} data-next={ctx.guideFeature===label}
      {...cue(ctx.guideFeature===label,'Open '+label,catalog[label])} onClick={()=>feature(label)}>
      <FeatureIcon label={label}/>{label}</button>)}</div>
    {!items.length&&<p>No matching features. Try another search.</p>}
  </>
}

function FeatureView({ctx}){
  const {site,cfg,page,updateSettings,save,show,api:{world:w},go} = ctx
  const labels = features[page]
  const key = labels?.[0]
  const inherited = site && labels?.every(key=>!Object.hasOwn(site.settings,key))
  const rows = cfg[key]
  const guided=ctx.guideFeature===page
  const toggle = (key,label,help) => <CheckBox key={key} label={label} checked={cfg[key]}
    {...cue(guided,(cfg[key]?'Clear ':'Check ')+label,help)}
    onChange={v=>updateSettings({[key]:v})}/>
  function move(i,j){
    const list=rows.slice()
    list.splice(j,0,list.splice(i,1)[0])
    updateSettings({[key]:list})
  }
  function renderSettings(){
    if(collections[key]){
      const edit = index=>show('entry',(index==null?'Add ':'Edit ')+collections[key][0],{collection:key,index})
      return <>
        <button className="im-btn" onClick={()=>edit()}><Plus size={15}/>Add…</button>
        {!rows.length?<p>No entries configured.</p>:<Table labels={[...collections[key],'Actions']}>
          {rows.map((row,index)=>{
            const fields=[row].flat()
            return <tr key={fields[0]}>
              {fields.map((field,i)=><td key={i}>{field}</td>)}
              <td><div className="im-row">
                {key==='documents'&&<>
                  <button title="Move up" aria-label={'Move up '+row} disabled={!index}
                    onClick={()=>move(index,index-1)}><ArrowUp size={15}/></button>
                  <button title="Move down" aria-label={'Move down '+row} disabled={index===rows.length-1}
                    onClick={()=>move(index,index+1)}><ArrowDown size={15}/></button>
                </>}
                <button title="Edit" aria-label={'Edit '+fields[0]} onClick={()=>edit(index)}><SquarePen size={15}/></button>
                <button title="Remove" aria-label={'Remove '+fields[0]} onClick={()=>updateSettings({[key]:rows.filter((_,i)=>i!==index)})}><Trash2 size={15}/></button>
              </div></td>
            </tr>
          })}
        </Table>}
      </>
    }
    if(page==='Authentication')return <>
      {labels.map(label=>toggle(label,label))}
      <p>Disable anonymous access to challenge the browser. Enable Windows Authentication to test a Windows identity in Edge.</p>
    </>
    if(page==='Compression')return toggle(key,'Enable static content compression','Allow gzip for static files when the browser supports it.')
    if(page==='SSL Settings')return toggle(key,'Require SSL',cfg.ssl?
      'Allow the initial HTTP test on your lab site. You will turn this on again after verifying HTTPS.':
      'Plain HTTP requests will receive a 403.4 response. The HTTPS binding stays available.')
    if(page==='Logging'){
      const enabled=cfg.logFormat==='W3C'
      const required=['sc-status','time-taken'].find(field=>!cfg.logFields.includes(field))
      const requests=w.visits.filter(item=>(!site||item.site===site.name)&&item.log).reverse()
      return <>
        <CheckBox label="Enable W3C logging" checked={enabled}
          {...cue(guided&&!enabled,'Enable W3C logging','Turn on the access log to choose which request details IIS records.')}
          onChange={v=>updateSettings({logFormat:v?'W3C':'Off'})}/>
        {enabled&&<fieldset className="im-fields"><legend>W3C fields</legend>
          {['date','time','cs-method','cs-uri-stem','sc-status','sc-substatus','sc-win32-status','time-taken'].map(field=>{
            const selected=cfg.logFields.includes(field)
            return <CheckBox key={field} label={field} checked={selected} disabled={selected&&cfg.logFields.length===1}
              {...cue(guided&&field===required,'Check '+field,field==='sc-status'?
                'Record the HTTP status code for each request.':'Record request duration in milliseconds in future log entries.')}
              onChange={checked=>updateSettings({logFields:checked?[...cfg.logFields,field]:cfg.logFields.filter(k=>k!==field)})}/>
          })}
        </fieldset>}
        <div className="im-group">Log entries · Last 40 browser visits</div>
        {requests.length?requests.map((r,i)=><div className="im-log" key={i}><b>{r.site}</b> · {r.status}<pre>{r.log}</pre></div>):
          <p>No matching log entries. Browse a site in Edge with W3C logging enabled.</p>}
      </>
    }
    if(page==='Worker Processes'){
      const workers=w.pools.filter(item=>item.pid && item.running)
      return workers.length?<Table labels={['Application pool','Process ID','Pipeline mode']}>
        {workers.map(item=><tr key={item.name}><td><button onClick={()=>go('pools',item.name)}>{item.name}</button></td>
          <td>{item.pid}</td><td>{item.mode}</td></tr>)}</Table>:<p>No active workers. Browse a site to start one.</p>
    }
    if(page==='Server Certificates')return <>
      <button className="im-btn" onClick={()=>show('addCert','Create Lab Certificate')}><Plus size={15}/>Create Lab Certificate…</button>
      <Table labels={['Issued to','Bindings','Source']}>
        {certificates(w).map(name=>{
          const count=w.sites.flatMap(s=>s.bindings).filter(b=>b.cert===name).length
          return <tr key={name}><td>{name}</td><td>{count}</td>
            <td>{w.certs?.includes(name)?<button disabled={!!count} title={count?'Remove certificate bindings first':'Remove certificate'}
              onClick={()=>save({certs:w.certs.filter(item=>item!==name)},'Certificate removed')}>Remove</button>:'Built in'}</td></tr>
        })}
      </Table>
    </>
    if(page==='Configuration Editor')return <Table labels={['Setting','Effective value','Source']}>
      {Object.values(features).flat().map(k=><tr key={k}><td>{k}</td><td><code>{JSON.stringify(cfg[k])}</code></td>
        <td>{site&&Object.hasOwn(site.settings,k)?'Site':'Server'}</td></tr>)}
    </Table>
  }
  return <>
    <p>{page==='Logging'?'Choose which fields IIS records for future requests.':catalog[page]}</p>
    {labels&&<div className="im-scope">
      {site?inherited?'Inherited from '+server:'Site settings':'Server defaults'}
      {site&&!inherited&&<button onClick={()=>{
        const settings={...site.settings}
        labels.forEach(key=>delete settings[key])
        save({sites:replaceByName(w.sites,site.name,{settings})},'Restored server defaults')
      }}>Revert to inherited</button>}
    </div>}
    {renderSettings()}
  </>
}

function Bindings({ctx}){
  const {show,site,browse}=ctx
  const tls=ctx.guideStep==='tls'
  return <>
    <button className="im-btn" data-next={ctx.bindingStep&&!ctx.bindingTarget}
      {...cue(ctx.bindingStep&&!ctx.bindingTarget,tls?'Add an HTTPS binding':'Add the HTTP binding',tls?
        'Keep the HTTP address. Choose Add to give the site a separate HTTPS address.':
        'Choose Add to restore the original address without changing any existing bindings.')}
      onClick={()=>show('binding','Add Site Binding')}><Plus size={15}/>Add…</button>
    <Table labels={['Address','Actions','IP address','Port','Certificate','SNI']}>
      {site.bindings.map((binding,i)=><tr key={i}>
        <td><button onClick={()=>browse(binding)}>{address(binding)}</button></td>
        <td><div className="im-row">
          <button data-next={ctx.bindingTarget===binding}
            {...cue(ctx.bindingTarget===binding,'Edit this HTTPS binding','This address already exists. Check SNI and its certificate.')}
            onClick={()=>show('binding','Edit Site Binding',{binding})}>Edit…</button>
          <button disabled={site.bindings.length===1} title={site.bindings.length===1?'At least one binding is required':'Remove binding'}
            onClick={()=>show('removeBinding','Remove Binding',{binding})}>Remove</button>
        </div></td>
        <td>{binding.ip==='*'?'All Unassigned':binding.ip}</td><td>{binding.port}</td><td>{binding.cert||'—'}</td><td>{binding.sni?'Yes':'No'}</td>
      </tr>)}
    </Table>
    <p>Click an address to test it in Edge. A site needs at least one binding.</p>
  </>
}

function Content({ctx}){
  const {api:{entries,launch},site,browse} = ctx
  const rows=listDir(entries,site.root)
  if(!rows.length)return <p>This folder is empty. Open Explore to create a page.</p>
  return <Table labels={['Name','Open in Edge']}>
    {rows.map(entry=>{
      const folder=isFolder(entry)
      const file=basename(entry.path)
      return <tr key={file}><td>
        <button onClick={()=>launch(folder?'explorer':'editor',entry.path)}>
          <FeatureIcon size={16} label={folder?sites:'Default Document'}/>{file}
        </button></td>
        <td><button onClick={()=>browse(site.bindings[0],'/'+encodeURIComponent(file)+(folder?'/':''))}>Browse</button></td></tr>
    })}
  </Table>
}

function Overview({ctx}){
  const {api:{world:w},scope,pool,go,browse}=ctx
  if(scope==='pools'){
    const apps=pool?w.sites.filter(s=>s.pool===pool.name):[]
    return <>
      {pool?<Table labels={['Name','Status','PID','Pipeline mode','Applications']}>
        {w.pools.map(p=><tr key={p.name} data-current={pool===p} onClick={()=>go('pools',p.name)}>
          <td><button aria-pressed={pool===p}
            {...cue(ctx.pickPool===p,'Select '+p.name,'Control the dedicated pool for your lab site. Other pools should stay running.')}>{p.name}</button></td>
          <td><Status item={p}/></td><td>{p.pid||'—'}</td><td>{p.mode}</td>
          <td>{w.sites.filter(s=>s.pool===p.name).length}</td>
        </tr>)}
      </Table>:<p>Add an application pool to isolate a website.</p>}
      {pool&&<>
        <div className="im-group">{pool.name} · Applications</div>
        {apps.length?<div className="im-links">{apps.map(s=><button key={s.name} onClick={()=>go('site',s.name)}>
          <Globe2 size={15}/>{s.name}</button>)}</div>:<p>No sites use this pool. You can remove it.</p>}
        <p>Identity · {pool.identity}</p>
      </>}
    </>
  }
  return w.sites.length?<Table labels={['Name','Status','Bindings','Application pool','Physical path']}>
    {w.sites.map(s=><tr key={s.name}>
      <td><button onClick={()=>go('site',s.name)}>{s.name}</button></td><td><Status item={s}/></td>
      <td>{s.bindings.map((b,i)=><button key={i} onClick={()=>browse(b)}>{address(b)}</button>)}</td>
      <td><button onClick={()=>go('pools',s.pool)}>{s.pool}</button></td><td>{s.root}</td>
    </tr>)}
  </Table>:<p>No sites yet. Choose Add Website to connect a folder to an address.</p>
}

function Status({item}){
  return <span className="im-status" data-running={item.running}>{status(item)}</span>
}

function Actions({ctx}){
  const {api:{world:w,launch},pool,site,scope,go,feature,save,show,updatePool,browse,missing}=ctx
  if(scope==='pools')return <>
    <strong>Application Pools</strong>
    <Action onClick={()=>show('addPool','Add Application Pool')}>Add Application Pool…</Action>
    {pool&&<>
      <strong>{pool.name}</strong>
      <Action onClick={()=>show('pool','Basic Settings')}>Basic Settings…</Action>
      <Action data-next={ctx.guideStep==='restart'} disabled={pool.running}
        {...cue(ctx.guideStep==='restart','Start the '+pool.name+' pool','Resume processing requests. The next visit will test recovery.')}
        onClick={()=>updatePool({running:true},'Pool started')}>Start</Action>
      <Action data-next={ctx.guideStep==='stop'} disabled={!pool.running}
        {...cue(ctx.guideStep==='stop','Stop the '+pool.name+' pool','Simulate an outage in this dedicated pool. Leave the website running.')}
        onClick={()=>updatePool({running:false,pid:null},'Pool stopped')}>Stop</Action>
      <Action disabled={!pool.running} onClick={()=>show('recycle','Recycle Application Pool')}>Recycle…</Action>
      <Action disabled={w.sites.some(s=>s.pool===pool.name)} title="Only unused pools can be removed"
        onClick={()=>show('removePool','Remove Application Pool')}>Remove…</Action>
    </>}
  </>
  if(site){
    const run = running => save({sites:replaceByName(w.sites,site.name,{running})},running?'Website started':'Website stopped')
    return <>
      <strong>Edit Site</strong>
      <Action data-next={ctx.bindingStep&&ctx.page!=='Site Bindings'}
        {...cue(ctx.bindingStep&&ctx.page!=='Site Bindings','Open Bindings','See which protocols, hosts and ports route requests to '+site.name+'.')}
        onClick={()=>feature('Site Bindings')}>Bindings…</Action>
      <Action data-next={['settings','rename'].includes(ctx.guideStep)}
        {...cue(['settings','rename'].includes(ctx.guideStep),'Open Basic Settings','Check the site name, physical folder and application pool for '+site.name+'.')}
        onClick={()=>show('site','Basic Settings')}>Basic Settings…</Action>
      <Action disabled={missing} onClick={()=>launch('explorer',site.root)}>Explore</Action>
      <Action icon={Settings2} data-next={['stop','restart'].includes(ctx.guideStep)}
        {...cue(['stop','restart'].includes(ctx.guideStep),'Choose Manage Pool','Open the '+site.pool+' pool that runs the worker process for this site.')}
        onClick={()=>go('pools',site.pool)}>Manage Pool</Action>
      <strong>Manage Website</strong>
      <Action disabled={site.running} {...cue(ctx.guideStep==='startSite','Start the website','The website must be running for IIS to accept requests to its bindings.')}
        onClick={()=>run(true)}>Start</Action>
      <Action disabled={!site.running} onClick={()=>run(false)}>Stop</Action>
      <Action onClick={()=>show('removeSite','Remove Website')}>Remove…</Action>
      <strong>Browse Website</strong>
      {site.bindings.map((b,i)=><Action key={i} icon={Globe2} data-next={b===ctx.browseTarget}
        {...cue(b===ctx.browseTarget,'Test in Edge','Browse '+address(b)+' to see how IIS responds to this address.')}
        onClick={()=>browse(b)}>{'Browse '+address(b)}</Action>)}
    </>
  }
  return <>
    <strong>Manage Server</strong>
    <Action icon={FolderOpen} onClick={()=>go('sites')}>View Sites</Action>
    <Action icon={Settings2} onClick={()=>go('pools')}>View Application Pools</Action>
    <Action icon={RefreshCw} onClick={()=>go('server','','Worker Processes')}>View Worker Processes</Action>
    <Action icon={Network} onClick={()=>go('server','','Server Certificates')}>View Server Certificates</Action>
  </>
}

function Connections({ctx}){
  const {api:{world:w},go,scope,site}=ctx
  const [collapsed, setCollapsed]=useState([])
  function node(label,target,depth=0,item){
    const branch=target==='server'||target==='sites'
    const active=scope===target&&(!item||item===site)
    const folded=collapsed.includes(label)
    return <div key={label} className="im-node" style={{paddingLeft:depth*12+(branch?0:17)}}>
      {branch&&<button aria-expanded={!folded} aria-label={(folded?'Expand ':'Collapse ')+label}
        {...cue(ctx.pickSite&&folded,'Expand '+label,'Reveal '+(target==='server'?'the Sites branch':ctx.pickSite?.name)+' in the Connections tree.')}
        onClick={()=>setCollapsed(folded?collapsed.filter(s=>s!==label):[...collapsed,label])}>
        {folded?<ChevronRight size={14}/>:<ChevronDown size={14}/>}
      </button>}
      <button aria-current={active?'page':undefined} title={label}
        {...cue(item&&item===ctx.pickSite,'Select '+label,'Choose this website so your changes apply only to its configuration.')}
        onClick={()=>go(target,item?.name)}>
        <FeatureIcon size={16} label={item?'Website':label}/><span>{label}</span>
        {item&&!item.running&&<Square size={10} fill="#bc3d36" color="#bc3d36"/>}
      </button>
    </div>
  }
  return <>
    {node(server,'server')}
    {!collapsed.includes(server)&&<>
      {node(pools,'pools',1)}
      {node(sites,'sites',1)}
      {!collapsed.includes(sites)&&w.sites.map(s=>node(s.name,'site',2,s))}
    </>}
  </>
}

// After a detour in the lab, point to the prerequisite before asking for
// another browser request. An outage is intentional only during the 503 drill.
function iisAction(g){
  if(!g)return
  const {action,site,settings,pool}=g
  if(['site','settings','rename','restoreHttp','tls'].includes(action))return action
  if(!site||!['http','inspect','https','ssl','reject','logging','compress','evidence','stop','outage','restart','recovery'].includes(action))return
  if(!site.running)return 'startSite'
  if(action==='outage')return pool.running?'stop':action
  if(!pool.running)return 'restart'
  if(['http','inspect'].includes(action)&&settings.ssl)return 'ssl'
  if(['reject','recovery'].includes(action)&&!settings.ssl)return 'ssl'
  if(['evidence','recovery'].includes(action)){
    if(!g.logging)return 'logging'
    if(!settings.static)return 'compress'
  }
  return action
}

export function IIS({api,intent}){
  const {world:w,entries,commit,launch,notify}=api
  const [{view,name,page:current},setView]=useState({view:'server',name:'',page:''})
  const [dialog,setDialog]=useState(null)
  const [panel,setPanel]=useState('')
  const site=view==='site'?selected(w.sites,name):undefined
  const scope=view==='site'&&!site?'sites':view
  const pool=scope==='pools'?selected(w.pools,name)||w.pools[0]:undefined
  const page=scope===view?current:''
  const cfg=config(w,site)
  const missing=site&&!isFolder(findEntry(entries,site.root))
  const title=site?.name||({server,sites,pools})[scope]
  const icon=page==='Site Bindings'?'Website':page||(site?'Website':title)
  const home=scope==='server'||site
  const go=(view,name='',page='')=>{
    setView({view,name,page})
    setPanel('')
    setDialog(null)
  }
  // A launch from another app can select a site even when the manager is already open.
  useEffect(()=>{
    if(intent?.value&&!(dialog&&site&&compare(site.name,intent.value)))go('site',intent.value)
  },[intent?.seq,intent?.value])
  const feature=page=>go(scope,name,page)
  const show=(kind,title,props={})=>setDialog({kind,title,...props})
  function save(patch,message){
    commit({world:{...w,...patch}})
    if(message)notify(message)
  }
  function updateSettings(delta){
    if(site)save({sites:replaceByName(w.sites,site.name,{settings:{...site.settings,...delta}})})
    else save({defaults:{...w.defaults,...delta}})
  }
  function updatePool(delta,message,other={}){
    save({pools:replaceByName(w.pools,pool.name,delta),...other},message)
  }
  const browse=(binding,path='')=>launch('edge',address(binding)+path)
  const g=api.guide
  const action=!dialog&&iisAction(g)
  const poolView=pool&&['stop','restart'].includes(action)
  const pickPool=poolView&&pool!==g.pool&&g.pool
  const pickSite=action&&!poolView&&g.focusSite!==site&&g.focusSite
  const guideStep=!pickSite&&!pickPool&&action
  const bindingStep=guideStep==='tls'||guideStep==='restoreHttp'
  const bindingTarget=guideStep==='tls'?g.tlsBinding:undefined
  const guideFeature={ssl:'SSL Settings',logging:'Logging',compress:'Compression'}[guideStep]
  const browseTarget=['http','inspect','reject'].includes(guideStep)?g.httpBinding:
    ['https','evidence','outage','recovery'].includes(guideStep)?g.tlsBinding:null
  const needsActions=browseTarget||(bindingStep&&page!=='Site Bindings')||['stop','restart','settings','rename','startSite'].includes(guideStep)
  const needsCenter=pickPool||guideFeature||(bindingStep&&page==='Site Bindings')
  const ctx={guideStep,guideFeature,browseTarget,pickSite,pickPool,bindingStep,bindingTarget,api,scope,site,pool,cfg,page,go,feature,save,show,updateSettings,updatePool,browse,missing}
  const back=()=>page?feature(''):go(site?'sites':'server')
  const toggle=key=>setPanel(key===panel?'':key)

  return <div className="sb-iis" onKeyDown={e=>{if(e.key==='Escape'&&panel){setPanel('');e.stopPropagation()}}}>
    <div className="im-layout" data-current-feature={guideFeature===page?guideStep:undefined} inert={!!dialog} data-panel={panel}>
      <div className="im-toolbar">
        <button title="Back" aria-label="Back" disabled={scope==='server'&&!page} onClick={back}><ArrowLeft size={17}/></button>
        <div className="im-crumb">
          <button onClick={()=>go('server')}><FeatureIcon size={17} label={server}/>{server}</button>
          {site&&<><ChevronRight size={12}/><button onClick={()=>go('sites')}>{sites}</button></>}
          {scope!=='server'&&<><ChevronRight size={12}/><button onClick={()=>feature('')}>{title}</button></>}
          {page&&<><ChevronRight size={12}/><span>{page}</span></>}
        </div>
        <button className="im-btn im-blue" data-next={!dialog&&g?.action==='site'&&!g.site}
          {...cue(guideStep==='site'&&!g.site,'Choose Add Website','Connect your '+g?.name+' folder to a new site, application pool and HTTP address.')}
          onClick={()=>show('addSite','Add Website')}><Plus size={15}/>Add Website…</button>
      </div>
      <div className="im-mini">
        <button aria-pressed={panel==='tree'} onClick={()=>toggle('tree')}
          {...cue(pickSite&&panel!=='tree','Open Connections','Choose the site to manage under Sites.')}
          {...cue(needsCenter&&panel==='tree','Close Connections','Show the current workspace again.')}>Connections <ChevronDown size={14}/></button>
        <button data-next={panel!=='actions'&&!!needsActions} aria-pressed={panel==='actions'} onClick={()=>toggle('actions')}
          {...cue(needsActions&&panel!=='actions','Open Actions','See commands for '+(site?.name||pool?.name)+'.')}
          {...cue(needsCenter&&panel==='actions','Close Actions','Show the current workspace again.')}>Actions <ChevronDown size={14}/></button>
      </div>
      <div className="im-work">
        <div className="im-tree">
          <div className="im-heading">Connections</div>
          <Connections ctx={ctx}/>
        </div>
        <div className="im-center">
          <div className="im-title"><FeatureIcon label={icon} size={24}/>
            <strong>{page||title+(home?' Home':'')}</strong>
            {site&&<Status item={site}/>}
          </div>
          <div className="im-content" key={JSON.stringify([scope,name,page])}>
            {api.running===false&&<div className="im-warning">The web service is stopped. Start it in Services to test requests.</div>}
            {missing&&<div className="im-warning">Missing folder {site.root}. Restore it in Explorer or change Basic Settings.</div>}
            {!home?<Overview ctx={ctx}/>:
              !page?<HomeView ctx={ctx}/>:
              page==='Content View'?(!missing&&<Content ctx={ctx}/>):
              page==='Site Bindings'?<Bindings ctx={ctx}/>:<FeatureView ctx={ctx}/>}
          </div>
          {home&&<div className="im-views">
            <button aria-pressed={page!=='Content View'} onClick={()=>feature('')}
              {...cue(guideFeature&&page&&page!==guideFeature,'Open Features View','Return to the site tools to find '+guideFeature+'.')}>
              <LayoutGrid size={14}/>Features View</button>
            {site&&<button aria-pressed={page==='Content View'} onClick={()=>feature('Content View')}><FolderOpen size={14}/>Content View</button>}
          </div>}
        </div>
        <div className="im-actions">
          <div className="im-heading">Actions</div>
          <Actions ctx={ctx}/>
        </div>
      </div>
    </div>
    {dialog&&<Dialog dialog={dialog} ctx={ctx} close={()=>setDialog(null)}/>}
  </div>
}
