import {findEntry,normalizePath,isFolder,listDir,basename,mkdir,writeFile,validDisk} from './disk.js'
import {newSite,validateBinding,blankBinding,address,replaceByName} from '../manager/engine.js'
import {serviceChange} from './machine.js'
import {visit} from './serve.js'

const help=String.raw`Windows Playground  /  supported commands
    pwd     cd C:\Sites     ls     mkdir Demo
    Set-Content C:\Sites\Demo\index.html "<h1>Hello IIS</h1>"
    Get-Content C:\Sites\Demo\index.html
    explorer .     notepad C:\Sites\Demo\index.html     inetmgr
    Get-WindowsFeature Web-Server     Install-WindowsFeature Web-Server
    Get-Service      Start-Service W3SVC     Stop-Service W3SVC
    New-Website -Name Demo -PhysicalPath C:\Sites\Demo -Port 8081
    Get-Website      Start-Website Demo     Stop-Website Demo
    Get-WebBinding   Get-WebAppPoolState Demo
    Stop-WebAppPool Demo     Start-WebAppPool Demo     Restart-WebAppPool Demo
    Invoke-WebRequest http://localhost:8081
    hostname     whoami     cls     exit
Quote paths with spaces. Use ↑ and ↓ for history. Commands run only on WEB01.`
const same=(a,b)=>a.toLowerCase()===b?.toLowerCase()
const fail=msg=>{throw Error(msg)}
const siteInfo=s=>[s.name,s.running?'Started':'Stopped',s.root,s.bindings.map(address).join(', ')].join('    ')

