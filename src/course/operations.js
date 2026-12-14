export default [
  {
    title: 'Rewriting & Reverse Proxy',
    summary: 'Follow a public URL through rule evaluation, upstream routing and the response back to the browser.',
    lessons: [
      {
        title: 'How rewrite rules run',
        minutes: 7,
        lead: 'Make /books/42 reach an existing product handler while the reader keeps the short URL.',
        sections: [
          {
            title: 'Find the input string',
            body: 'URL Rewrite is an optional IIS extension. Confirm that its feature appears in IIS Manager before adding rewrite configuration. A distributed rule in a site root Web.config sees books/42 for /books/42?lang=en. The query string is separate. Move the same rule into /books and its input becomes just 42, relative to that directory.',
          },
          {
            title: 'Follow the captures',
            body: 'First the match pattern tests the path. Then conditions can test values such as QUERY_STRING or whether REQUEST_FILENAME points to an existing file. The action runs when the tests pass. In a regular expression, parentheses capture text. {R:0} means the entire rule match, {R:1} means the first captured group and {C:1} normally comes from the last matched condition.',
          },
          {
            title: 'Predict the next rule',
            body: 'Server-wide global rules run early at PreBeginRequest. Distributed rules run at BeginRequest in parent-to-child order. After a rewrite, later rules can receive the changed path. Use stopProcessing on a final route when later rules should leave it alone. IIS still runs the remaining request pipeline, including applicable authorization checks and handler selection.',
          },
        ],
        example: {
          label: 'Web.config · inside system.webServer/rewrite/rules',
          code: `<rule name="Book detail" stopProcessing="true">
  <match url="^books/([0-9]+)$" />
  <action type="Rewrite" url="detail.aspx?id={R:1}"
          appendQueryString="false" />
</rule>`,
          explain: 'At the site root, /books/42?lang=en resolves to detail.aspx?id=42. The anchors require the whole path to match. Try /books/42/ in Test Pattern and notice the extra slash prevents a match.',
        },
        pitfall: 'By default, an existing query string is appended. Decide whether to keep it, especially when the new destination already has a parameter with the same name.',
        reference: ['URL Rewrite configuration reference', 'https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/url-rewrite-module-configuration-reference'],
        questions: [
          {
            prompt: 'A distributed rule lives in /shop/Web.config. Which path does it match for /shop/item/9?size=m with no prior rewrite?',
            choices: ['/shop/item/9', 'item/9', 'item/9?size=m', '/item/9'],
            answer: 1,
            why: 'The path is relative to /shop and the query string is tested separately.',
          },
          {
            prompt: 'Rule A rewrites a path to detail.aspx. You want the handler to run without rule B rewriting it again. What belongs on A?',
            choices: ['appendQueryString="false"', 'ignoreCase="true"', 'redirectType="Found"', 'stopProcessing="true"'],
            answer: 3,
            why: 'A successful rule with stopProcessing ends further rule evaluation while IIS continues processing the request.',
          },
        ],
      },
      {
        title: 'Redirects & rewrite maps',
        minutes: 7,
        lead: 'Migrate old links without forcing every visitor through a chain of redirects.',
        sections: [
          {
            title: 'Choose who follows the new URL',
            body: 'An internal rewrite changes where IIS processes the current request. A redirect sends a 3xx response with a Location header. If the client follows it, a new request reaches the destination and the browser address changes. Use a redirect when an old, bookmarked address should give way to a new public address.',
          },
          {
            title: 'Choose a status deliberately',
            body: 'During a GET migration, test with Found (302) before making a lasting commitment with Permanent (301). Clients can remember permanent redirects. If a temporary redirect needs to preserve the method and body, URL Rewrite offers Temporary (307). Decide whether the destination is designed to accept that method and body before selecting it.',
          },
          {
            title: 'Separate the lookup table',
            body: 'A rewrite map pairs exact keys with destinations. Put irregular legacy paths in one map and let a single condition look up each key. A blank default and a pattern requiring at least one character let unknown paths fall through. Keep the list one way. Check that no destination leads back to the same key.',
          },
        ],
        example: {
          label: 'Web.config · inside system.webServer/rewrite',
          code: `<rewriteMaps>
  <rewriteMap name="Moves" defaultValue="">
    <add key="start" value="/guide" />
    <add key="faq" value="/help" />
  </rewriteMap>
</rewriteMaps>
<rules>
  <rule name="Old links">
    <match url="^(.*)$" />
    <conditions>
      <add input="{Moves:{R:1}}" pattern="^(.+)$" />
    </conditions>
    <action type="Redirect" url="{C:1}"
            redirectType="Found" appendQueryString="false" />
  </rule>
</rules>`,
          explain: 'At the site root, GET /faq captures faq in {R:1}. The map returns /help, which the condition captures in {C:1}. Expect a 302 pointing to /help. A second GET to /help has no map entry.',
        },
        pitfall: 'A browser can hide intermediate responses by following them automatically. Preserve the network log and inspect every status and Location value.',
        reference: ['Using rewrite maps', 'https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/using-rewrite-maps-in-url-rewrite-module'],
        questions: [
          {
            prompt: 'The browser should replace a retired address with the new public URL after a permanent move. Which action fits?',
            choices: ['Redirect with Permanent (301)', 'Rewrite to a local file', 'Rewrite to an upstream server', 'Redirect with Found (302)'],
            answer: 0,
            why: 'A 301 announces a permanent move and supplies the destination the client should use.',
          },
          {
            prompt: 'In the Moves example, what does GET /pricing do when the key is absent?',
            choices: ['Redirects to the site root', 'Redirects back to /pricing', 'Skips the action and continues processing', 'Returns 404 directly from the map'],
            answer: 2,
            why: 'The default is empty. The .+ in the condition needs at least one character, so this rule cannot act.',
          },
        ],
      },
      {
        title: 'Route requests with ARR',
        minutes: 8,
        lead: 'Trace two connections when an IIS gateway serves a catalog owned by a separate application.',
        sections: [
          {
            title: 'Separate the two connections',
            body: 'A reverse proxy accepts a request on a public binding, then acts as a client to a backend. In IIS, URL Rewrite can select the destination while Application Request Routing (ARR) forwards the request. Check that both extensions are installed. The server-level Application Request Routing Cache feature exposes Server Proxy Settings, where proxying must be enabled for this design.',
          },
          {
            title: 'Define the routing contract',
            body: 'Write down the public prefix, the path expected by the application and the fixed upstream name. A gateway might strip /catalog because the application runs at its own root. Verify the backend binding accepts the host it receives and that the proxy can validate the backend HTTPS certificate. Keep upstream destinations under administrator control.',
          },
          {
            title: 'Carry the right context',
            body: 'The backend sees a connection from the proxy. If it needs the original scheme, host or client IP, agree which forwarding headers the gateway will supply and how the app will consume them. Configure the app to trust only known proxy hops. Verify the values on a lab request before using them to build links or make access decisions.',
          },
        ],
        example: {
          label: 'Request trace · illustrative HTTPS route',
          code: `Browser → gateway
GET https://shop.example.test/catalog/items/7

Gateway → fixed backend
GET https://catalog.internal.test/items/7

Backend → gateway → browser
200 OK`,
          explain: 'The gateway removed the prefix before forwarding. The browser still displays the public address. In a lab, compare the gateway and backend logs for the same request to confirm both paths.',
        },
        pitfall: 'An inbound URL rule alone cannot forward traffic to a remote application. Verify the ARR installation and server proxy settings before debugging the backend.',
        reference: ['Reverse proxy with URL Rewrite and ARR', 'https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing'],
        questions: [
          {
            prompt: 'A gateway serves /catalog/items/7. The backend app expects /items/7. What should the route do?',
            choices: ['Send a public 301 to the private host', 'Forward /catalog/catalog/items/7', 'Strip /catalog when forwarding to the fixed backend', 'Change the response Content-Type'],
            answer: 2,
            why: 'The mapping removes the public prefix for the upstream request while keeping the browser on the public host.',
          },
          {
            prompt: 'Who normally opens the connection to the backend in an ARR reverse proxy design?',
            choices: ['The browser after a 302', 'The ARR gateway', 'The authoritative DNS server', 'The certificate authority'],
            answer: 1,
            why: 'The gateway accepts one connection and acts as a client on the backend connection. The browser need not resolve the private name.',
          },
        ],
      },
      {
        title: 'Repair outbound links',
        minutes: 7,
        lead: 'The first page works, but sign-in sends visitors to an internal hostname. Follow the response to find out why.',
        sections: [
          {
            title: 'Inspect the response first',
            body: 'Open the Network panel, preserve the log and inspect the first response before the browser follows its redirect. If a Location header already contains the private hostname, the problem occurs before the next request. A successful inbound route only proves that the first request reached a backend capable of producing a response.',
          },
          {
            title: 'Choose the narrowest correction',
            body: 'First check the public base URL, scheme and path prefix used by the application. When an older app cannot produce public URLs, URL Rewrite 2 can modify response headers through outbound rules. Match RESPONSE_Location only for the intended redirect statuses and an exact, known backend origin. Reconstruct the public URL from a configured origin and the appropriate path.',
          },
          {
            title: 'Test beyond the redirect',
            body: 'A Location fix leaves HTML links and cookie paths untouched. Inspect a sign-in, the next authenticated page and a static asset. For unavoidable HTML rewriting, use a content-type precondition and narrow tag filters. Scanning response bodies consumes CPU and may require buffering. Check compressed responses separately and prefer generating correct links in the application.',
          },
        ],
        example: {
          label: 'Network inspector · compare two hops',
          code: `Backend response
302 Found
Location: https://catalog.internal.test/login

Expected public response
302 Found
Location: https://shop.example.test/catalog/login`,
          explain: 'The public redirect must restore both the public host and the prefix removed on the inbound leg. The next browser request should pass through the gateway exactly once.',
        },
        pitfall: 'Avoid applying a blanket host substitution to every redirect. A legitimate redirect to an external identity provider must keep its own destination.',
        reference: ['Modifying HTTP response headers', 'https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/modifying-http-response-headers'],
        questions: [
          {
            prompt: 'A 302 contains a private hostname. Which outbound variable targets the redirect destination?',
            choices: ['HTTP_HOST', 'QUERY_STRING', 'REQUEST_URI', 'RESPONSE_Location'],
            answer: 3,
            why: 'Location is a response header. The other values describe the incoming request.',
          },
          {
            prompt: 'Only links in HTML need rewriting. How can you limit the response processing cost?',
            choices: ['Check content type and filter relevant tags', 'Scan all responses, including images', 'Force every response to text/html', 'Add an extra redirect before every page'],
            answer: 0,
            why: 'A precondition skips unrelated responses and a tag filter restricts which parts of the HTML are examined.',
          },
        ],
      },
    ],
  },
  {
    title: 'Diagnostics & Logging',
    summary: 'Read IIS and HTTP.sys logs, interpret substatus codes and trace a failure across servers.',
    lessons: [
      {
        title: 'Read W3C & HTTPERR logs',
        minutes: 8,
        lead: 'A visitor reports an error at 10:32 local time. Find evidence even when the application logged nothing.',
        sections: [
          {
            title: 'Locate the correct stream',
            body: 'Select the site in IIS Manager, record its numeric ID and open Logging. With default per-site file logging, site 3 writes under %SystemDrive%\\inetpub\\logs\\LogFiles\\W3SVC3. Confirm the actual directory, format and selected fields. W3C record times use UTC even when local time controls file rollover. Convert the reported time and check adjacent files near a boundary.',
          },
          {
            title: 'Decode a record',
            body: 'Read the nearest #Fields line because the selected columns can change. cs-method and cs-uri-stem describe the client request. sc-status, sc-substatus and sc-win32-status describe the outcome. The time-taken field measures milliseconds from the first request byte received by HTTP.sys through response send completion and can include network time. Compare similar response sizes before blaming code.',
          },
          {
            title: 'When the site has no entry',
            body: 'Confirm the right node, site, time window and log destination, allowing for buffered writes. HTTP.sys can reject a request before a worker handles it. Look under %SystemRoot%\\System32\\LogFiles\\HTTPERR for kernel error records and inspect s-reason. If both sources are silent, check whether an earlier gateway responded. Share only redacted records because query strings can contain sensitive data.',
          },
        ],
        example: {
          label: 'W3C · selected fields',
          code: `#Fields: time cs-method cs-uri-stem sc-status sc-substatus time-taken
07:32:09 GET /images/map.svg 200 0 81
07:32:10 GET /manual.pdf 200 0 1680`,
          explain: 'A report at 10:32 in UTC+3 aligns with these records. The PDF took 1.68 seconds at the server’s HTTP logging boundary. Compare response bytes and application timing before assigning a cause.',
        },
        pitfall: 'The third number from the end changes meaning when fields change. Parse the header before counting failures across rotated logs.',
        reference: ['Microsoft Learn · diagnosing 4xx and 5xx responses', 'https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/site-behavior-performance/troubleshoot-http-error-code'],
        questions: [
          {
            prompt: 'A client at UTC+3 reports a failure at 16:05. Which W3C record time should you start with?',
            choices: ['19:05', '16:05', '13:05', '03:05'],
            answer: 2,
            why: 'W3C timestamps use UTC. Subtract three hours from the reported local time.',
          },
          {
            prompt: 'The correct site log is empty for a request that HTTP.sys rejected early. Which source may show the reason?',
            choices: ['HTTPERR', 'The application deployment manifest', 'A DNS zone file', 'The site’s rewrite map'],
            answer: 0,
            why: 'HTTP.sys records certain failures in HTTPERR before the request reaches site-level processing.',
          },
        ],
      },
      {
        title: 'Decode IIS substatus codes',
        minutes: 7,
        lead: 'Two clients see the same error page. The IIS log can point to two different causes.',
        sections: [
          {
            title: 'Keep the columns separate',
            body: 'The client typically receives a three-digit HTTP status. IIS records extra detail in sc-substatus, commonly written after a dot. A log row containing 404 and 3 in these columns is called 404.3. The next field, if selected, may be sc-win32-status, a separate operating system result. Always check the field names before interpreting a number.',
          },
          {
            title: 'Choose the next observation',
            body: 'For a missing static asset with 404.0, verify the selected site, mapped physical path and file. For 404.3, inspect the MIME mapping for that extension and confirm the resource should be public. A 401.3 points toward filesystem access. Establish the effective identity and inspect its permissions on the target file and parent directories.',
          },
          {
            title: 'Read a configuration failure',
            body: 'A 500.19 means IIS encountered invalid configuration. Inspect the local detailed error for the HRESULT, config file and source line. For 0x80070021, look for a section locked above this scope. For 0x800700b7, compare collection keys with inherited entries to locate duplicates. Keep detailed errors local and expose a generic response to visitors.',
          },
        ],
        example: {
          label: 'W3C · compare two 404 responses',
          code: `#Fields: cs-uri-stem sc-status sc-substatus sc-win32-status
/assets/logo.svg 404 0 2
/assets/guide.xyz 404 3 50`,
          explain: 'Check the logo’s path first. For guide.xyz, investigate how IIS classifies the file before deciding whether it is appropriate to serve it. Neither line justifies loosening site-wide policy.',
        },
        pitfall: 'A missing MIME type can protect files that were never meant to be served. Avoid wildcard mappings and review the intended content type first.',
        reference: ['IIS detailed errors and substatus codes', 'https://learn.microsoft.com/en-us/iis/troubleshoot/diagnosing-http-errors/how-to-use-http-detailed-errors-in-iis'],
        questions: [
          {
            prompt: 'A static file exists. IIS reports 404.3. Which setting deserves attention first?',
            choices: ['Idle timeout', 'Certificate renewal', 'Default document order', 'MIME mapping for the extension'],
            answer: 3,
            why: 'The static file handler uses 404.3 when the file extension lacks an allowed MIME mapping.',
          },
          {
            prompt: 'A deployment produces 500.19 with HRESULT 0x80070021. What would you compare first?',
            choices: ['Client time and UTC', 'The failing section and its parent locking policy', 'Worker CPU and memory', 'The site IP and certificate expiration'],
            answer: 1,
            why: 'That HRESULT on a 500.19 points to an attempt to override a locked configuration section at a lower scope.',
          },
        ],
      },
      {
        title: 'Failed Request Tracing',
        minutes: 8,
        lead: 'Use a short, targeted trace to see which module handled a request and where it spent time.',
        sections: [
          {
            title: 'Set up both controls',
            body: 'Install the Tracing role service under Health and Diagnostics on the lab server. Select the site, open Failed Request Tracing in the Actions pane and enable it with a bounded file count. Next open Failed Request Tracing Rules and add a rule. The first setting enables site logging. The rule determines which requests produce trace files.',
          },
          {
            title: 'Define what counts as failure',
            body: 'Failed Request Tracing, often called FREB, buffers events during processing. A matching failure condition causes IIS to save a trace. To investigate a missing image, select an appropriate path or extension, status 404 and the relevant WWW Server areas. To investigate a slow endpoint returning 200, use a time threshold. Limit verbose collection to a short test window.',
          },
          {
            title: 'Read events in order',
            body: 'Reproduce once. Open the matching XML under the configured trace directory, commonly %SystemDrive%\\inetpub\\logs\\FailedReqLogFiles\\W3SVC followed by the site ID. Verify the URL and timestamp. Review the request summary and chronological events, then identify the first relevant error, module and notification. Inspect nearby events for context. Secure the trace files and disable temporary collection after testing.',
          },
        ],
        example: {
          label: 'FREB · simplified event extract',
          code: `URL           /assets/guide.xyz
Event         MODULE_SET_RESPONSE_ERROR_STATUS
ModuleName    StaticFileModule
Notification  EXECUTE_REQUEST_HANDLER
HttpStatus    404
HttpSubStatus 3`,
          explain: 'The static file handler set the error during execution. Compare the extension with effective staticContent settings. A later custom error page can change what the visitor sees.',
        },
        pitfall: 'A time-triggered trace can end when it reaches the threshold. Check whether the trace captured the whole request before treating its final event as the last operation.',
        reference: ['Troubleshoot failed requests using tracing', 'https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/health-diagnostic-performance/troubleshoot-failed-requests-using-tracing-in-iis-85'],
        questions: [
          {
            prompt: 'An endpoint returns 200 but sometimes takes nine seconds. Which FREB condition could catch it?',
            choices: ['Time taken above five seconds', 'Only status 500', 'Only status 400–499', 'Only status 503'],
            answer: 0,
            why: 'A time-based rule can capture a slow request even when it eventually succeeds.',
          },
          {
            prompt: 'Tracing is installed and a matching rule exists. No files appear after a reproduction. What separate site control should you check?',
            choices: ['Directory browsing', 'Default documents', 'Failed Request Tracing enablement and output path', 'HTTP redirects'],
            answer: 2,
            why: 'The site must have tracing enabled and a usable output location in addition to a matching rule.',
          },
        ],
      },
      {
        title: 'Trace an ARR timeout',
        minutes: 9,
        lead: 'A gateway logs 502.3 while the backend reports 200. Reconstruct the timeline that makes both records possible.',
        sections: [
          {
            title: 'Start at the gateway',
            body: 'ARR reports 502.3 when it cannot complete the upstream exchange. Connection failures, lost responses and timeouts can all produce this substatus. Look at sc-win32-status and time-taken together. A value of 12002 maps to ERROR_WINHTTP_TIMEOUT. Repeated failures at a similar duration are a reason to compare the observed time with configured timeout limits.',
          },
          {
            title: 'Identify the same request twice',
            body: 'On a lab reproduction, collect targeted failed request traces on the proxy and the destination. Find ARR_SERVER_ROUTED to learn which server was selected. Match the X-ARR-LOG-ID request header across both traces when present. A backend rule limited to 502 may miss the exchange because the backend can record a different result. Align timestamps before comparing events.',
          },
          {
            title: 'Locate the delayed work',
            body: 'If the backend accepted the request quickly but finished after the gateway gave up, inspect its execution time, dependency spans and queue depth. If the backend never saw the request, investigate name resolution, connection establishment and TLS between those servers. Retest one hypothesis at a time. A higher timeout can leave more operations waiting under load.',
          },
        ],
        example: {
          label: 'Incident timeline · matching request ID',
          code: `12:00:00.000  Gateway receives GET /reports/7
12:00:00.040  Backend starts report
12:00:30.010  Gateway logs 502 3 12002
12:00:36.200  Backend finishes generating report`,
          explain: 'The gateway stopped waiting about six seconds before the result was ready. Check the backend’s report generation and dependency timings. Its application success event cannot prove that the client received the result.',
        },
        pitfall: 'A client retry can create another request with the same path within seconds. Correlate by request ID and destination as well as time.',
        reference: ['Troubleshooting 502 errors in ARR', 'https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/application-request-routing/troubleshooting-502-errors-in-arr'],
        questions: [
          {
            prompt: 'What does 12002 in the Win32 field of an ARR 502.3 record indicate?',
            choices: ['A failed MIME lookup', 'A WinHTTP timeout', 'An expired login cookie', 'An invalid XML element'],
            answer: 1,
            why: '12002 identifies ERROR_WINHTTP_TIMEOUT. The surrounding events help locate the delay.',
          },
          {
            prompt: 'Several nodes serve the same path. Which trace evidence best connects a gateway attempt to the right backend request?',
            choices: ['Matching HTTP methods alone', 'Equal local worker process IDs', 'Identical log file names', 'ARR_SERVER_ROUTED and a matching X-ARR-LOG-ID'],
            answer: 3,
            why: 'The route identifies the selected backend and the correlation header distinguishes individual attempts.',
          },
        ],
      },
    ],
  },
  {
    title: 'Performance & Scale',
    summary: 'Measure queue pressure, cache the right responses, tune compression and prepare for node failure.',
    lessons: [
      {
        title: 'Measure queue pressure',
        minutes: 9,
        lead: 'Latency climbs while CPU stays low. Find where requests are waiting before changing a limit.',
        sections: [
          {
            title: 'Distinguish waiting from execution',
            body: 'HTTP.sys queues work for an application pool. Workers take requests from that queue and may wait again inside an application, for example for a database connection. The pool’s queueLength sets a limit on pending HTTP.sys requests. Once full, new arrivals can receive a 503. HTTPERR can record QueueFull. Other 503 causes include an unavailable application pool.',
          },
          {
            title: 'Measure arrival and completion rates',
            body: 'Suppose 120 requests arrive every second and only 100 depart. With steady rates, no rejections and no cancellations, outstanding work grows by 20 per second. After 30 seconds that is 600 additional requests in the system. Some may already be executing. Observe the HTTP.sys queue separately to learn how many remain there.',
          },
          {
            title: 'Look across the same interval',
            body: 'In Performance Monitor, select the pool under HTTP Service Request Queues. Track queue size and rejections alongside completed requests, worker CPU, memory and dependency latency. Compare the 95th percentile response time with a healthy baseline at similar load. If CPU is low, investigate blocked operations. A deeper queue buys time during a burst but can increase waiting under sustained overload.',
          },
        ],
        example: {
          label: 'Command Prompt · read-only queue snapshot',
          code: 'netsh http show servicestate view=requestq verbose=yes',
          explain: 'In an elevated lab console, locate the queue matching your pool. Compare its attached processes and queued work across several samples. Pair those snapshots with time-series counters to catch bursts between samples.',
        },
        pitfall: 'An empty HTTP.sys queue does not rule out application delays. A worker may have accepted many requests that are still waiting on a dependency.',
        reference: ['Application pool settings and queueLength', 'https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/'],
        questions: [
          {
            prompt: 'A service accepts 90 requests per second and finishes 80 per second for 20 seconds. No requests are canceled. How much does outstanding work grow?',
            choices: ['10 requests', '80 requests', '1,600 requests', '200 requests'],
            answer: 3,
            why: 'The difference is 10 requests per second. Over 20 seconds, 200 additional requests are waiting or executing.',
          },
          {
            prompt: 'Which observation most directly connects a 503 to a full HTTP.sys application queue?',
            choices: ['A high average page size', 'An HTTPERR entry with QueueFull for the pool', 'A cold browser cache', 'A 200 from another server'],
            answer: 1,
            why: 'QueueFull identifies the rejection reason. A 503 by itself can also indicate other availability problems.',
          },
        ],
      },
      {
        title: 'Design an output cache',
        minutes: 8,
        lead: 'A public price list changes once a minute. Reuse the rendered response without mixing currencies or users.',
        sections: [
          {
            title: 'Choose where reuse happens',
            body: 'An IIS output cache can reuse a completed response instead of invoking an expensive handler again. A user-mode entry lives in a worker process. An eligible kernel-mode entry lives in HTTP.sys and can be served before the worker runs. Browser and intermediary caches follow their own HTTP caching rules. Identify which layer you are observing when you measure a hit.',
          },
          {
            title: 'Define the key and lifetime',
            body: 'List every input that changes the public response. If /prices.aspx?currency=SAR differs from currency=EUR, use a user-mode profile that varies by currency. IIS kernel-mode output caching lacks varyByQueryString support. Set a lifetime the business can accept and decide how updates invalidate results. Keep personalized, permission-sensitive and private responses out of a shared cache.',
          },
          {
            title: 'Prove correctness before speed',
            body: 'In a lab, alternate currencies and check the returned amounts, then repeat a single variant. Inspect backend invocation counts, cache hits and memory. Change a test price and check when it appears. A high-cardinality key, such as a unique request ID, creates many entries with little reuse. Measure the number of useful hits per stored variant.',
          },
        ],
        example: {
          label: 'Lab design · expected user-mode cache keys',
          code: `GET /prices.aspx?currency=SAR  → key A
GET /prices.aspx?currency=EUR  → key B
GET /prices.aspx?currency=SAR  → key A

Maximum permitted staleness    → 30 seconds`,
          explain: 'The third request can reuse A if it was stored and is still valid. To inspect the separate HTTP.sys cache, use netsh http show cachestate in an elevated console. User-mode entries live elsewhere.',
        },
        pitfall: 'A shorter lifetime still exposes the wrong response if the key omits an input. Fix the key or avoid shared caching for that route.',
        reference: ['Configuring IIS output caching', 'https://learn.microsoft.com/en-us/iis/manage/managing-performance-settings/configure-iis-7-output-caching'],
        questions: [
          {
            prompt: 'The rendered public response changes by a query parameter. Which IIS output cache option supports varyByQueryString?',
            choices: ['A user-mode output cache profile', 'Only a kernel-mode profile', 'The static compression directory', 'The HTTP.sys request queue'],
            answer: 0,
            why: 'IIS supports query-string variation in user-mode output caching. Its kernel-mode output cache lacks this option.',
          },
          {
            prompt: 'A profile stores a different entry for every unique request ID. What effect should you expect?',
            choices: ['More repeated hits on one entry', 'Guaranteed invalidation on content change', 'Many distinct entries with little reuse', 'Automatic sharing across farm nodes'],
            answer: 2,
            why: 'A unique key keeps later requests from selecting the earlier result, reducing reuse and increasing storage pressure.',
          },
        ],
      },
      {
        title: 'Tune HTTP compression',
        minutes: 7,
        lead: 'A large JavaScript bundle and a live JSON feed can both shrink in transit. Their CPU costs differ.',
        sections: [
          {
            title: 'Follow content negotiation',
            body: 'A client advertises encodings in Accept-Encoding. A server that selects gzip identifies the representation with Content-Encoding: gzip. The original media type remains in Content-Type. Check for Vary: Accept-Encoding where shared caches store multiple representations. Test with actual GET requests for the same URL because header-only responses may take a different path.',
          },
          {
            title: 'Separate static and dynamic work',
            body: 'Static compression can save a compressed copy on disk and reuse it. Eligibility can depend on MIME type, file size and request frequency. Dynamic compression works as the application produces output and consumes CPU on the response path. Check the installed role services, server httpCompression settings and effective urlCompression switches at the site.',
          },
          {
            title: 'Measure the tradeoff',
            body: 'Compare the same resource with identity and gzip requested. Record transferred bytes, CPU and response time after warm-up. IIS has separate dynamic compression thresholds for disabling the feature at high CPU and re-enabling it after usage falls. A gap between thresholds avoids constant switching. Test under representative lab load before changing either value.',
          },
        ],
        example: {
          label: 'Response comparison · same JavaScript asset',
          code: `Accept-Encoding: identity
Content-Length: 240000

Accept-Encoding: gzip
Content-Encoding: gzip
Content-Length: 72000
Vary: Accept-Encoding`,
          explain: 'The encoded body is 30% of the original size, a 70% reduction. Check the transferred size in browser developer tools. The decoded resource size can remain identical.',
        },
        pitfall: 'An already compressed video or image may gain very little from gzip. Compare measured savings with the CPU cost before adding MIME types.',
        reference: ['IIS HTTP compression settings', 'https://learn.microsoft.com/en-us/iis/configuration/system.webserver/httpcompression/'],
        questions: [
          {
            prompt: 'Which response header confirms that the delivered body uses gzip?',
            choices: ['Accept-Encoding: gzip', 'Vary: Accept-Encoding', 'Content-Encoding: gzip', 'Content-Type: application/json'],
            answer: 2,
            why: 'Accept-Encoding advertises support. Content-Encoding identifies how this response body was encoded.',
          },
          {
            prompt: 'Why might dynamic compression stop during a CPU spike and resume after the load subsides?',
            choices: ['The file extension changed', 'The TLS certificate was renewed', 'A browser closed its cache', 'IIS crossed configured CPU thresholds'],
            answer: 3,
            why: 'IIS can suspend dynamic compression above a configured CPU level and resume it when CPU falls below the lower threshold.',
          },
        ],
      },
      {
        title: 'Build a resilient web farm',
        minutes: 9,
        lead: 'Keep a signed-in visitor working when one of three IIS nodes leaves service.',
        sections: [
          {
            title: 'Route to ready nodes',
            body: 'An ARR server farm groups backend servers behind a routing rule. A load balancing algorithm chooses among eligible nodes. Round robin distributes requests in turn, but expensive requests can still make one node busier. Configure a lightweight health test against an application readiness URL. A static file can stay healthy while a required application component fails.',
          },
          {
            title: 'Decide where state lives',
            body: 'ARR client affinity uses a cookie to favor the same backend across requests. It can help a legacy application with in-process sessions, but cannot recover that state after a worker disappears. For an ASP.NET Core farm, plan shared session storage where required and a protected, shared Data Protection key ring with a consistent application name across equivalent instances.',
          },
          {
            title: 'Rehearse a rolling update',
            body: 'Measure whether the remaining nodes can handle the load. Stop sending new work to one lab node, allow existing work to finish and update that node. Verify readiness, version and a signed-in journey before returning traffic gradually. Monitor latency and errors on every node. Include the gateway itself in the availability plan because all requests pass through it.',
          },
        ],
        example: {
          label: 'Capacity exercise · equal nodes',
          code: `Peak arrival rate                180 requests/s
Safe measured capacity per node   75 requests/s
Three healthy nodes              225 requests/s
One node out of service          150 requests/s`,
          explain: 'The farm is 30 requests per second short at peak during maintenance. Four identical nodes would leave three serving 225 requests per second, assuming the gateway and shared dependencies can keep up.',
        },
        pitfall: 'Repeated tests from one browser with an affinity cookie can all land on one server. Check per-node telemetry and use independent sessions when verifying distribution.',
        reference: ['HTTP load balancing with ARR', 'https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/http-load-balancing-using-application-request-routing'],
        questions: [
          {
            prompt: 'What happens to session data held only in a worker’s memory when that worker disappears?',
            choices: ['ARR copies it to a spare node', 'It is lost even if an affinity cookie remains', 'The browser restores it from the routing cookie', 'HTTP.sys rebuilds it from the request queue'],
            answer: 1,
            why: 'Affinity influences routing. Session continuity needs a storage design that survives worker or node loss.',
          },
          {
            prompt: 'Each node can safely serve 60 requests per second. What minimum node count sustains 150 requests per second with one node offline?',
            choices: ['Four', 'Three', 'Two', 'Five'],
            answer: 0,
            why: 'Three serving nodes can handle 180 requests per second. A fourth allows one to leave service.',
          },
        ],
      },
    ],
  },
  {
    title: 'Automation & Deployment',
    summary: 'Inspect effective configuration, detect drift, preview a deployment and rehearse recovery.',
    lessons: [
      {
        title: 'Inspect IIS with AppCmd',
        minutes: 8,
        lead: 'Answer three operational questions from a console. Which site owns a path, which pool runs it and what is executing now?',
        sections: [
          {
            title: 'Follow the object model',
            body: 'AppCmd.exe lives in %SystemRoot%\\System32\\inetsrv with the IIS Management Scripts and Tools feature. Use a 64-bit Command Prompt on your lab server with the required permissions. LIST SITE identifies sites, numeric IDs and bindings. LIST APP links application paths to application pools. LIST VDIR shows how virtual paths map to content directories.',
          },
          {
            title: 'Connect configuration to runtime',
            body: 'LIST WP shows running worker processes and pool names. An on-demand pool can have no worker until traffic arrives. During an overlapped recycle, two process IDs may briefly serve one pool. With Request Monitor installed, LIST REQUESTS shows active work. A short request can finish between snapshots, so use logs for historical counts.',
          },
          {
            title: 'Inspect effective settings',
            body: 'LIST CONFIG accepts an IIS configuration path such as "Default Web Site/" and a section name. Add /config:* to include inherited and default values. Compare the affected application path with the site root to isolate changes. Query one relevant section at a time, since broad configuration exports can contain sensitive values.',
          },
        ],
        example: {
          label: 'Command Prompt · read-only inspection',
          code: String.raw`set "AC=%SystemRoot%\System32\inetsrv\appcmd.exe"
"%AC%" list app
"%AC%" list wps /apppool.name:DefaultAppPool
"%AC%" list requests /apppool.name:DefaultAppPool
"%AC%" list config "Default Web Site/" /section:system.webServer/defaultDocument /config:*`,
          explain: 'Replace the pool and site with names from the lab. The first line defines a shortcut for this console session. Compare the effective default document list with what the local Web.config declares.',
        },
        pitfall: 'A process ID can change during a recycle. Refresh the worker-to-pool mapping before associating a process counter with an application.',
        reference: ['Getting started with AppCmd.exe', 'https://learn.microsoft.com/en-us/iis/get-started/getting-started-with-iis/getting-started-with-appcmdexe'],
        questions: [
          {
            prompt: 'Which AppCmd query connects a currently running w3wp.exe process ID to its application pool?',
            choices: ['list vdirs', 'list sites', 'list wps', 'list backups'],
            answer: 2,
            why: 'The worker process objects expose both the running process ID and the application pool name.',
          },
          {
            prompt: 'A value inherited from a parent is missing from a local configuration excerpt. Which LIST CONFIG option includes effective values?',
            choices: ['/config:*', '/text:name', '/site.id:1', '/wp.name:1234'],
            answer: 0,
            why: 'The /config:* switch includes inherited and default configuration for the chosen scope.',
          },
        ],
      },
      {
        title: 'Detect drift with PowerShell',
        minutes: 9,
        lead: 'Turn a one-time settings check into a repeatable comparison between desired and observed IIS state.',
        sections: [
          {
            title: 'Query structured objects',
            body: 'On a Windows Server lab machine with IIS Management Scripts and Tools, open 64-bit Windows PowerShell 5.1 and import WebAdministration. Get-Website returns site information. Get-WebBinding returns configured bindings. Get-WebAppPoolState reports runtime state for an application pool. Keep the results as objects for comparison and apply display formatting only at the very end.',
          },
          {
            title: 'Define exactly what should match',
            body: 'A drift check compares observed values with an approved baseline. For a binding, compare protocol and bindingInformation together. The latter carries IP, port and host. Add separate checks for TLS flags, certificate association and expiration as needed. Sort multi-value collections consistently and exclude volatile data such as worker IDs unless the investigation explicitly needs them.',
          },
          {
            title: 'Make repeats predictable',
            body: 'An idempotent operation can be run again without changing a server that already meets the target. Start with a read-only report. In an approved change workflow, handle missing prerequisites and access errors separately from missing objects, change only confirmed differences and query the result again. A second run should report no remaining drift for the managed properties.',
          },
        ],
        example: {
          label: 'Windows PowerShell · read-only binding comparison',
          code: `Import-Module WebAdministration -ErrorAction Stop
$site = Get-Website -Name 'Catalog' -ErrorAction Stop
if (!$site) { throw 'Catalog site missing' }
$expected = @('https *:443:shop.example.test')
$actual = @(Get-WebBinding -Name $site.Name -ErrorAction Stop |
  ForEach-Object { "$($_.protocol) $($_.bindingInformation)" })
Compare-Object -ReferenceObject $expected -DifferenceObject $actual`,
          explain: 'After a successful query, <= marks an expected binding missing from the actual set. => marks an unexpected binding. No output indicates that these projected binding strings match. Certificate health needs its own test.',
        },
        pitfall: 'An unavailable server or access error is an unknown result. Record the failure and stop any automatic correction that depends on that observation.',
        reference: ['WebAdministration PowerShell module', 'https://learn.microsoft.com/en-us/powershell/module/webadministration/?view=windowsserver2025-ps'],
        questions: [
          {
            prompt: 'With expected bindings as the reference and observed bindings as the difference, what does <= mean?',
            choices: ['Present only on the server', 'Present only in the approved baseline', 'Present on both sides', 'The certificate has expired'],
            answer: 1,
            why: 'The left side is the reference. A left-only binding was expected but absent from the observed set.',
          },
          {
            prompt: 'Which behavior best demonstrates idempotence after a successful configuration change?',
            choices: ['Every run adds another binding', 'Every run recycles all pools', 'The script suppresses every error', 'A repeat with the same desired state makes no further changes'],
            answer: 3,
            why: 'An idempotent workflow converges on the desired state and leaves an already compliant server unchanged.',
          },
        ],
      },
      {
        title: 'Preview a Web Deploy release',
        minutes: 9,
        lead: 'Inspect what a deployment would change before putting a release on a server.',
        sections: [
          {
            title: 'Understand the package boundary',
            body: 'Web Deploy is a separate deployment tool. Its providers describe the resources included in an operation. A package can carry content, configuration and other resources selected when it was built. Inspect the manifest and declared parameters. Confirm that the target has the right IIS role services, application runtime and hosting components before scheduling a release.',
          },
          {
            title: 'Preview the exact target',
            body: 'Use a trusted package in an isolated staging environment. Supply the intended application path and environment-specific parameters without placing secrets in command history. A trial run with -whatif reports planned actions. Review deletes, access-control changes and destination paths. Protect uploads and other mutable data from a sync that could remove files absent from the package.',
          },
          {
            title: 'Verify beyond the exit code',
            body: 'Before promotion, record the artifact version and rollback plan. After a staging deployment, verify the correct binding, a static resource, a dynamic route and an authenticated workflow where applicable. Check the release identifier and recent status codes. A successful file sync can coexist with an incompatible runtime or a failing application startup.',
          },
        ],
        example: {
          label: 'Command Prompt · local Web Deploy trial',
          code: String.raw`msdeploy.exe -verb:sync -whatif ^
  -source:package="C:\Stage\Catalog.zip" ^
  -dest:auto ^
  -setParamFile:"C:\Stage\Catalog.SetParameters.xml"`,
          explain: 'This assumes Web Deploy is on PATH and the trusted package and matching parameter file target a local lab application. The caret continues a command in cmd.exe. Review the preview for unintended changes before any deployment.',
        },
        pitfall: 'A trial describes the target at that moment. If files, parameters or the package change afterward, generate a new preview.',
        reference: ['Performing a Web Deploy trial', 'https://learn.microsoft.com/en-us/aspnet/web-forms/overview/deployment/advanced-enterprise-web-deployment/performing-a-what-if-deployment'],
        questions: [
          {
            prompt: 'Which MSDeploy option previews a synchronization without applying the planned changes?',
            choices: ['-verb:sync alone', '-dest:auto', '-setParamFile', '-whatif'],
            answer: 3,
            why: 'The -whatif option asks Web Deploy to report proposed changes in trial mode.',
          },
          {
            prompt: 'A staging preview proposes deleting customer uploads absent from the package. What should happen next?',
            choices: ['Continue because the preview succeeded', 'Add the uploads to every application build', 'Protect the mutable data, correct the sync scope and preview again', 'Turn off the deployment log'],
            answer: 2,
            why: 'Uploads have a separate lifecycle. Review their storage and exclusions, then verify the corrected scope before a live sync.',
          },
        ],
      },
      {
        title: 'Rehearse recovery & rollback',
        minutes: 10,
        lead: 'A release causes 500.19 on one site. Practice recovering the affected layer while preserving unrelated changes.',
        sections: [
          {
            title: 'Inventory the recovery points',
            body: 'The Application Host Helper Service monitors IIS configuration changes and periodically keeps history snapshots, typically under %SystemDrive%\\inetpub\\history. AppCmd can also create a named backup of global IIS configuration before a planned change. Check the timestamp, retention and contents of available copies. A short history interval can still combine several edits into one snapshot.',
          },
          {
            title: 'Match the recovery to the fault',
            body: 'Record the failing request, HRESULT and configuration source. If only a release’s local Web.config changed, compare that release with the last known working artifact. Restoring global configuration through AppCmd stops the server and can revert unrelated site changes. Plan content, certificates and private keys, keys used for protected settings, and database recovery independently of IIS configuration backups.',
          },
          {
            title: 'Complete a recovery drill',
            body: 'In an isolated replica, choose a known-good application version compatible with the current database schema. Record the recovery start time. After the rollback, test the public URL, a representative application transaction and an unaffected neighboring site. Check logs for residual errors. Record elapsed recovery time and any data loss, then compare both with the service’s recovery objectives.',
          },
        ],
        example: {
          label: 'Windows PowerShell · read-only recovery inventory',
          code: String.raw`Get-Service AppHostSvc
& "$env:SystemRoot\System32\inetsrv\appcmd.exe" list backups
Get-ChildItem "$env:SystemDrive\inetpub\history" -Directory |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 5 Name, LastWriteTime`,
          explain: 'This checks the helper service, lists available AppCmd backups and inspects the default history path. Verify the configured path if the directory is missing. Record which version predates the failure and which other changes it contains.',
        },
        pitfall: 'A backup listing proves a copy exists. Only a recovery drill can reveal missing dependencies, incompatible data changes or a recovery process that takes too long.',
        reference: ['IIS configuration history', 'https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/confighistory'],
        questions: [
          {
            prompt: 'Only the new version of one site’s Web.config is faulty. Other sites received valid changes today. Which recovery plan has the smallest appropriate scope?',
            choices: ['Revert the affected site to a verified compatible release', 'Restore last week’s global server configuration', 'Rebuild every pool on the host', 'Restore all application databases'],
            answer: 0,
            why: 'A site-level release rollback addresses the faulty artifact while preserving unrelated changes on the server.',
          },
          {
            prompt: 'Which evidence best shows that a recovery plan actually works?',
            choices: ['A recent history folder exists', 'A timed replica recovery passes application, data and neighboring-site checks', 'The backup has a descriptive name', 'The application pool is configured to start'],
            answer: 1,
            why: 'A measured recovery validates dependencies, service behavior and recovery time. The other observations only confirm individual prerequisites.',
          },
        ],
      },
    ],
  },
]
