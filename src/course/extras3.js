export default [
  {
    lesson: 3,
    title: 'WebSocket upgrades through IIS',
    lead: 'Follow the handshake that turns a short HTTP exchange into a two-way stream.',
    sections: [
      {
        title: 'Recognize the protocol switch',
        body: 'For an HTTP/1.1 WebSocket connection, the client sends a GET with Connection: Upgrade, Upgrade: websocket and WebSocket handshake fields. An accepting server replies with 101 Switching Protocols and a matching Sec-WebSocket-Accept value. The connection then carries WebSocket frames in both directions. In browser developer tools, inspect the socket’s handshake and Messages view separately. A successful handshake can still be followed by an immediate close or a silent application.',
      },
      {
        title: 'Check each hop',
        body: 'On Windows Server, look under Web Server → Application Development for the WebSocket Protocol role service. IIS provides protocol support and the application must accept the requested endpoint. A reverse proxy must also support WebSockets on the selected route and relay data after negotiation. In a local lab, compare the path that the client requested with the path the proxy sent upstream. Check each hop’s HTTP version because HTTP/2 WebSockets use extended CONNECT.',
      },
    ],
    challenge: 'A local HTTP/1.1 socket works directly at /feed. Through the gateway, /live/feed returns 200 with the home page. Which evidence would you check first?',
    explanation: 'A 200 with HTML means the client never switched protocols. Compare the gateway’s selected rule and upstream path with /feed, then check whether the upgrade reached that handler. A fallback page can hide a route mismatch. Check message handling only after the handshake succeeds.',
    reference: ['WebSocket Protocol in IIS', 'https://learn.microsoft.com/en-us/iis/configuration/system.webserver/websocket'],
  },
  {
    lesson: 3,
    title: 'Busy worker or blocked request?',
    lead: 'Use the same process ID and time window to distinguish CPU work from time spent waiting.',
    sections: [
      {
        title: 'Anchor the counters to a process',
        body: 'Use AppCmd list wp to map a pool to its w3wp.exe process ID. In Performance Monitor, pair the Process counters ID Process and % Processor Time for each candidate worker instance. A label like w3wp#1 can point to a different worker after a recycle. Compare CPU with request duration, throughput and the pool’s HTTP Service Request Queues counters over the same interval. Low machine-wide CPU can hide a single busy thread.',
      },
      {
        title: 'Read two views of a trace',
        body: 'During a brief lab reproduction, Windows Performance Recorder can collect Event Tracing for Windows data with its CPU Usage profile. In Windows Performance Analyzer, select the delay interval and filter to the worker PID. CPU Usage (Sampled) highlights frequently executing stacks. CPU Usage (Precise) helps investigate thread waits and wake-ups. Compare those findings with a slow-request trace. An asynchronous database call can leave a request pending while its original thread runs other work.',
      },
    ],
    challenge: 'Requests take twelve seconds. The correct worker uses little CPU, the HTTP.sys queue stays empty and a request trace spends almost all its time in the application handler. What would you inspect next?',
    explanation: 'The worker accepted the requests, but the handler is making slow progress. Compare dependency timings, connection pool waits and thread activity for those same requests. Check for a slow downstream call before changing CPU capacity or queue length. Low CPU alone cannot identify the cause.',
    reference: ['Analyze CPU use and waits with WPR and WPA', 'https://learn.microsoft.com/en-us/troubleshoot/windows-server/support-tools/support-tools-xperf-wpa-wpr'],
  },
  {
    lesson: 4,
    title: 'Warm up a replacement worker',
    lead: 'A worker can be running for minutes before the first visitor triggers expensive application startup.',
    sections: [
      {
        title: 'Separate pool and application startup',
        body: 'OnDemand lets a pool wait for traffic before launching a worker. AlwaysRunning lets WAS start the worker proactively. An application inside that process can still have a cold cache. With the Application Initialization role service installed, preloadEnabled on the application works with AlwaysRunning to initiate loading when the pool starts. The separate doAppInitAfterRestart option covers an application restart, which can happen while the same worker process remains alive.',
      },
      {
        title: 'Observe the handoff',
        body: 'During an overlapped recycle with initialization configured, IIS can keep the earlier worker serving requests while the replacement runs its initialization URLs. The handoff follows completion of those requests. Choose a lightweight, repeatable route that exercises the startup work you care about without changing business data. In a lab, correlate startup timestamps, worker IDs and the first real request. A static page can finish quickly while leaving the application’s expensive code untouched.',
      },
    ],
    challenge: 'The pool uses AlwaysRunning and preloading. The initialization URL serves a static logo. Why might the first report after each recycle still take eight seconds?',
    explanation: 'The new worker can complete the logo request without loading the report engine or filling its process-local cache. Use a safe initialization route that exercises those dependencies and compare the first report’s latency on the replacement worker with later requests.',
    reference: ['IIS Application Initialization settings', 'https://learn.microsoft.com/en-us/iis/configuration/system.webserver/applicationinitialization/'],
  },
  {
    lesson: 2,
    title: 'The IIS management API',
    lead: 'See how Microsoft.Web.Administration separates a proposed configuration change from the state another tool can read.',
    sections: [
      {
        title: 'Navigate from site to pool',
        body: 'In a .NET administration utility, a ServerManager instance provides access to IIS configuration and runtime objects. Follow Sites["Beacon"] to its Bindings and Applications collections. The root application, Applications["/"], exposes ApplicationPoolName. Use that name to look up the corresponding entry in ApplicationPools. Compare it with WorkerProcesses to see what is actually running. A configured application and pool can exist even when no process is active.',
      },
      {
        title: 'Verify a change independently',
        body: 'Editing a configuration object changes what the current manager can read in memory. CommitChanges() writes the pending configuration edits to IIS. Keep one manager per short operation, review its intended changes together and dispose of it when finished. For an independent check, open a fresh manager and read the same property at the same scope. Follow that with a functional check, since a persisted setting alone cannot show whether an application starts successfully.',
      },
    ],
    challenge: 'A utility sets a proposed pool assignment, prints the new value from its application object and exits without calling CommitChanges(). What will a new ServerManager see?',
    explanation: 'Assuming no other writer changed the site, the new manager reads the original assignment. The utility printed its own pending edit. Disposing of the manager releases resources and does not commit configuration. A separate read after a successful commit verifies persistence.',
    reference: ['Microsoft.Web.Administration ServerManager', 'https://learn.microsoft.com/en-us/dotnet/api/microsoft.web.administration.servermanager?view=iis-dotnet'],
  },
]
