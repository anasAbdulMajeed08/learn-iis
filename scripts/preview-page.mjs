import { release } from '../src/manager/engine.js'

const escaped = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const stars = Array.from({ length: 150 }, (_, i) =>
  [(i * 71.3 % 100).toFixed(1) + 'vw', (i * i * 13.73 % 100).toFixed(1) + 'vh', i % 4 ? '#bbd9fd88' : '#e3f7ff'].join(' ')
).join(',')

const style = `
*{box-sizing:border-box}body{margin:0;background:#060d1c;color:#eefcff;font:16px/1.6 system-ui,sans-serif}
main{min-height:100svh;padding:4vh 8vw;display:flex;flex-direction:column;position:relative;overflow:hidden;
background:radial-gradient(ellipse at 80% 40%,#112858 0%,#080e2300 55%),linear-gradient(155deg,#050a18,#091326)}
main:before{position:absolute;content:'';inset:0;pointer-events:none;width:1px;height:1px;box-shadow:${stars}}
nav,footer,section{display:flex;align-items:center;justify-content:space-between;position:relative;gap:20px}
nav{min-height:60px}nav a:first-child{margin-right:auto;font-weight:750;font-size:22px;letter-spacing:-1px;overflow-wrap:anywhere}
nav b{color:var(--light);font-size:26px}a{color:#cee3fc;text-decoration:none}a:hover{color:var(--light)}
section{flex:1;padding-block:64px}article{width:55%;max-width:700px;z-index:1}
h1{font-size:clamp(46px,7vw,112px);letter-spacing:-.036em;line-height:1.03;margin:22px 0;overflow-wrap:anywhere}
h1 em{font-style:normal;color:var(--light);display:block}p{max-width:460px;color:#b2c9e6;font-size:clamp(16px,1.35vw,21px);overflow-wrap:anywhere}
aside,footer{color:var(--light);letter-spacing:.14em;font:600 12px ui-monospace,monospace;text-transform:uppercase}
footer{color:#85a0bc;border-top:1px solid #ffffff25;letter-spacing:.05em;padding-top:18px;flex-wrap:wrap}
.cta{font-size:15px;color:#051627;display:inline-block;margin-top:16px;padding:15px 25px;border-radius:40px;background:var(--light);font-weight:700}
.cta:hover{color:#061326;background:white}svg{position:absolute;width:67vw;right:-13.5vw;top:50%;transform:translateY(-50%);pointer-events:none}
@media (prefers-reduced-motion:no-preference){svg{animation:orbit 12s ease-in-out infinite}@keyframes orbit{50%{translate:0 -2%}}}
@media(max-width:740px){section{flex-direction:column;align-items:start;padding:40px 0 0}article{width:100%}svg{position:relative;transform:none;width:120vw;right:16vw;margin:-14vw 0 -4vw}nav{gap:10px;font-size:13px}nav a:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
`

function planet(moon) {
  return `<svg viewBox="0 0 700 585" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="sphere" cx="85%" cy="20%" r="80%">
        <stop stop-color="#ffffff"/><stop offset=".2" stop-color="var(--light)"/>
        <stop offset=".52" stop-color="var(--middle)"/><stop offset=".8" stop-color="#121339"/><stop offset="1" stop-color="#020713"/>
      </radialGradient>
      <radialGradient id="atmosphere">
        <stop stop-color="var(--light)" stop-opacity=".7"/><stop offset="1" stop-color="var(--light)" stop-opacity="0"/>
      </radialGradient>
      <filter id="texture"><feTurbulence type="fractalNoise" baseFrequency=".009 .09" numOctaves="4" seed="4"/></filter>
      <clipPath id="globe"><circle cx="350" cy="290" r="166"/></clipPath>
      <clipPath id="front"><rect y="290" width="700" height="200"/></clipPath>
      <g id="rings" stroke="var(--light)" fill="none">
        <ellipse cx="350" cy="290" rx="258" ry="55" stroke-width="24" opacity=".18"/>
        <ellipse cx="350" cy="290" rx="240" ry="48" stroke-width="5" opacity=".48"/>
        <ellipse cx="350" cy="290" rx="274" ry="59" stroke-width="2" opacity=".9"/>
        <ellipse cx="350" cy="290" rx="298" ry="66" stroke-width="1" opacity=".5"/>
      </g>
    </defs>
    <g transform="rotate(-22 350 290)">
      <circle cx="350" cy="290" r="284" fill="url(#atmosphere)"/>
      ${moon ? '' : '<use href="#rings"/>'}
      <circle cx="350" cy="290" r="166" fill="url(#sphere)" stroke="var(--light)" stroke-opacity=".5"/>
      <g clip-path="url(#globe)"><rect x="166" y="116" width="374" height="350" filter="url(#texture)" opacity=".28"/></g>
      ${moon ? '' : '<use href="#rings" clip-path="url(#front)"/>'}
      <circle cx="133" cy="142" r="22" fill="url(#sphere)"/>
      <circle cx="533" cy="485" r="12" fill="url(#sphere)"/>
    </g>
  </svg>`
}

