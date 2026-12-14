// Original teaching records. Host names and addresses belong to the isolated Beacon scenario.
export const cases = [
  {
    id:1, title:'Site routing', headline:'Beacon opens the wrong site',
    brief:'The Ubuntu VPS still serves customers. Your test client should reach WEB01 at 192.0.2.20. Two sites share port 443 and both clients support Server Name Indication (SNI).',
    bridge:'In nginx you might start with listen, server_name and ssl_certificate. In IIS, check the site’s HTTPS binding and its selected certificate together.',
    lesson:'lesson/3/4',
    reference:['IIS site bindings','https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/sites/site/bindings/binding'],
    outcome:'The lab client reaches WEB01 by name, gets the correct certificate and sees the Beacon build. Customer traffic still goes to Ubuntu.',
    steps:[
      {
        kind:'line', source:'Client trace · 09:00 UTC',
        prompt:'Which line first explains why your test never reaches WEB01?',
        options:[
          ['URL     https://shop.beacon.test/','The requested host and scheme match the migration plan. Follow the destination address.'],
          ['DNS     shop.beacon.test → 192.0.2.10','The test resolver still points at Ubuntu. Map the name to 192.0.2.20 for this test client only, preserving the host name and SNI.'],
          ['TCP     192.0.2.10 port 443 connected','That connection follows the address the resolver already supplied. Look one step earlier.'],
          ['TLS     shop.beacon.test · valid','The old site has a valid certificate too. Which server actually received this connection?'],
          ['HTTP    200 · build ubuntu-42','The build confirms the symptom. Trace back to the first choice of destination.']
        ], answer:1
      },
      {
        kind:'form', source:'WEB01 · Bindings',
        evidence:[
          'Test DNS    shop.beacon.test → 192.0.2.20',
          'Existing   api.beacon.test · 443 · SNI',
          'New site   Beacon · 192.0.2.20 · HTTPS',
          'Cert A     DNS name api.beacon.test',
          'Cert B     DNS name shop.beacon.test',
          'Both certificates are trusted with private keys.'
        ],
        prompt:'Keep the same public URL. Complete the new binding using a separate certificate for Beacon.',
        fields:[
          ['Host name',['api.beacon.test','beacon.test','shop.beacon.test'],'Use the exact host in the shop URL. The parent domain is a different name.'],
          ['Port',['443','8443','80'],'The URL uses HTTPS without an explicit port, so the browser connects on 443.'],
          ['Require SNI',['No','Yes'],'Both sites share this IP and port. Use the client’s TLS host name to choose between certificates.'],
          ['Certificate',['Cert A','Cert B'],'The certificate must list shop.beacon.test as a covered DNS name.']
        ], answer:[2,0,1,1],
        why:'The TLS handshake uses SNI to select the shop certificate. The HTTP request can then reach the matching site.'
      },
      {
        kind:'choice', source:'Deployment manifest',
        evidence:['Target host  shop.beacon.test', 'Expected IP  192.0.2.20', 'Build        win-42', 'Probe path   /build.txt'],
        prompt:'Which result proves the test client reached the intended release over trusted HTTPS?',
        options:[
          ['A TCP connection opens to 192.0.2.20 on port 443.','A listener can accept connections for several sites. You still need the certificate and build identity.'],
          ['The shop host has a valid certificate and returns 200 for /.','Ubuntu also gave a valid 200. A generic success code cannot identify the release.'],
          ['The shop host resolves to .20, passes TLS and returns win-42 from /build.txt.','The IP, host, trust check and application marker all point to the intended instance.']
        ], answer:2
      }
    ]
  },
  {
    id:2, title:'File access', headline:'The public catalog is denied',
    brief:'Beacon serves its build marker. A visitor still gets 401 when opening the static catalog. Find the Windows account that reads this folder and grant only the required access.',
    bridge:'An nginx worker might read /var/www as www-data. On Windows, check the identity used for this request and its entry in the folder’s access control list (ACL).',
    lesson:'lesson/4/2',
    reference:['Application pool identities','https://learn.microsoft.com/en-us/iis/manage/configuring-security/application-pool-identities'],
    outcome:'The public catalog loads through Beacon. Its worker can read the files, and only the publisher can change them.',
    steps:[
      {
        kind:'choice', source:'Local diagnostics · GET /catalog/list.html',
        evidence:[
          'HTTP error    401.3 · Unauthorized',
          'Windows code  0x80070005 · Access denied',
          'Handler       StaticFile',
          'Physical path C:\\Sites\\Beacon\\catalog\\list.html',
          'File exists   Yes'
        ],
        prompt:'Where should you begin?',
        options:[
          ['Check effective NTFS file permissions for the request identity.','401.3 points to resource access. The file exists, so trace which account tries to read it.'],
          ['Replace Anonymous Authentication with a sign-in prompt.','This catalog is public. Requiring a password changes who can visit before you diagnose the file access denial.'],
          ['Add list.html to Default Document.','The request already includes the complete file name. Default documents are for directory URLs.']
        ], answer:0
      },
      {
        kind:'form', source:'Authentication · Effective settings',
        evidence:[
          'Site           Beacon',
          'Pool           CatalogPool',
          'Pool identity  ApplicationPoolIdentity',
          'Anonymous      Application pool identity',
          'Catalog        Static, read-only for visitors',
          'Parent folders Allow traversal'
        ],
        prompt:'Which local permission would let anonymous requests read this catalog with the smallest scope?',
        fields:[
          ['Account',['IUSR','IIS AppPool\\CatalogPool','IIS AppPool\\Beacon'],'Anonymous access uses the pool identity here. Look at the pool name, which differs from the site name.'],
          ['Folder and contents',['C:\\Sites','C:\\Sites\\Beacon','C:\\Sites\\Beacon\\catalog'],'Scope this change to the catalog. The parent folders already allow traversal.'],
          ['Permission',['Read','Modify','Write'],'A static catalog only needs read access here. Modify allows changes and Write alone will not supply the required read permission.']
        ], answer:[1,2,0],
        why:'The selected anonymous identity inherits read permission on the catalog files. Other sites and folders keep their own access rules.'
      },
      {
        kind:'line', source:'Verification · Select a result',
        prompt:'Which result confirms that visitors can read the catalog and only the publisher can edit it?',
        options:[
          ['GET 200 · Pool can write · Publisher can write','The GET passed, but the pool can still modify the catalog. Review inherited permissions too.'],
          ['GET 401.3 · Pool read only · Publisher can write','The intended permissions appear in the report, yet the real request still fails. Recheck the effective identity and access along the path.'],
          ['GET 200 · Pool read only · Publisher can write','The original request now works and effective permissions preserve the separation between serving and publishing.']
        ], answer:2
      }
    ]
  },
  {
    id:3, title:'Static assets', headline:'A product model disappears',
    brief:'The migrated catalog loads, but its 3D preview is blank. The approved public file moon.glb exists. The application expects model/gltf-binary.',
    bridge:'Think of the nginx types table and the block that handles the URL. IIS has a MIME Types feature, a static file handler and separate request filtering rules.',
    lesson:'lesson/10/2',
    reference:['IIS status codes','https://learn.microsoft.com/en-us/troubleshoot/developer/webapps/iis/health-diagnostic-performance/http-status-code'],
    outcome:'The model is served by the static file handler with the correct media type. Private file extensions remain blocked.',
    steps:[
      {
        kind:'line', source:'W3C site log · UTC',
        evidence:['#Fields: time cs-uri-stem sc-status sc-substatus'],
        prompt:'Select the row that identifies the failed preview and its IIS substatus.',
        options:[
          ['09:13:02 /catalog/list.html  200 0','The HTML succeeded. The model loads through another request.'],
          ['09:13:03 /images/old.png     404 0','This is a missing image with substatus zero. Look for the exact model path.'],
          ['09:13:04 /models/moon.glb    404 3','Combine sc-status and sc-substatus. IIS 404.3 points to a MIME mapping restriction.'],
          ['09:13:05 /private/item.config 404 7','404.7 indicates a denied extension on a different URL. That file should stay private.']
        ], answer:2
      },
      {
        kind:'choice', source:'Failed Request Tracing · Selected event',
        evidence:[
          'URL          /models/moon.glb',
          'Module       StaticFileModule',
          'Handler      StaticFile',
          'Filtering    Extension allowed',
          'MIME Types   .glb missing at Beacon'
        ],
        prompt:'Where can you fix this request while preserving other sites and their policies?',
        options:[
          ['Add an inbound rewrite from /models to the catalog page.','The URL already resolves to the intended model. Returning HTML would still leave the 3D viewer without data.'],
          ['Add the approved extension under Beacon → MIME Types.','The trace shows that the request passed filtering and reached the static handler. Beacon needs a mapping at its own scope.'],
          ['Add another application handler for the extension.','The model contains static bytes. The existing StaticFile handler can serve them with a permitted media type.']
        ], answer:1
      },
      {
        kind:'form', source:'Beacon · Change request',
        evidence:['Allowed change   One extension at site scope','Asset            /models/moon.glb','Expected type    model/gltf-binary','Private files    Must remain blocked'],
        prompt:'Complete the mapping and choose the response that would prove the fix.',
        fields:[
          ['Extension',['.glb','.gltf','.bin'],'Match the extension on moon.glb, including its leading period.'],
          ['MIME type',['application/json','text/plain','model/gltf-binary'],'The catalog needs the declared binary model type. A JSON or text response describes different data.'],
          ['Verification',['200 with HTML','200 with the binary model and matching Content-Type','302 to the catalog page'],'Check the returned bytes and Content-Type as well as the status. Redirecting to HTML does not deliver the asset.']
        ], answer:[0,2,1],
        why:'A successful request now identifies the correct representation. A separate check confirms that the blocked .config URL still receives 404.7.'
      }
    ]
  },
  {
    id:4, title:'Availability', headline:'A worker fails under load',
    brief:'A load balancer now fronts several copies of Beacon. A test removes one node while the remaining nodes handle uncached requests. Size the farm and diagnose the failed node.',
    bridge:'If an nginx upstream fails, a healthy front end still accepts connections. In IIS, check the application pool, worker events and a real application route behind the load balancer.',
    lesson:'lesson/11/4',
    reference:['IIS farm health checks','https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/http-load-balancing-using-application-request-routing'],
    outcome:'Four nodes meet the lab’s failure budget. The unhealthy node stays out of rotation until application checks pass under load.',
    steps:[
      {
        kind:'capacity', source:'Load test · 60 second sample',
        demand:225, perNode:90, max:6, answer:4,
        evidence:['Origin traffic     225 requests/s','Per healthy node    90 requests/s','Distribution        Even','Failure budget      One unavailable node'],
        prompt:'Pick the smallest total number of nodes that handles this load after one node fails.',
        why:'Three surviving nodes can serve 270 requests/s. The spare capacity is 45 requests/s under these test assumptions.'
      },
      {
        kind:'line', source:'WEB03 · Event timeline',
        prompt:'Which event most directly explains why this node now returns 503?',
        options:[
          ['09:22:00 · Beacon worker started','A worker start alone does not establish pool failure. Read the later events.'],
          ['09:22:32 · Repeated worker exits detected','The exits are evidence to investigate. Look for the event confirming the pool can no longer accept work.'],
          ['09:22:33 · WAS disabled CatalogPool after repeated failures','Windows Process Activation Service took the pool offline. Keep WEB03 drained and inspect the worker failures before a controlled restart.'],
          ['09:22:35 · Health request returned 503','This reports the symptom. Which preceding event took the application pool offline?']
        ], answer:2
      },
      {
        kind:'choice', source:'WEB03 · Recovery check',
        evidence:['Dependency repaired  Yes','Pool state           Started','GET /logo.png        200','GET /ready           503','GET /catalog         500','Load balancer        Drained'],
        prompt:'When should WEB03 receive traffic again?',
        options:[
          ['After readiness and catalog requests pass consistently under a controlled test load.','Keep the node drained until it can complete the same work as the healthy nodes. Monitor it during gradual reintroduction.'],
          ['Immediately, since the static logo loads.','The logo can load without exercising the application dependencies. Both application checks still fail.'],
          ['As soon as a new worker process ID appears.','A process ID proves that a worker started. It says nothing about the next catalog request.']
        ], answer:0
      }
    ]
  },
  {
    id:5, title:'Rollback', headline:'A bad release slips through',
    brief:'WEB03 has recovered. A small share of requests now hits build win-43 on WEB04, and catalog errors spike there. The previous build remains compatible with the database. Your rollback policy protects uploads.',
    bridge:'This resembles switching an nginx site back to a known release directory. Plan for IIS configuration, application content and user data separately.',
    lesson:'lesson/12/4',
    reference:['AppCmd configuration backups','https://learn.microsoft.com/en-us/iis/get-started/getting-started-with-iis/getting-started-with-appcmdexe'],
    outcome:'WEB04 serves win-42 again. Catalog checks pass, uploads are intact and errors return to baseline after gradual recovery.',
    steps:[
      {
        kind:'choice', source:'Release monitor · Same one-minute window',
        evidence:['Node    Build    Catalog errors','WEB01   win-42    0.1%','WEB02   win-42    0.1%','WEB03   win-42    0.2%','WEB04   win-43   14.8%','Remaining nodes can serve the current load.'],
        prompt:'What should you do before another node receives win-43?',
        options:[
          ['Continue to a second node to gather more data.','The isolated failure is already large. Rolling out again puts more customers at risk.'],
          ['Pause the rollout, drain WEB04 and preserve its logs.','Healthy capacity can cover traffic. This limits user impact while keeping the failed release available for diagnosis.'],
          ['Recycle every application pool in the farm.','Three healthy nodes would lose their warm workers. The error spike is isolated to the new release.']
        ], answer:1
      },
      {
        kind:'choice', source:'Recovery inventory · WEB04',
        evidence:['AppCmd backup  Global IIS configuration','Previous build D:\\Releases\\win-42','Current build  D:\\Releases\\win-43','User uploads   E:\\Data\\Uploads','Database       Compatible with both builds','IIS change     Beacon physical path only'],
        prompt:'Which recovery action matches the scope of this release?',
        options:[
          ['Point Beacon back to the verified win-42 folder and preserve the separate uploads volume.','Only Beacon’s content path changed. The original artifact and compatible data make this a scoped rollback.'],
          ['Use the AppCmd backup as the only copy of the win-42 website files.','AppCmd backs up global IIS configuration. You still need a known-good copy of the actual application files.'],
          ['Restore yesterday’s whole-machine image, including the uploads volume.','That broad restore could discard new uploads and affect other sites. The release changed one physical path.']
        ], answer:0
      },
      {
        kind:'sequence', source:'Recovery policy · The node is drained',
        evidence:['Use the verified win-42 folder.','The on-node test must precede traffic.','Observe live errors before closing the incident.'],
        prompt:'Place the four recovery actions in execution order.',
        options:[
          ['Restore a small traffic share to WEB04.','Traffic can return only after the isolated node passes its readiness and catalog checks.'],
          ['Switch Beacon to the verified win-42 folder.','First restore the known-good version while the node is drained.'],
          ['Confirm live error rates and uploads before closing.','A live result requires traffic to have resumed. This is the last check.'],
          ['Verify win-42, /ready and a catalog request on WEB04.','Test the restored release on the isolated node before routing customers to it.']
        ], answer:[1,3,0,2],
        why:'You restored the right version, proved it worked on the isolated node and watched real traffic recover before closing the incident.'
      }
    ]
  }
]

