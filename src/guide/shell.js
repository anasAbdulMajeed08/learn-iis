// The terminal is a closed teaching exercise. Only these read-only examples have outputs.
export const shellSteps=[
  {
    title:'Find your working folder', ubuntu:'pwd prints your current directory.',
    instruction:'Type Get-Location in the terminal and press Enter. You can also insert the command below.',
    why:'From Start, search for Windows PowerShell. On this practice server it is already open as administrator. PS marks the prompt. Type only the command after the > sign.',
    command:'Get-Location',aliases:['pwd','gl'],
    output:'Path\n----\nC:\\Users\\LabAdmin',
    question:'What does the output tell you?',choices:['The website root','Your current folder','The IIS configuration folder'],answer:1,
    success:'A drive letter and backslash start an absolute Windows path. Your home folder is independent of the website root.'
  },
  {
    title:'Move to the content folder',ubuntu:'cd /var/www/html moves to one common web root on Ubuntu.',
    instruction:'Use Set-Location to go to C:\\inetpub\\wwwroot. Look at the prompt after the command runs.',
    why:'The default IIS site in this lab uses the wwwroot folder. Another site can use a different drive or folder. Set-Location changes where subsequent relative paths start.',
    command:'Set-Location C:\\inetpub\\wwwroot',aliases:['cd C:\\inetpub\\wwwroot','sl C:\\inetpub\\wwwroot'],
    output:'',question:'Why is there no line of output?',choices:['The folder is empty','The site is stopped','The prompt now shows the new folder'],answer:2,
    success:'The working directory changed. That operation leaves the IIS configuration untouched.'
  },
  {
    title:'Inspect the actual filenames',ubuntu:'ls -la displays directory entries, including hidden names.',
    instruction:'List the files in wwwroot with Get-ChildItem. The training image has the IIS welcome files.',
    why:'File Explorer can hide file name extensions. PowerShell displays the complete names. This helps you spot a page accidentally saved as index.html.txt.',
    command:'Get-ChildItem',aliases:['dir','ls','gci'],
    output:'    Directory: C:\\inetpub\\wwwroot\n\nMode      Length Name\n----      ------ ----\n-a----       703 iisstart.htm\n-a----     99710 iisstart.png',
    question:'Which file contains the markup for the welcome page?',choices:['iisstart.htm','iisstart.png','index.html.txt'],answer:0,
    success:'The .htm file contains the page. The .png file is an image. Later you will choose the document that IIS serves at /.'
  },
  {
    title:'Check the web server role',ubuntu:'dpkg -l nginx checks an installed package. Running the service is a separate check.',
    instruction:'Run Get-WindowsFeature Web-Server. Read the Install State column.',
    why:'On Windows Server, IIS is a role. A role can contain optional role services. Get-WindowsFeature is part of the ServerManager module.',
    command:'Get-WindowsFeature Web-Server',
    output:'Display Name         Name         Install State\n------------         ----         -------------\n[X] Web Server (IIS) Web-Server       Installed',
    question:'Does Installed prove the site responds?',choices:['Yes, all sites are healthy','No, check services and make a request'],answer:1,
    success:'You have verified the role. Next you will check the services that support it.'
  },
  {
    title:'Check the services',ubuntu:'systemctl status nginx shows a Linux service and its state.',
    instruction:'Ask for WAS and W3SVC together. The comma supplies two service names.',
    why:'Windows Process Activation Service (WAS) manages worker activation. World Wide Web Publishing Service (W3SVC) configures HTTP listening with HTTP.sys. You can also view services by opening services.msc from Run.',
    command:'Get-Service WAS,W3SVC',aliases:['Get-Service W3SVC,WAS','Get-Service -Name WAS,W3SVC'],
    output:'Status   Name     DisplayName\n------   ----     -----------\nRunning  WAS      Windows Process Activation Service\nRunning  W3SVC    World Wide Web Publishing Service',
    question:'Which service activates a worker process?',choices:['W3SVC','The Windows desktop','WAS'],answer:2,
    success:'WAS handles activation. Both services are running here, but an individual site or application pool could still be stopped.'
  },
  {
    title:'Read a PowerShell pipeline',ubuntu:'A common Bash pipeline sends text to tools like grep or awk.',
    instruction:'Use the vertical bar | to pass the two service objects into Select-Object. Keep only Name and Status.',
    why:'PowerShell cmdlets typically pass objects along a pipeline. An object has named properties, so you can pick Status without counting spaces in a table.',
    command:'Get-Service WAS,W3SVC | Select-Object Name,Status',
    output:'Name    Status\n----    ------\nWAS     Running\nW3SVC   Running',
    question:'What did Select-Object change?',choices:['The properties shown in the result','The startup type of each service','The operating system account'],answer:0,
    success:'The result has two properties. The services were only read. Verb-Noun names help distinguish Get, Select, Set and Remove operations.'
  },
  {
    title:'Find the site in IIS',ubuntu:'A server block connects a listen address and server name to a root directory.',
    instruction:'Read the site inventory with Get-Website. Match the path to the folder you explored earlier.',
    why:'The lab includes IIS Management Scripts and Tools and the WebAdministration module in Windows PowerShell 5.1. Its commands let you inspect the same objects you will see in IIS Manager.',
    command:'Get-Website',
    output:'Name              ID State    Physical Path        Bindings\n----              -- -----    -------------        --------\nDefault Web Site   1 Started  C:\\inetpub\\wwwroot   http *:80:',
    question:'What does the 80 in the binding represent?',choices:['The worker ID','The HTTP port','The number of connections'],answer:1,
    success:'This binding uses HTTP on port 80, all unassigned IP addresses and a blank host name. You will create a separate binding for Beacon.'
  },
  {
    title:'Read access permissions',ubuntu:'ls -l and getfacl help you check who can read content.',
    instruction:'Run Get-Acl on the current folder. The dot means “here”. Review the sample access list.',
    why:'An access control list (ACL) is a list of rules about users and groups. A Windows file system such as NTFS can grant different rights to several identities and inherit rules from a parent folder.',
    command:'Get-Acl . | Format-List Owner,AccessToString',
    output:'Owner          : BUILTIN\\Administrators\nAccessToString : BUILTIN\\Administrators Allow  FullControl\n                 IIS APPPOOL\\DefaultAppPool Allow  ReadAndExecute',
    question:'What may the named application pool identity do under the displayed rule?',choices:['Change folder permissions','Edit the home page','Read and execute content'],answer:2,
    success:'This example grants read and execute. Actual access also depends on group memberships, inherited rules and which identity IIS uses to open the file.'
  },
  {
    title:'Test an HTTP response',ubuntu:'curl -I http://localhost/ fetches response headers.',
    instruction:'Use curl.exe to request only the headers of the local default site. Find the status code.',
    why:'Windows PowerShell 5.1 can resolve curl as an alias for Invoke-WebRequest. The .exe suffix selects the curl program on this image. The loopback address points to the server you are currently using.',
    command:'curl.exe -I http://localhost/',
    output:'HTTP/1.1 200 OK\nContent-Type: text/html\nContent-Length: 703\nServer: Microsoft-IIS/10.0',
    question:'What have you verified so far?',choices:['The server answered locally','Public DNS works','A remote visitor can connect over HTTPS'],answer:0,
    success:'A local response isolates the web service from external routing, DNS and firewall rules. A separate client would be needed to prove public reachability.'
  },
  {
    title:'Read the request log',ubuntu:'tail -n 2 /var/log/nginx/access.log shows the latest lines in a typical access log.',
    instruction:'Use Get-Content with -Tail 2 on a training log file. Read the fields, then the row underneath.',
    why:'W3SVC1 identifies the default site with numeric ID 1 in this per-site logging example. The last two lines come from a small sample. Real log names, fields and flush times vary.',
    command:'Get-Content C:\\inetpub\\logs\\LogFiles\\W3SVC1\\u_ex260115.log -Tail 2',
    output:'#Fields: date time cs-method cs-uri-stem sc-status sc-substatus\n2026-01-15 09:30:00 HEAD / 200 0',
    question:'Why does this request say HEAD?',choices:['The site has an error','curl.exe -I requested headers only','Every IIS request uses HEAD'],answer:1,
    success:'You can now trace a request from a known host to a site, a folder and a log. Next you will follow a GET request through IIS itself.'
  }
]

