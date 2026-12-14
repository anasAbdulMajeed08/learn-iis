// Local, deterministic IIS teaching model. No filesystem operations or network calls.
export const server='WEB01'
export const pools='Application Pools'
export const sites='Sites'
export const beacon='Beacon'
export const firstSite='Default Web Site'
export const folder='C:\\Sites\\Beacon'
export const release='C:\\Sites\\Beacon-v2'
export const loopback='127.0.0.1'
export const certs=['shop.beacon.test','api.beacon.test']
export const pattern='^books/([0-9]+)$'
export const destination='detail.aspx?id={R:1}'
export const blankBinding={type:'http',ip:loopback,port:'8088',host:'',cert:'',sni:false}
export const settingNames=['Authentication','Compression','Default Document','HTTP Response Headers','Logging','MIME Types','Request Filtering','SSL Settings','URL Rewrite']
export const catalog={
  'Authentication':'Choose how clients establish an identity before IIS checks access.',
  'Compression':'Choose which responses can be compressed. A client must also advertise support.',
  'Default Document':'IIS tries these files in order when the request targets a directory.',
  'HTTP Response Headers':'Review additional headers sent to the browser.',
  'Logging':'Choose a file format and record the fields needed to investigate each request.',
  'MIME Types':'Associate static file extensions with the media type sent in the response.',
  'Request Filtering':'Review denied file extensions. A filtering rule is checked before a static file is served.',
  'SSL Settings':'Require an encrypted connection for the selected content.',
  'URL Rewrite':'Route a public path to a different handler internally. This course assumes the URL Rewrite extension is installed.',
  'Worker Processes':'Find which worker belongs to each active application pool. A recycle can replace a process without changing its pool name.',
  'Server Certificates':'Review the certificates installed on this server. The lab assumes a trusted local issuer.',
  'Configuration Editor':'Inspect selected settings at the current scope. This preview is read-only.',
  'Handler Mappings':'These mappings associate incoming requests with the code that handles them.',
  'Modules':'Inspect components that participate in processing a request.',
  'Error Pages':'Read common IIS status codes and their meanings.',
  'ISAPI Filters':'Legacy extensions can intercept request processing. This lab uses no ISAPI filters.',
  'Output Caching':'Inspect response caching policy. This exercise has no explicit output cache profiles.',
  'Feature Delegation':'Read which settings a site administrator can change in this example.',
  'Directory Browsing':'Display a directory listing when no default document is available. This lab keeps directory listings off.'
}
export const inherited={
  'Anonymous Authentication':true,'Windows Authentication':false,
  documents:['index.html','home.html','Default.htm'],
  mime:[['.html','text/html'],['.htm','text/html'],['.css','text/css'],['.png','image/png']],
  headers:[['X-Content-Type-Options','nosniff']],
  denied:['.config','.cs','.vb'], ssl:false, static:false,dynamic:false,
  logFormat:'W3C',logFields:['date','time','cs-method','cs-uri-stem','sc-status'],rules:[]
}
export function newSite(name,root,binding,pool=name){
  return {name,root,pool,running:true,bindings:[binding],settings:{}}
}
export function newPool(name,pid=null){
  return {name,pid,running:true,mode:'Integrated',runtime:'v4.0',identity:'ApplicationPoolIdentity',idle:20}
}
export function initialWorld(task){
  const primary=newSite(firstSite,'C:\\inetpub\\wwwroot',{...blankBinding,ip:'*',port:'80'},'DefaultAppPool')
  const demo=newSite(beacon,folder,{...blankBinding})
  if(task===7)demo.bindings=[{...blankBinding,type:'https',host:certs[0],port:'443',cert:certs[0],sni:true}]
  return {
    pools:[newPool('DefaultAppPool',2340),...task===2?[]:[newPool(beacon,4120)]],
    sites:task===2?[primary]:[primary,demo], defaults:inherited, pid:5000, visits:[],last:null
  }
}
export const config=(w,site)=>({...w.defaults,...site?.settings})
export const replaceByName=(list,name,patch)=>list.map(s=>s.name===name?{...s,...patch}:s)
export const address=b=>b.type+'://'+(b.host|| (b.ip==='*'?'localhost':b.ip))+((b.type==='https'?'443':'80')===b.port?'':':'+b.port)
export const validRoot=s=>/^[a-z]:\\[^<>:"|?*]+$/i.test(s)
export function validateBinding(world,binding,existing){
  if(!/^\d{1,5}$/.test(binding.port)||+binding.port<1||+binding.port>65535)return 'Use a port from 1 through 65535.'
  if(binding.host&&!/^[a-z\d]([a-z\d.-]*[a-z\d])?$/i.test(binding.host))return 'Enter a host name without a scheme, port or path.'
  if(binding.type==='https'&&!binding.cert)return 'Choose an SSL certificate.'
  if(binding.sni&&!binding.host)return 'Server Name Indication needs a host name.'
  const peers=world.sites.flatMap(s=>s.bindings).filter(b=>b!==existing&&b.type===binding.type&&b.ip===binding.ip&&+b.port===+binding.port)
  if(binding.type==='https'&&!binding.sni&&peers.some(b=>!b.sni&&b.cert!==binding.cert))return 'This address already has a certificate. Use SNI with a host name to choose a different certificate.'
  const dup=peers.some(b=>b.host.toLowerCase()===binding.host.toLowerCase())
  return dup?'This exact binding already exists. Change the IP address, port or host name.':''
}
export function files(site){
  if(site.sample)return ['index.html','home.html','app.css','planet.glb','detail.aspx','web.config']
  if(site.root.toLowerCase()==='c:\\inetpub\\wwwroot')return ['iisstart.htm','iisstart.png']
  if(site.root.toLowerCase()===release.toLowerCase())return ['index.html','app.css','web.config']
  if(site.root.toLowerCase()!==folder.toLowerCase())return []
  return ['index.html','home.html','app.css','planet.glb','detail.aspx','web.config']
}
function sampleFile(site,file,documents){
  const content=files(site)
  const onDisk=name=>content.find(f=>f.toLowerCase()===name.toLowerCase())
  if(file)return onDisk(file)
  return onDisk(documents.find(onDisk)||'iisstart.htm')??null
}
// Use a fixed example clock for standalone exercises. The interactive browser
// supplies the time of the request and the duration of its server stages.
export function w3cLog(cfg,result,now,elapsed=17){
  if(cfg.logFormat!=='W3C'||!result.http||result.http.startsWith('503'))return
  const date=new Date(now??'2026-01-15T09:30:00Z')
  const stamp=Number.isFinite(date.getTime())?date.toISOString():'2026-01-15T09:30:00Z'
  const [code,substatus='0']=result.status.split(' ')[0].split('.')
  const fields={
    date:stamp.slice(0,10),time:stamp.slice(11,19),'cs-method':'GET',
    'cs-uri-stem':result.path.split('?')[0],'sc-status':code,'sc-substatus':substatus,
    'time-taken':elapsed,'sc-win32-status':0
  }
  return '#Fields: '+cfg.logFields.join(' ')+'\n'+cfg.logFields.map(f=>fields[f]??'-').join(' ')
}
export function request(w,site,b,path='/',options={}){
  const pool=w.pools.find(p=>p.name===site.pool)
  const cfg=config(w,site)
  const result={site:site.name,root:site.root,url:address(b)+path,path,host:options.host??b.host,protocol:b.type}
  function finish(status,message,headers=[]){
    // IIS records substatus codes in logs, while the HTTP status is three digits.
    const match=status.match(/^(\d{3})(?:\.(\d+))? /)
    if(!match)return {...result,status,message,headers}
    const code=match[1]
    const http=({'401':'401 Unauthorized','403':'403 Forbidden','404':'404 Not Found'})[code]||status
    const response={...result,status,http,message,headers}
    if(!options.deferLog)response.log=w3cLog(cfg,response,options.now)
    return response
  }
  if(!site.running)return finish('Site stopped','Start this site before testing it.')
  if(b.type==='https'&&result.host!==(options.certificate??b.cert))return finish('TLS name mismatch','The simulated certificate does not cover the selected host. No HTTP request was sent.')
  if(!pool?.running)return finish('503 Service Unavailable','The application pool is stopped.')
  if(cfg.ssl&&b.type!=='https')return finish('403.4 SSL required','The site requires HTTPS. Test an HTTPS binding.')
  let file
  try{file=decodeURIComponent(path.slice(1).split('?')[0])}
  catch{return finish('400 Bad Request','The path contains invalid URL encoding.')}
  const denied=name=>cfg.denied.includes(name.slice(name.lastIndexOf('.')).toLowerCase())
  if(denied(file))return finish('404.7 File extension denied','Request Filtering blocked this extension.')
  if(!cfg['Anonymous Authentication']){
    if(!cfg['Windows Authentication'])return finish('401.2 Unauthorized','There is no active authentication method in this lab.')
    if(!options.identity)return finish('401 Unauthorized','IIS challenges the browser to provide a Windows identity. This simulated client has no credentials.',['WWW-Authenticate: Negotiate','WWW-Authenticate: NTLM'])
    result.authenticated=true
  }
  const rule=cfg.rules.find(r=>r.match===pattern && /^books\/[0-9]+$/.test(file))
  if(rule){
    result.rewrite=rule.target.replace('{R:1}',file.split('/')[1]).replace('{R:0}',file)
    file=result.rewrite.split('?')[0]
  }
  // The desktop supplies a virtual disk. Guided labs use fixed example files.
  file=(options.findFile||sampleFile)(site,file,cfg.documents)
  if(file===null)return finish('403.14 Forbidden','No default file matched and directory browsing is disabled.')
  if(!file)return finish('404 Not Found','No matching file in '+site.root)
  if(denied(file))return finish('404.7 File extension denied','Request Filtering blocked this extension.')
  const ext=file.substring(file.lastIndexOf('.')).toLowerCase()
  const dynamic=ext==='.aspx'&&!options.findFile
  const type=dynamic?'text/html':cfg.mime.find(([e])=>e===ext)?.[1]
  if(!type)return finish('404.3 MIME restriction','The static file exists, but its extension is not mapped.')
  result.file=file
  const headers=['Content-Type: '+type,...cfg.headers.map(row=>row.join(': '))]
  if((dynamic?cfg.dynamic:cfg.static)&&type.startsWith('text/')&&options.gzip!==false)headers.push('Content-Encoding: gzip')
  if(options.findFile)return finish('200 OK','Served '+file,headers)
  const book=file==='detail.aspx'&&new URLSearchParams((result.rewrite||path).split('?')[1]).get('id')
  const label=file==='detail.aspx'?'Book '+(book||'catalog'):file==='home.html'?'Home page':file==='index.html'?'Welcome to '+site.name:file
  return finish('200 OK',label+(site.root.toLowerCase()===release.toLowerCase()?' · Release 2':'') ,headers)
}
