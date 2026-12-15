import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {cue} from './cue.js'
import {addressChecks,tested} from './hosting.js'
import {useGuideChecks} from './useGuideChecks.js'
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, CircleAlert, CodeXml, FileInput, FilePenLine, FileText,
  FolderOpen, Globe2, House, LockKeyhole, PanelRight, RotateCw, Server, UserRoundCheck, X } from 'lucide-react'
import { address } from '../manager/engine.js'
import { findEntry, isFolder } from './disk.js'
import { publishedURL, readFileURL } from './filePreview.js'
import { visit } from './serve.js'
import './edge.css'

const tags = new Set(('a abbr address article aside b blockquote br caption cite code dd del details div dl dt em figcaption ' +
  'figure footer h1 h2 h3 h4 h5 h6 header hr i kbd li main mark nav ol p pre q s section small span strong sub summary ' +
  'sup table tbody td tfoot th thead time tr u ul').split(' '))
const properties = ('background-color background-image color font-family font-size font-style font-weight line-height ' +
  'letter-spacing text-align text-decoration text-transform padding margin border border-radius width height ' +
  'min-width max-width min-height max-height display flex flex-direction flex-wrap gap justify-content align-items ' +
  'box-sizing white-space overflow-wrap').split(' ')
const allowedFunction = /^(?:rgba?|hsla?|(?:linear|radial|conic)-gradient|clamp|min|max|calc)$/i

