import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Expand, ImageOff, LoaderCircle, Monitor, RefreshCw, ZoomIn, ZoomOut} from 'lucide-react'
import {Modal, useCourse} from './ui'
import {pad} from './model'
import screenshots from './course/screenshots'
import './examples.css'

// Cross-reference adjacent topics when the closest screenshot belongs to another lesson.
const related = {
  '1/2':'pools', '2/1':'roles', '2/3':'config-editor', '4/4':'pools', '5/4':'config-editor',
  '6/1':'filtering', '6/4':'handlers', '8/1':'certificates', '8/3':'ssl-bind',
  '9/1':'rule', '9/2':'rewrite-home', '9/3':'monitoring', '9/4':'rule', '10/4':'logging-site',
  '11/1':'monitoring', '11/2':'config-editor', '12/1':'config-editor', '12/2':'bindings', '12/4':'package'
}
const moduleFirst = id => [
  ...screenshots.filter(s => s.modules[0] === id),
  ...screenshots.filter(s => s.modules.includes(id) && s.modules[0] !== id)
]
const product = shot => shot.id === 'roles' ? 'Windows Server' : 'IIS Manager'

function Source({shot}) {
  return <a className="shot-source" href={shot.source} target="_blank" rel="noopener noreferrer">
    Microsoft Learn <ArrowUpRight size={15}/>
  </a>
}

function Paging({index, count, move}) {
  if (count < 2) return null
  return <div className="shot-paging">
    <button className="icon" aria-label="Previous screenshot" onClick={() => move(-1)}><ChevronLeft size={18}/></button>
    <span>{pad(index + 1)} / {pad(count)}</span>
    <button className="icon" aria-label="Next screenshot" onClick={() => move(1)}><ChevronRight size={18}/></button>
  </div>
}

