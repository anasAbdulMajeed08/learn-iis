import {useEffect, useRef} from 'react'
import './site.css'

// Draw the original sample site's star field, planet and moon once per tab.
// A fixed seed keeps the illustration stable between simulated requests.
const surfaces = new Map()
function paint(canvas, kind) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const {width,height} = canvas
  let seed = 1817
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296)
  if (kind === 'stars') {
    for (let i=0; i<850; i++) {
      const x=random()*width, y=random()*height, r=.4+random()**6*1.6
      ctx.fillStyle='rgba(212,233,255,'+(.15+.8*random())+')'
      if (r>1.6) {
        const glow=ctx.createRadialGradient(x,y,0,x,y,9*r)
        glow.addColorStop(0,'#9edfffbb')
        glow.addColorStop(.2,'#75c4ff42')
        glow.addColorStop(1,'#2754ff00')
        ctx.save()
        ctx.fillStyle=glow
        ctx.fillRect(x-9*r,y-9*r,18*r,18*r)
        ctx.restore()
        ctx.fillRect(x-.45,y-2*r,.9,4*r)
        ctx.fillRect(x-2*r,y-.45,4*r,.9)
      }
      ctx.beginPath()
      ctx.arc(x,y,r,0,Math.PI*2)
      ctx.fill()
    }
    return
  }

  // Smooth value noise at several frequencies produces cloud bands or rocky terrain.
  const grid=Float32Array.from({length:65536},()=>random()-.5)
  function noise(x,y) {
    const u=Math.floor(x), v=Math.floor(y)
    const a=(x-u)**2*(3-2*(x-u)), b=(y-v)**2*(3-2*(y-v))
    const i=(u+v*256)&65535
    return (grid[i]*(1-a)+grid[(i+1)&65535]*a)*(1-b) +
           (grid[(i+256)&65535]*(1-a)+grid[(i+257)&65535]*a)*b
  }
  const moon=kind==='moon'
  const radius=moon?245:214
  const pixels=ctx.createImageData(width,height)
  const {data}=pixels
  for (let j=0;j<height;j++) for(let i=0;i<width;i++) {
    // Project a sphere and a tilted ring plane. Positive y faces the camera.
    const dx=(i-width/2)/radius, dy=(j-height/2)/radius
    const x=dx*.9063-dy*.4226, y=dx*.4226+dy*.9063
    const d=Math.sqrt(x*x+y*y)
    const ring=Math.sqrt(x*x+(y/.238)**2)
    const edge=Math.max(0,-y-.33*x)
    let r=0,g=0,b=0,a=0
    if (d<=1) {
      const z=Math.sqrt(1-d*d)
      const light=Math.max(0,-.39*x-.89*y+.21*z)
      const rim=Math.exp(-z*5)
      const violet=Math.max(0,.9*y+.35*x)
      const fine=random()-.5
      if (moon) {
        const u=x+z*.35,v=y+z*.16
        const relief=noise(6*u,6*v)*.6+noise(16*u,16*v)*.5+noise(37*u,37*v)*.35+noise(92*u,92*v)*.36+noise(210*u,210*v)*.24
        const rock=(.7+relief*.6+fine*.17)*Math.sqrt(light)
        r=22+285*rock+100*rim
        g=15+220*rock+84*rim
        b=37+180*rock+125*rim
      } else {
        const u=Math.atan2(x,z+.02),v=.9713*y-.238*z
        const wind=.063*noise(u*3,v*9)+.023*noise(u*9,v*32)+.008*noise(u*25,v*90)
        const lat=v+wind
        const band=noise(u*.9,lat*12)*.7+noise(u*3,lat*36)*.45+noise(u*7,lat*92)*.28+noise(u*17,lat*255)*.15
        const mist=Math.min(1,Math.max(0,.42+.83*band+.15*Math.sin(v*14)+fine*.06))
        const shadow=v>0&&Math.hypot(x-.4*v,z+v*.5)>1.15?.56:1
        const sun=light**.71*shadow
        const back=violet*(.11+.9*(1-z)**2)
        const limb=rim*(.18+edge*.88)
        r=6+sun*(22+174*mist**3)+145*back+215*limb
        g=10+sun*(82+232*mist)+55*back+248*limb
        b=27+sun*(198+142*mist)+239*back+269*limb
      }
      a=1
    } else {
      // Soft blue haze on the sunward limb, violet rim on the night side.
      const haze=d-1
      const intensity=(.22+.8*edge/d)*(Math.exp(-haze*17)*.65+Math.exp(-haze*5)*.35)
      r=moon?255:164-70*edge/d
      g=moon?177:96+149*edge/d
      b=moon?166:255
      a=intensity
    }
    // Only the near half of the rings crosses in front of the planet.
    if (!moon&&(d>=1||y>0)&&ring>1.18&&ring<2.04) {
      const dust=noise(ring*220,0)
      const gap=ring<1.28?.14:ring<1.55?.41:ring<1.59?.02:ring<1.81?.84:ring<1.86?.04:ring<1.96?.57:.1
      const opacity=Math.min(.95,gap*(.95+dust*.95)+random()*.07)
      const light=Math.max(.34,.84-.18*x)
      const alpha=a*(1-opacity)+opacity
      const mix=opacity/alpha
      r+=(light*(183+30*x+100*dust)-r)*mix
      g+=(light*(199-23*x+85*dust)-g)*mix
      b+=(light*283-b)*mix
      a=alpha
    }
    const pos=(j*width+i)*4
    data[pos]=r; data[pos+1]=g; data[pos+2]=b; data[pos+3]=255*a
  }
  ctx.putImageData(pixels,0,0)
}

