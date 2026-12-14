import {useState} from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUp, Cable, ChartNoAxesColumnIncreasing, Check, ChevronDown,
  ChevronRight, ChevronUp, CircleCheck, CircleHelp, Cog, File, FileCode2, FileText,
  Folder, FolderOpen, Globe2, HardDrive, LayoutDashboard, LockKeyhole, Menu, Minus, Monitor,
  Network, Power, RefreshCw, Search, Server, Settings, ShieldCheck, Square, SquareTerminal,
  Star, Trash2, UserRound, Volume2, X
} from 'lucide-react'
import './desktop.css'

import {desktopSteps} from './desktopSteps.js'
import {resolveRequest} from '../manager/resolve.js'
export {desktopSteps}

const root='C:\\Sites\\Beacon'
const targets=['Connect','File Explorer','Go','Start','Server Manager','Add roles and features',
  'Next','Next','Next','Web Server (IIS)','Add Features','Next','Next','Next','Next','Install','Close','Microsoft Edge','Go','Win + R']
const pages=['Before You Begin','Installation Type','Server Selection','Server Roles','Features','Web Server Role (IIS)','Role Services','Confirmation','Results']
const titles=['Before you begin','Select installation type','Select destination server','Select server roles','Select features','Web Server Role (IIS)','Select role services','Confirm installation selections','Installation progress']
const pageAt=[0,1,2,3,3,3,4,5,6,7,8]