function Capture({shot, expand, zoom = 1}) {
  const [state, setState] = useState('loading')
  const [attempt, retry] = useState(0)
  const [natural, setNatural] = useState(null)
  const viewport = useRef(null)
  const fit = zoom === 1
  useLayoutEffect(() => {
    const box = viewport.current
    if (!box || !natural) return
    // Keep the same detail in view when zooming, including after scrolling.
    function resize() {
      if (!box.clientWidth || !box.clientHeight) return
      const x = (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth
      const y = (box.scrollTop + box.clientHeight / 2) / box.scrollHeight
      const scale = Math.min(box.clientWidth / natural.width, box.clientHeight / natural.height, 1.25) * zoom
      box.style.setProperty('--shot-width', Math.floor(natural.width * scale) + 'px')
      box.scrollLeft = box.scrollWidth * x - box.clientWidth / 2
      box.scrollTop = box.scrollHeight * y - box.clientHeight / 2
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(box)
    return () => observer.disconnect()
  }, [zoom, natural])

  const open = expand && state === 'ready'
  return <div ref={viewport} className="shot-canvas" aria-busy={state === 'loading'}
    aria-label={!fit ? 'Scroll enlarged screenshot' : undefined}
    tabIndex={fit ? undefined : 0} role={!fit ? 'region' : undefined}>
    {state === 'error'
      ? <div className="shot-error">
          <ImageOff size={24}/><span role="alert">This screenshot couldn’t load.</span>
          <button className="btn ghost" onClick={() => {retry(n => n + 1);setState('loading')}}><RefreshCw/>Retry</button>
        </div>
      : <>
          {state === 'loading' && <span role="status" className="shot-spinner"><LoaderCircle size={22}/>Loading screenshot…</span>}
          <img key={attempt} src={shot.file} alt={product(shot) + ' · ' + shot.title}
            onError={() => setState('error')}
            onLoad={e => {
              if (!expand) setNatural({width:e.currentTarget.naturalWidth,height:e.currentTarget.naturalHeight})
              setState('ready')
            }}/>
          {open && <button className="shot-expand" onClick={expand} aria-label="Expand screenshot"><span><Expand size={14}/>Expand</span></button>}
        </>}
  </div>
}

export function Examples({m, lesson}) {
  const {setDialog} = useCourse()
  const images = moduleFirst(m.id)
  const suggested = related[m.id + '/' + lesson.id]
  const first = screenshots.find(s => s.id === suggested) || images.find(s => s.modules[0] === m.id && s.lesson === lesson.id)
  if (first && !images.includes(first)) images.unshift(first)
  const [index, setIndex] = useState(() => Math.max(0, images.indexOf(first)))
  const shot = images[index]
  return <figure className="lesson-example panel">
    <div className="shot-toolbar">
      <span className="shot-product"><Monitor size={17}/>{product(shot)} <span>screenshot</span></span>
      <Paging index={index} count={images.length} move={d => setIndex(i => (i + d + images.length) % images.length)}/>
    </div>
    <Capture key={shot.id} shot={shot} expand={() => setDialog({gallery:m.id,initialId:shot.id})}/>
    <figcaption>
      <div aria-live="polite"><h3>{shot.title}</h3><p>{shot.caption}</p></div>
      <div className="shot-links">
        <Source shot={shot}/>
        <a href={'#/manager/' + m.id} className="reference">Try in the simulator <ArrowRight size={16}/></a>
      </div>
    </figcaption>
  </figure>
}

const zoomLevels = [1, 1.5, 2, 3, 4]
export function Gallery({m, onClose, initialId}) {
  const images = [...moduleFirst(m.id), ...screenshots.filter(s => !s.modules.includes(m.id))]
  const [index, setIndex] = useState(() => Math.max(0, images.findIndex(s => s.id === initialId)))
  const [level, setLevel] = useState(0)
  const count = images.length
  const shot = images[index]
  function move(delta) {
    setIndex(i => (i + delta + count) % count)
    setLevel(0)
  }
  function magnify(delta) {
    setLevel(i => Math.max(0,Math.min(zoomLevels.length - 1, i + delta)))
  }
  useEffect(() => {
    function onKey(event) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest('select,input,textarea')) return
      if (event.target.closest('.shot-canvas') && event.key.startsWith('Arrow')) return
      switch (event.key) {
        case 'ArrowLeft': move(-1);break
        case 'ArrowRight': move(1);break
        case '+': case '=': magnify(1);break
        case '-': magnify(-1);break
        case '0': setLevel(0);break
        default: return
      }
      event.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [count])

  return <Modal label="IIS screenshot gallery" className="iis-gallery" onClose={onClose}>
    <div className="eyebrow"><Monitor size={16}/>{product(shot)} screenshots</div>
    <label className="shot-picker">
      <span aria-live="polite">{shot.title}</span><ChevronDown size={19}/>
      <select aria-label="Choose a screenshot" value={index} onChange={e => move(Number(e.target.value) - index)}>
        {images.map((s,i) => <option key={s.id} value={i}>{pad(i + 1)} · {s.title}</option>)}
      </select>
    </label>
    <div className="shot-toolbar">
      <Paging index={index} count={count} move={move}/>
      <div className="shot-zoom">
        <button className="icon" aria-label="Zoom out" disabled={!level} onClick={() => magnify(-1)}><ZoomOut size={18}/></button>
        <button className="shot-reset" aria-label="Fit screenshot" title="Fit screenshot" onClick={() => setLevel(0)}>{level ? zoomLevels[level] + '×' : 'Fit'}</button>
        <button className="icon" aria-label="Zoom in" disabled={level === zoomLevels.length - 1} onClick={() => magnify(1)}><ZoomIn size={18}/></button>
      </div>
    </div>
    <Capture key={shot.id} shot={shot} zoom={zoomLevels[level]}/>
    <p aria-live="polite">{shot.caption}</p>
    <div className="shot-links"><Source shot={shot}/><small>Controls and labels vary by Windows and IIS version.</small></div>
  </Modal>
}
