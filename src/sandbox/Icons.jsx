import {useId} from 'react'
import {Globe,Settings,FileText,Recycle,PanelTop,HardDrive,ServerCog} from 'lucide-react'

export function RecycleBinIcon({count,size=46}){
  const id=useId()
  return <svg className="desk-art" aria-hidden="true" viewBox="0 0 48 48" width={size} height={size} fill="none">
    <defs>
      <linearGradient id={id+'glass'}>
        <stop stopColor="#a5bdd6"/><stop offset=".14" stopColor="#f2fbff"/>
        <stop offset=".54" stopColor="#d5eaf9"/><stop offset=".86" stopColor="#adc5df"/>
        <stop offset="1" stopColor="#7896b7"/>
      </linearGradient>
      <linearGradient id={id+'inside'} x2="0" y2="1">
        <stop stopColor="#587897"/><stop offset="1" stopColor="#a8c8dc"/>
      </linearGradient>
    </defs>
    <ellipse cx="24" cy="12" rx="18" ry="5" fill={'url(#'+id+'inside)'} stroke="#f6fcff" strokeWidth="1.4"/>
    {count>0&&<g className="desk-bin-papers">
      <path d="M15 17 17 1l12 1 4 5-1 12Z" fill="#d5e6fc" stroke="#91acca" strokeWidth=".6"/>
      <path d="m29 2-.5 5 4.5.2Z" fill="white"/>
      <path d="M20 5.5 26 6m-6 2 8 .7" stroke="#8ba7c6" strokeLinecap="round"/>
      <path d="m23 18 7-15 12 5-5 12Z" fill="#fff1c4" stroke="#d5ae65" strokeWidth=".6"/>
      <path d="m31 7 7 3m-8-.5 5 2" stroke="#c9954c" strokeLinecap="round"/>
      <path d="M12 19 6 7l10-4 6 3 5 13Z" fill="#fff" stroke="#99b3ce" strokeWidth=".6"/>
      <path d="m16 3 1.5 5 4.5-2Z" fill="#b7d1ee"/>
      <path d="m11 9 4-1.6m-3 4.3 7-2.7m-6 5 7-2.5" stroke="#83a5c4" strokeLinecap="round"/>
      <path d="m18 18 5-8 6-2 6 6-2 5Z" fill="#f9fdff" stroke="#adc1dd" strokeWidth=".5"/>
      <path d="m23 10 6 3v5l-7-1Z" fill="#c6dbef"/>
    </g>}
    <path fill={'url(#'+id+'glass)'} d="M6 12a18 5 0 0 0 36 0l-4 28c-1 6-27 6-28 0Z"/>
    <path d="M6 12a18 5 0 0 0 36 0" stroke="white" strokeWidth="1.6" strokeLinecap="round"/>
    <path d="M11 40q13 6 26 0" stroke="#edfaff" strokeOpacity=".75"/>
    <Recycle x="13" y="18" size={22} color="#007fc3" strokeWidth={2.1}/>
  </svg>
}

export function RecycleBinShortcut({count,size,...props}){
  const state=count ? count+(count===1?' item':' items') : 'Empty'
  return <button type="button" aria-label="Recycle Bin" title={'Recycle Bin · '+state} {...props}>
    <RecycleBinIcon count={count} size={size}/><span>Recycle Bin</span>
  </button>
}

