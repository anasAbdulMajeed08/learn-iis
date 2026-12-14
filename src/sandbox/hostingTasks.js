import {findEntry,isFolder,sitesPath} from './disk.js'
import {hostingContext} from './hosting.js'

const statusReference='https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/health-diagnostic-performance/http-status-code'
const tlsReference='https://learn.microsoft.com/en-us/iis/manage/configuring-security/how-to-set-up-ssl-on-iis'
const logReference='https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/logfile/'

// A task opens the relevant tool. Disk writes, configuration changes, service
// controls and review choices always remain in the learner's hands.
export function hostingTask(machine,step){
  const c=hostingContext(machine)
  const {name,root,file,host,port,http,https,site}=c
  const {entries}=machine
  const manager=['iis',site?.name]
  const fields=[['Site name',name],['Physical path',root],['Port',port],['Host name',host]]
  const task=(action,launch,lines,goal,why,values=[],link)=>({action,launch,lines,goal,why,values,link})
  const request=(url,goal,why,detail,link)=>task('Test in Edge',['edge',url],
    ['Open the address in *Microsoft Edge* inside Windows Playground.',detail],goal,why,[['Address',url]],link)
  const setting=(feature,line,goal,why,link)=>task('Open '+name+' in IIS',manager,
    ['Select *'+name+'* under Sites, then open *'+feature+'* in Features View.',line],goal,why,[],link)
  switch(step.id){
    case 'server':return task('Open Server Manager',['server'],
      ['This desktop is *WEB01*, a simulated Windows server. Use the icons at the bottom to switch apps.',
       'Click *Server Manager* on the desktop. Find *Roles and features*.'],
      'Server Manager is in front.','Windows calls built-in server capabilities roles. Web Server (IIS) is the role that hosts your sites.')
    case 'localhost':{
      if(!machine.installed)return task('Open Server Manager',['server'],['Under *Web Server (IIS)* click *Install role*.','Once it shows Running, choose *Test localhost*.'],'A 200 OK page from localhost.','Installing a Windows role is similar to installing a web server package on Ubuntu.')
      if(!machine.running)return task('Open Services',['services'],['Start *World Wide Web Publishing Service* in Services.','Return to Server Manager and select *Test localhost*.'],'A 200 OK page from localhost.','W3SVC publishes the websites configured in IIS.')
      return task('Test localhost',['edge','http://localhost/'],['Check that *Web Server (IIS)* says Running.', 'Click *Test localhost* and look at the bottom of Edge for *200 OK*.'],
        'HTTP 200 from localhost on port 80.','Localhost means this machine. This first request verifies the web server before you change anything.',[['Address','http://localhost/']])
    }
    case 'services':return task('Open PowerShell',['powershell'],['Choose *PowerShell* on the desktop. Type the command below and press *Enter*.','Find *W3SVC* and *WAS* in the output.'],
      'PowerShell lists the services.','Like systemctl on Ubuntu, Get-Service reports service state. W3SVC publishes sites and WAS manages worker processes.',[['Command','Get-Service']])
    case 'sites':return task('Open PowerShell',['powershell'],['Keep *PowerShell* open. Enter the next command.','Read the site name, state, folder and address in the output.'],
      'PowerShell lists the websites.','An IIS site groups bindings and a content folder. Think of an Nginx server block with a listen address and document root.',[['Command','Get-Website']])
    case 'folder':{
      const sites=isFolder(findEntry(entries,sitesPath))
      return task('Open '+(sites?'Sites':'local disk'),['explorer',sites?sitesPath:'C:\\'],
        [sites?'In File Explorer, choose *Sites* on the left.':'In Local Disk (C:), choose *New folder*, name it *Sites* and open it.',
          'Click *New folder*, type *'+name+'* and choose *Create*.'],
        'A folder exists at '+root+'.','C:\\ is the root of a Windows drive. This folder will serve the same purpose as /var/www on a VPS.',[['Folder name',name]])
    }
    case 'file':return task(c.page?'Open in Notepad':'Open '+name+' folder',c.page?['editor',file]:['explorer',root],
      [c.page?'Open *index.html* in Notepad.':'Double-click the *'+name+'* folder. Choose *New file*, name it *index.html* and click *Create*.',
        'Type the example in Notepad or use *HTML starter*. Click *Save*.'],
      'A nonempty index.html saved to disk.','IIS can serve a default document when the browser requests / without naming a file.',[['Page','<h1>'+name+'</h1>']])
    case 'preview':return task('Open '+name+' folder',['explorer',root],
      ['Select *index.html* in File Explorer.', 'Choose *Preview in Edge*, or drag the file onto the Edge icon. Look for *Local file*.'],
      'Edge opens this file directly.','The file:/// address reads the virtual disk. It proves your file renders, but does not test IIS.',[['File',file]])
    case 'site':return task('Open IIS Manager',manager,
      [site?'Use *Basic Settings…* for the folder and pool, then *Bindings…* for the address.':'Choose *Add Website…* in the IIS Manager toolbar.',
       'Use the values below. Keep *http*, a dedicated *'+name+'* pool and Start Website enabled. Click *OK*.'],
      'The folder, dedicated pool and HTTP binding match.','A binding matches the protocol, IP address, port and host. The app pool runs your site separately from other sites.',fields)
    case 'http':return request(http,'200 OK for '+name+' / index.html.','The host name resolves inside the lab. IIS now selects a site, pool and default document.','Check that your page loads with *200 OK* instead of Local file.')
    case 'inspect':return task('Reopen HTTP page',['edge',http],['In Edge, click *Inspect* beside *200 OK*. If it is already open, close it and open it again.','Expand *Request flow* entries to trace the request to your file.'],
      'The inspector opens for the HTTP response.','HTTP.sys queues a request for the pool. A worker processes it and IIS sends the response headers and body.')
    case 'tls':return task('Open '+name+' in IIS',manager,
      [c.tlsBinding?'Open *Bindings…* and click *Edit…* beside the HTTPS address.':'In *Actions*, choose *Bindings… → Add…*. Select type *https*.','Enter the host, enable *Require Server Name Indication* and choose *Issue lab certificate* for that host or its existing certificate. Click *OK*.'],
      'An HTTPS binding with SNI and a matching certificate.','SNI lets the client indicate the host during TLS setup. The lab trusts its own certificates. Real clients need a trusted certificate covering your domain.',[['Host name',host],['Port','443']],tlsReference)
    case 'https':return request(https,'200 OK over HTTPS.','The lab checks the certificate against the requested host before processing the HTTP request.','Look for the *lock* and *200 OK*. Leave the original HTTP binding in place.',tlsReference)
    case 'ssl':return setting('SSL Settings','Select *Require SSL*. The simulator applies this immediately.','Require SSL is enabled on '+name+'.','This policy rejects insecure requests. A redirect to HTTPS would require a separate rule.',tlsReference)
    case 'reject':return request(http,'403.4 SSL required. This is expected.','IIS substatus 4 on a 403 means SSL is required. Keep this restriction enabled.','Use the *http* URL with its original port. Check for the expected refusal.',statusReference)
    case 'logging':return setting('Logging','Keep *Enable W3C logging* and *sc-status* selected. Check *time-taken*.','Future log entries record status and duration.','The access log helps distinguish slow requests from failures. W3C time-taken records elapsed milliseconds.',logReference)
    case 'compress':return setting('Compression','Select *Enable static content compression*.','Static compression is on.','Compression can save bandwidth on text responses. The simulator models the gzip header. A real server also considers file type and size.')
    case 'evidence':return request(https,'200 OK, gzip and a W3C timing entry.','Logs describe requests that happened after a setting changed. Test the site again to see fresh evidence.','Use *Inspect* and look for *Content-Encoding: gzip* and *time-taken* under W3C log. Enable *Accept gzip* if needed.',logReference)
    case 'stop':case 'restart':{
      const stop=step.id==='stop'
      const verb=stop?'Stop':'Start'
      return task('Open '+name+' in IIS',manager,[
        'Select *'+name+' → Manage Pool* in IIS Manager. Confirm that the pool is *'+name+'*.',
        'Choose *'+verb+'* under Application Pools. '+(stop?'This is an outage drill on your isolated lab site.':'Keep the same HTTPS address for the recovery test.')],
        name+' pool is '+(stop?'stopped.':'running.'),stop?'Stopping a pool interrupts every site using it. Only perform this drill in the simulator.':'A started pool can accept work again. A successful request is the test that recovery worked.')
    }
    case 'outage':return request(https,'503 Service Unavailable. This is expected.','The site can be started while its pool is stopped. Check the pool state before changing bindings.','Confirm *503* in Edge. Leave the site itself started.',statusReference)
    case 'recovery':return request(https,'The same HTTPS endpoint returns 200 OK.','Confirm the user-facing page, certificate and response after recovery. The next stage covers what a live deployment still needs.','Retest the same address with TLS, logging and compression still enabled.',statusReference)
  }
}

