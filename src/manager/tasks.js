import {beacon,folder,release,loopback,certs,config,destination,pattern} from './engine.js'

// Steps use the state of the simulated server and actual visits to its panes.
const step=(target,text,done)=>({target,text,done})
const visited=id=>({w})=>w.visits.includes(id)
const site=step('Beacon','Select Beacon under Sites in the Connections tree.',visited('Beacon'))
const feature=name=>step(name,'Open '+name+' in Beacon’s Features View.',visited('Beacon/'+name))
const success=({r})=>r?.site===beacon&&r.status==='200 OK'
const browse=(text,predicate)=>step('Browse',text,x=>success(x)&&predicate(x))
const home=browse('Use Browse in Actions to request the site root.',({r})=>r.path==='/')
const bindings=step('Bindings…','Select Bindings… in Edit Site. Click Add… in Site Bindings.',visited('Beacon/bindings'))
const file=name=>step('Content View','Choose Content View below the features, then select '+name+'.',visited('Beacon/file/'+name))
const root=(s,path)=>s?.root.toLowerCase()===path.toLowerCase()
export const tasks=[
  {
    title:'Find and serve a file',lesson:4,
    steps:[site,file('index.html'),browse('With index.html selected, choose Browse in the Actions pane.',({r})=>r.path==='/index.html')],
    why:'Content View shows files on disk. Browse tests a URL, so a visible file still needs a working site, binding, pool and handler.'
  },
  {
    title:'Publish a local website',lesson:4,
    steps:[
      step('Sites','Select Sites in the Connections tree.',visited('Sites')),
      step('Add Website…','Choose Add Website… and name the site Beacon. Use C:\\Sites\\Beacon, HTTP, 127.0.0.1, port 8088 and a blank host name.',({s})=>root(s,folder)&&s.bindings.some(b=>b.type==='http'&&b.ip===loopback&&b.port==='8088'&&!b.host)),
      browse('Select Beacon and browse its loopback binding. Start the site first if necessary.',({r})=>r.url==='http://127.0.0.1:8088/')
    ],
    why:'The binding accepts local traffic on 8088. IIS serves index.html from the folder you assigned to the root application.'
  },
  {
    title:'Route a host name',lesson:2,
    steps:[site,bindings,
      step('Bindings…','Add an HTTP binding at 127.0.0.1 on port 8088 with the host docs.beacon.test. Keep the original binding.',({s})=>s?.bindings.some(b=>b.host==='docs.beacon.test'&&b.ip===loopback&&b.port==='8088'&&b.type==='http')&&s.bindings.some(b=>b.host===''&&b.port==='8088')),
      browse('Close Site Bindings and browse the docs.beacon.test entry. The lab simulates local name resolution.',({r})=>r.host==='docs.beacon.test')
    ],
    why:'The HTTP host name distinguishes requests on a shared port. On Windows, the client also needs a DNS or local hosts entry.'
  },
  {
    title:'Replace a worker process',lesson:3,
    steps:[
      step('Application Pools','Open Application Pools and select the Beacon row.',visited('pool/Beacon')),
      step('Recycle…','Choose Recycle… for Beacon and confirm. This pool is already serving traffic.',({w})=>w.visits.includes('recycled/Beacon')),
      step('WEB01','Return to WEB01 and open Worker Processes. Find the new Beacon process ID.',({w})=>w.visits.includes('verified-recycle'))
    ],
    why:'Recycling replaces a worker. The application pool keeps its name. In this simplified example the new process is already running when you inspect it.'
  },
  {
    title:'Change the default page',lesson:2,
    steps:[site,feature('Default Document'),
      step('Move Up','Select home.html and choose Move Up to make it first in the list for Beacon.',({s})=>s?.settings.documents?.[0]==='home.html'),
      browse('Select Beacon in Connections again and browse its root. Check which file IIS picked.',({r})=>r.file==='home.html'&&r.path==='/')
    ],
    why:'IIS checks default documents in order. This site now uses home.html while the server defaults stay unchanged.'
  },
  {
    title:'Fix a missing MIME type',lesson:3,
    steps:[site,feature('MIME Types'),
      step('Add…','Add the extension .glb with MIME type model/gltf-binary.',({c})=>c.mime.some(([e,t])=>e==='.glb'&&t==='model/gltf-binary')),
      file('planet.glb'),browse('Browse planet.glb from Content View. Check the Content-Type header.',({r})=>r.file==='planet.glb'&&r.headers.includes('Content-Type: model/gltf-binary'))
    ],
    why:'The file existed before the mapping. A static handler needs an allowed extension and the correct response type.'
  },
  {
    title:'Challenge an intranet user',lesson:1,
    steps:[site,feature('Authentication'),
      step('Windows Authentication','Select Windows Authentication and click Enable in Actions.',({c})=>c['Windows Authentication']),
      step('Anonymous Authentication','Select Anonymous Authentication and click Disable.',({c})=>!c['Anonymous Authentication']),
      step('Browse','Select Beacon and browse its HTTPS binding. Look for a 401 challenge from this simulated client.',({r})=>r?.site===beacon&&r.headers.includes('WWW-Authenticate: Negotiate'))
    ],
    why:'An initial 401 can be the start of Windows authentication. A compatible client can negotiate a sign-in. No credentials are used here.'
  },
  {
    title:'Bind an HTTPS certificate',lesson:2,
    steps:[site,bindings,
      step('Bindings…','Add HTTPS on 127.0.0.1 port 443. Set shop.beacon.test, require Server Name Indication and select its matching certificate.',({s})=>s?.bindings.some(b=>b.type==='https'&&b.ip===loopback&&b.port==='443'&&b.sni&&b.host===certs[0]&&b.cert===certs[0])),
      browse('Close Site Bindings and browse the HTTPS address for shop.beacon.test.',({r})=>r.protocol==='https'&&r.host===certs[0])
    ],
    why:'With SNI the client supplies a host name during TLS negotiation. The selected certificate must also cover that name.'
  },
  {
    title:'Rewrite a book URL',lesson:1,
    steps:[site,feature('URL Rewrite'),
      step('Add Rule…','Add an inbound rule. Name it Books, choose the numeric books pattern and rewrite to detail.aspx?id={R:1}.',({c})=>c.rules.some(r=>r.match===pattern&&r.target===destination)),
      browse('Select Beacon, choose Browse and enter /books/42 in the test browser. Send the request.',({r})=>r.rewrite==='detail.aspx?id=42')
    ],
    why:'The address bar keeps the public path. The first capture supplies the ID to a handler inside the application.'
  },
  {
    title:'Log request timing',lesson:1,
    steps:[site,feature('Logging'),
      step('Apply','Use W3C format. Select Fields…, include Time Taken and Protocol Substatus, then click OK and Apply.',({s})=>s?.settings.logFormat==='W3C'&&['time-taken','sc-substatus'].every(f=>s.settings.logFields?.includes(f))),
      browse('Select Beacon and choose Browse. Read the new fields in the sample log below the response.',({r})=>r.log?.includes('time-taken')&&r.log.includes('sc-substatus'))
    ],
    why:'The #Fields line is the key to interpreting each W3C row. Time taken is recorded in milliseconds in this sample.'
  },
  {
    title:'Compress static responses',lesson:3,
    steps:[site,feature('Compression'),
      step('Apply','Enable static content compression only. Choose Apply in Actions.',({s})=>s?.settings.static&&!s.settings.dynamic),
      browse('Select Beacon and browse the site. The test client accepts gzip and index.html is eligible for compression.',({r})=>r.headers.includes('Content-Encoding: gzip'))
    ],
    why:'Content-Encoding describes how the bytes were compressed. Content-Type still identifies the underlying document.'
  },
  {
    title:'Rehearse a release rollback',lesson:4,
    steps:[site,
      step('Basic Settings…','Open Basic Settings… and set the physical path to C:\\Sites\\Beacon-v2. Keep the Beacon pool.',({w})=>w.visits.includes('v2')),
      step('Browse','Choose Browse and verify Release 2 before rolling back.',({w})=>w.visits.includes('v2-test')),
      step('Basic Settings…','Restore the original path C:\\Sites\\Beacon in Basic Settings… and keep the Beacon pool.',({s})=>root(s,folder)&&s?.pool===beacon),
      browse('Browse Beacon again to confirm the original page is back.',({r})=>root(r,folder)&&r.path==='/')
    ],
    why:'The URL stayed the same while the content root changed. A real rollback plan also accounts for dependencies, configuration and data.'
  }
]
export function taskProgress(task,w){
  const s=w.sites.find(s=>s.name===beacon)
  const context={s,c:config(w,s),w,r:w.last}
  const index=task.steps.findIndex(step=>!step.done(context))
  return index<0?task.steps.length:index
}