export function AppIcon({id,size=46}){
  const key=useId()
  const grad=n=>'url(#'+key+n+')'
  const blue=grad(0), sky=grad(1), aqua=grad(2), gold=grad(3), silver=grad(4)
  return <svg aria-hidden="true" viewBox="0 0 48 48" width={size} height={size} fill="none" className="desk-art">
    <defs>
      {[
        ['#41cdff','#0670db','#0047b2'],['#96efff','#2aa8f9','#1460eb'],['#65f6c6','#16c8ac','#007d91'],
        ['#ffe798','#ffc93f','#ed8b0a'],['#ffffff','#c9e0f3','#8397b2']
      ].map(([a,b,c],i)=><linearGradient key={i} id={key+i} x1="5%" y1="0%" x2="85%" y2="100%">
        <stop stopColor={a}/><stop offset=".57" stopColor={b}/><stop offset="1" stopColor={c}/>
      </linearGradient>)}
    </defs>
    {id==='start'?<path fill={blue} d="M5 5h18v18H5zm20 0h18v18H25zM5 25h18v18H5zm20 0h18v18H25z"/>:
    id==='pc'?<>
      <path fill={silver} d="M20 31h8l2 9 7 1v2H11v-2l7-1z"/>
      <rect x="2" y="6" width="44" height="29" rx="3" fill="#c9dbeb"/>
      <rect x="3" y="7" width="42" height="27" rx="2" fill="#192332"/>
      <rect x="5" y="9" width="38" height="23" rx=".8" fill={blue}/>
      <path d="M5 30Q17 32 26 17Q34 9 43 10V32H5" fill={sky} opacity=".75"/>
      <path d="M5 32Q24 32 29 20T43 17V32" fill={blue}/>
    </>:id==='explorer'||id==='folder'?<>
      <path fill="#f9a51b" d="M2 12q0-4 4-4h11l6 5h19q4 0 4 4v19q0 4-4 4H6q-4 0-4-4Z"/>
      <rect x="5" y="16" width="38" height="17" fill="#fff" rx="2"/>
      <path fill={gold} d="M2 18h21l4-3h16q3 0 3 3v19q0 4-4 4H6q-4 0-4-4Z"/>
      {id==='explorer'&&<path fill={blue} d="M13 28q11 9 22 0v5q0 5-11 5t-11-5Z"/>}
    </>:id==='edge'?<>
      <path fill={blue} d="M45 25C39 0 16 4 4 18c-6 21 17 37 34 22 3-2 6-7 6-9-13 6-28 0-23-9 4-7 12 0 9 5Z"/>
      <path fill="#044699" d="M14 37Q6 23 22 16q-7 20 22 15c-3 8-18 14-30 6Z"/>
      <path fill={aqua} d="M2 24C2 10 14 2 25 2c12 0 22 10 21 22-1 9-16 9-19 4 5-2 4-9-3-10-10-2-20 12-13 24Q2 36 2 24"/>
      <path fill={sky} d="M2 24C8 11 27 12 30 22 19 10 2 32 13 43Q2 37 2 24"/>
    </>:id==='powershell'?<>
      <path fill={blue} stroke="#97e2ff" d="M9 7h36q2 0 1 3l-6 29q0 2-3 2H3q-2 0-1-4l5-28q0-2 2-2Z"/>
      <path d="m17 15 9 9-13 9m13-1h8" stroke="white" strokeWidth="4" strokeLinecap="round"/>
    </>:id==='editor'?<>
      <rect x="7" y="5" width="34" height="40" rx="4" fill={blue}/>
      <rect x="9" y="8" width="30" height="34" rx="2" fill="#edfaff"/>
      <path stroke="#375878" strokeWidth="2.5" strokeLinecap="round" d="M14 4v6m7-6v6m7-6v6m7-6v6"/>
      <path stroke="#7db3d8" strokeWidth="2" d="M13 17h21m-21 6h21m-21 6h21m-21 6h14"/>
    </>:id==='iis'||id==='server'?<>
      <rect x="5" y="4" width="27" height="39" rx="3" fill={id==='iis'?silver:blue}/>
      {[9,18,27].map(y=><g key={y}><rect x="8" y={y} width="21" height="7" rx="1" fill="#243c64"/><circle cx="12" cy={y+3.5} r="1.6" fill="#6ff795"/></g>)}
      <circle cx="32" cy="30" r="15" fill={id==='iis'?blue:silver}/>
      {id==='iis'?<Globe x="17" y="15" color="white" size={30}/>:<ServerCog x="21" y="19" color="#193c61" size={22}/>}
    </>:id==='services'?<Settings x="2" y="2" size={44} fill={silver} color="#506e91"/>:
    id==='run'?<PanelTop x="3" y="3" size={42} fill={sky} color="white"/>:
    id==='file'?<FileText x="4" y="4" size={40} color="#2876c3" fill="white"/>:
    <HardDrive size={44} color="white" fill={blue}/>}
  </svg>
}
