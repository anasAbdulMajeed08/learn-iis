import {useState} from 'react'
import {
  ArrowLeft,ArrowRight,ChevronDown,ChevronRight,ChevronUp,CircleAlert,CircleHelp,FileCode2,
  FileText,Folder,FolderOpen,Globe2,Info,LayoutGrid,List,Minus,Monitor,
  Play,Plus,RefreshCw,Search,Server,Square,SquareTerminal,Volume2,X
} from 'lucide-react'
import {FeatureIcon} from '../manager/Workspace'
import {beacon,catalog,files,firstSite,folder,loopback,pools,server,sites} from '../manager/engine'
import {publishSteps,publishIssue} from './publish.js'
import '../guide/desktop.css'
import './publish.css'

const taskbar=[
  ['Start',<span className="wc-panes"><i/><i/><i/><i/></span>],
  ['Search',<Search size={18}/>],
  ['Server Manager shortcut',<Server size={19}/>],
  ['Windows PowerShell',<SquareTerminal size={21}/>],
  ['File Explorer',<Folder size={22} fill="#ffc84c" color="#ffe5a0"/>],
  ['Microsoft Edge',<i className="wc-swirl"/>],
  ['IIS Manager',<Globe2 size={21} color="#98daff"/>]
]
export function SetupTaskbar({edge=false,onMistake,edgeClick,hint=false,target=false}){
  return <div className="wc-taskbar pub-taskbar">
    {taskbar.map(([name,icon],i)=><button type="button" key={name} title={name} aria-label={name}
      data-setup-target={target&&i===5||undefined}
      className={i===(edge?5:6)?'wc-running':hint&&target&&i===5?'pub-target':''}
      onClick={()=>{
        if(i===5&&edgeClick)return edgeClick()
        if(i===(edge?5:6))return
        onMistake?.(edge?'Stay in Microsoft Edge on WEB01 for this browser test.':target?'Choose the blue and green Microsoft Edge shortcut.':'Stay in IIS Manager until you finish the current website task.')
      }}>{icon}</button>)}
    <div><ChevronUp size={14}/><Monitor size={14}/><Volume2 size={14}/><span>10:24 AM</span></div>
  </div>
}