// Recognise a small vocabulary, never evaluate input or run a host command.
export function runCommand(machine,cwd,command){
  const {world,entries,trash,installed}=machine
  const [verb,...args]=command.trim().match(/"[^"]*"|'[^']*'|[^\s"']+/g)?.map(t=>t.replace(/^(["'])(.*)\1$/,'$2'))||[]
  const cmd=verb?.toLowerCase()
  const option=(name,fallback)=>{
    const i=args.findIndex(a=>same(a,'-'+name))
    return i<0?fallback:args[i+1]
  }
  const name=option('Name',args[0])
  const path=()=>normalizePath(option('Path',args[0]||'.'),cwd)
  const output=text=>({text})
  const change=(patch,text='')=>({patch,text})
  const files=next=>validDisk(next,trash)?change({entries:next}):fail('Virtual drive full. Empty the Recycle Bin first.')
  switch(cmd){
    case undefined:return output('')
    case 'help':case 'get-help':case '?':return output(help)
    case 'cls':case 'clear':case 'clear-host':return {clear:true}
    case 'exit':return {exit:true}
    case 'hostname':return output('WEB01')
    case 'whoami':return output('web01\\admin')
    case 'pwd':case 'gl':case 'get-location':return output(cwd)
    case 'ls':case 'dir':case 'gci':case 'get-childitem':
      return output('Directory: '+path()+'\n'+listDir(entries,path()).map(e=>(isFolder(e)?'d----':'-a---')+'    '+basename(e.path)).join('\n'))
    case 'cd':case 'sl':case 'set-location':{
      const entry=findEntry(entries,path())
      if(!isFolder(entry))fail('Cannot find directory '+path())
      return {cwd:entry.path}
    }
    case 'mkdir':case 'md':case 'new-item':{
      const type=option('ItemType',cmd==='new-item'?'File':'Directory')
      if(same(type,'Directory'))return files(mkdir(entries,path()))
      if(!same(type,'File')||findEntry(entries,path()))fail('Choose a new file name or specify -ItemType Directory.')
      return files(writeFile(entries,path(),option('Value','')))
    }
    case 'cat':case 'type':case 'gc':case 'get-content':{
      const f=findEntry(entries,path())
      if(!f||isFolder(f))fail('Cannot read file '+path())
      return output(f.text)
    }
    case 'set-content':{
      const value=option('Value',args.length===2?args[1]:undefined)
      if(value===undefined)fail('Use Set-Content path "page text"')
      return files(writeFile(entries,path(),value))
    }
    case 'inetmgr':case 'inetmgr.exe':return {open:['iis']}
    case 'explorer':case 'explorer.exe':return {open:['explorer',path()]}
    case 'notepad':case 'notepad.exe':return {open:['editor',args.length?path():'new']}
    case 'get-windowsfeature':case 'install-windowsfeature':
      if(name&&!same(name,'Web-Server'))fail('This machine models the Web-Server role.')
      if(cmd==='install-windowsfeature')return change(installed?{}:serviceChange(machine,'role','start'),'Success    Web Server (IIS)    No restart needed')
      return output('Web-Server    Web Server (IIS)    '+(installed?'Installed':'Available'))
    case 'curl':case 'iwr':case 'invoke-webrequest':{
      const {world:next,result,body}=visit(machine,option('Uri',args[0]))
      return change({world:next},[result.status,...result.headers,body??result.message].join('\n'))
    }
  }
  if(!installed)fail('IIS is unavailable. Try Install-WindowsFeature Web-Server or type help.')
  if(cmd==='get-service'||cmd==='gsv'){
    const services=['W3SVC','WAS'].filter(s=>!name||same(s,name))
    if(!services.length)fail('Supported services are W3SVC and WAS.')
    return output(services.map(s=>s+'    '+((s==='WAS'?machine.was:machine.running)?'Running':'Stopped')).join('\n'))
  }
  if(/^(start|stop|restart)-service$/.test(cmd)){
    const service=name?.toUpperCase()
    if(!['W3SVC','WAS'].includes(service))fail('Specify W3SVC or WAS.')
    if(service==='WAS'&&cmd==='stop-service'&&machine.running)fail('Stop W3SVC first.')
    return change(serviceChange(machine,service,cmd.split('-')[0]))
  }
  if(cmd==='new-website'){
    const root=findEntry(entries,option('PhysicalPath'))
    if(!isFolder(root)||!name||name.startsWith('-')||/[\\/:*?"<>|\x00-\x1f]/.test(name)||name.length>64||name!==name.trim()||name.endsWith('.'))fail('Use -Name Demo -PhysicalPath C:\\Sites\\Demo -Port 8081 with an existing folder.')
    if(world.sites.some(s=>same(s.name,name))||world.sites.length>=40)fail('Duplicate website or 40 site limit reached.')
    const b={...blankBinding,ip:option('IPAddress','*'),port:String(Number(option('Port','80'))),host:option('HostHeader','').toLowerCase()}
    const problem=validateBinding(world,b)
    if(problem)fail(problem)
    if(!['*','127.0.0.1'].includes(b.ip)||b.host.length>253||b.host.includes('..'))fail('Use a local host name and * or 127.0.0.1.')
    const pool=world.pools.find(p=>same(p.name,option('ApplicationPool','DefaultAppPool')))
    if(!pool)fail('Create the application pool in IIS Manager first.')
    const s=newSite(name,root.path,b,pool.name)
    return change({world:{...world,sites:[...world.sites,s]}},siteInfo(s))
  }
  if(cmd==='get-website'||cmd==='get-webbinding'){
    const list=world.sites.filter(s=>!name||same(s.name,name))
    return output(list.map(siteInfo).join('\n')||'No matching sites.')
  }
  const action=/^(start|stop|restart|get)-(website|webapppool|webapppoolstate)$/.exec(cmd)
  if(action){
    const key=action[2]==='website'?'sites':'pools'
    const match=world[key].find(s=>same(s.name,name))
    if(!match)fail('No matching '+(key==='sites'?'site':'pool')+'.')
    if(action[1]==='get')return output(match.running?'Started':'Stopped')
    const update={running:action[1]!=='stop'}
    if(key==='pools'&&(action[1]==='restart'||!update.running))update.pid=null
    return change({world:{...world,[key]:replaceByName(world[key],match.name,update)}})
  }
  fail('Unsupported command. Type help for the available commands.')
}