function Panes(){
  return <span className="wc-panes" aria-hidden="true"><i/><i/><i/><i/></span>
}
function WindowBar({icon,children}){
  return <div className="wc-wbar">{icon}<span>{children}</span>
    <span aria-hidden="true"><Minus size={13}/><Square size={10}/><X size={14}/></span>
  </div>
}
function RoleList({page,tick,button,services}){
  return <div className="wc-list">
    {page===3?['DNS Server','File and Storage Services','Hyper-V','Remote Desktop Services','Web Server (IIS)','Windows Server Update Services'].map(name=>{
      const iis=name==='Web Server (IIS)'
      const chosen=iis&&tick
      return button(name,<><ChevronRight size={12}/><span className={'wc-tick '+(name==='File and Storage Services'?'wc-some':chosen?'wc-mark':'')}>{chosen&&<Check size={12}/>}</span>{name}</>,
        'wc-choice'+(chosen?' wc-picked':''),iis?'IIS is selected. The next page covers server-wide features.':'That role has a different purpose. Choose Web Server (IIS) to serve HTTP requests.')
    }):page===4?
      ['.NET Framework 3.5 Features','.NET Framework 4.8 Features','Background Intelligent Transfer Service','BitLocker Drive Encryption','BranchCache','Data Center Bridging'].map((name,i)=>
        button(name,<><ChevronRight size={12}/><span className={'wc-tick '+(i===1?'wc-some':'')}/>{name}</>,'wc-choice','This exercise needs no additional features. Keep the defaults and continue.')):
      services?<div className="setup-services">{Object.entries(services.values).map(([name,checked])=>
        <label key={name} title={services.explain[name]}>
          <input type="checkbox" checked={checked} onChange={()=>services.change(name)}/>{name}
        </label>)}
      </div>:['Web Server','Common HTTP Features','Default Document','Static Content','Management Tools','IIS Management Console'].map((name,i)=>
        <div className="wc-choice" key={name} style={{paddingLeft:6+[0,1,2,2,0,1][i]*15}}>
          {[0,1,4].includes(i)?<ChevronDown size={12}/>:<i/>}
          <span className={'wc-tick '+([0,1,4].includes(i)?'wc-some':'wc-mark')}>{[2,3,5].includes(i)&&<Check size={12}/>}</span>{name}
        </div>)}
  </div>
}
function Wizard({view,button,services,previous}){
  const page=pageAt[view-6]
  const modal=view===10
  const title=titles[page]
  const next=page===8?'Close':page===7?'Install':'Next'
  const choice='Keep the default installation for this exercise and continue with Next.'
  return <div className="wc-window wc-wizard">
    <WindowBar icon={<Server size={15}/>}>Add Roles and Features Wizard</WindowBar>
    <div className="wc-wizhead"><span>{title}</span><span>Destination server<b>WEB01</b></span></div>
    <div className="wc-wizcontent" inert={modal}>
      <div className="wc-sidebar">{pages.map((p,i)=>(view>9||i<5||i>6)&&<div className={page===i?'wc-here':''} key={p}>{p}</div>)}</div>
      <div className="wc-wizbody" key={page}>
        {page===0&&<>
          <div>Use this wizard to install roles and features on a server or virtual hard disk.</div>
          <strong>Before continuing, verify the following</strong>
          <div className="wc-prereq"><Check size={15}/>Your account has administrator access.</div>
          <div className="wc-prereq"><Check size={15}/>Network settings are configured.</div>
          <div className="wc-prereq"><Check size={15}/>Current security updates are installed.</div>
        </>}
        {page===1&&<>
          <div>Choose an installation type.</div>
          <div className="wc-choice"><i className="wc-radio wc-dot"/>Role-based or feature-based installation</div>
          <div className="wc-indent">Add roles or features to a single server.</div>
          {button('Remote Desktop Services installation',<><i className="wc-radio"/>Remote Desktop Services installation</>,'wc-choice',choice)}
          <div className="wc-indent">Create a deployment for desktop sessions or virtual desktops.</div>
        </>}
        {page===2&&<>
          <div className="wc-choice"><i className="wc-radio wc-dot"/>Select a server from the server pool</div>
          {button('Select a virtual hard disk',<><i className="wc-radio"/>Select a virtual hard disk</>,'wc-choice','A virtual hard disk is an offline image. The running WEB01 server is already selected.')}
          <strong>Server Pool</strong>
          <div className="wc-dest">
            <div><span>Name</span><span>IP Address</span><span>Operating System</span></div>
            <div><span>WEB01</span><span>10.0.0.4</span><span>Windows Server 2022</span></div>
          </div>
          <div>1 computer selected</div>
        </>}
        {[3,4,6].includes(page)&&<>
          <div>{page===3?'Select one or more roles for WEB01.':page===4?'Select any additional features to install.':'Review the selected IIS role services.'}</div>
          <RoleList page={page} tick={view>=10} button={button} services={services}/>
          <small>{page===6&&services?services.description:'Showing a subset of the available components.'}</small>
        </>}
        {page===5&&<>
          <div className="wc-emblem"><Globe2 size={35}/><span>Web Server (IIS)</span></div>
          <div>Internet Information Services hosts websites, applications and web services.</div>
          <strong>Things to note</strong>
          <div>Start with the components your application needs. You can return to this wizard to add role services later.</div>
        </>}
        {page===7&&<>
          <div>Install the selected components on WEB01.</div>
          <div className="wc-choice"><span className="wc-tick"/>Restart the destination server automatically if required</div>
          <div className="wc-list wc-summary">
            <strong>Web Server (IIS)</strong><span>Web Server → Common HTTP Features</span>
            <span>Default Document, Static Content</span>
            <span>Management Tools → IIS Management Console</span>
          </div>
        </>}
        {page===8&&<>
          <div className="wc-prereq"><CircleCheck size={19}/><b>Installation succeeded on WEB01.</b></div>
          <div className="wc-progress"><div/></div>
          <strong>Feature installation</strong>
          <div>Web Server (IIS)</div><div>IIS Management Console</div>
          <div>Restart required · No</div>
        </>}
      </div>
    </div>
    <div className="wc-wizfoot" inert={modal}>
      {page===8?button(next,next,'wc-action wc-confirm'):<>
        {previous&&page>0?<button className="wc-action" onClick={previous}>Previous</button>:<span>Previous</span>}
        {next==='Next'?button(next,next,'wc-action wc-confirm'):<span>Next</span>}
        {next==='Install'?button(next,next,'wc-action wc-confirm'):<span>Install</span>}
        {button('Cancel','Cancel','wc-action','This would exit the setup wizard. Continue with the current step.')}
      </>}
    </div>
    {modal&&<div className="wc-overlay">
      <div className="wc-prompt">
        <WindowBar icon={<Server size={15}/>}>Add Roles and Features Wizard</WindowBar>
        <div className="wc-promptbody">
          <strong>Add features required for Web Server (IIS)?</strong>
          <div className="wc-list wc-summary"><span>Management Tools</span><span>IIS Management Console</span></div>
          <div className="wc-choice"><span className="wc-tick wc-mark"><Check size={12}/></span>Include management tools (if applicable)</div>
        </div>
        <div className="wc-wizfoot">
          {button('Add Features','Add Features','wc-action wc-confirm')}
          {button('Cancel','Cancel','wc-action','The desktop lab uses the graphical IIS Management Console. Include it to continue.')}
        </div>
      </div>
    </div>}
  </div>
}

