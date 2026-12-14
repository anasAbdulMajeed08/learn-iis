import {address,beacon,config,files,loopback,release,replaceByName,request,server,w3cLog} from './engine.js'

// One local teaching machine, with a simulated name record for each named binding.
// Neither parsing nor the request model looks up a real host.
const labels={
  browser:'Browser',dns:'DNS',tcp:'TCP',tls:'TLS',binding:'HTTP.sys',queue:'Pool queue',
  worker:'w3wp.exe',pipeline:'Modules',handler:'Handler',response:'Response'
}
const isIP=host=>host.startsWith('[')||/^\d+\.\d+\.\d+\.\d+$/.test(host)
const named=(b,host)=>b.host.toLowerCase()===host
const format=b=>b.type+' '+b.ip+':'+b.port+':'+b.host

const allBindings=w=>w.sites.flatMap(site=>site.bindings.map(binding=>({site,binding})))
// Preview the same local URL the simulator would request, without running it.
export const previewAddress=(world,input)=>parse(input,allBindings(world))

function parse(input,all,base){
  const raw=String(input??'').trim()
  if(!raw||raw.includes('\\')||/[\u0000-\u001f]/.test(raw))return
  try{
    const relative=base&&/^[/?#]/.test(raw)
    const explicit=/^[a-z][a-z\d+.-]*:\/\//i.test(raw)
    if(!relative&&/^(\/|https?:(?!\/\/)|https?:\/\/\/)/i.test(raw))return
    const url=relative?new URL(raw,base):new URL(explicit?raw:'http://'+raw)
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port==='0')return
    if(!explicit&&!relative){
      // Infer HTTPS for a bare HTTPS-only name or a typed port of 443.
      const port=raw.split(/[/?#]/)[0].match(/:(\d+)$/)?.[1]
      const namedHere=all.filter(({binding:b})=>named(b,url.hostname)&&(!port||+port===+b.port))
      if(+port===443||(namedHere.some(({binding:b})=>b.type==='https'&&(+b.port===443||port))&&
          !namedHere.some(({binding:b})=>b.type==='http'))){
        url.protocol='https:'
        if(port)url.port=port
      }
    }
    return url
  }catch{return}
}

function diagnosis(r,site){
  const name=site.name
  switch(r.status.split(' ')[0]){
    case '503':return 'Start '+site.pool+' in Application Pools, then reload this URL.'
    case '403.4':{
      const secure=site.bindings.find(b=>b.type==='https')
      return secure?'Visit '+address(secure)+r.path+' using the HTTPS binding.':'Open Bindings for '+name+' and add HTTPS with a matching certificate.'
    }
    case '400':return 'Check the path and use a valid encoded URL.'
    case '401':return 'Try the simulated Windows identity and reload to see the authenticated request.'
    case '401.2':return 'Open Authentication for '+name+' and choose an authentication method for the site.'
    case '404.7':return 'Check Request Filtering for '+name+'. Choose a public file such as /index.html.'
    case '404.3':return 'Open MIME Types for '+name+'. '+(r.path.split('?')[0].endsWith('.glb')?
      'Map .glb to model/gltf-binary and reload.':'Check the mapping for this file extension.')
    case '403.14':
    case '404':
      if(!files(site).length)return 'Open '+name+' → Content View → Add sample files, then reload the site root.'
      if(r.status.startsWith('403.14'))return 'Check Default Document against the files shown in Content View for '+name+'.'
      if(/^\/books\//.test(r.path))return 'Check URL Rewrite for '+name+'. The inbound rule should match books/42 without a leading slash.'
      return 'Compare the URL with '+name+' → Content View. Try /'+files(site)[0]+'.'
    default:
      if(r.rewrite)return 'Compare the public path with the rewritten URL used by the handler.'
      if(r.authenticated)return 'Try the same request without the Windows identity to see the initial challenge.'
      if(r.headers.includes('Content-Encoding: gzip'))return 'Disable gzip in the client and compare the response headers.'
      if(r.path.startsWith('/?')||r.path==='/')return 'Open Default Document for '+name+' to see how IIS chose '+r.file+'.'
      return 'Compare the response headers with the files and settings for '+name+'.'
  }
}

// All timings are illustrative milliseconds. A request runs against a snapshot
// and returns the change to apply on completion, so replay is side-effect free.
export function resolveRequest(w,input,options={}){
  const all=allBindings(w)
  const url=parse(input,all,options.base)
  const protocol=url?.protocol.slice(0,-1)||''
  const port=url?(url.port||(protocol==='https'?'443':'80')):''
  const host=url?.hostname||''
  const path=url?url.pathname+url.search:''
  const fields={url:url?.href||'',path,protocol,port,host,authority:url?.host||''}
  const steps=[],patch={},events=[]
  let site,binding,pool
  function step(id,title,detail,ms,error=false){
    steps.push({id,label:labels[id],title,detail,ms,error})
  }
  function finish(r){
    const requestHeaders=r.http?['Host: '+url.host,'Accept-Encoding: '+(options.gzip===false?'identity':'gzip')]:[]
    if(r.authenticated)requestHeaders.push('Authorization: Negotiate [simulated]')
    const duration=steps.reduce((sum,s)=>sum+s.ms,0)
    const result={headers:[],...r,...fields,requestHeaders,duration}
    patch.last=result
    return {result,site,binding,pool,steps,patch,events}
  }
  function stop(id,status,message,hint,ms=1){
    step(id,status,message,ms,true)
    return finish({status,message,hint})
  }
  if(!url)return stop('browser','Invalid address','The browser could not read this HTTP or HTTPS address.',
    'Use a site address such as http://127.0.0.1:8088/ without a user name or password.')
  step('browser','Read the address',protocol.toUpperCase()+' uses port '+port+' here. The browser prepares GET '+path+
    (url.hash?'. The fragment stays in the browser.':'.'),1)

  const ip=isIP(host)?host:loopback
  if(!isIP(host)){
    if(host==='localhost')step('dns','Resolve localhost','The local resolver maps localhost to '+loopback+' without an external DNS lookup.',1)
    else{
      const known=host===server.toLowerCase()||all.some(({binding:b})=>named(b,host))
      if(!known||options.dns===false)return stop('dns','DNS failed','The lab resolver has no address for '+host+'. The request never reached IIS.',
        options.dns===false?'Enable simulated DNS for named sites or try a loopback binding.':
          'Choose a configured host name. This lab creates a local record for each named binding. Real DNS is configured separately.',8)
      step('dns','Resolve '+host,'The lab maps this name to '+ip+'. A real client would need a DNS or hosts entry.',4)
    }
  }

  const endpoint=all.filter(({binding:b})=>+b.port===+port&&(b.ip===ip||(b.ip==='*'&&[loopback,'[::1]'].includes(ip))))
  const listeners=endpoint.filter(e=>e.site.running)
  if(!listeners.length){
    const stopped=endpoint.find(({binding:b})=>b.type===protocol&&(named(b,host)||!b.host))
    if(stopped){
      site=stopped.site
      binding=stopped.binding
      pool=w.pools.find(p=>p.name===site.pool)
      return stop('tcp','Site stopped',site.name+' is stopped. No other site is listening on '+ip+':'+port+'.',
        'Select '+site.name+' under Sites, click Start and retry the same address.',3)
    }
    return stop('tcp','Connection refused','No active lab site listens at '+ip+':'+port+'. The browser received no HTTP status.',
      'Check the IP address and port under Site Bindings. A URL without a port uses 80 for HTTP or 443 for HTTPS.',3)
  }
  const candidates=listeners.filter(e=>e.binding.type===protocol)
  const mismatch='Port '+port+' is configured for '+listeners[0].binding.type.toUpperCase()+'.'
  const useProtocol='Try '+address(listeners[0].binding)+path+' or change the site binding.'
  if(!candidates.length&&protocol==='http')return stop('tcp','Protocol mismatch',mismatch+' This client sent plain HTTP.',useProtocol,3)
  step('tcp','Open a connection','The browser connects to '+ip+' on port '+port+'. A listener accepts the connection.',3)
  if(!candidates.length)return stop('tls','Protocol mismatch',mismatch+' This client expected a TLS handshake.',useProtocol,5)

  // This lab prefers an explicit name over the blank host fallback. A specific
  // IP wins a tie with All Unassigned. Certificate selection precedes HTTP.
  const best=list=>list.find(({binding:b})=>b.ip===ip)||list[0]
  const matched=best(candidates.filter(({binding:b})=>named(b,host)))||best(candidates.filter(({binding:b})=>!b.host))
  site=matched?.site
  binding=matched?.binding
  pool=site&&w.pools.find(p=>p.name===site.pool)
  let certificate
  if(protocol==='https'){
    const secure=best(candidates.filter(({binding:b})=>b.sni&&named(b,host)))||best(candidates.filter(({binding:b})=>!b.sni))
    certificate=secure?.binding.cert
    if(!certificate)return stop('tls','TLS handshake failed','No certificate was selected for '+host+' on port '+port+'.',
      'Use the DNS name in the HTTPS binding so the client can identify the site with SNI.',6)
    if(certificate!==host)return stop('tls','TLS name mismatch','The lab certificate covers '+certificate+'. The browser requested '+host+' and stopped before sending HTTP.',
      'Check the host name and certificate under Bindings. They need to agree with the address in the browser.',7)
    step('tls','Verify the certificate',(secure.binding.sni?'SNI identifies '+host+' before HTTP. ':'The endpoint supplies its certificate. ')+
      'The trusted lab certificate matches '+certificate+'.',8)
  }
  if(!matched){
    const message='No site accepts the Host header '+url.host+' on this endpoint.'
    step('binding','No matching host',message,1,true)
    step('response','400 Bad Request','HTTP.sys rejects the host before a worker handles the request.',1)
    return finish({status:'400 Bad Request',http:'400 Bad Request',message,hint:'Check the host name in Bindings. Try '+address(candidates[0].binding)+path+'.'})
  }

  const start=steps.length
  const r=request(w,site,binding,path,{...options,host,certificate,deferLog:true})
  const cfg=config(w,site)
  r.hint=diagnosis(r,site)
  step('binding','Select '+site.name,'HTTP.sys routes the request using '+format(binding)+'. '+
    (binding.host?'The host name matches.':'A blank host accepts requests without a more specific match.'),1)
  if(!pool?.running){
    step('queue','Pool unavailable',site.pool+' is stopped or missing. No worker can take this request.',1,true)
  }else{
    step('queue','Queue for '+site.pool,'HTTP.sys places this request in the queue for the application pool assigned to '+site.name+'.',2)
    if(!pool.pid){
      patch.pid=w.pid+4
      patch.pools=replaceByName(w.pools,pool.name,{pid:patch.pid})
      pool=patch.pools.find(p=>p.name===site.pool)
      step('worker','Start worker '+pool.pid,'Windows Process Activation Service starts w3wp.exe for '+pool.name+'. Starting the process adds time to this request.',48)
    }else{
      step('worker','Use worker '+pool.pid,'The running w3wp.exe process takes the request from '+pool.name+' and uses its '+pool.mode+' pipeline.',2)
    }
    const denied=/^(400 |401[. ]|403\.4 |404\.7 )/.test(r.status)
    if(denied)step('pipeline',r.status,r.message,3,true)
    else{
      const identity=r.authenticated?'The simulated Windows user answers the challenge.':'Anonymous access is enabled.'
      const mapping=r.rewrite?' The rule rewrites '+path+' to '+r.rewrite+'.':
        r.file&&url.pathname==='/'?' Default Document selects '+r.file+'.':' The request passes filtering.'
      step('pipeline',r.rewrite?'Rewrite the path':'Process the request',identity+mapping,r.authenticated?11:3)
      if(r.file){
        const dynamic=r.file.endsWith('.aspx')&&!options.findFile
        step('handler',dynamic?'Run the ASP.NET page':'Read '+r.file,
          (dynamic?'The application runs ':'The static file handler reads ')+site.root+'\\'+r.file+'. '+r.headers[0]+'.',dynamic?13:6)
      }else step('handler',r.status,r.message,3,true)
    }
  }
  const gzip=r.headers.includes('Content-Encoding: gzip')
  step('response',r.http,'HTTP.sys returns '+r.http+' to the browser.'+(gzip?' The browser decompresses gzip content.':'')+
    (r.status!==r.http?' IIS records a more specific reason, '+r.status+'.':''),gzip?2:3)
  if(pool?.running){
    r.timeTaken=steps.slice(start).reduce((total,s)=>total+s.ms,0)
    r.log=w3cLog(cfg,r,options.now,r.timeTaken)
  }
  if(site.name===beacon&&r.root.toLowerCase()===release.toLowerCase()&&r.status==='200 OK')events.push('v2-test')
  return finish(r)
}