export function renderPage(result) {
  const name = escaped(result.site || 'WEB01')
  const ok = result.http === '200 OK'
  const updated = result.root?.toLowerCase() === release.toLowerCase()
  if (ok && result.file === 'app.css') {
    return { type: 'text/css', body: '/* Beacon site stylesheet */\n:root { --sky: #060d1c; --light: #87f5ff; }\nbody { background: var(--sky); color: white; }\n' }
  }
  const book = new URLSearchParams((result.rewrite || result.path).split('?')[1]).get('id')
  const pages = {
    'index.html': updated
      ? ['Launch', 'complete.', 'Release 2 is live. Explore the new colors of our orbital observatory.', 'View stylesheet', '/app.css', '#ffc481', '#d35325']
      : ['Explore', 'new worlds.', 'Journey beyond the rings to discover a distant moon and its secrets.', 'Visit the moon', '/home.html'],
    'home.html': ['Meet', 'Selene.', 'Once every six days, this icy moon disappears behind the rings of its giant neighbor.', 'Read field guide', '/detail.aspx?id=42', '#ffd8b5', '#d35325'],
    'detail.aspx': ['Field guide', /^\d+$/.test(book) ? book.slice(0, 6) : 'Atlas', 'The giant’s luminous rings hold millions of ice fragments. Inspect their tilted orbit in 3D.', 'Open 3D model', '/planet.glb'],
    'planet.glb': ['Planet', 'model.', 'The server found a MIME mapping for the model. This preview illustrates the asset.', 'Back to orbit', '/index.html'],
    'iisstart.htm': ['Windows', 'Server', 'Internet Information Services', 'View welcome image', '/iisstart.png'],
    'iisstart.png': ['Windows', 'Server', 'Internet Information Services', 'Back to welcome', '/iisstart.htm']
  }
  const fallback = [escaped(result.status), '', escaped(result.message), 'Try home page', '/', '#ffc897', '#cf5963']
  const [heading, accent, copy, label, destination, light = '#87f5ff', middle = '#296cd4'] =
    ok && Object.hasOwn(pages, result.file) ? pages[result.file] : fallback
  return { type: 'text/html', body: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name} · ${heading} ${accent}</title><link rel="icon" href="data:,">
<style>:root{--light:${light};--middle:${middle}}${style}</style></head>
<body><main>
<nav><a href="/"><b>◉</b> ${name}</a>${ok && !updated && !result.file.startsWith('iisstart') ? '<a href="/index.html">Overview</a><a href="/home.html">Moon</a><a href="/detail.aspx?id=42">Guide</a>' : ''}</nav>
<section><article>
<aside>${ok ? 'Orbital explorer' : 'IIS simulator'}</aside>
<h1>${heading} <em>${accent}</em></h1><p>${copy}</p>
<a class="cta" href="${destination}">${label} &nbsp; →</a>
</article>${planet(result.file === 'home.html')}</section>
<footer><span>StackLab · Local simulation</span><span>${escaped(result.http || 'Local preview · 503')} · ${escaped(result.file || result.status)}</span></footer>
</main></body></html>` }
}
