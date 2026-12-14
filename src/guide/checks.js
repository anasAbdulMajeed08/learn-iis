// Every inspection is verifiable on the default server for that task, even
// when the learner opens a new tab after completing the Manager exercise.
export const inspections=[
  ['Find a missing resource','http://127.0.0.1:8088/lost.html','Logs','A missing resource still reached the server. The log records the requested path and HTTP status.',r=>r.http==='404 Not Found'&&r.path==='/lost.html'&&!!r.log],
  ['Identify the default site','http://localhost/','Route','Port 80 picked Default Web Site. Beacon can use a separate binding on port 8088.',r=>r.site==='Default Web Site'&&r.port==='80'&&r.file==='iisstart.htm'],
  ['Resolve a local name','http://localhost:8088/','DNS','The resolver mapped localhost to loopback. The port still selects the listener.',r=>r.host==='localhost'&&r.port==='8088'&&r.site==='Beacon'],
  ['Locate the worker','http://127.0.0.1:8088/','w3wp.exe','The process ID belongs to the worker handling this request. A recycle can replace it while the pool keeps its name.',r=>r.site==='Beacon'&&r.http==='200 OK'],
  ['Bypass default document selection','http://127.0.0.1:8088/index.html','Handler','A request with an explicit filename skips directory default document selection.',r=>r.file==='index.html'&&r.path==='/index.html'],
  ['Locate a blocked extension','http://127.0.0.1:8088/web.config','Modules','Request Filtering blocks this extension before the file handler serves content. Compare 404.7 with the unmapped MIME type 404.3.',r=>r.status.startsWith('404.7')&&r.path==='/web.config'],
  ['Verify the HTTPS handshake','https://shop.beacon.test/','TLS','TLS verifies the server before the HTTP authentication decision. A later 401 can coexist with a valid certificate.',r=>r.host==='shop.beacon.test'&&r.protocol==='https'&&!!r.http],
  ['Spot a protocol mismatch','https://127.0.0.1:8088/','TLS','The listener at 8088 expects HTTP. Asking for TLS on that port fails before any HTTPS request can reach a worker.',r=>r.status==='Protocol mismatch'&&r.protocol==='https'],
  ['Reach the dynamic handler','http://127.0.0.1:8088/detail.aspx?id=42','Handler','The query selects item 42. The same handler can run after an internal rewrite from a public path.',r=>r.path==='/detail.aspx?id=42'&&r.file==='detail.aspx'],
  ['Read a request record','http://127.0.0.1:8088/absent.html','Logs','Read each field using the #Fields line. The request reached site logging even though the file was absent.',r=>r.path==='/absent.html'&&r.http==='404 Not Found'&&!!r.log],
  ['Inspect static delivery','http://127.0.0.1:8088/app.css','Headers','Content-Type identifies CSS. Content-Encoding appears separately when the server compresses the response.',r=>r.file==='app.css'&&r.headers.includes('Content-Type: text/css')],
  ['Compare two release checks','http://127.0.0.1:8088/index.html','Compare','Compare the result with an earlier request. A healthy deployment needs the expected file and release, beyond a 200 status.',(r,n)=>n>1&&r.file==='index.html'&&r.site==='Beacon']
].map(([title,url,action,why,accept])=>({title,url,action,why,accept,inspector:['Logs','Route','Headers','Compare'].includes(action)}))

// Predictions for the existing independent deep-dive scenarios.
export const predictions=[
  [['A client and an upstream connection can use different protocols','All connections must use HTTP/3','The application must be reading the wrong site'],0],
  [['Assume a successful sign-in proves file access','Check the separate data transfer and listing rights','Point the FTPS client at an SFTP port'],1],
  [['Read access includes authoring rights','A successful read rules out a lock','Check the failed write, permissions and locks'],2],
  [['A process-local cart can disappear when workers exit','A web garden synchronizes memory between workers','The port determines session persistence'],0],
  [['Check the browser cache','Compare the installed module and schema on both nodes','Increase the HTTP queue'],1],
  [['Only the pool idle timeout matters','An unchanged worker ID proves no PHP processes recycled','Compare interpreter and FastCGI request limits'],2],
  [['Verify the first protocol and the identity received by the backend','A successful front-end login proves delegation','An alias automatically configures both hops'],0],
  [['Both names always use the same filename','Check the matching certificate filename for the second host','The browser will upload the missing file'],1],
  [['A 200 confirms a WebSocket upgrade','Check the selected rule, upstream path and upgrade','Increase the transfer compression level'],1],
  [['Increase the queue length first','The CPU is too busy','Correlate the handler wait with dependency timings'],2],
  [['The logo can load without initializing the report engine','AlwaysRunning initializes all application features','The site binding must have failed'],0],
  [['The utility persisted its edits as soon as it printed them','A new manager sees the original assignment','Disposal commits the edit on exit'],1]
]