export function capacityAfterFailure(step,count){
  return Math.max(0,count-1)*step.perNode
}

export function ready(step,value){
  if(step.kind==='sequence')return value.length===step.options.length
  if(step.kind==='form')return step.fields.every((field,i)=>value[i]!==undefined)
  return Number.isInteger(value)
}

export function evaluateDecision(step,value){
  if(!ready(step,value))return {ok:false,text:'Complete the decision before checking it.'}
  if(step.kind==='form'){
    const wrong=step.fields.findIndex((field,i)=>value[i]!==step.answer[i])
    if(wrong!==-1)return {ok:false,text:step.fields[wrong][2],field:wrong}
  }else if(step.kind==='sequence'){
    const wrong=value.findIndex((option,i)=>option!==step.answer[i])
    if(wrong!==-1)return {ok:false,text:'Check position '+(wrong+1)+'. '+step.options[value[wrong]][1],field:wrong}
  }else if(step.kind==='capacity'){
    const deficit=step.demand-capacityAfterFailure(step,value)
    if(deficit>0)return {ok:false,text:'After one failure, the queue grows by '+deficit+' requests each second. Increase the node count.'}
    if(value>step.answer)return {ok:false,text:'This survives the failure, but fewer nodes would still carry this load. Find the smallest fleet.'}
  }else{
    return {ok:value===step.answer,text:step.options[value][1]}
  }
  return {ok:true,text:step.why}
}

export function nextCase(completed){
  return cases.find(item=>!completed.includes(item.id))
}
