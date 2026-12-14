// The examples use a disposable IIS site named Beacon with an application at /reports.
const section = (title, body) => ({ title, body })
const example = (label, code, explain) => ({ label, code, explain })
const question = (prompt, choices, answer, why) => ({ prompt, choices, answer, why })
const learn = (label, path) => [label, 'https://learn.microsoft.com/en-us/' + path]
const appcmd = '%windir%\\System32\\inetsrv\\appcmd.exe'
const inspect = (path, name) => appcmd + ' list config "' + path + '" ^\n  /section:system.webServer/' + name + ' /config:*'

export default [
  {
    title: 'Configuration & Delegation',
    summary: 'Trace inherited settings, control who can override them and plan a safe rollback.',
    lessons: [
      {
        title: 'Trace inherited settings',
        minutes: 6,
        lead: 'Two applications use identical files but load different home pages. Find which IIS settings each request actually sees.',
        sections: [
          section('Start with the requested path', 'Continue with the Beacon site. Assume its /reports application maps to D:\\Sites\\Reports. Take a request for /reports/. The IIS configuration path is Beacon/reports/. Use that path when inspecting settings, even if the application lives on another drive. A file path alone leaves out the parent site, which can supply a different set of defaults.'),
          section('Follow the inheritance chain', 'IIS starts with schema defaults and server configuration in %windir%\\System32\\inetsrv\\config\\applicationHost.config. A location element can target one site or path inside that file. IIS also reads applicable web.config files along the URL hierarchy. A permitted value closer to the request can replace a parent value. Collections can combine entries from multiple levels.'),
          section('Find the source of a difference', 'AppCmd search config lists configuration paths that set a particular section. Compare those paths with the effective values from list config. For each match, inspect the applicable web.config and any matching location elements in the central configuration. Finding an explicit entry for the section helps narrow the search, even if that entry only sets one attribute.'),
        ],
        example: example('Command Prompt · Search and compare', appcmd + ' search config "Beacon/" ^\n  /section:system.webServer/defaultDocument\n' + inspect('Beacon/reports/', 'defaultDocument'), 'Run in an elevated Command Prompt on your IIS lab server. Substitute your actual site and application names. The first command searches under Beacon. The second includes default and inherited values at /reports.'),
        pitfall: 'An empty application web.config can still produce a long list of effective settings. Check parent scopes and targeted location elements.',
        reference: learn('Inspect configuration with AppCmd', 'iis/get-started/getting-started-with-iis/getting-started-with-appcmdexe'),
        questions: [
          question('Which identifier targets the reports application under the IIS site named Beacon?', ['D:\\Published\\Reports', 'Beacon/reports/', 'ReportsPool', 'w3wp.exe'], 1, 'The site name and URL path identify the configuration scope, even when content is on another drive.'),
          question('A default document is active but absent from the application web.config. What should you check first?', ['The DNS record for the site', 'The application pool CPU limit', 'The physical file owner', 'Effective settings at the site and application'], 3, 'An inherited entry or targeted location element can supply the value. Compare the merged settings at both scopes.'),
        ],
      },
      {
        title: 'Control ordered collections',
        minutes: 5,
        lead: 'Predict exactly which file IIS will try when somebody requests a directory.',
        sections: [
          section('Turn a directory into a file', 'With Default Document installed and enabled, a request for a directory can resolve to a file. IIS checks the configured names in order until it finds a matching file. If both index.html and welcome.htm exist, their positions matter. Requesting /welcome.htm directly skips this particular search and helps isolate a directory lookup problem.'),
          section('Work with the collection key', 'A collection defines how to identify each entry. In defaultDocument/files, the value attribute holds the file name. An add inserts an entry, a remove targets an inherited entry by key, and clear discards inherited items at this scope before new ones are added. Other collections have their own keys and may support different operations.'),
          section('Prove the result in a lab', 'Put two small HTML files with distinct headings in a disposable static site. In Default Document, inspect the existing entries, then predict which heading will appear at the root. Test the two direct URLs and the root. In the sample below, removing welcome.htm from the folder would make index.html the next candidate.'),
        ],
        example: example('web.config · Inside system.webServer', '<defaultDocument enabled="true">\n  <files>\n    <clear />\n    <add value="welcome.htm" />\n    <add value="index.html" />\n  </files>\n</defaultDocument>', 'This fragment assumes a delegated section in a test directory. It replaces the inherited list for that scope and its inheriting descendants. It leaves parent files untouched.'),
        pitfall: 'Adding a key already present through inheritance can cause HTTP 500.19. Review the merged list before deciding whether to move, remove or replace an entry.',
        reference: learn('Default document files', 'iis/configuration/system.webserver/defaultdocument/files/'),
        questions: [
          question('Only index.html exists. The ordered list contains welcome.htm followed by index.html. Which file does IIS select for the directory?', ['index.html', 'welcome.htm', 'The file named after the site', 'No file because the first entry is missing'], 0, 'IIS continues down the ordered list until it finds an existing candidate.'),
          question('A child directory must drop one inherited file name and retain the others. Which operation fits?', ['Add the same name again', 'Disable default documents', 'Remove that name by value', 'Clear the collection and leave it empty'], 2, 'A targeted remove suppresses that inherited entry while preserving the remaining candidates.'),
        ],
      },
      {
        title: 'Locks and feature delegation',
        minutes: 6,
        lead: 'Explain why a writable web.config can still fail with HTTP 500.19 and HRESULT 0x80070021.',
        sections: [
          section('Separate file access from policy', 'Windows permissions govern who can edit a file. IIS also governs which sections that file may configure. A developer might own the site directory and still lack permission to redefine Windows Authentication there. When IIS sees an override in a locked section, the request can fail while loading configuration, before application code runs.'),
          section('Locate the lock', 'A section declaration in applicationHost.config can set overrideModeDefault to Deny. A location element can also set overrideMode for a particular path. Locks can apply to individual attributes or collection operations too. Read the detailed error locally, identify the section and inspect the parent that controls it. A child file cannot remove its parent’s lock.'),
          section('Delegate a narrow responsibility', 'Suppose the publishing team needs control of default documents while the platform team controls authentication. Review Feature Delegation at the server and the site’s custom delegation settings. Grant only the feature and scope the team needs. An administrator can keep centrally managed settings at the parent and leave redundant overrides out of the deployment package.'),
        ],
        example: example('PowerShell · Inspect a section declaration', '$file = "$env:windir\\System32\\inetsrv\\config\\applicationHost.config"\nSelect-Xml -Path $file -XPath "//section[@name=\'windowsAuthentication\']" |\n  ForEach-Object { $_.Node.OuterXml }', 'This reads the local server declaration on a standard installation. Compare its default with any applicable location overrides. A declaration alone cannot establish the final lock state for one path.'),
        pitfall: 'Changing a server-wide lock for one application can give unrelated sites control over the same feature. Review the exact path and policy owner first.',
        reference: learn('IIS configuration locking', 'iis/get-started/planning-for-security/how-to-use-locking-in-iis-configuration'),
        questions: [
          question('The deployment account can edit web.config. Error 500.19 reports 0x80070021. Where should you look?', ['The file creation date', 'The HTTP response cache', 'The parent lock on the named section', 'The certificate expiration date'], 2, 'This HRESULT indicates a section locked at a higher scope. File write permission and IIS delegation are separate decisions.'),
          question('Only the Beacon site needs to manage one currently locked feature. Which change best limits the impact?', ['Delegate every feature at the server', 'Have the policy owner delegate that feature for Beacon', 'Move the site to the default pool', 'Make the deployment user a server administrator'], 1, 'Targeted delegation changes the permitted scope for the relevant feature while preserving other sites’ policies.'),
        ],
      },
      {
        title: 'Plan a reversible change',
        minutes: 6,
        lead: 'Decide which settings and files you would need to recover after a bad release.',
        sections: [
          section('Identify the write destination', 'A setting for one application can live in its own web.config or in a location element of the central configuration. For AppCmd configuration writes, /commit:apphost selects applicationHost.config as the destination. The path being configured and the file receiving the setting are separate decisions. Record both in the change plan alongside the original value.'),
          section('Capture the correct state', 'An AppCmd backup captures global IIS configuration, including applicationHost.config. Keep deployment artifacts and site web.config files versioned separately, and account for certificate keys, data and permissions through their approved recovery procedures. Protect backup files because configuration can contain sensitive values. Automatic configuration history checks periodically and might miss two changes made moments apart.'),
          section('Rehearse the recovery decision', 'In a disposable environment, record a known response and the effective settings before changing one value. Repeat the test and check a sibling site. If only the application file changed, recover that file from the previous release. A server configuration restore interrupts service and can reverse unrelated changes, so review the entire difference before considering it.'),
        ],
        example: example('Command Prompt · Inventory server backups', appcmd + ' list backups', 'This lists the available backup names. On a lab server, AppCmd’s add backup operation creates a named snapshot before a planned change. Check the release history separately for site files.'),
        pitfall: 'A recent server backup gives no assurance that a previous application build or its distributed web.config can be recovered.',
        reference: learn('Manage AppCmd backups', 'iis/get-started/getting-started-with-iis/getting-started-with-appcmdexe#managing-backups'),
        questions: [
          question('A release changed only a deployed web.config. Which source is most likely to contain the previous file?', ['HTTP.sys bindings', 'The worker process list', 'The DNS zone', 'The previous release artifact'], 3, 'AppCmd backups focus on server state. Distributed application files belong in your release recovery plan.'),
          question('A command targets Beacon/reports/ and specifies /commit:apphost. What does the switch select?', ['The configuration file to write', 'A worker process to restart', 'The hostname of a new site', 'An application pool identity'], 0, 'The target path determines scope. The switch places the setting in applicationHost.config.'),
        ],
      },
    ],
  },
  {
    title: 'The Request Pipeline',
    summary: 'Follow request processing through modules, handlers, static content and ASP.NET hosting.',
    lessons: [
      {
        title: 'Trace the integrated pipeline',
        minutes: 7,
        lead: 'A request reaches a worker process but never hits your controller. Find where its response could have been decided.',
        sections: [
          section('Follow a request into the worker', 'For an uncached request delivered to w3wp.exe, IIS raises notifications as processing moves forward. In an Integrated pool, native IIS modules and eligible ASP.NET Framework modules can participate in a shared sequence. A module subscribes to particular events. Several modules can act during one stage and one module can listen at several stages.'),
          section('Predict the next notification', 'A simplified path starts with BeginRequest. AuthenticateRequest establishes identity, then AuthorizeRequest checks access. Later, MapRequestHandler selects the component responsible for the resource, and ExecuteRequestHandler runs it. Logging and cleanup follow. A module can end normal processing early, so a rejection during authorization can leave the handler with no work to record.'),
          section('Distinguish installation from use', 'Native module registrations in globalModules identify server components. The effective modules list describes what is enabled for a path. Preconditions can narrow participation further. For example, managedHandler normally limits an ASP.NET Framework module to requests for managed handlers, unless the application enables all managed modules for all requests. Compare the active list with a request trace.'),
        ],
        example: example('Command Prompt · Inspect enabled modules', inspect('Beacon/reports/', 'modules'), 'Look for RequestFilteringModule and StaticFileModule. This answers whether a component is enabled. A Failed Request Tracing record can show which notifications it actually handled.'),
        pitfall: 'Seeing a DLL in globalModules proves its registration at server level. Check the application’s modules list and any preconditions before assuming it ran.',
        reference: learn('IIS modules overview', 'iis/get-started/introduction-to-iis/iis-modules-overview'),
        questions: [
          question('A module denies access during AuthorizeRequest. Why might the application have no controller log entry?', ['Processing can end before the handler runs', 'The handler executes before authentication', 'Authorization always restarts the worker', 'Controllers record only cached responses'], 0, 'An early rejection can skip normal handler execution. Trace the request in IIS to locate the decision.'),
          question('A native module is registered in globalModules. Which evidence shows whether it handled a specific request?', ['The module DLL timestamp', 'The pool process ID alone', 'A request trace showing its notification', 'The site’s binding list'], 2, 'A request trace connects a module to actual execution. The global list only establishes registration.'),
        ],
      },
      {
        title: 'Resolve handler mappings',
        minutes: 6,
        lead: 'Predict why GET and POST to the same path can reach different code.',
        sections: [
          section('Read the ordered list', 'Open Handler Mappings at an application and choose View Ordered List. A mapping describes when IIS can hand off a resource to a particular component. IIS considers the mappings in order. An earlier eligible wildcard mapping can take a request before a more specific entry lower in the list gets a chance.'),
          section('Test every condition', 'Compare the requested path and HTTP verb with each candidate. A path such as *.aspx matches a file pattern. A verb list of GET,HEAD excludes POST. A resourceType of File requires a physical file, while Unspecified can support virtual application routes. Runtime, pipeline mode and worker bitness can also affect which mappings are eligible.'),
          section('Locate the selected component', 'For a native mapping, inspect the modules attribute. StaticFileModule serves files, while FastCgiModule can pass work to a configured FastCGI executable. A managed ASP.NET Framework mapping may specify a handler type. Use a request trace to confirm selection. If request filtering rejected the verb earlier, editing a handler cannot change that first decision.'),
        ],
        example: example('Command Prompt · Read handler order', inspect('Beacon/reports/', 'handlers'), 'Read the first matching path, then check verb, resourceType and preCondition. Predict the result for GET /reports/logo.png and compare it with a trace for that resource.'),
        pitfall: 'A mapping with path="*" is broad. Check its position and constraints before adding another mapping for a more specific path.',
        reference: learn('Handler mapping attributes', 'iis/configuration/system.webserver/handlers/add'),
        questions: [
          question('A route has no file on disk. Which mapping constraint would exclude it solely for that reason?', ['verb="GET" for a GET request', 'path="*"', 'resourceType="Unspecified"', 'resourceType="File"'], 3, 'File requires a physical file. A virtual application route can be eligible for an Unspecified mapping.'),
          question('Two mappings satisfy every condition. What determines which gets the first opportunity?', ['The mapping with the longest name', 'The effective ordered list', 'The newest installed module', 'The order of files on disk'], 1, 'IIS evaluates eligible mappings in configured order. Use View Ordered List at the application scope.'),
        ],
      },
      {
        title: 'Serve static files and MIME types',
        minutes: 5,
        lead: 'The file exists, but IIS logs 404.3. Use the substatus to decide what to inspect.',
        sections: [
          section('Establish who serves the file', 'For a static site, verify the Static Content role service, the effective handler and the physical path. When StaticFileModule serves a file, the staticContent section associates its extension with a media type. An application that handles the URL itself can instead choose its own response headers. Confirm which component produced the response before changing IIS mappings.'),
          section('Read the two status fields', 'In a W3C log with both fields enabled, sc-status 404 and sc-substatus 3 point to a MIME mapping restriction. A 404.7 means request filtering denied the extension. These lead to different checks. Compare the mapping at the application with the parent list and confirm that the asset is intended for public download.'),
          section('Test what the browser receives', 'Choose a known public CSS file from your lab site. Use the browser Network panel to inspect the response status and Content-Type. A stylesheet should arrive as text/css. If you receive text/html, inspect the body for a sign-in page or application fallback. A successful HTTP status alone cannot tell you whether the browser got a stylesheet.'),
        ],
        example: example('web.config · Inside system.webServer', '<staticContent>\n  <mimeMap fileExtension=".labtxt" mimeType="text/plain" />\n</staticContent>', 'For a lab-only site, this declares a new extension for public plain text. First verify the key is absent. Request a harmless sample.labtxt and look for Content-Type: text/plain.'),
        pitfall: 'Avoid wildcard MIME mappings. Review each new extension and keep private configuration, backups and source files outside publicly served folders.',
        reference: learn('Static content MIME mappings', 'iis/configuration/system.webserver/staticcontent/mimemap'),
        questions: [
          question('A public static file is present and IIS records 404.3. What should you examine first?', ['The SNI host name', 'The extension’s effective MIME mapping', 'The HTTP keep-alive timeout', 'The pool’s idle timeout'], 1, 'Substatus 3 identifies a MIME mapping restriction. A separate 404.7 would point to request filtering.'),
          question('A CSS URL returns 200 with Content-Type: text/html. What is a useful next check?', ['Increase the queue length', 'Add another IP binding', 'Inspect the body for a sign-in page or fallback', 'Change the worker bitness'], 2, 'A redirect or a fallback can deliver HTML with a success status. Verify the response before touching the MIME table.'),
        ],
      },
      {
        title: 'ASP.NET Framework and Core',
        minutes: 7,
        lead: 'Identify which process is running your application and where to look for a startup failure.',
        sections: [
          section('Recognize the hosting model', 'An ASP.NET Framework application can use System.Web modules and handlers in an Integrated application pool. ASP.NET Core uses the native ASP.NET Core Module, or ANCM, to connect IIS to a separate application pipeline built from middleware. Look for AspNetCoreModuleV2 and an aspNetCore element in the published web.config to identify that integration.'),
          section('Follow the process boundary', 'In-process hosting runs ASP.NET Core inside w3wp.exe with the IIS HTTP Server implementation. Out-of-process hosting has ANCM forward requests to Kestrel in a separate process on a local port. That process may be dotnet.exe or a published application executable. When reading a process list, predict which arrangement you expect from the hostingModel value.'),
          section('Check deployment prerequisites', 'For an IIS lab, verify the compatible .NET Hosting Bundle and the published application files. If IIS was installed after the bundle, repair the bundle to register the module. Give an in-process app its own application pool. Match its architecture to the worker, then inspect Application events for ANCM startup errors and confirm the required runtime is available.'),
        ],
        example: example('Published web.config · Inside system.webServer', '<handlers>\n  <add name="aspNetCore" path="*" verb="*"\n       modules="AspNetCoreModuleV2" resourceType="Unspecified" />\n</handlers>\n<aspNetCore processPath="dotnet" arguments=".\\Reports.dll"\n            hostingModel="inprocess" />', 'This is an illustrative excerpt for a framework-dependent build. Use the file generated for your actual publish target. Here the hostingModel value places Reports inside the IIS worker.'),
        pitfall: 'A missing dotnet.exe child process can be normal for in-process hosting. Verify hostingModel before diagnosing a process crash.',
        reference: learn('ASP.NET Core Module for IIS', 'aspnet/core/host-and-deploy/aspnet-core-module?view=aspnetcore-10.0'),
        questions: [
          question('Which process runs the app code when an ASP.NET Core site uses in-process hosting under full IIS?', ['w3wp.exe', 'The WAS service host', 'A separate Kestrel process', 'The IIS Manager console'], 0, 'ANCM loads the app into the worker process with IIS HTTP Server for in-process hosting.'),
          question('In the out-of-process model, what receives requests forwarded by ANCM?', ['System.Web inside IIS Manager', 'The Windows certificate store', 'A second HTTP.sys site binding', 'Kestrel in the application process'], 3, 'ANCM forwards to a local Kestrel endpoint. The process may run via dotnet.exe or a published executable.'),
        ],
      },
    ],
  },
  {
    title: 'Authentication & Security',
    summary: 'Trace identities from the browser to disk, enforce access decisions and interpret rejected requests.',
    lessons: [
      {
        title: 'Choose an authentication method',
        minutes: 7,
        lead: 'A public page and an employee portal share a server. Decide how IIS should identify each caller.',
        sections: [
          section('Choose who verifies identity', 'A public site can use Anonymous Authentication. IIS accepts requests without asking visitors for credentials, often using the built-in IUSR account for anonymous access. An application can still authenticate its own users through a sign-in flow. In that design, IIS accepts the traffic and application middleware evaluates the session or token for protected routes.'),
          section('Follow a Windows challenge', 'An intranet that requires domain identity at IIS can use Windows Authentication. Verify the role service is installed, enable Windows Authentication and disable Anonymous at the protected scope. An initial 401 can advertise providers in WWW-Authenticate. A compatible client can then negotiate credentials. Negotiate can use Kerberos when available, and NTLM support depends on configuration and policy.'),
          section('Read the complete exchange', 'In a lab browser, inspect the requests for an authorized test account. A challenge followed by a successful response can be expected. Repeated 401 responses call for checking the exact site, enabled methods, provider configuration and identity policy. Use HTTPS for these flows. Basic Authentication sends reusable credentials in a reversible encoding and requires transport protection.'),
        ],
        example: example('HTTP · Illustrative intranet exchange', 'GET /reports/ HTTP/1.1\nHost: beacon.test\n\nHTTP/1.1 401 Unauthorized\nWWW-Authenticate: Negotiate\n\n[Client completes negotiation]\nHTTP/1.1 200 OK', 'The challenge tells the client which scheme it may use. Real exchanges can require more round trips. Keep tokens and Authorization headers out of shared traces.'),
        pitfall: 'Leaving Anonymous enabled on a Windows-only area can let a request proceed anonymously without the challenge your application expects.',
        reference: learn('Windows Authentication', 'iis/configuration/system.webserver/security/authentication/windowsauthentication/'),
        questions: [
          question('A portal returns 401 with WWW-Authenticate: Negotiate and then 200 for the same user. What can explain this?', ['A failed MIME mapping', 'An expired TLS certificate', 'A normal Windows authentication exchange', 'A duplicate IIS binding'], 2, 'A 401 can start negotiation. Look at the final outcome before treating the first response as an incident.'),
          question('A site uses application-managed sign-in while IIS accepts anonymous requests. Where should its session be validated?', ['In the application authentication middleware', 'In the site binding', 'In the pool recycle schedule', 'In the static MIME map'], 0, 'IIS can admit requests anonymously while the application independently establishes a user session and checks access.'),
        ],
      },
      {
        title: 'Authorize access to a URL',
        minutes: 6,
        lead: 'Every employee can sign in. Only the finance group should be able to open the reports area.',
        sections: [
          section('Define the boundary', 'Authentication establishes identity. Authorization decides what that identity may do. For an intranet with IIS Windows Authentication, the URL Authorization role service can restrict a URL path to Windows users or groups. This can protect static files as well as application entry points. Business checks such as who may view a particular invoice still belong inside the application.'),
          section('Read the effective rules', 'Select the reports application and inspect Authorization Rules. Check inherited entries, including the broad Allow All Users default. Adding a narrow allow entry beside an existing general allow can leave access too broad. Define the intended group and verbs at this path, preserve required parent protections and review the full effective collection with the policy owner.'),
          section('Test both sides of the decision', 'Use separate sessions with two authorized test identities, one inside the target group and one outside. Request the same protected document directly with each identity. Confirm membership grants the expected action, the other account receives no protected content, and an unrelated public page still works. Record the identity, path, verb and result without retaining credentials.'),
        ],
        example: example('Command Prompt · Inspect the URL policy', inspect('Beacon/reports/', 'security/authorization'), 'Read each rule’s accessType, users, roles and verbs. The wildcard * in users covers everyone. A broad allow entry deserves review when access should be limited to a Windows group.'),
        pitfall: 'Hiding a navigation link leaves the underlying URL available for direct requests. Apply access checks at the resource and test its actual URL.',
        reference: learn('IIS URL Authorization rules', 'iis/configuration/system.webserver/security/authorization/'),
        questions: [
          question('A Windows-authenticated employee outside Finance can read a Finance-only page. What is the best first policy check?', ['The default document order', 'The effective URL rules, including inherited allows', 'Whether the HTTPS binding uses SNI', 'The worker process start time'], 1, 'A broad allow can still apply to the user. Inspect the effective authorization collection at that exact path.'),
          question('Which test most directly validates a group-based restriction?', ['Check the admin account can sign in', 'Check a navigation link is hidden', 'Check that the page has HTTPS', 'Request the same resource as a member and a nonmember'], 3, 'Paired tests verify both permitted access and denial while holding the URL and verb constant.'),
        ],
      },
      {
        title: 'Trace local and network access',
        minutes: 6,
        lead: 'A file opens for an administrator but fails for the site with 401.3. Identify the account that needs access.',
        sections: [
          section('Name the principal doing the work', 'The signed-in visitor, anonymous account and application pool identity can be different. Anonymous access commonly uses IUSR, or the pool identity if configured that way. Application code typically opens local files under its process identity unless it impersonates another account. A virtual directory may also specify connection credentials. Identify the failing operation before choosing an account.'),
          section('Read the access control list', 'An NTFS access control list, or ACL, grants or denies rights to Windows security principals. With ApplicationPoolIdentity, the local virtual account for a pool named ReportsPool is IIS AppPool\\ReportsPool. Inspect the target file, its containing folders, inherited entries and group memberships. A 401.3 for a static file points to an ACL problem worth checking along that path.'),
          section('Follow the network identity', 'On domain-joined WEB01, a worker using ApplicationPoolIdentity with no impersonation or explicit credentials normally reaches a file share as the machine account, such as CONTOSO\\WEB01$. Verify both share and NTFS permissions. Different pools on one host can present that same remote identity. If the file server must distinguish applications, plan separate approved service identities with the domain administrator.'),
        ],
        example: example('Command Prompt · Read NTFS permissions', 'icacls "D:\\Sites\\Reports"\nicacls "D:\\Sites\\Reports\\index.html"', 'These commands display the ACLs without modifying them. Look for inherited (I), read (R) and read/execute (RX) entries. Use Windows Effective Access to review a specific account’s combined rights.'),
        pitfall: 'An administrator’s successful file read tests the administrator’s token. Granting broad write access to the entire site can expose application code to modification.',
        reference: learn('Application pool identities', 'iis/manage/configuring-security/application-pool-identities'),
        questions: [
          question('Which identity normally reaches a domain share from WEB01 when a worker uses ApplicationPoolIdentity without impersonation or explicit credentials?', ['IUSR', 'IIS AppPool\\ReportsPool', 'The signed-in visitor', 'The WEB01 machine account'], 3, 'The pool virtual identity is local. Under these conditions Windows presents the domain machine account to the remote share.'),
          question('A worker only needs to create private exports. Which design limits the impact of a write permission?', ['Write access to all published binaries', 'Full control of the entire site for all workers', 'Required write rights on a dedicated private data folder', 'Write access on the parent of all sites'], 2, 'Confine writes to the data location and keep executable content and private exports separate.'),
        ],
      },
      {
        title: 'Interpret request filtering',
        minutes: 6,
        lead: 'A valid upload never reaches application logs. Use IIS request limits and substatus codes to identify the decision.',
        sections: [
          section('Inspect the first decision', 'The Request Filtering module can reject requests based on the HTTP verb, extension, hidden path segments, URL length, query length or body size. This happens early, before a normal application handler runs. Open Request Filtering at the affected site or application and compare its effective policy with the endpoint’s documented input requirements.'),
          section('Pair a status with its substatus', 'Read the W3C log header to locate sc-status and sc-substatus. A 404.6 points to a denied verb and a 404.7 to an extension restriction. A 404.14 indicates an excessive URL length and 404.15 an excessive query string. For a rejected request body, check maxAllowedContentLength and look for the content-length rejection in IIS diagnostics.'),
          section('Calculate an upload budget', 'maxAllowedContentLength is measured in bytes for the request body. A 5 MiB file contains 5,242,880 bytes. A multipart upload also includes boundaries and form fields, so a body cap of exactly that size may reject it. Compare the proxy, IIS and application limits. Test approved sample inputs just below and above the intended limit on a disposable site.'),
        ],
        example: example('web.config · Inside system.webServer', '<security>\n  <requestFiltering>\n    <requestLimits maxAllowedContentLength="6291456" />\n  </requestFiltering>\n</security>', 'This example sets a 6 MiB total body limit in an isolated, delegated lab application. Choose an actual cap from the application’s documented requirements and resource limits.'),
        pitfall: 'Size settings use different units across layers. ASP.NET Framework httpRuntime maxRequestLength uses kilobytes while IIS maxAllowedContentLength uses bytes.',
        reference: learn('Request filtering limits', 'iis/configuration/system.webserver/security/requestfiltering/requestlimits/'),
        questions: [
          question('A request has a short path but a long query string. IIS logs 404.15. Which setting matches?', ['maxQueryString', 'maxAllowedContentLength', 'connectionTimeout', 'queueLength'], 0, 'The 404.15 substatus identifies the query string length limit. Check the effective maxQueryString value.'),
          question('A 5 MiB file exceeds a 5 MiB request body cap during a multipart upload. Why?', ['IIS stores file sizes in seconds', 'Multipart boundaries and fields also consume bytes', 'The certificate chain counts toward the body', 'The MIME mapping doubles the file'], 1, 'The configured limit covers the entire request body. A multipart body contains more than the file payload.'),
        ],
      },
    ],
  },
  {
    title: 'TLS & Certificates',
    summary: 'Connect certificate trust to HTTPS bindings, transport policy and verified renewals.',
    lessons: [
      {
        title: 'Build a chain of trust',
        minutes: 7,
        lead: 'A lab site works on one machine but shows a certificate warning on a new laptop. Reconstruct what each client must verify.',
        sections: [
          section('Match a name to a key', 'A server certificate associates a public key with identities such as DNS names. The TLS endpoint needs access to the matching private key to prove possession during the handshake. Check that the intended host appears in the Subject Alternative Name extension, that the certificate is currently valid and that its permitted uses include server authentication.'),
          section('Follow the issuers', 'A client builds a certification path from the site’s leaf certificate through issuing intermediates to a trusted root. The server normally supplies the leaf and intermediate certificates. Clients make their own trust decisions about roots. A laptop with an intermediate cached can succeed even when the server sends an incomplete chain that a fresh client cannot build.'),
          section('Check the store and the client', 'For a standard IIS binding, inspect Certificates for the Local Computer. Look in Personal or the configured Web Hosting store for the leaf and in Intermediate Certification Authorities for issuing intermediates. Compare the client’s certificate viewer with the expected leaf and chain. For internal sites, confirm that managed clients trust the organization’s issuing hierarchy.'),
        ],
        example: example('PowerShell · Inspect machine certificates', 'Get-ChildItem Cert:\\LocalMachine\\My |\n  Select-Object Subject, DnsNameList, NotAfter, HasPrivateKey, Thumbprint', 'This lists the local machine’s Personal store. HasPrivateKey indicates an associated key. Verify that the endpoint can use it and that the correct certificate is actually served.'),
        pitfall: 'Importing a public .cer alone does not supply a missing private key. Protect private keys and use the approved enrollment or key recovery process.',
        reference: learn('Intermediate certificates for IIS', 'troubleshoot/developer/webapps/iis/www-authentication-authorization/configure-intermediate-certificates'),
        questions: [
          question('An older client succeeds while a new client with the same trusted roots fails to build the chain. What might the old client have cached?', ['The application pool password', 'An HTTP Host header', 'A missing intermediate certificate', 'The server’s private key'], 2, 'A cached issuer can complete an otherwise incomplete chain. Inspect the intermediates the endpoint sends.'),
          question('Which certificate detail should cover the DNS name users type?', ['The Subject Alternative Name', 'The serial number', 'The key length', 'The certificate’s friendly name'], 0, 'Clients match the requested host against the certificate’s DNS identities. A friendly name is only a local label.'),
        ],
      },
      {
        title: 'Inspect HTTPS binding flags',
        minutes: 6,
        lead: 'Two HTTPS sites share one IP and port 443. Compare the IIS binding flags with the registrations Windows uses for TLS.',
        sections: [
          section('Put the handshake in order', 'For a typical new HTTPS connection, DNS resolves a name, a transport connection opens and TLS establishes a protected channel. A client can send the requested hostname in its ClientHello using Server Name Indication, or SNI. The server uses that early name to select a certificate. The ordinary HTTP Host header arrives inside the protected request later.'),
          section('Connect the two binding views', 'On a Windows IIS endpoint, the site’s HTTPS binding describes the IP, port, host and options. HTTP.sys also has SSL certificate registrations used for the handshake with Schannel, the Windows TLS provider. For standard SNI bindings, compare the hostname and port registration, certificate hash and store with the intended site and machine certificate.'),
          section('Decode the binding flags', 'In the HTTPS binding element, sslFlags is a bit field. The value 1 enables SNI. The value 2 selects the Centralized Certificate Store, where certificate files correspond to hostnames. The value 3 combines both flags. In that arrangement, inspect the central store as well. Validate every hostname with a fresh connection and compare the presented certificate and expected content.'),
        ],
        example: example('PowerShell · Compare IIS with HTTP.sys', 'Import-Module WebAdministration\nGet-WebBinding -Protocol https |\n  Select-Object bindingInformation, sslFlags\nnetsh http show sslcert', 'Use elevated Windows PowerShell with IIS Management Scripts and Tools installed. Compare the IIS hostnames with the Hostname:port registrations. For a local certificate, compare its hash with the expected thumbprint.'),
        pitfall: 'If a load balancer terminates client TLS, the browser sees the load balancer’s certificate. Inspect the endpoint handling that connection first.',
        reference: learn('IIS HTTPS binding flags', 'iis/configuration/system.applicationhost/sites/site/bindings/binding'),
        questions: [
          question('Which field supplies the intended hostname early enough for certificate selection?', ['The HTTP Referer header', 'The HTTP Host header', 'The URL query string', 'SNI in the TLS ClientHello'], 3, 'The TLS handshake precedes the protected HTTP request. SNI carries the name at the point a certificate is needed.'),
          question('An HTTPS binding has sslFlags set to 3. Which pair of features does that value select?', ['IP-only selection and HTTP redirects', 'SNI and the Centralized Certificate Store', 'SNI and Windows Authentication', 'HSTS and automatic rebind'], 1, 'The value 3 combines the SNI bit with the Centralized Certificate Store bit. Check the store for a matching certificate file.'),
        ],
      },
      {
        title: 'HTTPS policy and HSTS',
        minutes: 6,
        lead: 'Distinguish three decisions that affect secure connections, from TLS negotiation to a browser’s next visit.',
        sections: [
          section('Locate the TLS policy owner', 'Schannel provides TLS for a Windows IIS endpoint. Supported protocol versions depend on the Windows release, patches and policy. Start with your organization’s supported security baseline and client inventory. Test approved protocol and cipher policy in staging, accounting for other services using Schannel. When a proxy terminates TLS, assess its external policy and the connection to IIS separately.'),
          section('Decide how HTTP is handled', 'An HTTP redirect tells a client where to make its next request. The IIS Require SSL setting rejects an insecure request at the protected path, commonly with 403.4. Decide where a redirect should occur and whether a sensitive endpoint should accept HTTP at all. A redirect cannot protect credentials or data already sent in the first plaintext request.'),
          section('Give the browser a policy', 'HTTP Strict Transport Security, or HSTS, lets a browser remember to use HTTPS after receiving the policy over a valid secure connection. IIS supports site-level HSTS from IIS 10 version 1709. Validate HTTPS first, stage a short max-age and monitor. Add includeSubDomains only when every affected subdomain can support HTTPS for the entire policy lifetime.'),
        ],
        example: example('HTTPS · Illustrative response header', 'Strict-Transport-Security: max-age=300', 'A supporting browser remembers this host’s HTTPS policy for 300 seconds after a valid secure response. This short lab interval illustrates how policy persists across requests.'),
        pitfall: 'A long HSTS lifetime persists in clients even after a server-side change. Verify all affected names and the renewal process before expanding coverage.',
        reference: learn('IIS site HSTS settings', 'iis/configuration/system.applicationhost/sites/site/hsts'),
        questions: [
          question('Which mechanism lets a browser upgrade future visits before sending an HTTP request?', ['A remembered HSTS policy', 'An IIS default document', 'A server-side 302 response', 'An NTFS permission'], 0, 'Once learned over valid HTTPS, HSTS is enforced by the browser before the next insecure request would be sent.'),
          question('What should you confirm before adding includeSubDomains?', ['Every site has the same pool identity', 'The HTTP port is 8080', 'Every covered subdomain supports reliable HTTPS', 'All certificates have the same thumbprint'], 2, 'The browser applies the policy below the issuing host. Each covered service must be ready for HTTPS.'),
        ],
      },
      {
        title: 'Renew and verify certificates',
        minutes: 7,
        lead: 'A renewed certificate is installed, yet clients still see the expiring one. Trace the renewal from issuance to the live binding.',
        sections: [
          section('Inventory each endpoint', 'Record the hostname, TLS termination point, certificate store, thumbprint, expiry, owner and renewal method. Include each server behind a load balancer and any front-end gateway. Schedule alerts early enough for issuance, approvals and validation. Monitor the certificate actually served to clients as well as local inventory, because those two views can diverge.'),
          section('Trace issuance to activation', 'A renewed certificate has a new thumbprint. For a conventional hash-based binding, the endpoint must reference that new certificate. IIS Automatic Rebind can use a Windows certificate renewal event to run a scheduled task that updates matching bindings. Confirm your enrollment workflow generates the expected event. A separate import may need its own binding update.'),
          section('Verify the result independently', 'After renewal in a lab, open a new connection for each hostname from a trusted client. Compare the presented leaf, validity, DNS names and chain with the approved replacement. Check the expected application response too. If one node still presents the old leaf, review that node’s binding and renewal events. Follow the key retirement policy once verification is complete.'),
        ],
        example: example('PowerShell · Look ahead 30 days', 'Get-ChildItem Cert:\\LocalMachine\\My -ExpiringInDays 30 |\n  Select-Object Subject, Thumbprint, NotAfter\nnetsh http show sslcert', 'Correlate expiring certificates in the Personal store with active HTTP.sys binding hashes. Check other configured stores and front-end endpoints separately. An unused certificate can also appear in the inventory.'),
        pitfall: 'A successful enrollment job confirms issuance. Check every TLS termination point before marking the renewal complete.',
        reference: learn('Automatic certificate rebind', 'iis/get-started/whats-new-in-iis-85/certificate-rebind-in-iis85'),
        questions: [
          question('The renewed leaf is in the machine store. Clients still receive the old certificate from this IIS endpoint. What should you compare?', ['The module list and worker count', 'The active binding hash and new thumbprint', 'The document order and file timestamps', 'The site name and pool name'], 1, 'The endpoint can keep referencing the previous certificate after enrollment. Confirm which hash its binding uses.'),
          question('A three-node service renewed its certificates. Which evidence gives the best coverage?', ['A successful renewal email', 'A new certificate in one machine store', 'A single HTTP 200 response from the service', 'Verified live certificate and response for each TLS endpoint'], 3, 'A single successful request can miss a stale node. Verify the live identity and service response across the deployment.'),
        ],
      },
    ],
  },
]
