import {useEffect,useState} from 'react'
import {ArrowRight,Check,ChevronRight,Disc3,FileText,HardDrive,KeyRound,Layers,Network,ShieldCheck,UserRound} from 'lucide-react'
import './boot.css'

function WindowsMark(){
  return <span aria-hidden="true" className="wboot-symbol"><i/><i/><i/><i/></span>
}

function Firmware({onSuccess,onMistake}){
  const options=[
    [Disc3,'DVD Drive','Windows Server 2022 · ISO',onSuccess],
    [HardDrive,'Hard Drive','Drive 0 · Empty · 100 GB',()=>onMistake('Drive 0 is blank. First boot from the DVD to install Windows on this disk.')],
    [Network,'Network Adapter','IPv4 · PXE',()=>onMistake('A network boot needs an installation service. This lab supplies a mounted DVD instead.')]
  ]
  return <div className="wboot-menu">
    <div className="wboot-hologram" aria-hidden="true">
      <div className="wboot-base">
        <span/><span/><span/><span/>
      </div>
      <WindowsMark/>
    </div>
    <div className="wboot-console">
      <div className="wboot-uefi"><i/> WEB01 &nbsp; / &nbsp; UEFI</div>
      <div className="wboot-heading">Boot menu</div>
      <div>Choose a device to start this virtual machine.</div>
      <div className="wboot-devices">{options.map(([Icon,name,description,act],i)=>
        <button key={name} data-setup-target={i===0||undefined} onClick={act}>
          <Icon size={24}/><span>{name}<small>{description}</small></span><ChevronRight size={18}/>
        </button>
      )}</div>
    </div>
  </div>
}

