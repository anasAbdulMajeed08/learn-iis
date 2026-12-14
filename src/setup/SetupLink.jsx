import {ArrowUpRight,MonitorCog} from 'lucide-react'
import {useCourse,Meter} from '../ui'
import {setupCount} from './model'
import './setup.css'

export function SetupLink(){
  const {data}=useCourse()
  const count=data.setup?.done.length||0
  return <div className="setup-link">
    <div className="setup-emblem"><MonitorCog size={24}/></div>
    <div><b>Setup simulator</b><p>{count?count+' / '+setupCount+' screens complete':'Start with a blank Windows server and test your first IIS site in Edge.'}</p>
      {!!count&&<Meter value={count} max={setupCount}/>}
    </div>
    <a className="btn ghost" href="#/setup">{count===setupCount?'Review setup':count?'Resume setup':'Launch simulator'}<ArrowUpRight/></a>
  </div>
}