export const promptFor=i=>i<2?'C:\\Users\\LabAdmin':'C:\\inetpub\\wwwroot'
const normalized=s=>s.trim().toLowerCase().replace(/\s+/g,' ').replace(/\s*([,|])\s*/g,'$1').replaceAll('"','').replaceAll("'",'').replace(/\\$/,'')
export function checkCommand(step,input){
  const value=normalized(input)
  // PowerShell names are case-insensitive, but curl switches are not.
  if(step.command.startsWith('curl.exe ')&&/(^|\s)-i(\s|$)/.test(input.replaceAll('"','').replaceAll("'",'')))return 'Use uppercase -I for a HEAD request. Lowercase -i includes headers with the response body and still sends GET here.'
  if([step.command,...step.aliases||[]].some(cmd=>normalized(cmd)===value))return ''
  if(!value)return 'Enter a command first. Use Insert command if you want a starting point.'
  if(/^ps |^[$#>]/.test(value))return 'Leave out the prompt. Start with the command itself.'
  if(value.startsWith('sudo '))return 'This simulated console already has administrator rights. Omit sudo.'
  if(value.startsWith('curl '))return 'Use curl.exe to call the executable explicitly in Windows PowerShell.'
  if(value.startsWith('systemctl'))return 'On this server use Get-Service with the Windows service names.'
  if(value.includes('/var/')||value.includes('/etc/'))return 'Use the Windows drive and folder names shown in the exercise.'
  if(step.command.includes('|')&&!value.includes('|'))return 'Include the pipeline after the first command. Use | to pass the result to the next command.'
  return 'This simulator checks the example for this step. Compare the command name, spaces, hyphens and arguments, or insert the example.'
}