export function troubleshooting(machine,step){
  const {world,installed,running}=machine
  const {site,pool,bound,ownsPool,name,folder,root,saved,secure,settings,logging}=hostingContext(machine)
  const last=world.last
  if(step.stage===5||step.id==='server')return
  if(step.id==='localhost'&&(!installed||!running))return
  if(!installed)return ['Install the Web Server (IIS) role in Server Manager.','server']
  if(!running)return ['Start W3SVC in Services to resume web publishing.','services']
  if(step.id==='localhost'&&last&&last.host==='localhost'&&last.status!=='200 OK')
    return [last.status+'. Check Default Web Site, its binding on port 80, its files and DefaultAppPool.','iis','Default Web Site']
  if(step.stage<2||step.id==='folder')return
  if(!folder)return ['Re-create '+root+' in File Explorer.','explorer',sitesPath]
  if(step.id==='file')return
  if(!saved)return ['Save a nonempty index.html inside '+root+'.','explorer',root]
  if(step.id==='preview')return
  if(site&&!ownsPool)return ['Use a dedicated pool named '+name+'. Create it under Application Pools if necessary, then assign it in Basic Settings.','iis',site.name]
  if(!bound&&(site||step.id!=='site'))return ['Review '+name+' in IIS. Check Basic Settings and the HTTP binding against the values in the site step.','iis',site?.name]
  if(!site)return
  if(!site.running)return ['Start the website in Actions. The site and pool have independent controls.','iis',site.name]
  if(step.id==='outage'&&pool.running)return ['Stop only the '+name+' pool again, then repeat the HTTPS request.','iis',site.name]
  if(!pool.running&&!['restart','outage'].includes(step.id))return ['Choose Manage Pool and start '+name+' before testing.','iis',site.name]
  if(step.stage>=3&&step.id!=='tls'&&!secure)return ['Check the hostname, certificate and port 443 in Bindings.','iis',site.name]
  if(['http','inspect'].includes(step.id)&&settings.ssl)return ['This lab checks HTTP first. Clear Require SSL on this lab site, then retry.','iis',site.name]
  if(['reject','recovery'].includes(step.id)&&!settings.ssl)return ['Re-enable Require SSL in SSL Settings for '+name+'.','iis',site.name]
  if(['evidence','recovery'].includes(step.id)&&(!logging||!settings.static))return ['Check W3C logging, sc-status, time-taken and static compression.','iis',site.name]
  if(step.id==='evidence'&&last?.site===site.name&&last.status==='200 OK'&&last.protocol==='https'&&!last.headers.includes('Content-Encoding: gzip'))return ['Open Inspect and enable Accept gzip. Refresh the secure page.','edge']
  if(step.app==='edge'&&last?.site===site.name&&last.status==='200 OK'&&last.file?.toLowerCase()!=='index.html')return ['IIS served '+last.file+'. Move index.html to the top of Default Document, then test the site root again.','iis',site.name]
  if(step.app==='edge'&&last?.site===site.name&&/^(401|404|403\.14)/.test(last.status))return [last.status+'. '+(last.hint||'Review Authentication and Default Document.'),'iis',site.name]
}