function Illustration({kind}) {
  const ref=useRef(null)
  useEffect(()=>{
    const target=ref.current
    if (!surfaces.has(kind)) {
      const source=document.createElement('canvas')
      source.width=target.width
      source.height=target.height
      paint(source,kind)
      surfaces.set(kind,source)
    }
    target.getContext('2d')?.drawImage(surfaces.get(kind),0,0)
  },[kind])
  const stars=kind==='stars'
  return <canvas aria-hidden="true" className={'beacon-'+kind} ref={ref}
     width={stars?1300:900} height={660}/>
}

function Mark() {
  return <svg viewBox="0 0 34 34" width="28" height="28" fill="none" aria-hidden="true">
    <circle cx="17" cy="17" r="10.5" stroke="currentColor"/>
    <path stroke="currentColor" strokeLinecap="round" d="M6.7 16.5C-6 29 9 26.4 20 20S38 5.5 24 10"/>
    <path fill="currentColor" d="M26 0l1.4 3.8L31 5l-3.6 1.2L26 10l-1.4-3.8L21 5l3.6-1.2z"/>
  </svg>
}

const stylesheet=v2=>`/* Beacon · app.css */
body {
  margin: 0;
  background: #040a1c;
  color: #fff;
  font-family: system-ui, sans-serif;
}

a { color: ${v2?'#ffc481':'#90f6ff'}; }`

function IISWelcome({imageOnly,navigate}) {
  return <div className="beacon-iis">
    <div aria-hidden="true"><i/><i/><i/><i/></div>
    <strong>Windows Server</strong>
    <span>Internet Information Services</span>
    {!imageOnly&&<button onClick={()=>navigate('/iisstart.png')}>View welcome image ↗</button>}
  </div>
}

// A MIME edit can change what the browser does even when IIS still returns 200.
function ContentPreview({type,file,source}) {
  if(type.startsWith('text/'))return <pre className="beacon-css">{source}</pre>
  return <div className="beacon-asset">
    <strong>{file}</strong><span>{type}</span>
    <p>This browser can’t display the file with its current media type. Check the MIME Types feature for this extension.</p>
  </div>
}

export function Site({result,navigate}) {
  const {site,file,path,root,rewrite,message}=result
  const moon=file==='home.html'
  const guide=file==='detail.aspx'
  const model=file==='planet.glb'
  const v2=root?.toLowerCase().endsWith('beacon-v2')
  const type=result.headers.find(h=>h.startsWith('Content-Type: '))?.slice(14).split(';')[0].trim().toLowerCase()||''
  const id=new URLSearchParams((rewrite||path).split('?')[1]).get('id')
  const number=id&&/^\d+$/.test(id)?id.slice(0,6):''
  const links=v2?[['Overview','/index.html'],['Stylesheet','/app.css']]:
    [['Overview','/index.html'],['Moon','/home.html'],['Guide','/detail.aspx?id=42']]
  const [heading,accent,copy,cta,url]=v2?
    ['Launch','complete.','Release 2 is live. Explore the new colors of our orbital observatory.','View stylesheet','/app.css']:
    moon?['Meet','Selene.','Once every six days, this icy moon disappears behind the rings of its giant neighbor.','Read field guide','/detail.aspx?id=42']:
    guide?['Field guide',number||'Atlas','The giant’s luminous rings hold millions of ice fragments. Inspect their tilted orbit in 3D.','Open 3D model','/planet.glb']:
    ['Explore','new worlds.','Journey beyond the rings to discover a distant moon and its secrets.','Visit the moon','/home.html']
  const expected=({'app.css':'text/css','iisstart.png':'image/png','planet.glb':'model/gltf-binary'})[file]||'text/html'
  const source=file==='app.css'?stylesheet(v2):file==='iisstart.htm'?'<h1>Windows Server</h1>':
    expected==='text/html'?`<!doctype html>
<link rel="stylesheet" href="/app.css">
<h1>${heading} ${accent}</h1>
<p>${copy}</p>
<a href="${url}">${cta}</a>`:'Binary data · '+file
  return <div className="beacon-site" role="region" aria-label={message}>
    {type!==expected?<ContentPreview {...{type,file,source}}/>:
    file==='iisstart.htm'||file==='iisstart.png'?
      <IISWelcome imageOnly={file==='iisstart.png'} navigate={navigate}/>:
    file==='app.css'?<pre className="beacon-css">{source}</pre>:
    model?<div className="beacon-asset">
      <Illustration kind="stars"/><Illustration kind="planet"/>
      <strong>planet.glb</strong><span>3D asset preview · {type}</span>
      <button onClick={()=>navigate('/index.html')}>Return to overview</button>
    </div>:
    <div className={'beacon-space'+(moon?' is-moon':v2?' is-v2':'')}>
      <Illustration kind="stars"/>
      <Illustration kind={moon?'moon':'planet'}/>
      <div className="beacon-menu">
        <button className="beacon-logo" onClick={()=>navigate('/index.html')}><Mark/><span>{site}</span></button>
        {links.map(([text,url])=><button key={url} onClick={()=>navigate(url)}
          aria-current={url.split('?')[0]==='/'+file?'page':undefined}>{text}</button>)}
      </div>
      <div className="beacon-body">
        <h3>{heading}<br/><span>{accent}</span></h3>
        <p>{copy}</p>
        <button className="beacon-cta" onClick={()=>navigate(url)}>{cta}
          <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>
        </button>
      </div>
    </div>}
  </div>
}