const tips={
  name:'Give the site a label in IIS Manager. Its new application pool uses the same name.',
  path:'Point IIS to the folder containing index.html. Use … to choose it from this lab.',
  type:'HTTP serves the first local test. A later lab adds HTTPS and a certificate.',
  ip:'127.0.0.1 is loopback. All Unassigned could expose this binding on other addresses.',
  port:'Replace 80 with 8088, or choose a different lab port from 1024 to 65535.',
  host:'An empty host name allows the IP address in the browser. A host binding alone does not create a DNS record.',
  start:'Start the site when the configuration is saved. The browser test checks whether a request succeeds.'
}
function AddWebsite({hint,onMistake,onSuccess}){
  const [form,setForm]=useState({name:'',path:'',type:'http',ip:'*',port:'80',host:'',start:true})
  const [tip,explain]=useState(tips.name)
  const [error,fail]=useState('')
  const [browse,pick]=useState(false)
  const issue=publishIssue(form)
  const target=browse?'directory':issue?.[0]||'save'
  const focus=key=>({
    'data-setup-target':target===key||undefined,
    className:target===key&&hint?'pub-target':''
  })
  function change(key,value){
    setForm({...form,[key]:value})
    if(error)onMistake('')
    fail('')
    explain(tips[key])
  }
  const field=key=>({
    ...focus(key),name:key,value:form[key],onFocus:()=>explain(tips[key]),
    onChange:e=>change(key,e.target.value),'aria-invalid':!!error&&issue?.[0]===key
  })
  function info(text){
    if(error)onMistake('')
    fail('')
    explain(text)
  }
  function warn(text){
    fail(text)
    onMistake(text)
  }
  function submit(event){
    event.preventDefault()
    if(issue){
      warn(issue[1])
      event.currentTarget.elements.namedItem(issue[0])?.focus()
      return
    }
    onSuccess({port:String(+form.port)})
  }
  return <div className="pub-overlay">
    <form className="pub-dialog" role="dialog" aria-label="Add Website" onSubmit={submit} inert={browse} autoComplete="off">
      <div className="wc-wbar"><Globe2 size={14}/><span>Add Website</span><span><CircleHelp size={14}/><X size={14}/></span></div>
      <div className="pub-fields">
        <div className="pub-columns">
          <label>Site name<input {...field('name')} maxLength={50} spellCheck={false}/></label>
          <label>Application pool<input value={form.name} readOnly onFocus={()=>info('IIS proposes a separate pool with the site name. Keep this choice for Beacon.')}/></label>
          <button type="button" onClick={()=>info('Select lets you reuse an existing application pool. For this lab, keep the new pool that follows the site name.')}>Select…</button>
        </div>
        <fieldset>
          <legend>Content Directory</legend>
          <div className="pub-columns">
            <label>Physical path<input {...field('path')} spellCheck={false} maxLength={120}/></label>
            <button type="button" aria-label="Browse folders" onClick={()=>pick(true)}>…</button>
          </div>
          <div className="pub-inline">
            <span>Pass-through authentication</span>
            <button type="button" onClick={()=>info('Connect as lets an administrator specify an identity for the folder. This local lab already has read access.')}>Connect as…</button>
            <button type="button" onClick={()=>info(form.path.trim().toLowerCase()===folder.toLowerCase()?'The lab folder exists and permits reading. Test HTTP separately to verify delivery.':'Choose '+folder+' to use the existing lab content.')}>Test Settings…</button>
          </div>
        </fieldset>
        <fieldset>
          <legend>Binding</legend>
          <div className="pub-columns pub-binding">
            <label>Type<select aria-label="Type" {...field('type')}><option>http</option><option>https</option></select></label>
            <label>IP address<select aria-label="IP address" {...field('ip')}><option value="*">All Unassigned</option><option>{loopback}</option><option>10.0.0.4</option></select></label>
            <label>Port<input {...field('port')} maxLength={8} inputMode="numeric"/></label>
          </div>
          <label>Host name<input {...field('host')} maxLength={90} spellCheck={false}/></label>
        </fieldset>
        <label className="pub-check">
          <input type="checkbox" name="start" {...focus('start')} checked={form.start} onFocus={()=>explain(tips.start)} onChange={e=>change('start',e.target.checked)}/>
          Start Website immediately
        </label>
        <div className={'pub-tip'+(error?' pub-warn':'')} role="status">{error?<CircleAlert size={15}/>:<Info size={15}/>}{error||(!issue&&tip===tips.port?'Ready to bind http://'+loopback+':'+Number(form.port)+'/ to Beacon. Choose OK to create this site.':tip)}</div>
      </div>
      <div className="pub-buttons">
        <button type="submit" {...focus('save')}>OK</button>
        <button type="button" onClick={()=>warn('Cancel would discard the site. Finish the binding, then choose OK.')}>Cancel</button>
      </div>
    </form>
    {browse&&<div className="pub-overlay">
      <div className="pub-dialog pub-picker" role="dialog" aria-label="Browse For Folder">
        <div className="wc-wbar"><FolderOpen size={14}/><span>Browse For Folder</span><span><X size={14}/></span></div>
        <div>
          <strong>Select the website folder</strong>
          <button {...focus('directory')} onClick={()=>{pick(false);change('path',folder)}}><Folder size={18}/>{folder}</button>
          <button onClick={()=>{pick(false);warn('The wwwroot folder belongs to Default Web Site. Choose the separate Beacon folder instead.')}}><Folder size={18}/>C:\inetpub\wwwroot</button>
        </div>
        <div className="pub-buttons"><button onClick={()=>pick(false)}>Cancel</button></div>
      </div>
    </div>}
  </div>
}


const actions=['Sites','Add Website…','OK','Beacon','Content View','index.html','Microsoft Edge']
const features=['Authentication','Compression','Default Document','Directory Browsing','Error Pages','Handler Mappings','HTTP Response Headers','Logging','MIME Types','Modules','Request Filtering','SSL Settings']
const contentFiles=files({root:folder})