function Dashboard({view,button}){
  const installed=view>=17
  return <div className="wc-window wc-dashboard">
    <WindowBar icon={<Server size={15}/>}>Server Manager</WindowBar>
    <div className="wc-toolbar"><ArrowLeft size={17}/> Server Manager <ChevronRight size={13}/> Dashboard <span>Manage　 Tools　 View</span></div>
    <div className="wc-dashboardbody">
      <div className="wc-sidebar">
        <div className="wc-here"><LayoutDashboard size={15}/>Dashboard</div>
        <div><Server size={15}/>Local Server</div><div><Network size={15}/>All Servers</div>
        {installed&&<div><Globe2 size={15}/>IIS</div>}
      </div>
      <div className="wc-welcome">
        <div>Welcome to Server Manager</div>
        <div className="wc-quick">
          <div>Quick Start</div>
          <div>{['Configure this local server','Add roles and features','Add other servers to manage','Create a server group'].map((label,i)=>
            button(label,<><b>{i+1}</b>{label}</>,'','That shortcut opens a different administration task. Choose Add roles and features.'))}</div>
        </div>
        <div>Roles and server groups</div>
        <div className="wc-tiles">
          {['Local Server','All Servers',installed?'IIS':'File Services'].map(name=>
            <div key={name}><Server size={14}/>{name}<span>Manageability</span></div>)}
        </div>
      </div>
    </div>
  </div>
}
function Explorer({loaded,button,submit,hint}){
  return <div className="wc-window wc-explorer">
    <WindowBar icon={<Folder fill="#ffcd55" color="#e2a124" size={15}/>}>{loaded?'Beacon':'This PC'}</WindowBar>
    <div className="wc-ribbon"><span>File</span>Home　 Share　 View</div>
    {loaded?<div className="wc-location"><FolderOpen size={16}/>{root}</div>:<form className="wc-location" onSubmit={submit}>
      <span><ArrowLeft size={15}/><ArrowRight size={15}/><ArrowUp size={15}/></span>
      <input aria-label="Folder path" type="text" className={hint?'wc-inputhint':''} defaultValue="This PC" onFocus={e=>e.target.select()} spellCheck={false} autoComplete="off"/>
      {button('Go',<ArrowRight size={16}/>,'wc-go','',true)}
    </form>}
    <div className="wc-explorerbody">
      <div className="wc-sidebar"><div><Star size={14}/>Quick access</div><div className="wc-picked"><Monitor size={15}/>This PC</div><div><Network size={15}/>Network</div></div>
      <div className="wc-directory">
        {loaded?<><div>Beacon</div>
          {['index.html','home.html','app.css','planet.glb','detail.aspx','web.config'].map((s,i)=><div key={s}>
            {i===0?<FileCode2 size={17}/>:<FileText size={17}/>}{s}
          </div>)}</>:<>
            <div>Folders</div>
            <div><Folder fill="#ffcc4e" color="#eeaf11" size={23}/>Documents</div>
            <div><Folder fill="#ffcc4e" color="#eeaf11" size={23}/>Downloads</div>
            <div>Devices and drives</div>
            <div className="wc-drive"><HardDrive size={30}/><span>Local Disk (C:)<i/>68 GB free of 100 GB</span></div>
          </>}
      </div>
    </div>
  </div>
}
function Run({button,submit,hint}){
  return <div className="wc-overlay wc-overrun">
    <form className="wc-prompt" onSubmit={submit}>
      <WindowBar icon={<SquareTerminal size={15}/>}>Run</WindowBar>
      <div className="wc-promptbody">
        <div>Type the name of a program or folder to open it.</div>
        <label>Open <input type="text" aria-label="Open" className={hint?'wc-inputhint':''} autoComplete="off" spellCheck={false} autoFocus/></label>
      </div>
      <div className="wc-wizfoot">
        {button('OK','OK','wc-action wc-confirm','',true)}
        {button('Cancel','Cancel','wc-action','Use inetmgr to open IIS Manager.')}
      </div>
    </form>
  </div>
}
function Browser({loaded,button,submit,hint,problem,address}){
  return <div className="wc-window wc-edge">
    <WindowBar icon={<i className="wc-swirl"/>}>{loaded?'IIS Windows Server':'New tab'}</WindowBar>
    {loaded?<div className="wc-location"><Globe2 size={16}/>{address||'http://localhost/'}</div>:<form className="wc-location" onSubmit={submit}>
      <span><ArrowLeft size={15}/><RefreshCw size={15}/></span>
      <input aria-label="Browser address" type="text" className={hint?'wc-inputhint':''} placeholder="Search or enter web address" autoComplete="off" spellCheck={false}/>
      {button('Go',<ArrowRight size={16}/>,'wc-go','',true)}
    </form>}
    {problem?<div className="setup-edge-failure"><Globe2 size={30}/><b>{problem.http||problem.status}</b>
      <span>{problem.message}</span><span>{problem.hint}</span></div>:<div className={loaded?'wc-iispage':'wc-edgestart'}>
      {loaded?<><Panes/><span>Windows Server</span><span>Internet Information Services</span></>:<><i className="wc-swirl"/>Microsoft Edge</>}
    </div>}
  </div>
}
function Console(){
  return <div className="wc-window wc-console">
    <WindowBar icon={<Globe2 size={15}/>}>Internet Information Services (IIS) Manager</WindowBar>
    <div className="wc-location"><Server size={15}/> WEB01</div>
    <div className="wc-consolebody">
      <div><strong>Connections</strong><span><Server size={15}/> WEB01</span><span>Application Pools</span><span>Sites</span><span>Default Web Site</span></div>
      <div><b>WEB01 Home</b>{['Authentication','Compression','Default Document','Error Pages','Logging','MIME Types'].map((name,i)=>{
        const Icon=[UserRound,ArrowUp,FileText,CircleHelp,File,FileCode2][i]
        return <div key={name}><Icon size={24}/>{name}</div>
      })}</div>
      <div><strong>Actions</strong><span>Manage Server</span><span>View Sites</span></div>
    </div>
  </div>
}