// Only copy presentation properties, never event attributes or resource URLs.
// CSS comes from parsed CSSOM declarations, including expanded shorthands.
function presentation(element, style) {
  for (const prop of properties) {
    const value = style.getPropertyValue(prop)
    if (!value || value.length > 512 || /[\\@;{}]/.test(value)) continue
    if ([...value.matchAll(/([\w-]+)\(/g)].some(match => !allowedFunction.test(match[1]))) continue
    element.style.setProperty(prop, value)
  }
}

function localURL(text, base) {
  if (!text || text.length > 2048) return
  try {
    const url = new URL(text, base)
    if (url.protocol === 'file:' && /^file:/i.test(base) && !url.host && /^\/c:\//i.test(url.pathname)) return url.href
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return url.href
  } catch { /* Unusable links remain plain text. */ }
}

function baseURL(result) {
  const url = new URL(result.url)
  // Treat a directory URL without its final slash as the default document's
  // folder, so relative links and CSS resolve the same way as /folder/.
  if (!url.pathname.endsWith('/') && result.file.toLowerCase().startsWith(decodeURIComponent(url.pathname.slice(1)).toLowerCase()+'/')) {
    url.pathname += '/'
  }
  return url.href
}

function rulesFor(content, page, api) {
  const rules = []
  const sheets = content.querySelectorAll('style,link[rel="stylesheet" i]')
  for (const item of Array.from(sheets).slice(0, 6)) {
    let css = item.textContent
    if (item.localName === 'link') {
      const url = localURL(item.getAttribute('href'), page.base)
      if (!url || new URL(url).origin !== new URL(page.base).origin) continue
      if (page.local) {
        const file = readFileURL(api.entries, url)
        if (!file || !/\.css$/i.test(file.path)) continue
        css = file.text
      } else {
        const file = visit(api, url, page.options)
        if (!/^Content-Type: text\/css\b/i.test(file.result.headers[0])) continue
        css = file.body
      }
    }
    if (!css || css.length > 32_768 || !window.CSSStyleSheet?.prototype.replaceSync) continue
    // The sheet is used only as a parser. Never attach an untrusted stylesheet.
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    for (const rule of sheet.cssRules) {
      if (!rule.selectorText || !/^[\w.#*, \t>-]{1,120}$/.test(rule.selectorText)) continue
      const selector = rule.selectorText.replace(/\bbody\b/gi, 'sl-body')
      if (selector.split(/[ >]/).length <= 8) rules.push({selector, style: rule.style})
      if (rules.length >= 48) return rules
    }
  }
  return rules
}

function staticPage(page, api) {
  // Parse into an inert template. Only freshly constructed, allowlisted nodes
  // can enter the preview. This preserves links without a live iframe or fetch.
  const source = document.createElement('template')
  source.innerHTML = page.body.replace(/<(\/?)body(?=[\s>])/gi, '<$1sl-body')
  const rules = rulesFor(source.content, page, api)
  const root = document.createDocumentFragment()
  let remaining = 1800
  function copy(parent, children, depth) {
    if (depth > 40) return
    for (const node of children) {
      if (--remaining < 0) return
      if (node.nodeType === Node.TEXT_NODE) {
        parent.append(node.textContent)
        continue
      }
      if (node.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue
      const tag = node.localName === 'sl-body' ? 'div' : node.localName
      if (tag === 'img') parent.append(node.getAttribute('alt') || '')
      if (!tags.has(tag)) continue
      const clean = document.createElement(tag)
      for (const {selector, style} of rules) if (node.matches(selector)) presentation(clean, style)
      presentation(clean, node.style)
      if (tag === 'a') {
        const url = localURL(node.getAttribute('href'), page.base)
        if (url) {
          clean.dataset.url = url
          clean.title = url
          clean.tabIndex = 0
          clean.setAttribute('role', 'link')
          clean.style.cursor = 'pointer'
          if (!clean.style.color) clean.style.color = '#0565bb'
          if (!clean.style.textDecoration) clean.style.textDecoration = 'underline'
        }
      }
      copy(clean, node.childNodes, depth + 1)
      parent.append(clean)
    }
  }
  copy(root, source.content.childNodes, 0)
  if (remaining < 0) root.append('Page preview limit reached.')
  return root
}

function Preview({ page, api, follow }) {
  const host = useRef(null)
  useLayoutEffect(() => {
    const node = host.current
    const shadow = node.shadowRoot || node.attachShadow({mode:'open'})
    shadow.replaceChildren(staticPage(page, api))
    return () => shadow.replaceChildren()
  }, [page]) // A saved file changes the next response, not the current page.
  function activate(e) {
    const link = e.nativeEvent.composedPath().find(node => node.dataset?.url)
    if (!link) return
    e.preventDefault()
    follow(link.dataset.url)
  }
  return <div className="edge-preview" ref={host} onClick={activate} onKeyDown={e=>{ if (e.key === 'Enter') activate(e) }}/>
}

function Home({api, go}) {
  const {world, installed, running} = api
  return <div className="edge-start">
    <div className="edge-start-head">
      <span className="edge-orb"><Globe2 size={32}/></span>
      <strong>Local sites</strong>
      <span>Open a binding or enter an address above.<br/>Drag a file here from File Explorer to preview it.</span>
    </div>
    <div className="edge-sitelist">
      {world.sites.flatMap(site => site.bindings.map((b,i) => {
        const online = installed !== false && running !== false && site.running && world.pools.some(p=>p.name===site.pool && p.running)
        return <button key={site.name+'-'+i} onClick={()=>go(address(b))}>
          <span className="edge-dot" data-online={online}/>
          <span><b>{site.name}</b><span>{address(b)}</span></span>
          <span className="edge-state">{online?'Started':'Unavailable'}</span>
          <ArrowUpRight size={17}/>
        </button>
      }))}
    </div>
    <button className="edge-secondary" onClick={()=>api.launch(installed === false ? 'server' : 'iis')}>
      <Server size={15}/>{installed === false ? 'Open Server Manager' : 'Open IIS Manager'}
    </button>
  </div>
}

function Repair({api, page, retry}) {
  const {result:r, site} = page
  const {installed, running, entries, launch} = api
  const root = site?.root && findEntry(entries, site.root)
  const target = installed === false ? 'server' : running === false ? 'services' : 'iis'
  return <div className="edge-fault">
    <CircleAlert size={36}/>
    <div className="edge-heading">{r.status}</div>
    <div>{r.message}</div>
    <div className="edge-hint">{r.hint}</div>
    <div className="edge-actions">
      {r.status === '401 Unauthorized' &&
        <button className="edge-primary" onClick={()=>retry({identity:true})}><UserRoundCheck size={16}/>Retry as Admin</button>}
      <button className="edge-secondary" onClick={()=>launch(target, target === 'iis' ? site?.name : undefined)}>
        <Server size={15}/>{target === 'server' ? 'Server Manager' : target === 'services' ? 'Services' : 'IIS Manager'}
      </button>
      {isFolder(root) && /^40[34]/.test(r.status) &&
        <button className="edge-secondary" onClick={()=>launch('explorer', root.path)}><FolderOpen size={15}/>Explore files</button>}
      <button className="edge-secondary" onClick={()=>retry({})}><RotateCw size={15}/>Refresh</button>
    </div>
  </div>
}

function Inspector({page, retry, close, api}) {
  const {result:r, options, pool, steps, site, filePath} = page
  return <div className="edge-tools">
    <div className="edge-tools-head"><CodeXml size={16}/><b>Request inspector</b>
      <button title="Close inspector" onClick={close}><X size={16}/></button>
    </div>
    <div className="edge-details">
      <div className="edge-controls">
        <label><input type="checkbox" checked={options.identity} onChange={()=>retry({identity:!options.identity})}/>Windows identity</label>
        <label><input type="checkbox" checked={options.gzip}
          {...cue(api.guide?.action==='evidence'&&!options.gzip&&tested(api.guide,r,'https'),
            'Check Accept gzip','Edge sends a new request. Look for Content-Encoding: gzip in the response headers.')} onChange={()=>retry({gzip:!options.gzip})}/>Accept gzip</label>
      </div>
      <div className="edge-explain">Changing a checkbox sends a new request. Timings are simulated.</div>
      {site && <button className="edge-locate" onClick={()=>api.launch('iis',site.name)}><Server size={14}/>{site.name}<ArrowUpRight size={14}/></button>}
      {filePath && <button className="edge-locate" onClick={()=>api.launch('explorer',filePath.slice(0,filePath.lastIndexOf('\\'))+'\\')}>
        <FolderOpen size={14}/>{filePath}<ArrowUpRight size={14}/></button>}
      {pool && <div>Pool · {pool.name}{pool.pid && ' / PID '+pool.pid}</div>}
      <div className="edge-headings">Request flow</div>
      {steps.map(s=><details key={s.id}>
        <summary data-error={s.error}>{s.label}<span>{s.ms} ms</span></summary>
        <b>{s.title}</b><div>{s.detail}</div>
      </details>)}
      {r.http && <>
        <div className="edge-headings">Request</div>
        <pre>{['GET '+r.path, ...r.requestHeaders].join('\n')}</pre>
        <div className="edge-headings">Response</div>
        <pre>{[r.http, ...r.headers].join('\n')}</pre>
      </>}
      {r.log && <><div className="edge-headings">W3C log</div><pre>{r.log}</pre></>}
      <div className="edge-explain">Static preview supports HTML, basic CSS and simulated HTTP links. Scripts, remote resources and server-side code are disabled.</div>
    </div>
  </div>
}

export function Edge({api, intent}) {
  const [addressText, setAddress] = useState('')
  const [history, setHistory] = useState({stack:[''], pos:0})
  const [page, setPage] = useState(null)
  const [inspect, setInspect] = useState(false)
  const lastLaunch = useRef(null)
  const viewport = useRef(null)
  const {stack, pos} = history
  const checks=addressText!==stack[pos]?addressChecks(api,addressText):null
  useGuideChecks(api,'edge',checks&&{
    fields:checks,tip:'Press Enter to test the address',issue:checks[0]?'':'Check the address against the guide'
  })
  const result = page?.result
  const success = page?.local ? !!page.filePath : result?.status === '200 OK'
  const html = page?.local
    ? /\.html?$/i.test(page.filePath)
    : success && /^Content-Type: text\/html\b/i.test(result.headers[0])
  const {guide}=api
  const action=guide?.action
  const trace=action==='inspect'&&tested(guide,result,'http')
  const gzip=action==='evidence'&&tested(guide,result,'https')&&!page.options.gzip
  const url=['http','inspect','reject'].includes(action)?guide.http:
    ['https','evidence','outage','recovery'].includes(action)?guide.https:
    action==='localhost'&&api.running?'http://localhost':''
  const send=url&&!trace&&!gzip
  const matches=action==='inspect'?[url,url+'/',url+'/index.html'].includes(addressText.trim().toLowerCase()):
    addressChecks(api,addressText)?.[0]
  const expect={
    reject:'The expected 403.4 confirms that IIS blocks plain HTTP.',
    outage:'Look for 503 Service Unavailable while the app pool is stopped.',
    recovery:'A fresh 200 OK confirms the pool is handling requests again.',
    https:'Look for the lock and a 200 OK response from your secure site.',
    evidence:'Check the gzip header and W3C log in the request inspector.'
  }[action]||'Look for 200 OK in the status bar at the bottom of Edge.'
  function navigate(input, index, overrides = {}) {
    const url = input.trim()
    let target = ''
    if (/^file:/i.test(url)) {
      target = url.slice(0,4096)
      const file = readFileURL(api.entries, target)
      if(file)api.signal({type:'preview',path:file.path})
      setPage({local:true, base:target, filePath:file?.path, body:file?.text})
      setInspect(false)
    } else if (url) {
      const options = {identity:page?.options?.identity ?? false, gzip:page?.options?.gzip ?? true, ...overrides}
      const {world, ...run} = visit(api, url, options)
      target = run.result.url || url.slice(0,2048)
      api.commit({world})
      setPage({...run, options, base:run.filePath && baseURL(run.result)})
    } else {
      setPage(null)
      setInspect(false)
    }
    setAddress(target)
    if (index !== undefined) setHistory({stack, pos:index})
    else if (stack[pos] !== target) {
      const next = [...stack.slice(0,pos+1),target].slice(-50)
      setHistory({stack:next,pos:next.length-1})
    }
    viewport.current?.scrollTo(0,0)
  }
  useEffect(()=>{
    if (!intent?.value || lastLaunch.current === intent.seq) return
    lastLaunch.current = intent.seq
    navigate(intent.value)
  }, [intent?.seq])
  const retry = changes => navigate(stack[pos], pos, changes)
  const go = input => navigate(input)
  const entry = page?.filePath && findEntry(api.entries, page.filePath)
  const canEdit = entry?.text !== undefined
  const published = page?.local && canEdit && publishedURL(api, entry)
  return <div className="edge-app">
    {api.dragName && <div className="edge-drop">
      <FileInput size={38}/>
      <strong>Drop to preview in Edge</strong>
      <bdi>{api.dragName}</bdi>
    </div>}
    <div className="edge-toolbar">
      <button type="button" title="Back" disabled={!pos} onClick={()=>navigate(stack[pos-1],pos-1)}><ArrowLeft size={17}/></button>
      <button type="button" title="Forward" disabled={pos === stack.length-1} onClick={()=>navigate(stack[pos+1],pos+1)}><ArrowRight size={17}/></button>
      <button type="button" title="Refresh" disabled={!page} onClick={()=>retry({})}><RotateCw size={16}/></button>
      <button type="button" title="Home" onClick={()=>go('')}><House size={16}/></button>
      <form onSubmit={e=>{e.preventDefault(); go(addressText)}}>
        {page?.local ? <FileText size={15}/> : result?.protocol === 'https' && result?.http ? <LockKeyhole size={15}/> : <Globe2 size={15}/>}
        <input {...cue(send&&!matches,'Enter '+url,'Use the address bar in this simulated browser. '+expect)}
          aria-label="Address bar" placeholder="Enter a local address" maxLength={2048} value={addressText}
          spellCheck={false} autoComplete="off" autoCapitalize="none" onFocus={e=>e.target.select()}
          onChange={e=>setAddress(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setAddress(stack[pos])}}/>
        <button type="submit" title="Go" {...cue(send&&matches,'Click Go or press Enter',expect)}><ArrowRight size={16}/></button>
      </form>
    </div>
    <div className="edge-body" data-inspect={inspect}>
      <div className="edge-content" ref={viewport}>
        {!page ? <Home api={api} go={go}/> :
          page.local && !success ? <div className="edge-fault">
            <CircleAlert size={36}/>
            <div className="edge-heading">File unavailable</div>
            <div>Check the path on the simulated C: drive. The file may have moved or been deleted.</div>
            <div className="edge-actions"><button className="edge-secondary" onClick={()=>api.launch('explorer')}>
              <FolderOpen size={15}/>Open File Explorer
            </button></div>
          </div> :
          !success ? <Repair api={api} page={page} retry={retry}/> :
          html ? <Preview page={page} api={api} follow={go}/> :
          <pre className="edge-text">{page.body}</pre>}
      </div>
      {inspect && result && <Inspector page={page} retry={retry} close={()=>setInspect(false)} api={api}/>}
    </div>
    {page && <div className="edge-status">
      {page.local ? <span role="status" data-ok={success} title="Local preview · no request sent to IIS">
        <FileText size={15}/><b>Local file</b><span className="edge-local-note">No IIS request</span>
      </span> : <>
        <span role="status" data-ok={success} title={result.status}>
          {success ? <CheckCircle2 size={15}/> : <CircleAlert size={15}/>}<b>{result.status}</b>
        </span>
        <span className="edge-duration" title="Simulated duration">{result.duration} ms</span>
      </>}
      {canEdit && <button onClick={()=>api.launch('editor',page.filePath)} title="Edit in Notepad"><FilePenLine size={15}/>Edit<span> file</span></button>}
      {published && <button onClick={()=>go(published)} title={published}><Server size={15}/>Open via IIS</button>}
      {result && <button {...cue(trace||gzip&&!inspect,inspect?'Close Inspect, then reopen it':'Open Inspect',
        gzip?'Find the Accept gzip checkbox in the request inspector.':'Expand Request flow to see how IIS processed your HTTP request.')}
        data-next={api.guide?.action==='inspect'&&result.site===api.guide.site?.name&&success} onClick={()=>{
        if(!inspect)api.signal({type:'inspect',result})
        setInspect(!inspect)
      }} aria-pressed={inspect}><PanelRight size={15}/>Inspect</button>}
    </div>}
  </div>
}