const settings=[
  ['Language to install','English (United States)','English (United Kingdom)'],
  ['Time and currency format','English (United States)','English (United Kingdom)','Arabic (Saudi Arabia)'],
  ['Keyboard or input method','US','United Kingdom','Arabic (101)']
]
function Locale({onMistake,onSuccess}){
  const [values,set]=useState([0,0,0])
  const mismatch=values.findIndex(v=>v!==0)
  return <>
    <div className="wboot-logo"><WindowsMark/>Windows Server</div>
    <div className="wboot-locale">
      {settings.map(([name,...options],i)=><label key={name}>{name}
        <select value={values[i]} data-setup-target={mismatch===i||undefined}
          onChange={e=>{
            const changed=Number(e.target.value)
            set(values.map((v,id)=>id===i?changed:v))
            onMistake(changed?'This is a valid setting. To follow the lab screens exactly, choose '+options[0]+' for '+name.toLowerCase()+'.':'')
          }}>
          {options.map((s,j)=><option key={s} value={j}>{s}</option>)}
        </select>
      </label>)}
    </div>
    <div>Enter your language and other preferences, then choose Next.</div>
    <Next ready={mismatch===-1} onSuccess={onSuccess} onWrong={()=>onMistake('Match the lab defaults first. Use English (United States) and a US keyboard.')}/>
  </>
}
function Next({ready,onSuccess,onWrong,children}){
  return <div className="wboot-nav">
    <button className="wboot-next" data-setup-target={ready||undefined} onClick={ready?onSuccess:onWrong}>{children||'Next'}</button>
  </div>
}
function InstallNow({onSuccess,onMistake}){
  return <>
    <div className="wboot-logo"><WindowsMark/>Windows Server</div>
    <button className="wboot-install" data-setup-target="true" onClick={onSuccess}><ArrowRight size={20}/>Install now</button>
    <button className="wboot-repair" onClick={()=>onMistake('Recovery tools help repair an installed system. WEB01 needs its first installation.')}>Repair your computer</button>
  </>
}
const variants=['Standard','Standard','Datacenter','Datacenter']
function Edition({onSuccess,onMistake}){
  const [row,set]=useState(0)
  const issue=i=>i%2===0?'This image installs Server Core. Choose an image with Desktop Experience to use the local graphical tools.':'Datacenter also offers a desktop. The lab uses Standard, which has the IIS features you need.'
  return <>
    <div className="wboot-title">Select the operating system you want to install</div>
    <div className="wboot-table">
      <div><span>Operating system</span><span>Architecture</span></div>
      {variants.map((name,i)=><button key={i} aria-pressed={row===i} data-setup-target={i===1&&row!==1||undefined}
        onClick={()=>{set(i);onMistake(i===1?'':issue(i))}}>
        <span>Windows Server 2022 {name} Evaluation {i%2===1?'(Desktop Experience)':''}</span>
        <span>x64</span>
      </button>)}
    </div>
    <div className="wboot-explainer">
      <b>Description</b>
      {row%2===1?'Desktop Experience includes a graphical desktop, File Explorer and local management tools.':'Server Core starts with a minimal interface for command-line or remote management.'}
    </div>
    <Next ready={row===1} onSuccess={onSuccess} onWrong={()=>onMistake(issue(row))}/>
  </>
}
function Terms({onSuccess,onMistake}){
  const [checked,tick]=useState(false)
  return <>
    <div className="wboot-title">Applicable notices and license terms</div>
    <div className="wboot-notice">
      <b><FileText size={20}/>Practice notice</b>
      <div>Windows Server 2022 Standard Evaluation</div>
      <div>The installer would display the software license terms for your copy of Windows Server here.</div>
      <div>This lab uses a simulated review. Checking the box records no agreement and activates no software.</div>
    </div>
    <label className="wboot-agree">
      <input type="checkbox" checked={checked} onChange={e=>{tick(e.target.checked);onMistake('')}} data-setup-target={!checked||undefined}/>
      I reviewed this practice notice
    </label>
    <Next ready={checked} onSuccess={onSuccess} onWrong={()=>onMistake('Review the practice notice and tick the simulated checkbox first.')}/>
  </>
}
function Type({onSuccess,onMistake}){
  return <>
    <div className="wboot-title">Which type of installation do you want?</div>
    <button className="wboot-type" onClick={()=>onMistake('There is no Windows system on this machine to upgrade. Choose Custom for the empty drive.')}>
      <Layers size={24}/><span>Upgrade<small>Keep supported files, settings and applications from a previous installation.</small></span>
    </button>
    <button className="wboot-type" onClick={onSuccess} data-setup-target="true">
      <HardDrive size={24}/><span>Custom<small>Install Microsoft Server Operating System only (advanced)</small></span>
    </button>
  </>
}
function Storage({onSuccess,onMistake}){
  const [selected,select]=useState(false)
  return <>
    <div className="wboot-title">Where do you want to install Windows?</div>
    <div className="wboot-table wboot-drive">
      <div><span>Name</span><span>Total size</span><span>Free space</span></div>
      <button aria-pressed={selected} data-setup-target={!selected||undefined} onClick={()=>{select(true);onMistake('')}}>
        <span><HardDrive size={18}/>Drive 0 Unallocated Space</span><span>100.0 GB</span><span>100.0 GB</span>
      </button>
    </div>
    <div className="wboot-explainer"><b>Virtual disk · WEB01</b>
      {selected?'Setup will create the required partitions in the selected space.':'The installer sees one empty virtual disk. Select it to continue.'}
    </div>
    <Next ready={selected} onSuccess={onSuccess} onWrong={()=>onMistake('Select the unallocated space on Drive 0 first.')}/>
  </>
}
const actions=['Copying Windows files','Getting files ready for installation','Installing features','Installing updates','Finishing up']
function Progress({onSuccess}){
  const [count,step]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('reduce')?actions.length:0)
  const done=count===actions.length
  useEffect(()=>{
    if(done)return
    const timer=setTimeout(()=>step(count+1),310)
    return ()=>clearTimeout(timer)
  },[count,done])
  return <>
    <div className="wboot-title">Installing Windows</div>
    <div className="wboot-progress" role="progressbar" aria-label="Simulated installation" aria-valuenow={count*20} aria-valuemin={0} aria-valuemax={100}><i style={{width:count*20+'%'}}/></div>
    <div className="wboot-tasks">{actions.map((name,i)=>
      <div key={name} className={count===i?'wboot-active':''}>{count>i?<Check size={17}/>:<i/>}{name}</div>
    )}</div>
    <div role="status">{done?'Windows needs to restart to continue.':'Simulated installation · '+count*20+'%'}</div>
    <div className="wboot-nav"><button className="wboot-next" data-setup-target="true" disabled={!done} onClick={onSuccess}>Restart now</button></div>
  </>
}
function Account({onSuccess,onMistake}){
  const [filled,fill]=useState(false)
  return <div className="wboot-account">
    <div className="wboot-heading">Customize settings</div>
    <div>Set a password for the built-in administrator account.</div>
    <div className="wboot-credentials">
      {['User name','Password','Reenter password'].map((name,i)=><div key={name}>{name}
        <span>{!i?'Administrator':filled?'••••••••••••':''}</span>
      </div>)}
    </div>
    <button className="wboot-practice" disabled={filled} data-setup-target={!filled||undefined} onClick={()=>{fill(true);onMistake('')}}>
      {filled?<Check size={17}/>:<KeyRound size={17}/>}{filled?'Practice key applied':'Use practice key'}
    </button>
    <div className="wboot-safe"><ShieldCheck size={15}/>Simulation only. No password is collected.</div>
    <Next ready={filled} onSuccess={onSuccess} onWrong={()=>onMistake('Choose Use practice key to simulate filling and confirming the local password.')}>Finish</Next>
  </div>
}
function Login({onSuccess}){
  const [unlocked,unlock]=useState(false)
  return <div className="wboot-login">
    <WindowsMark/>
    {unlocked?<div className="wboot-user">
      <UserRound size={78}/>
      <div className="wboot-heading">Administrator</div>
      <div className="wboot-signin"><span aria-hidden="true">••••••••••••</span><button aria-label="Sign in" data-setup-target="true" onClick={onSuccess}><ArrowRight size={22}/></button></div>
      <div>Practice key · Local sign-in</div>
    </div>:<div className="wboot-unlock">
      <div className="wboot-heading">Windows Server</div>
      <div>Press Ctrl + Alt + Delete to unlock.</div>
      <button className="wboot-practice" data-setup-target="true" onClick={()=>unlock(true)}>Send Ctrl + Alt + Delete</button>
    </div>}
  </div>
}

const screens=[Firmware,Locale,InstallNow,Edition,Terms,Type,Storage,Progress,Account,Login]
export function Boot({index,hint,onSuccess,onMistake}){
  const Page=screens[index]
  const controls={onSuccess:()=>onSuccess(),onMistake}
  const wizard=index>=1&&index<=7
  return <div className="wboot" role="group" aria-label="Windows Server 2022 setup simulation" data-hint={hint}>
    <div className={'wboot-surface wboot-scene-'+index}>
      {wizard?<div className="wboot-window">
        <div className="wboot-caption"><Disc3 size={16}/>Microsoft Server Operating System Setup</div>
        <div className={'wboot-body'+(index<=2?' wboot-blue':'')}>
          <Page {...controls}/>
        </div>
      </div>:<Page {...controls}/>}
    </div>
  </div>
}
