const learn = 'https://learn.microsoft.com/en-us/'
const iis = learn + 'iis/'
const host = iis + 'configuration/system.applicationhost/'
const planning = iis + 'get-started/planning-your-iis-architecture/'
const gettingStarted = iis + 'get-started/getting-started-with-iis/'
const appcmd = '%SystemRoot%\\System32\\inetsrv\\appcmd.exe'

export default [
  {
    title: 'IIS Fundamentals',
    summary: 'Follow a web request from the browser to a Windows worker process and back.',
    lessons: [
      {
        title: 'What is IIS?',
        minutes: 5,
        lead: 'A browser asks for a page. What does the Windows machine on the other end actually do?',
        sections: [
          {
            title: 'Meet the web server',
            body: 'Microsoft Internet Information Services (IIS) is web server software built into Windows as an optional component. When you visit a website, your browser acts as the client. It sends a request using the Hypertext Transfer Protocol (HTTP). On the server, IIS receives that request, finds the site that should handle it and returns a response. HTTPS protects this exchange with encryption.'
          },
          {
            title: 'One page, many requests',
            body: 'Imagine a weather page with a logo and a live temperature. IIS can read the logo straight from a file. For the temperature, application code might query a database and return a small piece of data. The browser can request the page, logo and temperature separately. Each request gets its own result, so a missing logo can coexist with a working forecast.'
          },
          {
            title: 'See the exchange',
            body: 'Open this course in a desktop browser. Open Developer Tools, choose Network and reload the page. Select the document request. Find the URL, method and status in Headers, then open Response to see what came back. Try a second row. You can study these HTTP concepts on any web server before installing IIS in a Windows lab.'
          }
        ],
        example: {
          label: 'HTTP/1.1 · simplified exchange',
          code: 'GET /weather.html HTTP/1.1\nHost: beacon.test\n\nHTTP/1.1 200 OK\nContent-Type: text/html\nContent-Length: 16\n\n<h1>Weather</h1>',
          explain: 'The first two lines belong to the browser. The status line starts the response. Here, 200 means the request succeeded and Content-Type tells the browser to interpret the body as HTML.'
        },
        pitfall: 'Seeing a 200 response for the page tells you very little about its images or live data. Inspect the request for the resource that looks broken.',
        reference: ['IIS architecture overview', iis + 'get-started/introduction-to-iis/introduction-to-iis-architecture'],
        questions: [
          {
            prompt: 'A browser requests a logo from a Windows web server. Which task belongs to IIS?',
            choices: ['Draw the logo on the screen', 'Return the requested image in an HTTP response', 'Register the website’s domain name', 'Choose the browser’s layout'],
            answer: 1,
            why: 'IIS handles the incoming HTTP request. The browser decodes the returned image and decides where to display it.'
          },
          {
            prompt: 'The weather page loads but the forecast stays blank. What would you inspect first?',
            choices: ['The original request for the logo', 'The HTML status alone', 'The connection used to fetch the favicon', 'The separate request for the forecast'],
            answer: 3,
            why: 'The document and the forecast can arrive through separate requests. The forecast response can reveal an error even when the document succeeded.'
          }
        ]
      },
      {
        title: 'IIS Architecture',
        minutes: 7,
        lead: 'Separate the component that accepts network traffic from the services that keep applications running.',
        sections: [
          {
            title: 'HTTP.sys listens in the kernel',
            body: 'Windows runs core operating system code in kernel mode and applications in user mode. HTTP.sys is a kernel driver that listens for HTTP and HTTPS traffic. It can place a request in the queue for an application pool, a group of applications that share worker settings. For eligible cached responses, HTTP.sys can supply the answer without entering a worker at all.'
          },
          {
            title: 'W3SVC and WAS coordinate',
            body: 'The Windows Process Activation Service (WAS) reads the site and pool configuration and manages worker lifetimes. The World Wide Web Publishing Service (W3SVC) uses information from WAS to configure HTTP.sys. When work arrives for an idle pool, W3SVC can notify WAS that a worker is needed. These services coordinate the work while the request waits in its queue.'
          },
          {
            title: 'Find the worker',
            body: 'A worker process called w3wp.exe runs the IIS request pipeline in user mode. A single server can run several workers at once. On a Windows lab machine with IIS installed, open Task Manager and select Details. Look for w3wp.exe, make a fresh request to the lab site, then check again. An on-demand pool may have no worker before the first request.'
          }
        ],
        example: {
          label: 'Windows PowerShell · inspect services',
          code: 'Get-Service -Name WAS,W3SVC |\n  Select-Object Name, DisplayName, Status',
          explain: 'Match each service name to its full title and status. This read-only check can confirm both services are running. It cannot tell you which pool owns a specific worker.'
        },
        pitfall: 'A listener can accept traffic while an application is unavailable. Check the individual pool and worker if only one application is failing.',
        reference: ['HTTP.sys, W3SVC and WAS', iis + 'get-started/introduction-to-iis/introduction-to-iis-architecture'],
        questions: [
          {
            prompt: 'A pool has a queued request and needs its first worker. Which service starts that worker?',
            choices: ['Windows Process Activation Service', 'World Wide Web Publishing Service', 'Windows Event Log', 'DNS Client'],
            answer: 0,
            why: 'WAS manages worker lifetimes. W3SVC coordinates HTTP listening and can signal that a worker is needed.'
          },
          {
            prompt: 'An eligible response is already in the kernel cache. Which component can serve it directly?',
            choices: ['IIS Manager', 'w3wp.exe', 'HTTP.sys', 'WAS'],
            answer: 2,
            why: 'HTTP.sys can serve a kernel cache hit without sending the request to the user-mode pipeline.'
          }
        ]
      },
      {
        title: 'The HTTP Request Journey',
        minutes: 7,
        lead: 'Trace an uncached request for a file and predict where it could fail.',
        sections: [
          {
            title: 'Choose the destination',
            body: 'For a direct visit to https://beacon.test/icons/sun.png, the client resolves the name to an IP address. With HTTP/1.1 over HTTPS it opens a TCP connection, usually on port 443, and negotiates an encrypted session. It then sends the method, path and Host header. IIS uses site bindings and application paths to direct the work to a pool.'
          },
          {
            title: 'Walk the pipeline',
            body: 'Inside the worker, components called modules participate at different stages. One might filter requests, another might establish who the visitor is, and another might check access. A handler mapping matches characteristics such as the path and HTTP method to the code that should produce the response. For our PNG, the static file handler can read the image if the earlier checks succeed.'
          },
          {
            title: 'Read the result',
            body: 'Modules can still act on the outgoing response, for example by compressing eligible content. HTTP.sys sends the result back to the client. Compare an existing file with a missing one on a simple static site. A 200 for one and a 404 for the other suggest the server is reachable. A connection failure gives you no HTTP status to interpret.'
          }
        ],
        example: {
          label: 'Windows terminal · local IIS test',
          code: 'curl.exe -i http://127.0.0.1/\ncurl.exe -i http://127.0.0.1/missing-beacon.txt',
          explain: 'After the setup module, run these on a lab server with the default site listening on port 80. The -i flag includes response headers. Compare the two status lines before reading the bodies.'
        },
        pitfall: 'A module may reject a request before the application handler executes. An empty application log alone cannot tell you whether the server saw the request.',
        reference: ['IIS handler mappings', iis + 'configuration/system.webserver/handlers/'],
        questions: [
          {
            prompt: 'What identifies the code that should produce the response for a particular path and HTTP method?',
            choices: ['Site display name', 'Application pool identity', 'Handler mapping', 'DNS record'],
            answer: 2,
            why: 'A handler mapping matches incoming requests to a handler. Modules may perform work before or after that handler runs.'
          },
          {
            prompt: 'On a direct connection, one path returns 200 and another returns 404. What can you conclude?',
            choices: ['The entire server is offline', 'The server returned HTTP responses for both requests', 'DNS failed for both paths', 'Both files were read successfully'],
            answer: 1,
            why: 'A 404 is an HTTP response. Investigate the affected path and server logs before treating this as a connection failure.'
          }
        ]
      },
      {
        title: 'Navigate IIS Manager',
        minutes: 5,
        lead: 'Learn where to look in the console before making a change that might affect other sites.',
        sections: [
          {
            title: 'Pick a scope',
            body: 'IIS Manager is the graphical console for administering IIS. On a Windows server with the console installed, open it from Server Manager under Tools. In the left Connections pane, expand the server. Application Pools and Sites are separate branches. Expand Sites and select Default Web Site. The heading in the center now identifies that site as the target.'
          },
          {
            title: 'Switch views',
            body: 'Features View shows configuration options at the selected level. Content View lets you explore files and folders. Select the server in Connections, look for Worker Processes, then return to the site and compare the available icons. A feature can depend on the selected level, installed components and the permissions granted to your management account.'
          },
          {
            title: 'Inspect without changing',
            body: 'With the site selected, find Bindings in the Actions pane on the right. Open the dialog, read the protocol and port, then close it without editing. Back in Features View, open Default Document and read the ordered filenames. Before using Apply on any feature, check the selected server, site and application to understand which requests might inherit the change.'
          }
        ],
        example: {
          label: 'Windows Run · open the console',
          code: 'inetmgr',
          explain: 'Press Windows + R, type inetmgr and press Enter. If the shortcut is unavailable, check the IIS Management Console role service in the next module.'
        },
        pitfall: 'Closing IIS Manager leaves the server running. The console manages IIS independently of the services that handle traffic.',
        reference: ['Getting started with IIS Manager', gettingStarted + 'getting-started-with-the-iis-manager-in-iis-7-and-iis-8'],
        questions: [
          {
            prompt: 'You want to inspect the listening ports of just one site. Where do you start?',
            choices: ['Server Certificates', 'Application Pools', 'The site’s Content View', 'Select the site and open Bindings'],
            answer: 3,
            why: 'Bindings belong to the site. Selecting it makes the relevant action available in the right pane.'
          },
          {
            prompt: 'Which view is most useful for finding a file in the selected website?',
            choices: ['Content View', 'Features View', 'Application Pools', 'Worker Processes'],
            answer: 0,
            why: 'Content View lists files and folders. Features View is for the configuration that applies at a selected scope.'
          }
        ]
      }
    ]
  },
  {
    title: 'Installation & Setup',
    summary: 'Install the Windows Server role, inspect its configuration and serve your first page.',
    lessons: [
      {
        title: 'Install the IIS Role',
        minutes: 8,
        lead: 'Prepare an isolated Windows Server lab and verify each change as you install IIS.',
        sections: [
          {
            title: 'Choose the lab environment',
            body: 'For the optional hands-on steps, use a disposable Windows Server 2022 or 2025 virtual machine with Desktop Experience, an administrator account and an isolated network. Take a snapshot before installation. The browser activities work without Windows. The commands in this module assume Windows Server and an elevated Windows PowerShell session on that machine.'
          },
          {
            title: 'Preview and install',
            body: 'Preview the installation with the example below. In Server Manager, choose Manage, then Add Roles and Features. Select Role-based or feature-based installation, confirm the target machine and choose Web Server (IIS). Accept required dependencies. Review the default role services and confirm IIS Management Console is included. On your isolated lab machine, choose Install and review the result for any restart requirement.'
          },
          {
            title: 'Verify the default site',
            body: 'Once setup finishes, open IIS Manager and expand Sites. Confirm that Default Web Site has started. From the same server, visit http://127.0.0.1/ using a browser. The IIS welcome page indicates that a local request reached a working site. If it fails, compare the site’s port with your URL and inspect the WAS and W3SVC service states.'
          }
        ],
        example: {
          label: 'Windows PowerShell · preview only',
          code: 'Get-WindowsFeature -Name Web-Server\nInstall-WindowsFeature Web-Server -IncludeManagementTools -WhatIf',
          explain: 'Get-WindowsFeature reports the current state. The second command previews what installing IIS with management tools would do. The -WhatIf switch leaves the server unchanged.'
        },
        pitfall: 'Server Core omits the local graphical console. Use PowerShell or an appropriately configured remote management console on those systems.',
        reference: ['Windows Server role installation', learn + 'windows-server/administration/server-manager/add-remove-roles-features'],
        questions: [
          {
            prompt: 'Why did the example leave Web-Server in the Available state?',
            choices: ['The role needs every subfeature selected', 'Management tools prevent a role installation', 'The -WhatIf flag simulated installation', 'The role is already installed'],
            answer: 2,
            why: 'The preview describes the proposed change. The wizard’s Install step performs the installation in this lab.'
          },
          {
            prompt: 'What does the IIS welcome page at 127.0.0.1 establish?',
            choices: ['A local HTTP request reached a working site', 'Public DNS is correct', 'A remote client can reach port 80', 'All application runtimes are installed'],
            answer: 0,
            why: '127.0.0.1 is the local machine’s loopback address. A successful visit tests the local site without exercising a remote network path.'
          }
        ]
      },
      {
        title: 'Select Role Services',
        minutes: 6,
        lead: 'Turn a website requirement into a list of Windows components you can verify.',
        sections: [
          {
            title: 'Start with the workload',
            body: 'A role defines a broad job for the server. Role services supply individual capabilities. For a static lab site, look for Static Content to deliver files, Default Document to serve a named page for a directory request, and HTTP Logging to record requests. A requirement to list every file in a directory would be a separate decision.'
          },
          {
            title: 'Compare two servers',
            body: 'Suppose both machines can return an HTML file, but only one shows Windows Authentication in IIS Manager. Run the inventory below on each. Look for Web-Windows-Auth and compare the InstallState values. If the role service is present, check the selected site’s Authentication settings. Installing a component makes it available, while configuration determines how a particular site uses it.'
          },
          {
            title: 'Identify dependencies outside IIS',
            body: 'An application may also require a runtime, an IIS extension or a separate hosting bundle. Read its deployment requirements before choosing components. For example, ASP.NET Core on IIS uses the ASP.NET Core Module supplied by the hosting bundle. Installing ASP.NET 4.x role services alone will not supply that module. Record the exact prerequisites with the deployment notes.'
          }
        ],
        example: {
          label: 'Windows PowerShell · compare features',
          code: 'Get-WindowsFeature -Name Web-* |\n  Sort-Object Name |\n  Select-Object Name, DisplayName, InstallState',
          explain: 'Find Web-Static-Content, Web-Default-Doc, Web-Http-Logging and Web-Mgmt-Console. Installed and Available mean different things. Record the current state before making any changes.'
        },
        pitfall: 'Enabling every role service makes troubleshooting harder and adds components that require maintenance. Choose services tied to a specific workload or management need.',
        reference: ['Get-WindowsFeature reference', learn + 'powershell/module/servermanager/get-windowsfeature'],
        questions: [
          {
            prompt: 'A static site needs to serve index.html when a visitor requests a folder. Which role service chooses that file?',
            choices: ['Default Document', 'Directory Browsing', 'HTTP Logging', 'IIS Management Console'],
            answer: 0,
            why: 'Default Document checks an ordered list of filenames. Directory Browsing can expose a file listing and serves a different purpose.'
          },
          {
            prompt: 'Web-Windows-Auth is Installed. What else must you verify for a site that requires Windows Authentication?',
            choices: ['That Windows Authentication is enabled on every site', 'The default document on the parent site', 'The pool’s startup mode', 'The site’s effective authentication settings'],
            answer: 3,
            why: 'An installed component is available for configuration. The site’s settings determine which authentication methods it accepts.'
          }
        ]
      },
      {
        title: 'Find Effective Configuration',
        minutes: 7,
        lead: 'Explain how a site can have default documents even when there is no web.config in its folder.',
        sections: [
          {
            title: 'Locate the server settings',
            body: 'With standard local configuration, IIS stores ApplicationHost.config under %windir%\\System32\\inetsrv\\config. Its system.applicationHost section group describes objects such as sites, applications and pools. The system.webServer group contains request-handling settings such as default documents and compression. IIS also has schema defaults, so a value can be active even if you cannot find it written explicitly in the file.'
          },
          {
            title: 'Follow inheritance',
            body: 'A site or application can inherit server settings. A web.config in a content directory can refine settings where administrators allow overrides. A location element in a higher file can also target a specific path. The combined result at the requested path is the effective configuration. A locked section restricts changes lower down, even when you can edit the local file.'
          },
          {
            title: 'Compare two scopes',
            body: 'Use AppCmd, the IIS command-line administration tool, to inspect the default document section at the server and site levels. Run both commands in an elevated Command Prompt. Look at the enabled flag and the order of filenames. Matching values are consistent with inheritance. To establish where the value was actually set, inspect the corresponding configuration files or location entries.'
          }
        ],
        example: {
          label: 'Command Prompt · read configuration',
          code: appcmd + ' list config /section:system.webServer/defaultDocument\n' +
            appcmd + ' list config "Default Web Site/" /section:system.webServer/defaultDocument',
          explain: 'The second command targets the root of Default Web Site. Keep the quotation marks around names that contain spaces. Both commands inspect configuration without writing changes.'
        },
        pitfall: 'A web.config that tries to override a locked setting can cause HTTP 500.19. Read the detailed error locally and identify the affected section before changing delegation.',
        reference: ['Inside ApplicationHost.config', planning + 'introduction-to-applicationhostconfig'],
        questions: [
          {
            prompt: 'Which file normally stores server-wide IIS site and application pool definitions?',
            choices: ['hosts', 'index.html', 'The site’s web.config', 'ApplicationHost.config'],
            answer: 3,
            why: 'ApplicationHost.config contains the server’s IIS object definitions, including the sites and applicationPools collections.'
          },
          {
            prompt: 'A site has no local web.config, yet its Default Document list contains several entries. How is this possible?',
            choices: ['The browser adds them', 'The site can inherit settings from its parent scope', 'Each listed file must exist on disk', 'The pool name determines the list'],
            answer: 1,
            why: 'The effective list includes applicable parent configuration. A site can use those filenames without defining them again locally.'
          }
        ]
      },
      {
        title: 'Publish a Local Site',
        minutes: 10,
        lead: 'Build a tiny site called Beacon and give it a response you can recognize instantly.',
        sections: [
          {
            title: 'Create a distinctive page',
            body: 'On your isolated server, create an empty folder named C:\\Sites\\Beacon. In a text editor, save the example as index.html in that folder. Choose All Files in the Save dialog so the editor keeps the extension. Confirm the resulting filename in File Explorer with file extensions visible. Use only this sample page in the folder.'
          },
          {
            title: 'Connect the folder to IIS',
            body: 'In IIS Manager, right-click Sites and choose Add Website. Name it Beacon, keep the new Beacon application pool and select C:\\Sites\\Beacon as the physical path. Choose HTTP, enter the loopback address 127.0.0.1, use an unused port such as 8088 and leave the host name blank. Start the site. Keep the default site on its existing binding.'
          },
          {
            title: 'Test the file, then the folder',
            body: 'From the server, visit http://127.0.0.1:8088/index.html and look for the Beacon heading. Next, try http://127.0.0.1:8088/. If only the first works, inspect Default Document at the Beacon site and check for index.html. If both fail with an access error, inspect the configured anonymous identity and its read permissions on the new folder.'
          }
        ],
        example: {
          label: 'HTML · index.html',
          code: '<!doctype html>\n<html lang="en">\n  <meta charset="utf-8">\n  <title>Beacon</title>\n  <h1>Beacon is online</h1>\n</html>',
          explain: 'A distinctive heading confirms which content you received. Change the heading in your lab file and refresh the explicit file URL to test the path mapping.'
        },
        pitfall: 'Opening the HTML file directly from File Explorer uses a file URL. Use the HTTP address and port to exercise the IIS site.',
        reference: ['IIS site configuration', host + 'sites/site/'],
        questions: [
          {
            prompt: 'Which address tests Beacon through its new IIS binding from the server?',
            choices: ['file:///C:/Sites/Beacon/index.html', 'http://127.0.0.1:8088/index.html', 'http://127.0.0.1:80/index.html', 'https://127.0.0.1:443/'],
            answer: 1,
            why: 'Beacon listens for HTTP on loopback port 8088. The file URL bypasses the web server and the other addresses use different ports.'
          },
          {
            prompt: 'The explicit index.html URL works, but requesting the folder fails. What should you check first?',
            choices: ['Whether the pool uses 32-bit workers', 'Whether port 8088 is part of the binding', 'Whether Default Document is enabled and lists index.html', 'Whether HTML has a registered MIME type'],
            answer: 2,
            why: 'A successful explicit request establishes that the file can be served. A directory request requires IIS to choose a default filename.'
          }
        ]
      }
    ]
  },
  {
    title: 'Sites & Bindings',
    summary: 'Map names, ports and URL paths to the right application, files and TLS certificate.',
    lessons: [
      {
        title: 'Sites, Apps & Virtual Directories',
        minutes: 7,
        lead: 'Work out which object to create when a new section of your website needs its own files or process.',
        sections: [
          {
            title: 'Start at the site root',
            body: 'An IIS site groups content under one or more network bindings. Every site has a root application at /, and every application has a root virtual directory at /. These identical slashes describe different levels. The application identifies the pool that handles work. Its root virtual directory identifies the physical folder where the application’s content begins.'
          },
          {
            title: 'Give a path its own application',
            body: 'Suppose Beacon’s homepage is static and a reporting service lives at /reports. If the service needs a separate process lifetime, create an application at /reports and assign it to its own pool. It shares Beacon’s host name and port. Requests under /reports now belong to that application, with its own root mapping and pool assignment.'
          },
          {
            title: 'Map a second folder',
            body: 'A virtual directory lets an application expose a folder under a URL alias. If /reports has a virtual directory called /charts that points at D:\\PublishedCharts, a static request for /reports/charts/may.png can read D:\\PublishedCharts\\may.png. Its worker still belongs to the reports application. Review permissions and place only files intended for visitors in a published folder.'
          }
        ],
        example: {
          label: 'Command Prompt · inspect the hierarchy',
          code: appcmd + ' list site\n' + appcmd + ' list app\n' + appcmd + ' list vdir',
          explain: 'Find Beacon across all three outputs. On the original lab site, look for the root application’s pool in APP and the content folder in VDIR. The reports application is a design exercise.'
        },
        pitfall: 'A virtual directory changes the URL-to-folder mapping. When a service needs an independent worker lifetime, create an application and assign a separate pool.',
        reference: ['Sites, applications and virtual directories', planning + 'understanding-sites-applications-and-virtual-directories-on-iis'],
        questions: [
          {
            prompt: 'You want /assets to read files from another drive under the existing application. What is the smallest suitable change?',
            choices: ['Create a second site', 'Add a DNS record', 'Add a virtual directory', 'Create another application pool'],
            answer: 2,
            why: 'A virtual directory maps a URL alias to another folder while retaining the existing application and its pool.'
          },
          {
            prompt: 'Which design lets /reports recycle independently of the homepage on the same host?',
            choices: ['A new application with its own pool', 'A virtual directory under the homepage', 'An alias in DNS', 'A new application in the homepage pool'],
            answer: 0,
            why: 'The application supplies a separate path boundary. Its dedicated pool supplies the independent worker lifetime.'
          }
        ]
      },
      {
        title: 'Read a Binding',
        minutes: 6,
        lead: 'Decode the short string that connects a site to an incoming HTTP request.',
        sections: [
          {
            title: 'Read the fields in order',
            body: 'A site binding declares a protocol and a bindingInformation value. For HTTP with IPv4, read the value from left to right as IP address, port and optional host name. The address identifies a local destination. The port identifies the service endpoint. The host name lets sites sharing an address and port distinguish requests for different names.'
          },
          {
            title: 'Recognize the blanks',
            body: 'In an HTTP binding, an asterisk in the address field represents All Unassigned. An empty field after the last colon leaves the host name unrestricted for that binding. Compare *:80: with 127.0.0.1:8088: in IIS Manager. The first describes a broad port 80 binding. The second restricts the destination to this machine’s IPv4 loopback address and uses port 8088.'
          },
          {
            title: 'Predict a match',
            body: 'Imagine two sites on 127.0.0.1 port 8090. One requires beacon.test and the other requires status.test. An HTTP/1.1 request with Host set to status.test:8090 selects the second site. The path /reports comes into play inside the selected site. Inspect existing bindings before adding another site to avoid duplicating a combination already in use.'
          }
        ],
        example: {
          label: 'ApplicationHost.config · binding fragments',
          code: '<binding protocol="http"\n  bindingInformation="127.0.0.1:8088:" />\n<binding protocol="http"\n  bindingInformation="127.0.0.1:8090:beacon.test" />',
          explain: 'The first entry accepts a request to the unnamed lab endpoint. The second requires the beacon.test host on a different port. Neither entry creates a DNS record.'
        },
        pitfall: 'The name you give a site in IIS Manager is an administrative label. Only a host name entered in a binding participates in host-based site selection.',
        reference: ['Site binding attributes', host + 'sites/site/bindings/binding'],
        questions: [
          {
            prompt: 'For protocol HTTP, what does 127.0.0.1:8088: describe?',
            choices: ['All local interfaces on port 8088', 'IPv4 loopback on port 8088 with no host restriction', 'Any address with a host named 8088', 'An HTTPS endpoint on port 443'],
            answer: 1,
            why: 'The first field is loopback, the second is the port and the blank last field leaves the host name unspecified.'
          },
          {
            prompt: 'Two HTTP sites share an IP and port. What can distinguish them at the binding level?',
            choices: ['Different document roots', 'Different application pool names', 'Different site IDs', 'Distinct binding host names'],
            answer: 3,
            why: 'The request supplies a host name that IIS can match to a binding. The browser never sends a site ID or application pool name.'
          }
        ]
      },
      {
        title: 'Test Host Names Locally',
        minutes: 8,
        lead: 'Give Beacon a named endpoint and test it without changing your DNS server or hosts file.',
        sections: [
          {
            title: 'Separate the two decisions',
            body: 'The Domain Name System (DNS) tells the client where a name resolves. A binding tells IIS which site should answer traffic at a destination. Creating a binding leaves DNS untouched. To test a new name independently, you can give the client an address for that name during one request, while preserving the original host in the URL.'
          },
          {
            title: 'Add a named endpoint',
            body: 'On the isolated Beacon lab machine, select Beacon in IIS Manager and open Bindings. Keep the original entry. If port 8090 is free, choose Add, set the type to HTTP, enter 127.0.0.1 for the address, choose 8090 for the port and enter beacon.test for the host name. Confirm and check both entries are listed under Beacon.'
          },
          {
            title: 'Check the response, then compare',
            body: 'Run the example on that machine. Look for the Beacon heading from the earlier lesson. Try the same URL without the --resolve option on a lab machine that has no DNS or hosts entry for beacon.test. If the ordinary request fails to resolve the name but the first one succeeds, investigate name resolution before changing the site.'
          }
        ],
        example: {
          label: 'Windows terminal · one-request address override',
          code: 'curl.exe --noproxy beacon.test --resolve beacon.test:8090:127.0.0.1 http://beacon.test:8090/index.html',
          explain: 'The host and port after --resolve match the URL. curl connects directly to loopback and sends the named host, so the request tests the new binding without a permanent DNS change.'
        },
        pitfall: 'Browsing the numeric address alone sends that address as the host. A site that expects beacon.test may never receive that request.',
        reference: ['Configure site bindings in IIS Manager', host + 'sites/site/bindings/'],
        questions: [
          {
            prompt: 'The named request succeeds with --resolve but otherwise reports “Could not resolve host.” Where is the next check?',
            choices: ['Application pool recycling', 'The document filename', 'The MIME type', 'The client’s name resolution'],
            answer: 3,
            why: 'The working request supplied the destination locally. A name lookup failure occurs before the client can send an HTTP request to IIS.'
          },
          {
            prompt: 'Which detail lets an HTTP/1.1 request to loopback test a binding for beacon.test?',
            choices: ['The IP address appears in the Host header', 'The Host header carries beacon.test', 'The website folder is called Beacon', 'The response has a 200 status'],
            answer: 1,
            why: 'curl uses the URL name in the Host header while the address override changes where the network connection goes.'
          }
        ]
      },
      {
        title: 'HTTPS & Server Name Indication',
        minutes: 8,
        lead: 'Understand how two sites can present different certificates on a single IP address and port.',
        sections: [
          {
            title: 'Put the handshake first',
            body: 'HTTPS uses Transport Layer Security (TLS) to establish a protected connection. In a normal full handshake, the server presents a certificate before the browser sends its HTTP request. That creates a timing problem on a shared address. If two sites have different certificates, the server needs a way to select the right one before the HTTP Host header arrives.'
          },
          {
            title: 'Supply a name during TLS',
            body: 'Server Name Indication (SNI) lets a client include the desired host name in its TLS ClientHello message. With a matching SNI binding, Windows can select a certificate using that name and port. The client checks that the certificate covers the requested name, is currently valid and chains to a trusted authority. IIS can then handle the protected HTTP request.'
          },
          {
            title: 'Review a shared endpoint',
            body: 'For a site with a provisioned server certificate, inspect its HTTPS binding in IIS Manager. Check the host name, port, Require Server Name Indication option and selected certificate. Compare the certificate’s Subject Alternative Name entries against the URL. On a shared endpoint, repeat the check for the other site. Close the dialog without changing the certificates.'
          }
        ],
        example: {
          label: 'Elevated Command Prompt · inspect TLS registrations',
          code: 'netsh http show sslcert',
          explain: 'Look for host name and port entries and compare their certificate hashes with the intended certificates’ thumbprints. An HTTP-only lab may have no corresponding TLS registrations.'
        },
        pitfall: 'Changing only an HTTP Host header cannot fix a certificate selected earlier in the TLS handshake. Test HTTPS with the intended DNS name in the URL.',
        reference: ['Server Name Indication in IIS', iis + 'get-started/whats-new-in-iis-8/iis-80-server-name-indication-sni-ssl-scalability'],
        questions: [
          {
            prompt: 'At what point can an SNI-capable client supply the intended server name?',
            choices: ['In the first HTML response', 'After the server sends an HTTP redirect', 'In the TLS ClientHello', 'When IIS writes the access log'],
            answer: 2,
            why: 'SNI is part of the TLS handshake, so the server can choose a certificate before the protected HTTP request arrives.'
          },
          {
            prompt: 'A browser receives a certificate for the wrong site on a shared HTTPS endpoint. Which setting is the most relevant?',
            choices: ['The host-specific SNI and certificate binding', 'The default document order', 'The application’s session timeout', 'The site’s logging format'],
            answer: 0,
            why: 'Review the TLS mapping for the requested host and port, then verify the selected certificate actually covers that host.'
          }
        ]
      }
    ]
  },
  {
    title: 'Application Pools',
    summary: 'Isolate workloads, trace worker identities and diagnose restarts and unavailable pools.',
    lessons: [
      {
        title: 'Pools & Worker Processes',
        minutes: 7,
        lead: 'Match a running process to an application and decide which workloads should share a lifetime.',
        sections: [
          {
            title: 'Draw the process boundary',
            body: 'An application pool groups applications under one set of process settings. Each application maps to one pool. Applications sharing it can run in the same worker, so a crash or recycle can affect them together. Separate pools isolate process lifetimes and allow distinct identities. ASP.NET Core applications hosted in-process each require their own pool. They still compete for resources such as memory and CPU on the same machine.'
          },
          {
            title: 'Choose the runtime deliberately',
            body: 'In IIS Manager, open Application Pools and inspect the pool’s Basic Settings. Integrated mode allows native and managed modules to participate in a common pipeline. Classic mode exists for older applications with specific compatibility needs. The .NET CLR version setting applies to .NET Framework. For ASP.NET Core, No Managed Code is recommended because its hosting module handles loading the required runtime.'
          },
          {
            title: 'Relate a pool to its process IDs',
            body: 'By default, a pool normally has one worker while busy. A web garden allows multiple workers for the same pool through the Maximum Worker Processes setting. Each worker has its own memory, so a session kept only in one process may disappear from a user’s perspective on the next request. Check state storage before considering a web garden.'
          }
        ],
        example: {
          label: 'Elevated Command Prompt · map applications to processes',
          code: appcmd + ' list app\n' + appcmd + ' list apppool\n' + appcmd + ' list wp',
          explain: 'Find Beacon’s application pool in the first output, its state in the second and any matching process ID in the third. Visit Beacon and repeat the last command if the pool has no worker.'
        },
        pitfall: 'A Started pool can have no live worker during an idle period. Check the start mode and recent traffic before diagnosing a failure.',
        reference: ['Application pool process model', host + 'applicationpools/add/processmodel'],
        questions: [
          {
            prompt: 'Two applications share one worker. What can happen if that process crashes?',
            choices: ['Both applications can lose in-flight requests', 'Only one site binding changes', 'Both websites receive new DNS records', 'The applications exchange pool identities'],
            answer: 0,
            why: 'A crash affects work inside that process. Separate pools can reduce the number of applications affected by one worker failure.'
          },
          {
            prompt: 'A single pool is configured to run several workers. What needs special attention?',
            choices: ['The site’s configured host names', 'The order of static documents', 'Session data stored in process memory', 'The list of file extension mappings'],
            answer: 2,
            why: 'Workers have separate address spaces. A later request may reach a worker that cannot see the session created by the first.'
          }
        ]
      },
      {
        title: 'Identities & File Permissions',
        minutes: 8,
        lead: 'Find the Windows identity that needs access before granting permissions to a folder.',
        sections: [
          {
            title: 'Identify the process account',
            body: 'Open the Beacon pool’s Advanced Settings and find Identity under Process Model. With ApplicationPoolIdentity, Windows provides a virtual account for that pool. Its local name is IIS AppPool\\Beacon. You can select it in a folder’s Security dialog by choosing the local machine as the location and entering the full name, even though it does not appear in the list of local users.'
          },
          {
            title: 'Identify who reads the file',
            body: 'The worker account and the identity used for a particular file operation can differ. In IIS Manager, open Beacon’s Authentication feature, select Anonymous Authentication and inspect Edit. The default specific user is IUSR. An administrator can instead choose Application pool identity. Record which option applies before troubleshooting anonymous static file access, then cancel the dialog.'
          },
          {
            title: 'Limit what the account can change',
            body: 'An access control list (ACL) records permissions on a file or folder. Use the Security tab’s Advanced view to check effective access, including inherited permissions. Static content generally requires reading files and traversing their directories. If application code writes reports, give its actual writer only the required access to a dedicated data folder outside the public content tree.'
          }
        ],
        example: {
          label: 'Windows terminal · display access lists',
          code: 'icacls "C:\\Sites\\Beacon"\nicacls "C:\\Sites\\Beacon\\index.html"',
          explain: 'Compare the folder and file entries. (I) marks an inherited entry and RX indicates read and execute. Membership in a group can supply access even when the account is absent from the list.'
        },
        pitfall: 'Granting write access across the entire site can expose code and configuration to unintended changes. Narrow the permission to the exact account, operation and directory.',
        reference: ['Application pool identities and ACLs', iis + 'manage/configuring-security/application-pool-identities'],
        questions: [
          {
            prompt: 'Which local principal represents a pool named Beacon using ApplicationPoolIdentity?',
            choices: ['IUSR', 'IIS AppPool\\Beacon', 'IIS_IUSRS', 'Beacon.test\\Users'],
            answer: 1,
            why: 'The virtual account name combines IIS AppPool with the pool name. IIS_IUSRS is a broader group and IUSR is the default anonymous account.'
          },
          {
            prompt: 'Anonymous static file reads fail even though the worker has read access. What is the next useful check?',
            choices: ['The scheduled recycle time', 'The administrator’s folder permissions', 'The pool’s startup mode', 'The anonymous account and its effective file permissions'],
            answer: 3,
            why: 'Anonymous file access may use IUSR or another configured identity. Check the effective account on the actual file.'
          }
        ]
      },
      {
        title: 'Startup, Idle Time & Recycling',
        minutes: 8,
        lead: 'Explain a slow first request, a disappearing process and a pair of workers during a recycle.',
        sections: [
          {
            title: 'Predict a cold start',
            body: 'The default OnDemand mode lets WAS launch a worker when work arrives. The first visitor may wait for application startup. AlwaysRunning starts the pool proactively. If an application needs initialization before visitors arrive, evaluate the Application Initialization role service, an AlwaysRunning pool and preloadEnabled on the application. Measure the first real request to confirm the intended work was warmed up.'
          },
          {
            title: 'Identify an idle timeout',
            body: 'An idle worker has no active work and receives no new requests. The default idle timeout is 20 minutes and the default action is termination. IIS 10 also supports suspending an idle worker. If the next request is slow only after quiet periods, compare request times with worker process IDs and the configured timeout before changing memory or CPU limits.'
          },
          {
            title: 'Recognize a recycle',
            body: 'Recycling replaces a worker. Triggers include an elapsed interval, a scheduled time, a request count or memory usage. The default periodic interval is 29 hours. With overlapping recycling, a replacement can start while the previous worker finishes existing work within its shutdown limit. Two process IDs can briefly coexist even when the usual worker count is one.'
          }
        ],
        example: {
          label: 'Pool configuration · two independent timers',
          code: '<processModel idleTimeout="00:20:00"\n  idleTimeoutAction="Terminate" />\n<recycling>\n  <periodicRestart time="29:00:00" />\n</recycling>',
          explain: 'Read these as sibling settings inside a pool definition. The first timer depends on inactivity. The second can recycle a continuously busy worker. Compare both with Advanced Settings on the lab pool.'
        },
        pitfall: 'An overlapped recycle allows requests to finish, but a replacement worker starts with fresh memory. Store important state outside the process if it must survive replacement.',
        reference: ['Recycling and overlapping workers', host + 'applicationpools/add/recycling/'],
        questions: [
          {
            prompt: 'The first visit after 30 quiet minutes is slow. Later visits are fast. Which default most directly fits?',
            choices: ['A 29-hour recycle interval', 'Five crashes in five minutes', 'A 20-minute idle timeout with termination', 'A 1,000-request queue limit'],
            answer: 2,
            why: 'The idle period exceeds the default timeout, so the next visit may pay the cost of creating a worker and loading the application.'
          },
          {
            prompt: 'Two process IDs appear briefly during a planned recycle. The worker limit is one. Why?',
            choices: ['A replacement starts while the previous worker drains requests', 'A second server joined the pool', 'IIS created a new site', 'The pool switched permanently to a web garden'],
            answer: 0,
            why: 'Overlapping recycling permits temporary coexistence. Check whether the old worker exits after existing work finishes.'
          }
        ]
      },
      {
        title: 'Rapid-Fail Protection & 503s',
        minutes: 9,
        lead: 'Investigate an unavailable application without losing the evidence that explains the failure.',
        sections: [
          {
            title: 'Read the failure pattern',
            body: 'WAS monitors workers and can take a pool out of service when workers repeatedly fail. Rapid-fail protection is enabled by default, with a threshold of five failures within five minutes. This limits repeated process launches. A site can still appear started while its assigned pool is unavailable. An IIS 503.0 points you toward a stopped or disabled pool.'
          },
          {
            title: 'Distinguish a full queue',
            body: 'An HTTP 503 can also occur when incoming requests arrive faster than a pool can accept them. The pool’s queueLength tells HTTP.sys how many waiting requests to allow, with a default of 1,000. Look for a QueueFull reason in the HTTP error logs, usually under %SystemRoot%\\System32\\LogFiles\\HTTPERR, and compare request latency with worker activity. A larger queue can increase waiting time while throughput stays unchanged.'
          },
          {
            title: 'Build an incident timeline',
            body: 'Record the failure time and affected URL, map the application to its pool and inspect the pool state. In Event Viewer, compare System log events from WAS with Application log errors near the first failure. Check recent deployment and identity changes. After fixing the underlying issue in your lab, start the affected pool if needed, repeat the request and monitor for new failures.'
          }
        ],
        example: {
          label: 'Windows PowerShell · recent WAS events',
          code: "$filter = @{\n  LogName = 'System'\n  ProviderName = 'Microsoft-Windows-WAS'\n  StartTime = (Get-Date).AddHours(-1)\n}\nGet-WinEvent -FilterHashtable $filter |\n  Select-Object TimeCreated, Id, Message",
          explain: 'Look for the affected pool name and events leading up to its shutdown. A healthy lab may have no matching events. Change the time window to match the incident you are reviewing.'
        },
        pitfall: 'Repeated restarts can obscure the sequence of failures. Preserve the event history and investigate the first worker error while keeping rapid-fail protection enabled.',
        reference: ['Application pool failure settings', host + 'applicationpools/add/failure'],
        questions: [
          {
            prompt: 'Five worker crashes occur in three minutes, followed by 503.0 responses. Which feature could have disabled the pool?',
            choices: ['Directory Browsing', 'Default Document', 'Idle timeout', 'Rapid-fail protection'],
            answer: 3,
            why: 'Five failures within the default five-minute interval can trigger protection. The earliest crash event is the best starting point for diagnosis.'
          },
          {
            prompt: 'The pool is running, response times rise and HTTP error logs show QueueFull. What should you examine?',
            choices: ['Certificate expiration alone', 'Arrival rate, request duration and worker capacity', 'The configured authentication schemes', 'The order of default documents'],
            answer: 1,
            why: 'Requests are arriving faster than workers can accept them. Identify the slow work or constrained dependency before increasing the queue limit.'
          }
        ]
      }
    ]
  }
]
