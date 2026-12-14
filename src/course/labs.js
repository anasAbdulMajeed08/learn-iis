
// Each scenario models only the components named in its brief.
const options=(name,choices)=>({name,choices,start:choices[0]})
const input=(name,start)=>({name,start,type:'text'})
const order=(name,start)=>({name,start,type:'order'})
const slider=(name,start,min,max,step)=>({name,start,min,max,step,type:'range'})
const eq=(x,y)=>x.trim().toLowerCase()===y.toLowerCase()
const route=['Browser','HTTP.sys','Application pool queue','w3wp.exe','Static file handler']
const rollout=['Check runtime and package','Back up configuration and content','Preview sync with -whatif','Review changes and exclusions','Deploy to staging','Test routes and release ID']
export const capacity=([nodes,cache,queue])=>{
  const effective=300-cache*1.5
  const backlog=Math.max(0,effective-nodes*80)*30
  const fail=Math.max(0,effective-(nodes-1)*80)*30
  return {effective,backlog,fail,refused:Math.max(0,fail-queue*(nodes-1))}
}
export default [
  {
    title:'Trace a web request', lesson:3,
    goal:'An uncached GET reaches a running IIS site. Put the five stages in order, from the browser to the component that reads index.html.',
    fields:[order('Request path',[route[1],route[3],route[0],route[4],route[2]])],
    preview:([steps])=>'GET /index.html HTTP/1.1\nHost: beacon.test\n\n'+steps.map((s,i)=>'0'+(i+1)+'  '+s).join('\n  ↓\n'),
    test:([steps])=>[
      [steps[0]===route[0],'The browser creates the HTTP request.'],
      [steps[1]===route[1],'HTTP.sys is the kernel listener. It receives the network request before a worker sees it.'],
      [steps[2]===route[2],'The uncached request enters the queue for the application pool.'],
      [steps[3]===route[3],'A worker process picks up the request and runs the pipeline.'],
      [steps[4]===route[4],'The handler reads the file. The response returns through HTTP.sys.']
    ],
    hint:'An incoming request crosses from kernel mode into a user-mode worker. The queue sits between the two.'
  },
  {
    title:'Bring Beacon online',lesson:2,
    goal:'The IIS web server role is installed. Serve /index.html and make / display it too. Install only the required features from this list. The default document list already contains index.html.',
    fields:['Static Content','Directory Browsing','Default Document','CGI'].map((name,i)=>options(name,i===1?['On','Off']:['Off','On'])),
    preview:([file,listing,doc,cgi])=>`Role service selection\n\nWeb-Static-Content   ${file}\nWeb-Dir-Browsing     ${listing}\nWeb-Default-Doc      ${doc}\nWeb-CGI              ${cgi}\n\nGET /index.html  → ${file==='On'?'200 OK':'Static content unavailable'}\nGET /            → ${doc==='On'?'index.html':listing==='On'?'File listing':'403.14'}`,
    test:([file,listing,doc,cgi])=>[
      [file==='On','Static Content provides the static file support needed for HTML.'],
      [doc==='On','Default Document lets IIS select index.html for the directory URL.'],
      [listing==='Off','Directory Browsing is unnecessary and can expose file names.'],
      [cgi==='Off','This site has no CGI programs to run.']
    ],
    hint:'Choose two services. One locates a default page and one serves its contents.'
  },
  {
    title:'Route a host name',lesson:2,
    goal:'A local test client resolves docs.beacon.test to 127.0.0.1. Create an explicit host binding for http://docs.beacon.test:8088/ on loopback only.',
    fields:[options('Protocol',['https','http']),options('IP address',['192.0.2.10','127.0.0.1','::1']),input('Port','80'),input('Host name','beacon.test')],
    preview:([protocol,ip,port,host])=>`<binding protocol="${protocol}"\n  bindingInformation="${ip==='::1'?'[::1]':ip}:${port}:${host}" />\n\nClient request\nGET / HTTP/1.1\nHost: docs.beacon.test:8088`,
    test:([protocol,ip,port,host])=>[
      [protocol==='http','The URL uses plain HTTP in this isolated lab.'],
      [ip==='127.0.0.1','This client uses the IPv4 loopback address.'],
      [port==='8088','The client explicitly connects on port 8088.'],
      [eq(host,'docs.beacon.test'),'Enter only the fully qualified host name. The port has its own field.']
    ],
    hint:'Break the URL into scheme, host, port and path. The IP comes from the local name mapping.'
  },
  {
    title:'Isolate the worker',lesson:2,
    goal:'Beacon and Reports share a worker. Move Beacon into its own pool with a virtual identity. Give that identity read and execute access to immutable app files while leaving Reports untouched.',
    fields:[options('Beacon pool',['Shared','Reports','Beacon']),options('Identity type',['NetworkService','ApplicationPoolIdentity']),options('Folder principal',['IIS AppPool\\Shared','IIS AppPool\\Beacon','IUSR']),options('Folder permission',['None','Read & execute','Modify'])],
    preview:([pool,identity,principal,rights])=>`Site: Beacon\n  Pool: ${pool}\n  Worker: w3wp.exe\n  Account: ${identity==='ApplicationPoolIdentity'?'IIS AppPool\\'+pool:identity}\n\nC:\\Sites\\Beacon\n  ${principal} → ${rights}`,
    test:([pool,identity,principal,rights])=>[
      [pool==='Beacon','Separate pools give the two workloads distinct worker lifecycles.'],
      [identity==='ApplicationPoolIdentity','This identity type supplies a virtual account for the named pool.'],
      [principal==='IIS AppPool\\Beacon','The file permission must name the pool that actually runs Beacon.'],
      [rights==='Read & execute','The immutable application directory needs no write access.']
    ],
    hint:'Match the pool name after IIS AppPool\\ to the application’s pool. Anonymous access can have a separate identity.'
  },
  {
    title:'Resolve a configuration conflict',lesson:3,
    goal:'defaultDocument is locked at server scope. Keep it locked. Make home.html the first default document only on Beacon. Preserve the other inherited names. The parent list contains index.html and default.htm.',
    fields:[options('Where to configure',['Site web.config','All sites','Server location for Beacon']),options('First entry',['index.html','home.html','default.htm']),options('Existing entries',['Drop','Preserve'])],
    preview:([where,first,keep])=>`Scope: ${where}\nSection: defaultDocument\nLock: Deny below server\n\n${where==='Site web.config'?'500.19 · 0x80070021\nSection locked at a higher level':('Effective order\n'+[first,...(keep==='Preserve'?['index.html','default.htm'].filter(x=>x!==first):[])].join(' → '))}`,
    test:([where,first,keep])=>[
      [where==='Server location for Beacon','A server administrator can target Beacon in ApplicationHost.config without delegating the section.'],
      [first==='home.html','The first existing file in the ordered list wins.'],
      [keep==='Preserve','Keep the other entries as fallbacks when home.html is absent.']
    ],
    hint:'A path-specific location in the server configuration can set policy for one site.'
  },
  {
    title:'Serve a new asset type',lesson:3,
    goal:'A public binary model /planet.glb exists, but its extension is unmapped. Configure a static response with Content-Type model/gltf-binary. Request filtering and file permissions already allow the download.',
    fields:[options('Handler',['Application','StaticFile']),input('File extension','.gltf'),input('MIME type','application/octet-stream')],
    preview:([handler,ext,type])=>`<staticContent>\n  <mimeMap fileExtension="${ext}"\n    mimeType="${type}" />\n</staticContent>\n\n${handler!=='StaticFile'?'Request routed to application':!eq(ext,'.glb')?'404.3 · No matching MIME map':'200 OK\nContent-Type: '+type}`,
    test:([handler,ext,type])=>[
      [handler==='StaticFile','The mapping applies when IIS handles this as static content.'],
      [eq(ext,'.glb'),'Match the exact extension of planet.glb, including the dot.'],
      [eq(type,'model/gltf-binary'),'The client needs the specific type model/gltf-binary.']
    ],
    hint:'The file extension includes a leading period. Use the binary media type requested by the client.'
  },
  {
    title:'Control intranet access',lesson:2,
    goal:'On an HTTPS intranet, only signed-in members of the Editors group should see /drafts. The URL Authorization module and Windows Authentication role service are installed. Replace the inherited allow-all policy.',
    fields:[options('Anonymous Authentication',['Enabled','Disabled']),options('Windows Authentication',['Disabled','Enabled']),options('Only allow rule',['All users','Editors','Readers'])],
    preview:([anon,win,allow])=>{
      const access=group=>anon==='Enabled'?(allow==='All users'?'Allowed as anonymous':'Anonymous attempt denied'):win==='Disabled'?'No sign-in method':!group?'Sign-in required':allow==='All users'||allow===group?'Allowed':'Denied'
      return `GET /drafts/\n\nAnonymous     ${access()}\nEditor        ${access('Editors')}\nReader        ${access('Readers')}`
    },
    test:([anon,win,allow])=>[
      [anon==='Disabled','Prevent anonymous access to this private path.'],
      [win==='Enabled','Windows Authentication identifies the intranet user.'],
      [allow==='Editors','The effective allow rule must be limited to Editors. Authentication alone does not enforce group membership.']
    ],
    hint:'First establish the caller’s identity, then limit which identities have permission.'
  },
  {
    title:'Bind a TLS certificate',lesson:2,
    goal:'Two HTTPS sites share an IP and port 443 on a server using local certificates. Add the binding for shop.beacon.test with a dedicated matching certificate. Both clients support SNI.',
    fields:[input('HTTPS host','beacon.test'),options('Require SNI',['No','Yes']),options('Certificate',['beacon.test','shop.beacon.test','api.beacon.test'])],
    preview:([host,sni,cert])=>`ClientHello: shop.beacon.test\nBinding: *:443:${host}\nsslFlags: ${sni==='Yes'?1:0}\n\nSelected certificate\nSAN: DNS:${cert}\nTrusted chain: Yes\nPrivate key: Present\nValidity: Current`,
    test:([host,sni,cert])=>[
      [eq(host,'shop.beacon.test'),'Set the exact host in the site binding.'],
      [sni==='Yes','SNI permits certificate selection by host name on a shared IP and port.'],
      [cert==='shop.beacon.test','The subject alternative name must cover the requested host. A bare parent domain does not cover a subdomain.']
    ],
    hint:'Compare the name in ClientHello with the HTTPS binding and the certificate SAN.'
  },
  {
    title:'Rewrite a product URL',lesson:1,
    goal:'At site root, internally rewrite /books/42?lang=en to detail.aspx?id=42. Accept numeric book IDs and discard the original query. The address bar must stay unchanged.',
    fields:[options('Match pattern',['^/books/([0-9]+)$','^books/([0-9]+)$','^books/([a-z]+)$']),options('Action',['Redirect','Rewrite']),options('ID source',['{R:0}','{R:1}']),options('Append query string',['Yes','No'])],
    preview:([pattern,action,id,append])=>{
      const match='books/42'.match(new RegExp(pattern))
      const target='detail.aspx?id='+(id==='{R:0}'?match?.[0]:match?.[1])+(append==='Yes'?'&lang=en':'')
      return `Input: books/42\nPattern: ${pattern}\nAction: ${action} → detail.aspx?id=${id}\n\n${!match?'No match':(action==='Redirect'?'Browser redirected to ':'Internal target → ')+target}`
    },
    test:([pattern,action,id,append])=>[
      [pattern==='^books/([0-9]+)$','A site-root distributed rule sees a relative path with no leading slash. Capture one or more digits.'],
      [action==='Rewrite','An internal rewrite keeps the original URL in the address bar.'],
      [id==='{R:1}','Use the first captured group. Group zero contains the entire match.'],
      [append==='No','Disable query appending to drop lang=en.']
    ],
    hint:'The rule input is books/42. Compare the entire match to the first parentheses in the pattern.'
  },
  {
    title:'Read a failure trace',lesson:2,
    goal:'A GET for /report.xyz failed at 08:42 UTC. Identify the exact IIS status from the W3C excerpt, locate the failing feature and plan the next inspection.',
    fields:[input('Status and substatus','404.0'),options('Feature',['File access','Default Document','MIME mapping']),options('Next inspection',['Folder ACL','Static file mappings','Pool recycle events'])],
    preview:()=>`#Fields: time cs-uri-stem sc-status sc-substatus sc-win32-status\n08:41:57 /index.html 200 0 0\n08:42:00 /report.xyz 404 3 50\n08:42:02 /assets/ 403 14 0\n08:42:04 /index.html 200 0 0\n\nTrace detail\nHandler: StaticFile\nModule: StaticFileModule`,
    test:([status,feature,inspection])=>[
      [eq(status,'404.3'),'Read sc-status and sc-substatus from the report row and join them with a period.'],
      [feature==='MIME mapping','404.3 points to a MIME map restriction. The Win32 value is a separate field.'],
      [inspection==='Static file mappings','Check the effective mapping and whether the asset should be public before considering a change.']
    ],
    hint:'Follow the #Fields header. The last numeric value is the Windows status.'
  },
  {
    title:'Survive a node failure',lesson:4,
    goal:'Traffic is 300 requests/s. Half are public and cacheable. Each node handles 80 requests/s. Find the fewest nodes that can lose one node with no queue growth. Keep the queue limit at 100 per node. This model assumes even traffic and a shared cache.',
    fields:[slider('Nodes',2,2,5,1),slider('Hit rate for cacheable requests (%)',0,0,100,10),slider('Queue limit per node',100,50,500,50)],
    preview:values=>{
      const [n]=values
      const {effective,backlog,fail,refused}=capacity(values)
      return `Origin load        ${effective} req/s\nNormal capacity    ${n*80} req/s\nAfter one failure  ${(n-1)*80} req/s\n\n30-second model starting empty\nNormal excess      ${backlog}\nFailure excess     ${fail}\nQueued on failure  ${fail-refused}\nRejected           ${refused}`
    },
    test:values=>[
      [capacity(values).fail===0,'After a failure, remaining capacity must cover all traffic that misses the cache.'],
      [values[0]===3,'One remaining node handles only 80 requests/s. Two can handle 160 with enough cache hits.'],
      [values[2]===100,'Keep the specified queue limit. Raising it delays rejection but adds no processing capacity.']
    ],
    hint:'At full cache effectiveness, 150 private requests still reach the servers each second. Reserve one extra node for failover.'
  },
  {
    title:'Stage a safe deployment',lesson:3,
    goal:'Prepare a Web Deploy rehearsal. Validate prerequisites before taking a snapshot. Preview and review the changes, deploy only to staging, then prove the intended release is serving traffic.',
    fields:[order('Release plan',[rollout[2],rollout[4],rollout[5],rollout[0],rollout[3],rollout[1]])],
    preview:([plan])=>'Release: Beacon 2.4.1\nTarget: STAGING\n\n'+plan.map((s,i)=>'0'+(i+1)+'  '+s).join('\n')+'\n\nReview alert: uploads/ contains mutable files.\nExclude it from the sync and repeat the preview if needed.',
    test:([plan])=>rollout.map((stage,i)=>[stage===plan[i],[
      'First confirm the package and environment are compatible.',
      'Capture the configuration and content you may need to restore.',
      'A trial run shows the expected changes.',
      'Inspect deletes and exclusions before approving the sync.',
      'Run the reviewed release only on staging.',
      'Verify the build ID and application behavior after deployment.'
    ][i]]),
    hint:'An IIS configuration backup by itself cannot restore application content. Review the preview before committing changes.'
  }
]
