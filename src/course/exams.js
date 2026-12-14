// Module assessments follow the learning path. Lesson checks live in the lesson files.
export default [
  // IIS Fundamentals
  [
    {
      prompt: 'A browser receives 200 for a diagram but displays its bytes as text. Which part of the exchange tells the browser how the body should be interpreted?',
      choices: ['The Host request header', 'The HTTP method in the request', 'The Content-Type response header', 'The status code in the response'],
      answer: 2,
      why: 'Content-Type identifies the media type. Compare that header with the actual body to see whether the server delivered the expected image.'
    },
    {
      prompt: 'A site administrator changes an HTTP binding. Which component is responsible for updating the Windows HTTP listener with the new configuration?',
      choices: ['World Wide Web Publishing Service', 'The site’s current worker process', 'Windows Process Activation Service', 'The IIS Manager console process'],
      answer: 0,
      why: 'W3SVC configures HTTP.sys using information supplied by WAS. A worker can be idle while the listener configuration changes.'
    },
    {
      prompt: 'An eligible request reaches a healthy on-demand pool with no live worker. It cannot be served from cache. Where can the request wait during startup?',
      choices: ['In the browser’s response cache', 'In a running application handler', 'In the IIS Manager connection list', 'In the pool’s HTTP.sys request queue'],
      answer: 3,
      why: 'The kernel maintains a request queue for the pool. A worker can retrieve waiting requests once WAS has started it.'
    },
    {
      prompt: 'You want to inspect active workers in IIS Manager. Connections currently highlights one website and Worker Processes is absent. Where should you look?',
      choices: ['The site’s Content View', 'The server’s Features View', 'The root application’s Content View', 'The selected site’s Bindings dialog'],
      answer: 1,
      why: 'The server-level Worker Processes view covers workers across pools. IIS Manager changes the available features with the selected scope.'
    },
    {
      prompt: 'A static page remains available after the administrator closes IIS Manager and signs out. Which explanation best fits the IIS architecture?',
      choices: ['Each worker hosts its own IIS Manager console', 'Each browser starts another server-side worker', 'Windows services run independently of the console', 'The sign-out enables permanent response caching'],
      answer: 2,
      why: 'IIS Manager is an administrative interface. Windows services, the listener and worker processes can continue operating after an interactive session ends.'
    }
  ],

  // Installation & Setup
  [
    {
      prompt: 'Two Windows Server machines have IIS installed. Only one can serve the same basic HTML test file. Which comparison first isolates a difference in installed role services?',
      choices: ['Compare the web.config files under both roots', 'Compare the site IDs in each management console', 'Compare each site’s HTTP binding information', 'Compare Web-* InstallState values on both machines'],
      answer: 3,
      why: 'Get-WindowsFeature -Name Web-* inventories installed and available IIS features. Start with Web-Static-Content before comparing site-level configuration.'
    },
    {
      prompt: 'A new Windows Server Core machine serves the default page. An administrator included management tools but cannot launch a local IIS console. What is the appropriate next step?',
      choices: ['Install the Static Content role service', 'Use PowerShell or a configured remote console', 'Enable a second site on the same port', 'Install the Default Document role service'],
      answer: 1,
      why: 'Server Core omits the local graphical console. PowerShell and an authorized remote console can administer that installation.'
    },
    {
      prompt: 'A lab server has ASP.NET 4.x role services, but an application’s deployment checklist requires AspNetCoreModuleV2. Which prerequisite should you verify?',
      choices: ['A compatible .NET Hosting Bundle', 'The Default Document role service', 'The IIS Management Console feature', 'The HTTP Logging role service'],
      answer: 0,
      why: 'The .NET Hosting Bundle supplies the native ASP.NET Core Module. The ASP.NET Framework role services provide a different hosting integration.'
    },
    {
      prompt: 'A learner opens a lab page from File Explorer and sees the expected heading. Which follow-up demonstrates that IIS can return that specific file?',
      choices: ['Inspect the file’s creation date in Explorer', 'Refresh the existing file URL in another tab', 'Request its HTTP URL and verify the response body', 'Verify the site’s folder exists on the system drive'],
      answer: 2,
      why: 'An HTTP request to the configured address, port and path exercises the site. A file URL reads directly from disk.'
    },
    {
      prompt: 'A local site named Gallery uses C:\\Sites\\Gallery. The default IIS welcome page appears at http://127.0.0.1/, while Gallery listens only on HTTP port 8094. What should you try first?',
      choices: ['Open http://127.0.0.1:8094/', 'Open http://127.0.0.1/Gallery/', 'Open http://127.0.0.1:80/Gallery/', 'Open https://127.0.0.1:8094/'],
      answer: 0,
      why: 'The original HTTP URL used the default port, 80. Adding the configured port reaches Gallery. A site’s display name does not automatically become a URL path.'
    }
  ],

  // Sites & Bindings
  [
    {
      prompt: 'The /archive application has a /photos virtual directory mapped to E:\\Media. With direct static file handling, which file corresponds to /archive/photos/2025/lake.jpg?',
      choices: ['E:\\Media\\photos\\2025\\lake.jpg', 'E:\\Media\\2025\\lake.jpg', 'E:\\Media\\archive\\2025\\lake.jpg', 'E:\\Media\\archive\\photos\\2025\\lake.jpg'],
      answer: 1,
      why: 'The virtual directory consumes the /archive/photos prefix. IIS appends the remaining path, 2025/lake.jpg, to the mapped physical directory.'
    },
    {
      prompt: 'An existing site must answer both HTTP and HTTPS for the same name and content. A valid server certificate is available. Which configuration fits?',
      choices: ['Give the root application a second virtual directory', 'Move the application to a second pool for secure traffic', 'Add a second HTTP binding on port 443 alone', 'Keep HTTP and add an HTTPS binding with the certificate'],
      answer: 3,
      why: 'A site can have several bindings. HTTPS needs its own protocol and certificate configuration. A port number alone does not enable TLS.'
    },
    {
      prompt: 'A lab site listens on 127.0.0.1:8091:catalog.test. Which command tests that exact HTTP binding locally with no DNS change or proxy in use?',
      choices: [
        'curl.exe --resolve catalog.test:80:127.0.0.1 http://catalog.test/',
        'curl.exe --resolve catalog.test:8091:127.0.0.1 http://127.0.0.1:8091/',
        'curl.exe --resolve catalog.test:8091:127.0.0.1 http://catalog.test:8091/',
        'curl.exe --resolve catalog.test:8091:127.0.0.1 https://catalog.test:8091/'
      ],
      answer: 2,
      why: 'The override must match the URL host and port. Keeping catalog.test in the HTTP URL supplies the required name while connecting to loopback.'
    },
    {
      prompt: 'The root of a site moves to another drive. Its public name, URL paths and pool must stay the same. Which object owns the folder mapping that needs review?',
      choices: ['The root application’s root virtual directory', 'The pool’s process model settings', 'The server’s DNS registration', 'The site’s incoming HTTP binding'],
      answer: 0,
      why: 'The root virtual directory maps the application root to a physical path. Verify read access on the new drive as part of the move.'
    },
    {
      prompt: 'Two HTTPS sites need different certificates on a single address and port. All clients support SNI. Which design lets the server distinguish the two connections?',
      choices: ['Two paths under the same HTTPS host', 'Two host-specific SNI bindings with matching certificates', 'Two pool identities under an unnamed HTTPS binding', 'Two separate content roots under one hostname'],
      answer: 1,
      why: 'An SNI-aware client supplies its requested name during TLS negotiation. A host-specific registration can select the certificate before the request path is available.'
    }
  ],

  // Application Pools
  [
    {
      prompt: 'A first request still performs expensive application initialization after the pool was set to AlwaysRunning. Which application-level capability should you evaluate?',
      choices: ['A second worker for the existing pool', 'A longer queue for incoming requests', 'Application Initialization with preloadEnabled', 'An additional scheduled recycle before traffic'],
      answer: 2,
      why: 'Starting the pool and executing application startup work are distinct. Application Initialization with preloading can initiate that work when the AlwaysRunning pool starts.'
    },
    {
      prompt: 'A busy worker changes process ID every 29 hours, even during sustained traffic. Which setting best fits this timing?',
      choices: ['The periodic recycle interval', 'The inactivity timeout duration', 'The rapid-fail interval', 'The maximum worker count'],
      answer: 0,
      why: 'The default periodic recycle interval is 29 hours. Check the recorded recycle reason and configured interval before attributing the change to a crash.'
    },
    {
      prompt: 'AppCmd lists four applications in one pool. Two must continue running during a planned recycle of the other pair. What design supports this requirement?',
      choices: ['Give each application a different hostname', 'Place the two pairs in separate application pools', 'Create a virtual directory for each application', 'Set the shared pool’s worker count to two'],
      answer: 1,
      why: 'Recycling affects workers in the chosen pool. With separate pools, one pair can remain in service while the other pair’s workers are replaced.'
    },
    {
      prompt: 'Two ASP.NET Core applications will both use in-process hosting on one IIS server. What satisfies their process isolation requirement?',
      choices: ['One pool with two virtual directories', 'One pool with two site bindings', 'One pool with two worker processes', 'A dedicated application pool for each application'],
      answer: 3,
      why: 'Each in-process ASP.NET Core application requires its own pool. A web garden cannot assign a particular application to one specific worker.'
    },
    {
      prompt: 'An unavailable pool has three minutes of repeated worker failures after a deployment. What evidence is most useful for explaining the first failure?',
      choices: ['Only the final pool state in IIS Manager', 'The most recent successful browser response', 'WAS and Application events near the first exit', 'The total count of configured pools on that server'],
      answer: 2,
      why: 'The pool shutdown can be a later symptom. Correlating early worker events with application errors and deployment timing helps identify the original fault.'
    }
  ],
  // Configuration & Delegation
  [
    {
      prompt: 'A parent and child both add index.html to the same default document collection. The child starts returning 500.19. What should the administrator inspect?',
      choices: ['A duplicate value in the merged collection', 'An overlapping IP address in the bindings', 'A duplicate folder name on the physical drive', 'An expired identity in the IIS application pool'],
      answer: 0,
      why: 'The filename is the collection key. Adding a key already supplied by a parent can cause a duplicate entry error. Inspect the merged list and remove any redundant local addition.'
    },
    {
      prompt: 'A lab directory should consider only alpha.htm and beta.htm, in that order, even if the parent adds new default documents later. Which local collection fits?',
      choices: ['Add alpha.htm and beta.htm after the inherited list', 'Remove today’s inherited names and leave the list empty', 'Clear the inherited list, then add alpha.htm and beta.htm', 'Add beta.htm and alpha.htm, then clear the full list'],
      answer: 2,
      why: 'A clear operation resets the inherited collection at this scope. The subsequent entries define the exact ordered candidates for the lab directory.'
    },
    {
      prompt: 'Two sites map to the same physical folder but behave differently at their roots. How can you check whether site-specific settings explain the difference?',
      choices: ['Compare only the shared folder’s web.config', 'Compare the effective section at each site path', 'Compare only the names of files in that folder', 'Compare the parent and child NTFS permissions'],
      answer: 1,
      why: 'The two URL hierarchies can inherit different settings and central location entries. Inspecting both effective configurations reveals those differences.'
    },
    {
      prompt: 'A centrally managed authentication setting already matches the application’s needs. Its section is locked. A release adds a redundant local override and fails to load. What preserves policy?',
      choices: ['Change the application’s pool identity', 'Reorder the site’s handler mappings', 'Copy the override into a deeper directory', 'Omit the redundant override from the release'],
      answer: 3,
      why: 'A child configuration can inherit the central setting without redeclaring it. Removing the unnecessary override preserves the existing policy.'
    },
    {
      prompt: 'A site-specific central change must be reversed. Another team made unrelated central updates after the last backup. Which plan best preserves their work?',
      choices: ['Compare the central files and reverse only the affected setting', 'Replace the application files with yesterday’s package', 'Restore the entire previous server configuration immediately', 'Replace the target site’s static files with copies from backup'],
      answer: 0,
      why: 'A full central restore can undo later changes elsewhere. Compare the relevant location, make a scoped correction, then verify both the target and a sibling site.'
    }
  ],

  // The Request Pipeline
  [
    {
      prompt: 'A trace shows modules establishing a visitor’s identity and then checking access. Which notification pair should you expect in that order?',
      choices: ['AuthorizeRequest then AuthenticateRequest', 'MapRequestHandler then BeginRequest', 'AuthenticateRequest then AuthorizeRequest', 'ExecuteRequestHandler then AuthenticateRequest'],
      answer: 2,
      why: 'Authentication establishes who the visitor is. Authorization can use that identity to decide whether normal processing may continue.'
    },
    {
      prompt: 'A managed module runs for an ASP.NET Framework page but skips a PNG served by the native static handler. All-managed-modules mode is off. What could explain the difference?',
      choices: ['A TLS certificate for the application only', 'A managedHandler precondition on the module', 'An idle timeout on the application pool', 'A missing default document for the site root'],
      answer: 1,
      why: 'The managedHandler precondition normally limits the module to requests with a managed handler. A native static file handler does not meet that condition.'
    },
    {
      prompt: 'A report mapping accepts GET and HEAD for an existing file. A POST reaches handler selection for the same path. Why is that mapping ineligible?',
      choices: ['The file must be in the site root', 'The pool must be set to Classic mode', 'The mapping must name the site’s host', 'The verb list excludes this method'],
      answer: 3,
      why: 'Each mapping condition must match. The correct path and an existing file cannot compensate for a verb list that excludes POST.'
    },
    {
      prompt: 'An application endpoint generates a CSV download but reports text/html. The trace confirms the application produced the response. Where should you inspect the media type first?',
      choices: ['The result returned by the application endpoint', 'The staticContent mapping for physical CSV files', 'The directory’s default document collection', 'The site’s application pool startup mode'],
      answer: 0,
      why: 'When application code produces the download, it controls the response type. A static MIME mapping affects files served through the static content path.'
    },
    {
      prompt: 'The .NET Hosting Bundle was installed before IIS. A newly published ASP.NET Core site cannot find AspNetCoreModuleV2. Which repair addresses that sequence?',
      choices: ['Change the pool’s managed runtime to CLR v4', 'Add a static MIME mapping for assembly files', 'Repair the compatible Hosting Bundle after IIS setup', 'Switch the application to an ASP.NET Framework handler'],
      answer: 2,
      why: 'Repairing the bundle after IIS installation lets it register the native ASP.NET Core Module. Confirm the module is available before retesting startup.'
    }
  ],

  // Authentication & Security
  [
    {
      prompt: 'An intranet section must require a Windows identity at IIS. Windows Authentication is enabled, yet anonymous requests are still accepted. Which configuration fits the stated policy?',
      choices: ['Allow both methods and require a default document', 'Enable Windows and disable Anonymous at that section', 'Select Anonymous with the pool identity at that section', 'Use the application pool identity for every visitor'],
      answer: 1,
      why: 'When IIS must establish a Windows identity, anonymous access at that protected scope conflicts with the requirement. Verify the expected challenge and authorized access over HTTPS.'
    },
    {
      prompt: 'A staff member is authorized to open the invoices application. Each invoice also has its own approved viewers. Where should that per-invoice decision be made?',
      choices: ['In the HTTPS certificate binding', 'In the pool’s Windows account settings', 'In the URL’s static MIME mapping', 'In the application’s resource authorization logic'],
      answer: 3,
      why: 'IIS can restrict access to a path. The application understands which invoice was requested and which users its business rules permit.'
    },
    {
      prompt: 'A reporting worker reads local files but cannot read a permitted network share. What evidence best identifies a permissions problem on the remote server?',
      choices: ['The network identity and both share and NTFS permissions', 'The local administrator’s access to the worker folder', 'The site’s host name and its server certificate subject', 'The HTTP user’s browser settings and local cache state'],
      answer: 0,
      why: 'The remote server evaluates the identity presented over the network. A virtual pool account may use the machine account, and both share and filesystem permissions apply.'
    },
    {
      prompt: 'An approved test request produces 404.6 before the expected handler runs. Which policy should you compare with the endpoint specification?',
      choices: ['The permitted filename extensions', 'The permitted query string length', 'The permitted HTTP methods', 'The permitted request body size'],
      answer: 2,
      why: 'IIS uses 404.6 for a denied verb. Review the effective request filtering policy for that path before considering changes to handler mappings.'
    },
    {
      prompt: 'An ASP.NET Framework site allows 8,388,608 bytes at IIS and 4,096 KB in httpRuntime. No other limits apply. A complete request body is 5 MiB. Which conclusion follows?',
      choices: ['Both limits allow the complete body', 'The ASP.NET Framework limit is lower and can reject it', 'Only the IIS body limit is exceeded', 'Both limits reject a body of this size'],
      answer: 1,
      why: 'IIS allows 8 MiB here. The Framework setting represents 4 MiB, so the same 5 MiB body fits at IIS and exceeds the application limit.'
    }
  ],

  // TLS & Certificates
  [
    {
      prompt: 'The new leaf certificate has the right DNS name and dates. The machine certificate inventory shows HasPrivateKey as False. What must the team resolve before using this certificate?',
      choices: ['Add another DNS alias for the site', 'Increase the browser’s HSTS lifetime', 'Reorder the trusted root list on the client', 'Recover the matching private key securely'],
      answer: 3,
      why: 'The TLS endpoint must prove possession of the matching private key. A public certificate file alone cannot perform that operation.'
    },
    {
      prompt: 'A load balancer terminates public TLS and opens a separate HTTPS connection to IIS. Users see an expired certificate even though the IIS certificate is current. Where should you look first?',
      choices: ['The public listener on the load balancer', 'The backend’s HTTPS hostname mapping', 'The issuing chain on the IIS server only', 'The worker process hosting the application'],
      answer: 0,
      why: 'The browser negotiates TLS with the public listener. That listener presents its own certificate, while IIS secures the separate backend connection.'
    },
    {
      prompt: 'A plain HTTP request to a protected path returns 403.4. The owner expected a redirect to HTTPS. Which setting most directly explains the response?',
      choices: ['An HSTS policy cached by the client', 'An SNI binding on the HTTPS endpoint', 'Require SSL on the protected path', 'A certificate stored under Web Hosting'],
      answer: 2,
      why: 'Require SSL can reject a request arriving over HTTP. A redirect requires a separately planned response at the appropriate endpoint.'
    },
    {
      prompt: 'A browser received a valid HSTS policy yesterday. The server stops sending the header today, yet the browser still upgrades visits. Why?',
      choices: ['The DNS record still specifies a TLS protocol', 'The browser retains the policy until its lifetime expires', 'The server certificate permanently assigns port 443', 'The server’s HTTP binding now negotiates TLS automatically'],
      answer: 1,
      why: 'The browser remembers the policy for its max-age. Simply omitting the header on later responses does not immediately erase a previously learned policy.'
    },
    {
      prompt: 'A team proposes a new Schannel protocol policy on a Windows server that hosts IIS and other services. Which validation plan reflects the policy’s scope?',
      choices: ['Verify only the IIS site’s binding port', 'Review only the server certificate’s expiration', 'Test only one already-established client connection', 'Test fresh connections to each affected service in staging'],
      answer: 3,
      why: 'Schannel can serve several Windows workloads. Test supported client types and other dependent services before applying the shared policy.'
    }
  ],
  // Rewriting & Reverse Proxy
  [
    {
      prompt: 'A site-root rule matches ^items/([0-9]+)$ and rewrites to detail.aspx?id={R:1} with appendQueryString="false". Which target results from /items/72?lang=fr?',
      choices: ['detail.aspx?id=72&lang=fr', 'detail.aspx?id=72', 'detail.aspx?id=items/72', 'detail.aspx?lang=fr'],
      answer: 1,
      why: 'The first capture contains 72. The original query is separate from the matched path, and appendQueryString is disabled.'
    },
    {
      prompt: 'A temporary move of an approved test endpoint must preserve the POST method and body when the client follows the redirect. Which URL Rewrite action fits?',
      choices: ['Redirect with Permanent (301)', 'Rewrite to an internal URL', 'Redirect with Found (302)', 'Redirect with Temporary (307)'],
      answer: 3,
      why: 'A 307 temporary redirect preserves the method and body. The destination must be designed to receive that same request.'
    },
    {
      prompt: 'A rewrite map contains irregular legacy paths. A rule captures the original path in {R:1}, and its only condition captures the mapped destination. Which value belongs in the redirect action?',
      choices: ['{C:1}', '{R:1}', '{R:0}', '{QUERY_STRING}'],
      answer: 0,
      why: 'The destination was captured by the condition, so its first capture is {C:1}. The rule captures still describe the incoming path.'
    },
    {
      prompt: 'A backend sees a gateway’s network address for every visitor. The application needs original connection details. Which design supplies them with a defined trust boundary?',
      choices: ['Infer the client address from the backend binding', 'Use the gateway’s source address as the visitor identity', 'Accept defined forwarding headers only from known proxy hops', 'Infer each visitor’s scheme from the backend’s listening port'],
      answer: 2,
      why: 'The proxy opens a separate connection. Agree on the forwarding headers it supplies and configure the application to trust them only from the expected gateway.'
    },
    {
      prompt: 'A gateway corrected private redirect URLs. The next page loads, but a link inside the HTML still points to the backend. What should the team inspect first?',
      choices: ['The gateway’s TCP connection pool size', 'The proxy’s upstream request timeout', 'The backend’s default document order', 'The public base URL used to generate links'],
      answer: 3,
      why: 'A Location header correction leaves HTML untouched. Fixing the application’s public URL generation can also account for any public path prefix.'
    }
  ],

  // Diagnostics & Logging
  [
    {
      prompt: 'A rotated W3C log declares “#Fields: cs-uri-stem sc-win32-status sc-status sc-substatus time-taken”. How should you interpret “/notes.pdf 5 401 3 92”?',
      choices: ['HTTP 401.5 with Win32 status 3', 'HTTP 401.92 with Win32 status 5', 'HTTP 401.3 with Win32 status 92', 'HTTP 401.3 with Win32 status 5'],
      answer: 3,
      why: 'Read columns against the current field declaration. The 401.3 points toward filesystem access. The final value of 92 is the elapsed time in milliseconds.'
    },
    {
      prompt: 'A large download takes 6,200 ms in IIS logs, while application code reports 120 ms of work. Which interpretation fits both observations?',
      choices: ['The IIS timing can include sending the response', 'The application timing includes all network delivery', 'The IIS field always measures only worker CPU time', 'The two measurements must use the same boundaries'],
      answer: 0,
      why: 'IIS time-taken can include network transfer time. Compare similar response sizes and look at the application’s measurement boundaries before assigning the delay.'
    },
    {
      prompt: 'Two sites have nearly identical names. The affected site ID is 12, and default per-site W3C logging is active. Which directory should you inspect first?',
      choices: ['FailedReqLogFiles\\W3SVC12', 'LogFiles\\W3SVC12', 'LogFiles\\HTTPERR', 'FailedReqLogFiles\\W3SVC1'],
      answer: 1,
      why: 'Default per-site access logs use a W3SVC directory with the numeric site ID. Failed request traces and HTTP.sys error records are separate sources.'
    },
    {
      prompt: 'A time-triggered FREB file ends at five seconds. The access log reports a nine-second response. What should you establish before blaming the last module in the trace?',
      choices: ['Whether the trace ended at its collection threshold', 'Whether the response used an extra MIME mapping', 'Whether a new site ID was allocated at five seconds', 'Whether the log rollover uses local midnight'],
      answer: 0,
      why: 'A time trigger can end collection while processing continues. The last captured event may precede the final operation by several seconds.'
    },
    {
      prompt: 'For one matched request, the gateway gives up at 25 seconds. The backend began work immediately and finished at 31 seconds. Which investigation follows from this timeline?',
      choices: ['Check whether the client resolved the gateway name', 'Check whether the proxy connected to any backend', 'Compare backend work and dependency spans with the timeout', 'Check whether the public TLS handshake completed'],
      answer: 2,
      why: 'The backend had already received the request. Its result arrived six seconds beyond the gateway’s wait, so investigate the work that occupied that interval.'
    }
  ],

  // Performance & Scale
  [
    {
      prompt: 'During a slowdown, the HTTP.sys queue stays almost empty, worker CPU is low and database calls take much longer. What is the most useful next measurement?',
      choices: ['The number of DNS names on the site', 'The size of the configured HTTP.sys queue alone', 'Time spent waiting for connections and database results', 'The current number of static compressed files'],
      answer: 2,
      why: 'A worker can accept a request and then wait on a dependency. The HTTP.sys queue does not measure time spent waiting inside the application.'
    },
    {
      prompt: 'A shared cache returns another customer’s account summary during a controlled privacy test. Which immediate design decision protects those private responses?',
      choices: ['Reduce the shared entry lifetime to one second', 'Exclude account summaries from shared output caching', 'Move the same shared entries into the kernel cache', 'Vary the shared entry only by the requested language'],
      answer: 1,
      why: 'Permission-sensitive responses should stay outside a shared output cache. A shorter lifetime still permits accidental reuse during that interval.'
    },
    {
      prompt: 'The same JavaScript response transfers 320 KB with identity encoding and 80 KB with gzip. What reduction in transferred body size did the team measure?',
      choices: ['25% reduction', '40% reduction', '60% reduction', '75% reduction'],
      answer: 3,
      why: 'The transfer saved 240 KB. Dividing that saving by the original 320 KB gives 0.75, or 75%. The decoded JavaScript can remain identical.'
    },
    {
      prompt: 'A shared cache serves clients with different compression capabilities. Which response header tells the cache that representation selection depends on their advertised encodings?',
      choices: ['Content-Encoding: gzip', 'Vary: Accept-Encoding', 'Content-Type: application/json', 'Accept-Encoding: identity'],
      answer: 1,
      why: 'Vary identifies request fields used to choose a representation. Content-Encoding describes only the particular body that was delivered.'
    },
    {
      prompt: 'One farm node returns 200 for a static health file while its application cannot access a required dependency. What probe best supports routing to ready nodes?',
      choices: ['A lightweight application check of essential dependencies', 'A repeated request for the same static health file', 'A check that the node has a running worker process', 'A check that the load balancer’s port accepts connections'],
      answer: 0,
      why: 'A readiness check should reflect the work a node needs to perform. A static response can remain available during an application or dependency outage.'
    }
  ],

  // Automation & Deployment
  [
    {
      prompt: 'A site served 2,000 short requests in the past minute. AppCmd LIST REQUESTS returns no rows now. Which explanation should guide the investigation?',
      choices: ['The previous minute’s log has expired', 'Every request must have failed before IIS', 'The site must have changed its numeric ID', 'The command samples work active at that instant'],
      answer: 3,
      why: 'A short request can finish between samples. Use access logs to count completed requests over a period and runtime snapshots to examine current work.'
    },
    {
      prompt: 'An automated binding check receives an access error for one node. What should the report record before any correction is attempted?',
      choices: ['The node matches every expected binding', 'The node is missing all expected bindings', 'The node’s state is unknown because the query failed', 'The node has an unexpected duplicate binding'],
      answer: 2,
      why: 'A failed query provides no reliable observed set. Report the collection failure separately and resolve it before attempting changes based on missing data.'
    },
    {
      prompt: 'A comparison confirms that the HTTPS protocol and bindingInformation match the approved baseline. Which important fact still needs separate verification?',
      choices: ['Which certificate is served and when it expires', 'Whether the host matches the baseline string', 'Whether the configured port matches the baseline', 'Whether the configured protocol is HTTPS'],
      answer: 0,
      why: 'The compared fields encode the protocol, address, port and host. They do not establish the active certificate’s identity or validity period.'
    },
    {
      prompt: 'A Web Deploy trial passed yesterday. Today the release package is unchanged, but the destination application parameter has changed. What should happen before deployment?',
      choices: ['Reuse the preview because the package is identical', 'Check only the timestamp of the existing trial log', 'Compare the package size with yesterday’s package', 'Repeat the trial using the updated target parameters'],
      answer: 3,
      why: 'A trial describes the selected package, parameters and destination at that time. A new target can change the planned operations even with identical package contents.'
    },
    {
      prompt: 'An isolated rollback drill has an older application build and a recent database schema migration. What must be checked before choosing that build for recovery?',
      choices: ['Whether the archive has the newest timestamp', 'Whether the older build supports the current schema', 'Whether the previous worker process still exists', 'Whether the backup folder uses the site display name'],
      answer: 1,
      why: 'A known-good application can depend on an earlier schema. Check compatibility and coordinate the data recovery plan before relying on that release.'
    }
  ]
]
