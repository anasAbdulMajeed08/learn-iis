import {config} from '../manager/engine.js'
import {previewAddress} from '../manager/resolve.js'
import {findEntry, isFolder, sitesPath} from './disk.js'
import {reviews} from './releaseReview.js'

export const hostingStages = [
  {title:'Windows',color:'#50d7ff',summary:'Find the web server and confirm a local request works.'},
  {title:'PowerShell',color:'#bb94ff',summary:'Check services and identify the running sites.'},
  {title:'First site',color:'#bafb46',summary:'Create your app files and connect them to an IIS binding.'},
  {title:'HTTPS',color:'#ffac58',summary:'Bind a lab certificate and prove that plain HTTP is blocked.'},
  {title:'Operations',color:'#44ebca',summary:'Collect evidence, reproduce a failure and restore service.'},
  {title:'Go-live review',color:'#ff85ba',summary:'Decide what a real ASP.NET Core launch still needs.'}
]
const same=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase()
const project=(variant=1)=>{
  const name='Orbit'+(variant===1?'':variant)
  const root=sitesPath+'\\'+name
  const file=root+'\\index.html'
  const port=String(8081+variant)
  const host=name.toLowerCase()+'.test'
  return {name,root,file,port,host,http:'http://'+host+':'+port,https:'https://'+host}
}

// Choose a fresh space for this exercise without replacing a learner's work.
export function startHosting({world,entries}) {
  let variant=1
  for(;;variant++){
    const {root,name,host}=project(variant)
    if(!findEntry(entries,root)&&!world.pools.some(p=>same(p.name,name))&&
      !world.sites.some(s=>same(s.name,name)||same(s.root,root)||s.bindings.some(b=>same(b.host,host))))break
  }
  return {variant,position:0,active:true}
}

export function hostingContext(machine){
  const spec=project(machine.hosting?.variant)
  const {world,entries}=machine
  const site=world.sites.find(s=>same(s.name,spec.name))
  const pool=world.pools.find(p=>same(p.name,site?.pool))
  const settings=config(world,site)
  const folder=isFolder(findEntry(entries,spec.root))
  const page=findEntry(entries,spec.file)
  const saved=!!page?.text?.trim()
  const ownsPool=pool&&same(pool.name,spec.name)&&!world.sites.some(s=>s!==site&&same(s.pool,pool.name))
  const bound=site&&same(site.root,spec.root)&&ownsPool&&site.bindings.some(b=>b.type==='http'&&same(b.host,spec.host)&&b.port===spec.port)
  const tlsBinding=site?.bindings.find(b=>b.type==='https'&&same(b.host,spec.host)&&b.port==='443')
  const secure=same(tlsBinding?.cert,spec.host)
  const logging=settings.logFormat==='W3C'&&['sc-status','time-taken'].every(f=>settings.logFields.includes(f))
  return {...spec,site,pool,settings,folder,page,saved,ownsPool,bound,tlsBinding,secure,logging}
}

const matchesURL=(root,value)=>[root,root+'/',root+'/index.html'].some(url=>same(url,value))
export function addressChecks({world,guide},input){
  if(!guide||!input.trim())return null
  const scheme=['http','reject'].includes(guide.id)?'http':
    ['https','evidence','outage','recovery'].includes(guide.id)?'https':null
  if(!scheme&&guide.id!=='localhost')return null
  const url=previewAddress(world,input)
  return [scheme?matchesURL(guide[scheme],url?.href):url?.origin==='http://localhost'&&url.pathname==='/'&&!url.search]
}

function tested(ctx,r,scheme,status='200 OK'){
  if(!r||!ctx.bound||!same(r.site,ctx.name)||!same(r.root,ctx.root)||r.status!==status)return false
  if(scheme==='https'&&!ctx.secure)return false
  if(status==='200 OK'&&(!ctx.saved||!same(r.file,'index.html')))return false
  return matchesURL(ctx[scheme],r.url)
}

