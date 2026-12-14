import {ArrowUpRight,Check,ChevronLeft,ChevronRight,CheckCircle2,X,Target,Pin,PinOff} from 'lucide-react'
import {useState} from 'react'
import {address} from '../manager/engine.js'
import {findEntry,isFolder,sitesPath,basename} from './disk.js'

export function Practice({api,dismiss,canPin,pinned,togglePin}){
  const {entries,world,launch,badges}=api
  const [selected,select]=useState(null)
  const roots=entries.filter(f=>isFolder(f)&&f.path.toLowerCase().startsWith('c:\\sites\\'))
  const folder=roots.find(f=>findEntry(entries,f.path+'\\index.html')?.text?.trim())||roots[0]
  const root=folder?.path||sitesPath+'\\Demo'
  const file=root+'\\index.html'
  const site=world.sites.find(s=>s.name!=='Default Web Site'&&s.root.toLowerCase()===root.toLowerCase())||world.sites.find(s=>s.name!=='Default Web Site')
  const binding=site?.bindings[0]
  const url=binding?address(binding):'http://localhost:8081'
  const milestones=[
    [!!folder,'Create a site folder','Open C:\\Sites in File Explorer. Choose New folder and name it Demo. This is where your public files will live.','Open File Explorer','explorer',sitesPath],
    [!!findEntry(entries,file)?.text?.trim(),'Write your first page','In '+root+', choose New file and create index.html. Add a heading in Notepad and save. You can also use HTML starter.','Open '+basename(root),'explorer',root],
    [!!site,'Publish with IIS','Choose Add Website… in IIS Manager. Use '+basename(root)+' for the site name, '+root+' as the physical path and port 8081. Leave Host name empty.','Open IIS Manager','iis'],
    [badges.includes('publish'),'Test your new site','Visit '+url+' in Edge. Look for 200 OK, then use Inspect to follow the request from the browser to the file.','Open in Edge','edge',url],
    [badges.includes('unavailable'),'Reproduce a 503','In Application Pools, select '+(site?.pool||'your site’s pool')+' and click Stop. Refresh the site in Edge. The site can be started while its pool is unavailable.','Open IIS Manager','iis',site?.name],
    [badges.includes('repair'),'Restore service','Start the stopped application pool in IIS Manager. Return to Edge and reload the exact address that returned 503. Look for 200 OK.','Open IIS Manager','iis',site?.name],
    [badges.includes('https'),'Serve a page over HTTPS','Open Bindings… → Add… on your site. Choose https on port 443. Enter demo.test for Host name and issue a lab certificate for it. Browse https://demo.test.','Open IIS Manager','iis',site?.name]
  ]
  const current=milestones.findIndex(m=>!m[0])
  const index=selected??(current<0?milestones.length:current)
  const task=milestones[index]
  const count=milestones.filter(m=>m[0]).length
  return <div className={'desk-practice'+(pinned?' pinned':'')} role="region" aria-label="Practice tasks">
    <div className="desk-practice-head"><Target size={16}/>Practice tasks <span>{count} / {milestones.length}</span>
      {canPin&&<button title={pinned?'Unpin tasks':'Keep tasks beside apps'} aria-label={pinned?'Unpin tasks':'Pin practice tasks'} onClick={togglePin}>{pinned?<PinOff size={15}/>:<Pin size={15}/>}</button>}
      <button aria-label="Hide practice tasks" onClick={dismiss}><X size={18}/></button></div>
    <div className="desk-meter">{milestones.map(([done,title],i)=><button key={title} title={title} aria-label={title}
      aria-current={index===i?'step':undefined} onClick={()=>select(i===current?null:i)} className={done?'passed':''}/>)}</div>
    <h2>{task?.[0]&&<CheckCircle2 size={18}/>}{task?.[1]||'Practice complete'}</h2>
    <p>{task?.[2]||'Your site has served a page over HTTPS and recovered from an outage. Explore freely or revisit any task above.'}</p>
    <div className="desk-practice-end">
      {task?<button className="desk-action" onClick={()=>{select(null);launch(...task.slice(4))}}>{task[3]}<ArrowUpRight size={16}/></button>:
        <button className="desk-action" onClick={dismiss}>Finish<Check size={16}/></button>}
      <button aria-label="Previous task" disabled={!index} onClick={()=>select(index-1)}><ChevronLeft size={18}/></button>
      <button aria-label="Next task" disabled={index>=milestones.length-1} onClick={()=>select(index+1)}><ChevronRight size={18}/></button>
    </div>
  </div>
}
