const vm = 'Use your own admin account on a disposable, offline Windows Server VM with IIS 10.'
const beacon = vm + ' Keep module 2’s Beacon site on loopback only.'
const appcmd = String.raw`%SystemRoot%\System32\inetsrv\appcmd.exe`
const page = 'curl.exe --noproxy "*" -i http://127.0.0.1:8088/index.html'

export default [
  {
    title: 'Find the components of IIS',
    requires: vm + ' You’ll need Desktop Experience, IIS Manager, Windows PowerShell and a sample site.',
    steps: [
      {
        task: 'Open Windows PowerShell as administrator and run Get-Service WAS,W3SVC | Select-Object Name,DisplayName,Status',
        observe: 'On a running web server, both services normally show Running. WAS manages activation and W3SVC coordinates HTTP service.',
      },
      {
        task: 'Run inetmgr and expand the local server in the Connections pane. Locate Application Pools and Sites.',
        observe: 'The two branches separate process configuration from the sites that receive requests.',
      },
      {
        task: 'Select Sites and record one site’s name, ID, state and binding. Select the site, inspect Basic Settings, then cancel.',
        observe: 'The root application points to a pool and a physical path. A site can be Started even when its pool has no worker running.',
      },
    ],
    reflection: 'Which part listens for HTTP traffic, which manages worker activation, and where did you find the content path?',
    reference: ['IIS architecture', 'https://learn.microsoft.com/en-us/iis/get-started/introduction-to-iis/introduction-to-iis-architecture'],
  },
  {
    title: 'Serve a page on loopback',
    requires: vm + ' Take a VM checkpoint first. Use IIS Manager, curl.exe and free port 8088. If you already built Beacon in the lesson, verify its binding and skip to the last step.',
    steps: [
      {
        task: 'In elevated Windows PowerShell, run Get-WindowsFeature Web-Server,Web-Static-Content,Web-Default-Doc,Web-Mgmt-Console',
        observe: 'All four should show Installed. Use a prepared lab image if anything is missing.',
      },
      {
        task: String.raw`Create a new, empty C:\Sites\Beacon folder. In Notepad, save <h1>Beacon is online</h1> as index.html there using All Files. Leave existing files untouched.`,
        observe: 'With file name extensions visible, the folder contains index.html with no extra .txt suffix.',
      },
      {
        task: String.raw`In IIS Manager, choose Sites → Add Website. Set the name and new pool to Beacon, path to C:\Sites\Beacon, type to HTTP, IP to 127.0.0.1 and port to 8088. Leave Host name blank. Verify the explicit loopback IP before confirming.`,
        observe: 'Beacon starts with a 127.0.0.1:8088 binding. Keep this site for the remaining exercises and revert the disposable VM checkpoint when finished.',
      },
      {
        task: page,
        observe: 'A 200 response includes the Beacon heading. If it fails, check the binding, filename and read access before continuing.',
      },
    ],
    reflection: 'Which setting confines this site to the VM’s IPv4 loopback interface?',
    reference: ['Set up a site in IIS', 'https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/'],
  },
  {
    title: 'Map a URL to a file',
    requires: beacon + ' Open an elevated Command Prompt with IIS Management Scripts and Tools installed.',
    steps: [
      {
        task: appcmd + ' list site "Beacon"',
        observe: 'Find http/127.0.0.1:8088: in the binding list. The blank final field means this binding has no required host name.',
      },
      {
        task: appcmd + ' list app /site.name:Beacon',
        observe: 'The root application Beacon/ names its application pool. The trailing slash denotes the root path.',
      },
      {
        task: appcmd + ' list vdir /app.name:Beacon/',
        observe: String.raw`The root virtual directory points to C:\Sites\Beacon. Append index.html to predict the full path for /index.html.`,
      },
      {
        task: page,
        observe: String.raw`Compare the response body with the output of type C:\Sites\Beacon\index.html in Command Prompt. The heading should match.`,
      },
    ],
    reflection: 'If the folder moved but the public URL stayed the same, which mapping would you inspect?',
    reference: ['Sites, applications and virtual directories', 'https://learn.microsoft.com/en-us/iis/get-started/planning-your-iis-architecture/understanding-sites-applications-and-virtual-directories-on-iis'],
  },
  {
    title: 'Match a pool to a process',
    requires: beacon + ' Use IIS Manager, curl.exe and an elevated Command Prompt with AppCmd.',
    steps: [
      {
        task: 'Open Application Pools → Beacon → Advanced Settings. Record Start Mode, Identity and Idle Time-out, then cancel.',
        observe: 'OnDemand permits a worker to start when needed. ApplicationPoolIdentity gives the pool its own virtual account.',
      },
      {
        task: appcmd + ' list wps /apppool.name:Beacon',
        observe: 'Record any worker process ID. An idle pool may have no current worker, and the earlier site test may have left one running.',
      },
      {
        task: page + '?worker=1',
        observe: 'Immediately repeat the worker query. A successful uncached request normally leaves a Beacon worker running. A warm pool may retain its earlier process ID.',
      },
      {
        task: 'In Task Manager → Details, match the process ID from AppCmd to the executable name.',
        observe: 'The IIS worker is w3wp.exe. If the process has exited, refresh the mapping before comparing.',
      },
    ],
    reflection: 'Why can a Started pool have zero workers now and one worker after a request?',
    reference: ['Inspect worker processes with AppCmd', 'https://learn.microsoft.com/en-us/iis/get-started/getting-started-with-iis/getting-started-with-appcmdexe'],
  },
  {
    title: 'Trace an inherited default',
    requires: beacon + ' Use IIS Manager, curl.exe and an elevated Command Prompt with AppCmd.',
    steps: [
      {
        task: 'In IIS Manager open Default Document first at the server, then at Beacon. Record the order and Entry Type for index.html. Leave the list unchanged.',
        observe: 'A fresh Beacon site inherits its list. The first matching file in the ordered list wins.',
      },
      {
        task: appcmd + ' list config "Beacon/" /section:system.webServer/defaultDocument /config:*',
        observe: 'The effective section includes inherited values. Check enabled and find index.html even if the folder has no Web.config.',
      },
      {
        task: String.raw`Run dir /b C:\Sites\Beacon and predict the first configured document that actually exists.`,
        observe: 'The fresh exercise folder contains index.html. Earlier configured names have no matching file.',
      },
      {
        task: 'curl.exe --noproxy "*" -i http://127.0.0.1:8088/',
        observe: 'With Default Document enabled, the directory URL returns the Beacon heading even though the request omits the filename.',
      },
    ],
    reflection: 'What could explain a successful /index.html and a failed / on the same binding?',
    reference: ['Default Document search order', 'https://learn.microsoft.com/en-us/iis/configuration/system.webserver/defaultdocument/'],
  },
  {
    title: 'Follow a static HTML response',
    requires: beacon + ' Use IIS Manager and curl.exe on the VM.',
    steps: [
      {
        task: 'Open Beacon → Handler Mappings. Find StaticFile and inspect its request path and module list without saving changes.',
        observe: 'On a standard static site, the broad StaticFile mapping includes StaticFileModule. Earlier handlers can match other requests.',
      },
      {
        task: 'Open Beacon → MIME Types. Find .html and write down the configured media type.',
        observe: 'The standard mapping associates .html with text/html. It describes the representation sent to the client.',
      },
      {
        task: page,
        observe: 'The Content-Type header should start with text/html. Compare the response body with your original page.',
      },
    ],
    reflection: 'What does a handler mapping decide that a MIME mapping cannot decide?',
    reference: ['Static content MIME mappings', 'https://learn.microsoft.com/en-us/iis/configuration/system.webserver/staticcontent/mimemap'],
  },
  {
    title: 'Identify anonymous file access',
    requires: beacon + ' Use IIS Manager and an elevated Command Prompt. Leave authentication and permissions unchanged.',
    steps: [
      {
        task: 'Under Beacon → Authentication, select Anonymous Authentication. Inspect Edit, record the selected identity option and cancel.',
        observe: 'A typical installation uses the specific user IUSR. If Application pool identity is selected, follow the pool instead.',
      },
      {
        task: 'Open Application Pools → Beacon → Advanced Settings. Read Identity and cancel.',
        observe: String.raw`ApplicationPoolIdentity corresponds to IIS AppPool\Beacon. This worker identity can differ from the anonymous file access identity.`,
      },
      {
        task: String.raw`Run icacls "C:\Sites\Beacon\index.html" and read the permission entries.`,
        observe: 'Look for inherited entries marked (I) and rights such as (RX) for read and execute. Group membership can supply access even when an account is absent by name.',
      },
      {
        task: page,
        observe: 'A 200 confirms this request succeeded. It does not establish which single permission entry allowed it.',
      },
    ],
    reflection: 'If a static file returned 401.3, which identity and directory permissions would you verify first?',
    reference: ['Anonymous Authentication identities', 'https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/authentication/anonymousauthentication/'],
  },
  {
    title: 'Audit TLS readiness',
    requires: beacon + ' Use IIS Manager and elevated Windows PowerShell. This inventory also works on a VM without any web certificates.',
    steps: [
      {
        task: 'In IIS Manager open Beacon → Bindings. Record the protocol, IP, port and host name of every entry, then close the dialog.',
        observe: 'The basic exercise site has only HTTP on loopback. If you find an existing HTTPS entry, note its exact endpoint and SNI setting.',
      },
      {
        task: 'Run netsh http show sslcert and compare the listed addresses or host names and ports with the site.',
        observe: 'HTTP.sys lists registered SSL endpoints across the machine. An HTTP-only Beacon needs no matching certificate registration.',
      },
      {
        task: String.raw`Get-ChildItem Cert:\LocalMachine\My | Select-Object DnsNameList,NotAfter,HasPrivateKey,Thumbprint`,
        observe: 'An empty list means the machine Personal store has no certificates. For a standard registration in this store, match its certificate hash to a thumbprint and check the names, date and private key.',
      },
      {
        task: String.raw`Get-ChildItem Cert:\LocalMachine\My -ExpiringInDays 30 | Select-Object Subject,NotAfter`,
        observe: 'The result includes expired and soon-expiring certificates in this store. Finding a certificate here alone says nothing about browser trust or active site use.',
      },
    ],
    reflection: 'What evidence would you need beyond a certificate in the store to demonstrate working, trusted HTTPS for Beacon?',
    reference: ['HTTP.sys certificate registrations', 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netsh-http'],
  },
  {
    title: 'Test a rewrite without publishing',
    requires: beacon + ' Use IIS Manager with the optional URL Rewrite 2 extension already installed. Leave proxy settings unchanged.',
    steps: [
      {
        task: 'At Beacon open URL Rewrite → Add Rule(s) → Blank rule. In Match URL select Regular Expressions and enter ^books/([0-9]+)$ as the pattern. Do not apply the rule.',
        observe: 'The draft pattern expects a relative path and captures the numeric part in parentheses.',
      },
      {
        task: 'Choose Test pattern, enter books/42 as the input and click Test.',
        observe: 'The full match is books/42 and the first rule capture is 42. A destination using detail.aspx?id={R:1} would receive that number.',
      },
      {
        task: 'Repeat the test with /books/42 and books/42/ separately, then close the tester and discard the draft.',
        observe: 'Both inputs fail because of the extra slash. At the site root, the distributed rule sees books/42 for an incoming /books/42 request.',
      },
    ],
    reflection: 'Why would you test a query string through a separate condition instead of including it in this path pattern?',
    reference: ['Test rewrite rule patterns', 'https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/testing-rewrite-rule-patterns'],
  },
  {
    title: 'Find two requests in a W3C log',
    requires: beacon + ' Use per-site W3C file logging with date, time, URI stem, status and substatus fields enabled. Use Windows PowerShell and curl.exe.',
    steps: [
      {
        task: 'In IIS Manager record the Beacon site ID from Sites and inspect its Logging directory and selected W3C fields. In PowerShell run (Get-Date).ToUniversalTime()',
        observe: 'Use this UTC time to locate the requests. The default per-site folder ends in W3SVC followed by the numeric site ID.',
      },
      {
        task: page,
        observe: 'The existing file normally returns 200. Note the path /index.html.',
      },
      {
        task: 'curl.exe --noproxy "*" -i http://127.0.0.1:8088/absent-lab-page.html',
        observe: 'The sample folder has no such file. A standard static site returns 404.',
      },
      {
        task: 'Allow time for buffered writes. Open the newest Beacon log in Notepad and locate both paths near your UTC time. Use the preceding #Fields line to decode each row.',
        observe: 'Expect 200 and 0 for the existing file, typically 404 and 0 for the missing file. Record actual values if your configuration differs.',
      },
    ],
    reflection: 'Which three details separate these requests from similar entries on a different site or at another time?',
    reference: ['IIS site logging and W3C fields', 'https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/logfile/'],
  },
  {
    title: 'Measure an idle queue',
    requires: beacon + ' Use IIS Manager, curl.exe and an elevated Command Prompt. No load generator is needed.',
    steps: [
      {
        task: 'In IIS Manager open Application Pools → Beacon → Advanced Settings. Record Queue Length and cancel.',
        observe: 'The configured value is a capacity limit. It does not tell you how many requests are waiting now.',
      },
      {
        task: page,
        observe: 'The page completes quickly on a typical idle VM. A worker should now be available for this pool.',
      },
      {
        task: 'Run netsh http show servicestate view=requestq verbose=yes and locate Beacon. Compare its maximum queued requests, current waiting requests and attached process IDs.',
        observe: 'The maximum should match the pool limit. The current queue is often empty by the time you inspect it.',
      },
      {
        task: 'Open perfmon and add the Beacon instance under HTTP Service Request Queues in Performance Monitor. Observe queue size while repeating one local page request.',
        observe: 'Short requests can arrive and finish between counter samples. A flat queue graph can coexist with completed traffic.',
      },
    ],
    reflection: 'What other measurements would help distinguish a full HTTP.sys queue from a delay inside the application?',
    reference: ['HTTP Service performance counters', 'https://learn.microsoft.com/en-us/windows/win32/http/scenario-3--performance-counters'],
  },
  {
    title: 'Detect drift without changing IIS',
    requires: beacon + ' Use one elevated Windows PowerShell 5.1 session with WebAdministration. The exercise changes only in-memory comparison data.',
    steps: [
      {
        task: 'Import-Module WebAdministration -ErrorAction Stop',
        observe: 'A successful import normally produces no output. Stop if an error indicates the tools are missing.',
      },
      {
        task: '$actual = @(Get-WebBinding -Name Beacon -Protocol http -ErrorAction Stop | Select-Object -ExpandProperty bindingInformation)',
        observe: 'Enter $actual to inspect the captured HTTP bindings. Expect 127.0.0.1:8088: and any extra loopback bindings you intentionally added.',
      },
      {
        task: 'Compare-Object -ReferenceObject @("127.0.0.1:8088:") -DifferenceObject $actual',
        observe: 'No output means the binding strings match. An extra site binding appears with => because it exists only in the observed set.',
      },
      {
        task: 'Compare-Object -ReferenceObject @("127.0.0.1:8088:", "127.0.0.1:8181:") -DifferenceObject $actual',
        observe: 'The hypothetical port 8181 appears with <= on the original lab site. The expected list changed in memory and no binding was created.',
      },
    ],
    reflection: 'How would you distinguish an intentional extra binding from an error before automating any correction?',
    reference: ['PowerShell Compare-Object', 'https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/compare-object?view=powershell-5.1'],
  },
]