// State predicates may be satisfied ahead of schedule. Evidence from a request,
// a command or a decision belongs only to the step that was active at that time.
export const hostingSteps=[
  {id:'server',stage:0,title:'Meet your server',app:'server',event:(_,e)=>e.type==='server'},
  {id:'localhost',stage:0,title:'Test localhost',app:'server',event:(_,e)=>e.type==='request'&&e.result?.host==='localhost'&&e.result.port==='80'&&e.result.protocol==='http'&&e.result.path==='/'&&e.result.status==='200 OK'},
  {id:'services',stage:1,title:'Check Windows services',app:'powershell',event:(_,e)=>e.type==='services'},
  {id:'sites',stage:1,title:'List the websites',app:'powershell',event:(_,e)=>e.type==='sites'},
  {id:'folder',stage:2,title:'Create a site folder',app:'explorer',ready:c=>c.folder},
  {id:'file',stage:2,title:'Save your first page',app:'editor',ready:c=>c.saved},
  {id:'preview',stage:2,title:'Preview the file locally',app:'explorer',event:(c,e)=>c.saved&&e.type==='preview'&&same(c.file,e.path)},
  {id:'site',stage:2,title:'Add your website',app:'iis',ready:c=>c.saved&&c.bound},
  {id:'http',stage:2,title:'Send an HTTP request',app:'edge',event:(c,e)=>e.type==='request'&&tested(c,e.result,'http')},
  {id:'inspect',stage:2,title:'Trace the response',app:'edge',event:(c,e)=>e.type==='inspect'&&tested(c,e.result,'http')},
  {id:'tls',stage:3,title:'Add an HTTPS binding',app:'iis',ready:c=>c.bound&&c.secure&&c.tlsBinding.sni},
  {id:'https',stage:3,title:'Verify the certificate',app:'edge',event:(c,e)=>e.type==='request'&&tested(c,e.result,'https')},
  {id:'ssl',stage:3,title:'Require a secure connection',app:'iis',ready:c=>c.secure&&c.settings.ssl},
  {id:'reject',stage:3,title:'Test the HTTP restriction',app:'edge',event:(c,e)=>e.type==='request'&&c.settings.ssl&&tested(c,e.result,'http','403.4 SSL required')},
  {id:'logging',stage:4,title:'Record request time',app:'iis',ready:c=>c.logging},
  {id:'compress',stage:4,title:'Enable compression',app:'iis',ready:c=>c.settings.static},
  {id:'evidence',stage:4,title:'Verify a logged response',app:'edge',event:(c,e)=>e.type==='request'&&tested(c,e.result,'https')&&c.logging&&c.settings.static&&
    e.result.headers.includes('Content-Encoding: gzip')&&e.result.log?.split('\n')[0].includes('time-taken')},
  {id:'stop',stage:4,title:'Stop the app pool',app:'iis',ready:c=>c.ownsPool&&!c.pool.running},
  {id:'outage',stage:4,title:'Reproduce a 503',app:'edge',event:(c,e)=>e.type==='request'&&!c.pool?.running&&tested(c,e.result,'https','503 Service Unavailable')},
  {id:'restart',stage:4,title:'Restart the pool',app:'iis',ready:c=>c.ownsPool&&c.pool.running},
  {id:'recovery',stage:4,title:'Prove service is restored',app:'edge',event:(c,e)=>e.type==='request'&&tested(c,e.result,'https')&&c.pool.running&&c.settings.ssl&&c.logging&&c.settings.static},
  ...reviews.map(review=>({id:review.id,title:review.title,stage:5,review,
    event:(_,e)=>e.type==='answer'&&e.id===review.id&&e.option===review.answer}))
]

export function validHosting(h){
  return h&&typeof h.active==='boolean'&&Number.isInteger(h.position)&&h.position>=0&&h.position<=hostingSteps.length&&
    (h.variant===undefined||Number.isInteger(h.variant)&&h.variant>0&&h.variant<2048)
}

export function advanceHosting(machine,event={}){
  const h=machine.hosting
  if(!h?.active||h.position>=hostingSteps.length)return machine
  if(!event.type&&!hostingSteps[h.position].ready)return machine
  const context=hostingContext(machine)
  let i=h.position
  if(hostingSteps[i].event?.(context,event))i++
  while(hostingSteps[i]?.ready?.(context))i++
  return i===h.position?machine:{...machine,hosting:{...h,position:i}}
}
