// Runs before the application module, including from a standalone file.
// All destinations are fixed labels. Never render arbitrary URL text.
;(() => {
  const byId = name => document.getElementById('sl-' + name)
  const shell = byId('launch')
  const root = document.getElementById('root')
  const css = document.querySelector('link[data-course-style]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const entered = performance.now()
  const lime = '#bcfc50', blue = '#60ceff', purple = '#be9bff', mint = '#53efcf'
  const targets = {
    course: ['IIS Mastery', 'Interactive course', 'Loading course modules', lime],
    sandbox: ['Windows Playground', 'Free play', 'Opening the virtual desktop', blue],
    setup: ['Setup simulator', 'Windows Server 2022', 'Loading installation steps', blue],
    manager: ['IIS Manager', 'Server administration', 'Opening the management console', lime],
    browser: ['Browser lab', 'HTTP request flow', 'Loading the request simulator', mint],
    guide: ['Guided path', 'Ubuntu VPS to IIS', 'Opening your learning path', lime],
    desktop: ['Windows desktop', 'Guided practice', 'Loading the desktop exercises', blue],
    terminal: ['PowerShell', 'Guided practice', 'Loading the command exercises', purple],
    capstone: ['Beacon migration', 'Final challenge', 'Loading the migration cases', '#ff97bd'],
    lab: ['Interactive labs', 'Hands-on practice', 'Loading lab exercises', mint],
    quiz: ['Quizzes', 'Knowledge check', 'Preparing the question bank', purple],
    progress: ['Your progress', 'Learning record', 'Reading saved activities', lime],
    bookmarks: ['Bookmarks', 'Learning record', 'Opening saved topics', lime],
    lesson: ['IIS Mastery', 'Interactive lesson', 'Opening the lesson', lime],
    dive: ['Deep dives', 'Advanced study', 'Opening the technical walkthrough', mint]
  }
  let first = true, motion = true
  try {
    first = !sessionStorage.getItem('stacklab-launch-seen')
    motion = JSON.parse(localStorage.getItem('stacklab-iis-v1'))?.motion !== false
  } catch { /* Storage is optional. The course reports any persistent error. */ }
  const still = () => reduced.matches || !motion
  let phase = 'startup', sequence = 0, failure = false
  const milestones = new Map()
  let revealTimer, slowTimer, exitTimer
  let sheetReady = !css
  let mounted = false
  byId('edition').textContent = location.protocol === 'file:' ? 'Offline edition' : 'Web edition'

  function target(route) {
    const [kind, index, step] = route.split('/')
    if (kind === 'guide' && step && ['0','1'].includes(index)) return index === '0' ? targets.desktop : targets.terminal
    if (['quizzes','review','mistakes'].includes(kind)) return targets.quiz
    if (kind === 'labs') return targets.lab
    return Object.hasOwn(targets,kind) ? targets[kind] : targets.course
  }

  // Pace the first reveal only after each corresponding event has happened.
  // Slow loads and later visits display milestones as soon as they arrive.
  function progress(value, text) {
    const update = () => {
      milestones.delete(value)
      byId('label').textContent = text
      byId('step').textContent = '0' + value
      byId('track').setAttribute('aria-valuenow',value)
      byId('track').style.setProperty('--progress',value / 4)
    }
    clearTimeout(milestones.get(value))
    const wait = first && !still() ? (value - 1) * 325 - (performance.now() - entered) : 0
    if (wait > 0) milestones.set(value,setTimeout(update,wait))
    else update()
  }

  function describe(route) {
    const [name, category, message, color] = target(route)
    byId('name').textContent = name
    byId('kicker').textContent = category
    byId('context').textContent = ['sandbox','manager','browser','setup'].includes(route.split('/')[0])
      ? 'WEB01 · IIS 10.0' : 'Microsoft IIS 10.0'
    shell.style.setProperty('--accent',color)
    shell.classList.toggle('sl-still',still())
    return message + '…'
  }

  function clearTimers() {
    clearTimeout(revealTimer)
    clearTimeout(slowTimer)
    clearTimeout(exitTimer)
    for (const timer of milestones.values()) clearTimeout(timer)
    milestones.clear()
  }

  function hide() {
    clearTimers()
    phase = 'idle'
    shell.hidden = true
    shell.classList.remove('sl-exit')
    root.inert = false
  }

  function release() {
    if (phase !== 'ready') return
    const focus = shell.contains(document.activeElement)
    root.inert = false
    if (focus || document.activeElement === document.body) root.querySelector('main')?.focus({preventScroll:true})
    if (still()) return hide()
    phase = 'exiting'
    shell.classList.add('sl-exit')
    clearTimers()
    exitTimer = setTimeout(hide,235)
  }

  function complete() {
    if (!mounted || !sheetReady || failure || phase !== 'loading') return
    clearTimeout(slowTimer)
    if (shell.hidden) return hide()
    const hold = first && !still() ? Math.max(0,1450 - (performance.now() - entered)) : 0
    try { sessionStorage.setItem('stacklab-launch-seen','1') } catch {}
    phase = 'ready'
    progress(4,byId('name').textContent + ' ready')
    first = false
    byId('enter').hidden = !hold
    if (hold) exitTimer = setTimeout(release,hold)
    else release()
  }

  function display() {
    root.inert = true
    shell.hidden = false
    shell.classList.remove('sl-exit')
    byId('enter').hidden = true
    byId('recovery').hidden = true
    shell.removeAttribute('data-error')
    slowTimer = setTimeout(() => {
      byId('recovery').hidden = false
      byId('label').textContent = 'Still loading. You can wait or reload.'
    },12000)
  }

  function error(message) {
    clearTimers()
    failure = true
    shell.hidden = false
    root.inert = true
    shell.setAttribute('data-error','')
    byId('label').textContent = message
    byId('enter').hidden = true
    byId('recovery').hidden = false
    byId('cancel').hidden = true
  }

  function shellReady() {
    if (css) css.media = 'all'
    sheetReady = true
    complete()
  }

  byId('enter').onclick = release
  byId('retry').onclick = () => location.reload()
  byId('cancel').onclick = e => {
    e.preventDefault()
    if (phase === 'startup' || !location.hash || location.hash === '#/') {
      history.replaceState(null,'','#/')
      location.reload()
    } else location.hash = '/'
  }
  shell.onkeydown = e => { if (e.key === 'Escape') release() }
  const entryError = e => {
    if (phase === 'startup' && (e.target?.tagName === 'SCRIPT' || e.error))
      error('StackLab couldn’t start. Reload to try again.')
  }
  window.addEventListener('error', entryError, true)
  if (css) {
    if (css.sheet) shellReady()
    else {
      css.onload = shellReady
      css.onerror = () => error('The interface styles couldn’t load. Try reloading.')
    }
  }
  display()
  const initialRoute = location.hash.replace(/^#\/?/,'')
  describe(initialRoute)
  progress(1,'Loading StackLab…')

  window.stackLaunch = {
    start() {
      window.removeEventListener('error',entryError,true)
      if (failure) return
      phase = 'loading'
      progress(2,describe(initialRoute))
    },
    pending(route) {
      if (failure) return
      clearTimers()
      mounted = false
      const request = ++sequence
      phase = 'loading'
      const show = () => {
        if (request !== sequence || mounted) return
        display()
        progress(2,describe(route))
      }
      // Fast in-app navigations should never flash a full-page overlay.
      if (shell.hidden) revealTimer = setTimeout(show,140)
      else show()
    },
    mounted(route,animations) {
      if (failure) return
      if (phase === 'idle') return
      if (phase === 'exiting' || phase === 'ready') return hide()
      const request = ++sequence
      clearTimeout(revealTimer)
      motion = animations
      describe(route)
      progress(3,'Preparing the interface…')
      const art = root.querySelector('.hero-scene img')
      const ready = () => {
        if (request !== sequence) return
        mounted = true
        complete()
      }
      if (art?.decode && !art.complete) art.decode().then(ready,ready)
      else ready()
    },
    failed() {
      // React has rendered an actionable error boundary.
      sequence++
      if (!failure) hide()
    }
  }
})()