export function WindowsDesktop(props){
  return <Session key={props.index} {...props}/>
}

const roles={
  'Static Content':'Serves files such as HTML, CSS and images.',
  'Default Document':'Checks the configured filenames when the client asks for a directory.',
  'HTTP Logging':'Records requests in the site log.',
  'Request Filtering':'Checks requests against the site’s filtering rules.',
  'IIS Management Console':'Provides the local IIS Manager application.'
}
function Session({index,onSuccess,onMistake,hint,world,previous}){
  const [done,finish]=useState(false)
  const [run,openRun]=useState(false)
  const [problem,setProblem]=useState(null)
  const [values,toggle]=useState(()=>Object.fromEntries(Object.keys(roles).map(name=>[name,true])))
  const [description,describe]=useState('These are selected components of this installation. Toggle one to learn its purpose.')
  const missing=Object.keys(values).find(k=>!values[k])
  const services=world&&{values,explain:roles,description,change:name=>{
    toggle({...values,[name]:!values[name]})
    describe(name+' · '+roles[name]+(values[name]?' Re-enable it for this lab.':''))
    onMistake('')
  }}
  const view=index+Number(done)
  const target=run?'OK':targets[index]
  function success(payload){
    if(done)return
    if(world&&index===14&&missing)return onMistake('Restore '+missing+' to continue. '+roles[missing])
    finish(true)
    onSuccess(payload)
  }
  function submit(e){
    e.preventDefault()
    if(done)return
    const input=e.currentTarget.querySelector('input')
    const value=input.value.trim().toLowerCase()
    if(index===2&&value.replace(/\\$/,'')===root.toLowerCase())return success()
    if(index===18){
      if(/^(http:\/\/)?(localhost|127\.0\.0\.1)(:80)?\/?$/.test(value))return success({url:value})
      if(world)setProblem(resolveRequest(world,input.value).result)
    }
    if(index===19&&/^inetmgr(\.exe)?$/.test(value))return success()
    input.focus()
    input.select()
    onMistake(index===2?'Enter the full Windows path '+root+' in the address bar.':
      index===18?'The default site uses HTTP on port 80. Try http://localhost/ inside the lab.':'Use inetmgr to launch IIS Manager. No other commands run here.')
  }
  function button(name,content,cls='',reason='',submitButton=false){
    const current=!done&&name===target
    return <button key={name} type={submitButton?'submit':'button'} aria-label={name} title={name} aria-disabled={done||undefined}
      data-desktop-target={current||undefined}
      data-setup-target={world&&current||undefined}
      className={cls+(current&&hint?' wc-spotlight':'')}
      onClick={()=>{
        if(done||submitButton)return
        if(!current){
          if(index===4&&name==='Server Manager shortcut')return success()
          return onMistake(reason||desktopSteps[index].hint)
        }
        if(name==='Win + R')return openRun(true)
        success()
      }}>{content}</button>
  }
  const taskbar=[
    ['Start',<Panes/>],
    ['Search',<Search size={18}/>],
    ['Server Manager shortcut',<Server size={19}/>],
    ['Windows PowerShell',<SquareTerminal size={21}/>],
    ['File Explorer',<Folder size={22} fill="#ffc84c" color="#ffe5a0"/>],
    ['Microsoft Edge',<i className="wc-swirl"/>]
  ]
  const startApps=[
    ['Server Manager',Server],['Windows PowerShell',SquareTerminal],['Settings',Settings],['Task Manager',ChartNoAxesColumnIncreasing]
  ]
  const task=view===4?0:[2,3].includes(view)?4:view>=18?5:view>=5?2:-1
  return <div className="win-classroom" role="group" aria-label="Windows Server desktop simulation">
    <div className="wc-desktop">
      <div className="wc-wallpaper" aria-hidden="true"><Panes/></div>
      {view===0?<div className="wc-connect">
        <div className="wc-machine"><Monitor size={34}/><span></span></div>
        <div className="wc-cap">Remote Desktop</div>
        <h3>WEB01</h3>
        <div className="wc-host">Windows Server 2022</div>
        <div className="wc-secure"><LockKeyhole size={13}/>Private lab · Desktop Experience</div>
        {button('Connect',<>Connect <ArrowRight size={16}/></>,'wc-connect-button')}
      </div>:<>
        <div className="wc-session"><ShieldCheck size={14}/>WEB01 <span>·</span><Cable size={14}/> Private lab
          {view===19&&!run&&button('Win + R',<><Panes/>Win + R</>,'wc-hotkey')}
        </div>
        <div className="wc-work">
          {view===1&&<div className="wc-desktopicons">
            {button('Recycle Bin',<><Trash2 size={28}/>Recycle Bin</>,'','Recycle Bin holds deleted items. Use the yellow File Explorer shortcut near Start.')}
            {button('Edge desktop shortcut',<><i className="wc-swirl"/>Microsoft Edge</>,'','Edge opens web pages. To find files on disk, select the yellow folder on the taskbar.')}
          </div>}
          {[2,3,4].includes(view)&&<Explorer loaded={view>2} {...{button,submit,hint}}/>}
          {view===4&&<div className="wc-start">
            <div><Menu size={17}/><UserRound size={17}/><Cog size={17}/><Power size={17}/></div>
            <div><span>Windows Server</span>
              {startApps.map(([name,Icon])=>button(name,<><Icon size={19}/>{name}</>,'wc-app','Choose Server Manager to add Windows Server roles.'))}
            </div>
          </div>}
          {[5,17].includes(view)&&<Dashboard {...{view,button}}/>}
          {view>=6&&view<=16&&<Wizard {...{view,button,services,previous}}/>}
          {[18,19].includes(view)&&<Browser loaded={view===19} address={world?.last?.url} {...{button,submit,hint,problem}}/>}
          {view===19&&run&&<Run {...{button,submit,hint}}/>}
          {view===20&&<Console/>}
        </div>
        <div className="wc-taskbar" inert={run||view===10}>
          {taskbar.map(([name,icon],i)=>button(name,icon,task===i?'wc-running':''))}
          <div><ChevronUp size={14}/><Monitor size={14}/><Volume2 size={14}/><span>10:24 AM</span></div>
        </div>
      </>}
    </div>
  </div>
}
