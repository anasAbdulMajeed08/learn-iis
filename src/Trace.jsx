import {useEffect, useState} from 'react'
import {ArrowLeft, ArrowRight, ChevronDown, CircleCheck, CodeXml, Cpu, FileText, Globe, Layers, Monitor, Pause, Play, RotateCcw, Server} from 'lucide-react'
import {Modal, useCourse} from './ui'
import {pad} from './model'
import './trace.css'

const stages = [
  [Globe, 'Browser', 'Ask for a page'],
  [Server, 'HTTP.sys', 'Listen in the kernel'],
  [Layers, 'Pool queue', 'Wait for a worker'],
  [Cpu, 'w3wp.exe', 'Process the request'],
  [FileText, 'Response', 'Read the response']
]
const stepSeconds = 6
const last = stages.length - 1
const duration = last * stepSeconds
const clock = time => Math.floor(time / 60) + ':' + pad(Math.floor(time % 60))

function usePlayback(auto, reduce) {
  const [time, setTime] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [running, setRunning] = useState(auto && !reduce)
  const end = time >= duration
  const playing = running && !end

  useEffect(() => {
    if (!playing) return
    // Time is the teaching animation's playhead, independent of network latency.
    let previous = performance.now()
    let frame
    function advance(now) {
      const delta = now - previous
      if (delta >= (reduce ? 200 : 30)) {
        setTime(t => Math.min(duration, t + delta * speed / 1000))
        previous = now
      }
      frame = requestAnimationFrame(advance)
    }
    function onVisibility() {
      if (document.hidden) setRunning(false)
    }
    document.addEventListener('visibilitychange', onVisibility)
    frame = requestAnimationFrame(advance)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(frame)
    }
  }, [playing, speed, reduce])

  function toggle() {
    if (end) setTime(0)
    setRunning(!playing)
  }
  function seek(seconds) {
    setRunning(false)
    setTime(seconds)
  }
  return {time, index: Math.floor(time / stepSeconds), playing, end, speed, setSpeed, toggle, seek}
}

function Exchange({file, missing, status}) {
  const body = missing ? '<h1>File not found</h1>' : '<h1>Beacon is online</h1>'
  return <div className="trace-exchange">
    <div>
      <h4>Browser request</h4>
      <pre>{'GET /' + file + ' HTTP/1.1\nHost: beacon.test:8088\nAccept: text/html'}</pre>
    </div>
    <div>
      <h4>Server response</h4>
      <pre><span className={missing ? 'bad-text' : 'lime'}>HTTP/1.1 {status}</span>
        {'\nContent-Type: text/html\nContent-Length: ' + body.length + '\n\n' + body}</pre>
    </div>
    <p>Illustrative HTTP/1.1 exchange for this file. Content-Length counts the body bytes. Your server’s headers and error page can differ.</p>
    <a className="reference" href="#/browser/1"><Monitor size={16}/>Try a URL in the browser lab<ArrowRight size={15}/></a>
  </div>
}