export function Publish({index,hint,onSuccess,onMistake,port='8088'}){
  const creating=index===2
  const published=index>=3
  const site=index>=4
  const content=index>=5
  const group=!index?server:site?beacon:sites
  const binding=loopback+':'+port
  const target=actions[index]
  function dispatch(name,tip){
    if(name===target)onSuccess()
    else onMistake((tip?tip+' ':'')+publishSteps[index].hint)
  }
  const control=(name,tip,cls='',allow=true)=>({
    type:'button','aria-label':name,title:name,
    'data-setup-target':allow&&target===name||undefined,
    className:cls+(allow&&target===name&&hint?' pub-target':''),
    onClick:()=>dispatch(name,tip)
  })
  const node=(name,depth,why)=>(
    <button key={name} {...control(name,why,'pub-node',name!==beacon)} style={{paddingLeft:5+depth*12}} aria-current={name===group?'true':undefined}>
      {name===server||name===sites?<ChevronDown size={12}/>:<i/>}<FeatureIcon label={name} size={16}/>{name}
    </button>
  )
  return <div className="win-classroom pub-desk" role="group" aria-label="IIS Manager on WEB01">
    <div className="pub-frame">
      <div className="pub-monitor" inert={creating}>
        <div className="wc-wbar"><Globe2 size={15}/><span>Internet Information Services (IIS) Manager</span><span aria-hidden="true"><Minus size={14}/><Square size={11}/><X size={14}/></span></div>
        <div className="pub-bar">
          <ArrowLeft size={17}/><ArrowRight size={17}/>
          <div><FeatureIcon label={group} size={16}/>{server}{index>0&&<><ChevronRight size={12}/>{sites}</>}{site&&<><ChevronRight size={12}/>{beacon}</>}</div>
          <RefreshCw color="#328a25" size={16}/><CircleHelp size={16} color="#086eae"/>
        </div>
        <div className="pub-menu">File　　 View　　 Help</div>
        <div className={'pub-panes '+(!index?'pub-tree-step':index===1?'pub-add-step':index===3?'pub-list-step':'pub-site-step')}>
          <div className="pub-tree">
            <div className="pub-caption">Connections</div>
            <div className="pub-connections"><Globe2 size={15}/><ChevronDown size={11}/><FolderOpen size={15}/><RefreshCw size={14}/></div>
            {node(server,0,'WEB01 holds server-wide settings.')}
            {node(pools,1,'Application Pools controls worker processes.')}
            {node(sites,1,'Sites lists the websites configured on WEB01.')}
            {node(firstSite,2,'The default site serves the IIS welcome page.')}
            {published&&node(beacon,2,'Beacon is the website you just created.')}
          </div>
          <div className="pub-work">
            <div className="pub-title"><FeatureIcon label={group} size={26}/>{group}{group!==sites&&!content?' Home':''}</div>
            <div className="pub-group">{content?folder:<>Group by <span>{group===sites?'No Grouping':'Area'}<ChevronDown size={12}/></span></>}<LayoutGrid size={14}/></div>
            <div className="pub-body">
              {group===sites?<div className="pub-sites">
                <div><span>Name</span><span>ID</span><span>Status</span><span>Binding</span></div>
                {[firstSite,...published?[beacon]:[]].map((name,i)=><button key={name} {...control(name,'This is the original IIS welcome site.')}>
                  <span><FeatureIcon label={name} size={15}/>{name}</span>
                  <span>{i+1}</span><span><Play size={10} fill="#228745" color="#228745"/> Started</span><span>{i?binding:'*:80'} (http)</span>
                </button>)}
              </div>:content?<div className="pub-files">
                <div><span>Name</span><span>Type</span></div>
                {contentFiles.map(name=>{
                  const html=name.endsWith('.html')
                  const Icon=html?FileCode2:FileText
                  return <button key={name} {...control(name,name==='home.html'?'home.html is a different page.':'Look for the default HTML document.')} aria-pressed={index===6&&name==='index.html'}>
                    <span><Icon size={16} color={html?'#0879bd':'#52718e'}/>{name}</span><span>{html?'HTML Document':name.split('.')[1].toUpperCase()+' File'}</span>
                  </button>
                })}
              </div>:<>
                <div className="pub-area"><ChevronDown size={13}/>IIS</div>
                <div className="pub-icons">{features.map(name=><button key={name} {...control(name,catalog[name])}><FeatureIcon label={name} size={26}/>{name}</button>)}</div>
              </>}
            </div>
            {group!==sites&&<div className="pub-modes">
              <button {...control('Features View','Features View shows configuration.')} aria-pressed={!content}><List size={15}/>Features View</button>
              <button {...control('Content View','Content View shows files.')} aria-pressed={content}><FeatureIcon label="Content View" size={15}/>Content View</button>
            </div>}
          </div>
          <div className="pub-actions">
            <div className="pub-caption">Actions</div>
            {group===sites?<button {...control('Add Website…','The site has already been created.')}><span><Globe2 size={16}/><Plus size={10}/></span>Add Website…</button>:site?<>
              <button {...control('Explore','Explore opens File Explorer.')}>Explore</button>
              <div className="pub-section">Edit Site</div>
              <button {...control('Bindings…','The binding is already configured.')}>Bindings…</button>
              <button {...control('Basic Settings…','Basic Settings shows the pool and physical path.')}>Basic Settings…</button>
              <div className="pub-section">Manage Website</div>
              <button {...control('Restart','A restart is unnecessary for this test.')}><RefreshCw size={13}/>Restart</button>
              <button {...control('Stop','Stopping the site would prevent it serving the request.')}><Square size={12} fill="#42526b"/>Stop</button>
              <div className="pub-section">Browse Website</div>
              <button {...control('Browse '+binding,'This shortcut opens a URL automatically. Practice entering it in Edge yourself.')}><Globe2 size={13}/>Browse {binding} (http)</button>
            </>:<>
              <div className="pub-section">Manage Server</div>
              <button {...control('Restart','Restart would interrupt every site on WEB01.')}><RefreshCw size={13}/>Restart</button>
              <button {...control('View Application Pools','Pools control worker processes.')}>View Application Pools</button>
              <button type="button" onClick={()=>onSuccess()}>View Sites</button>
            </>}
          </div>
        </div>
        <div className="pub-status"><span>{index===6?'index.html':site?folder:'Ready'}</span><span>{site&&'http://'+binding}</span></div>
        <SetupTaskbar {...{onMistake,hint}} target={index===6} edgeClick={()=>dispatch('Microsoft Edge','Finish inspecting the site before opening Edge.')}/>
      </div>
      {creating&&<AddWebsite {...{hint,onSuccess,onMistake}}/>}
    </div>
  </div>
}