export function Trace({auto = false}) {
  const {data} = useCourse()
  const [missing, setMissing] = useState(false)
  const [systemReduce, setSystemReduce] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const pref = window.matchMedia('(prefers-reduced-motion: reduce)')
    function sync() { setSystemReduce(pref.matches) }
    pref.addEventListener('change', sync)
    return () => pref.removeEventListener('change', sync)
  }, [])
  const reduce = !data.motion || systemReduce
  const {time, index, playing, end, speed, setSpeed, toggle, seek} = usePlayback(auto, reduce)
  const jump = n => seek(n * stepSeconds)
  const file = missing ? 'lost.html' : 'index.html'
  const status = missing ? '404 Not Found' : '200 OK'
  const position = time / duration * 100 + '%'
  const details = [
    'Your browser requests /' + file + '. The Host header names beacon.test and port 8088, which help IIS identify the site.',
    'The Windows HTTP driver receives the request. With no cached response available, it uses the URL registrations that IIS supplied to route the request.',
    'The request waits in the application pool’s queue. If the pool is running but idle, Windows Process Activation Service can start a worker.',
    'A worker picks up the request. IIS modules check access, then the static file handler looks for ' + file + ' in the site folder.',
    missing
      ? 'The handler cannot find lost.html. The browser receives a 404 response. Check the file name and site folder before changing the binding.'
      : 'The handler finds index.html. HTTP.sys returns the response to the browser, which reads the Content-Type header and renders the HTML.'
  ]
  return <div className="trace panel request-player" role="group" aria-label="HTTP request simulation"
    style={{'--trace-position': position}}>
    <div className="trace-bar">
      <button onClick={toggle} aria-label={playing ? 'Pause trace' : end ? 'Replay trace' : 'Play trace'}>
        {playing ? <Pause/> : end ? <RotateCcw/> : <Play/>}
      </button>
      <code>GET /{file}</code>
      <label><input type="checkbox" checked={missing} onChange={e => setMissing(e.target.checked)}/>Missing file</label>
    </div>
    <div className="trace-flow">
      {stages.map(([Icon, label], i) =>
        <button key={label} onClick={() => jump(i)} className={i <= index ? 'lit' : ''} aria-pressed={i === index}>
          <span><Icon/></span>{label}
          {i < last && <i aria-hidden="true" style={{'--progress': i < index ? '100%' : i === index && !reduce ? (time / stepSeconds - i) * 100 + '%' : '0%'}}/>}
        </button>
      )}
    </div>
    <div className="trace-playback">
      <div className="trace-stats">
        <span className={'trace-state' + (playing || end ? ' active' : '')}>
          {end ? <CircleCheck size={13}/> : <i/>}
          {end ? 'Complete' : playing ? 'Playing' : time > 0 ? 'Paused' : 'Ready'}
        </span>
        <span className="trace-time">{clock(time)} / {clock(duration)}</span>
        <label className="trace-rate">{speed}×<ChevronDown size={13}/>
          <select aria-label="Playback speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
            {[0.5, 1, 1.5, 2].map(x => <option value={x} key={x}>{x}×</option>)}
          </select>
        </label>
      </div>
      <input className="trace-seek" type="range" min="0" max={duration} step="0.1" value={time}
        aria-label="Trace playback position"
        aria-valuetext={clock(time) + ' of ' + clock(duration) + ', step ' + (index + 1) + ' of ' + stages.length}
        onChange={e => seek(e.target.valueAsNumber)}/>
    </div>
    <div className="trace-desc" aria-live="polite" aria-atomic="true">
      <div className="eyebrow">Step {pad(index + 1)} / {pad(stages.length)}</div>
      <h3>{end ? <span className={missing ? 'bad-text' : 'lime'}>{status}</span> : stages[index][2]}</h3>
      <p>{details[index]}</p>
    </div>
    <details className="trace-inspector">
      <summary><CodeXml size={16}/>Inspect HTTP exchange<ChevronDown size={16}/></summary>
      <Exchange missing={missing} file={file} status={status}/>
    </details>
    <div className="trace-controls">
      <button disabled={index === 0} onClick={() => jump(index - 1)}><ArrowLeft/>Back</button>
      <button onClick={() => jump(end ? 0 : index + 1)}>{end ? 'Restart' : 'Next step'}{end ? <RotateCcw/> : <ArrowRight/>}</button>
    </div>
  </div>
}

export function Preview({close}) {
  return <Modal onClose={close} label="Course preview" className="preview">
    <div className="eyebrow"><i/>Course preview</div>
    <h2>Follow an HTTP request</h2>
    <p>Select a step to pause the trace. Switch on “Missing file” to compare the two responses.</p>
    <Trace auto/>
    <a className="btn primary full" href="#/lesson/1/1">Start first lesson<ArrowRight/></a>
  </Modal>
}
