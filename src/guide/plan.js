import {desktopSteps} from './desktopSteps.js'
import {shellSteps} from './shell.js'
import {inspections} from './checks.js'
import {cases} from './cases.js'
import {modules,items} from '../model.js'
import {tasks} from '../manager/tasks.js'
import labs from '../course/labs.js'

export const stages=[
  ['Windows desktop','Your first Windows server','Connect to a private practice machine, find your website files and install IIS with Server Manager. No Windows computer or login required.','#56ceff'],
  ['PowerShell','From Bash to PowerShell','Use familiar VPS tasks to learn paths, services, permissions and request logs in an interactive Windows PowerShell 5.1 terminal.','#ba9bff'],
  ['First website','Launch a site on IIS','Follow the request, create a site and bind a host name. See how a worker handles your traffic.','#bafb46'],
  ['Secure hosting','Control access and delivery','Trace configuration and handlers, identify who can read each resource and connect a certificate to a site.','#ffb464'],
  ['Production','Run a resilient service','Route upstream traffic, read failure traces, handle load and rehearse a deployment with a rollback.','#61ebcd'],
  ['Final challenge','Migrate Beacon to IIS','Work through a migration from Ubuntu. Diagnose incidents, verify changes and decide when a release should roll back.','#fd91bd']
].map(([label,title,description,color],id)=>({label,title,description,color,id}))

const entry=(route,title,stage,kind,id)=>({route,title,stage,kind,id})
export const guideItems=[
  ...[desktopSteps,shellSteps].flatMap((list,s)=>list.map((item,i)=>
    entry('guide/'+s+'/'+(i+1),item.title,s,s?'Terminal':'Desktop',i+1))),
  ...modules.flatMap(m=>{
    const stage=Math.floor((m.id-1)/4)+2
    const item=(kind,title,label)=>entry(kind+'/'+m.id,title,stage,label,m.id)
    return [
      ...m.lessons.map(l=>entry(l.path,l.title,stage,'Lesson',m.id)),
      item('manager',tasks[m.id-1].title,'Manager'),
      item('browser',inspections[m.id-1].title,'Browser'),
      item('lab',labs[m.id-1].title,'Lab'),
      item('dive',m.extra.title,'Deep dive'),
      item('quiz',m.title+' quiz','Quiz')
    ]
  }),
  ...cases.map(c=>entry('capstone/'+c.id,c.title,5,'Case',c.id))
]
const byRoute=new Map(guideItems.map(i=>[i.route,i]))
export const guideRoutes=new Set(byRoute.keys())
const modulePaths=modules.map(m=>guideItems.filter(i=>i.stage>=2&&i.stage<=4&&i.id===m.id).map(i=>i.route))
export const moduleRoutes=(data,m)=>data.guided?modulePaths[m.id-1]:items(m)
export const routeDone=(data,route)=>isComplete(data,byRoute.get(route))
export const mapRoutes=new Set(stages.map(s=>'guide/'+s.id))
export const guideKeys=guideItems.filter(i=>/^(guide|browser|dive)\//.test(i.route)).map(i=>i.route)
export const isComplete=(data,item)=>{
  if(item.kind==='Manager')return data.managerDone.includes(item.id)
  if(item.kind==='Case')return data.casesDone.includes(item.id)
  return data.done.includes(item.route)||data.guideDone.includes(item.route)
}
export function plan(data){
  const finished=guideItems.filter(item=>isComplete(data,item)).length
  const target=guideItems.find(item=>!isComplete(data,item))
  const percent=Math.round(100*finished/guideItems.length)
  return {finished,total:guideItems.length,target,percent}
}
export function nextGuide(data,route){
  const from=guideItems.findIndex(i=>i.route===route)
  const other=guideItems.slice(from+1).concat(guideItems.slice(0,from))
  return other.find(item=>!isComplete(data,item))||{route:'guide',title:'View your path',kind:'Roadmap'}
}
export function guideFields(d){
  const ids=cases.map(c=>c.id)
  return {
    guided:d.guided===true,
    guideDone:guideKeys.filter(key=>Array.isArray(d.guideDone)&&d.guideDone.includes(key)),
    casesDone:ids.filter(id=>Array.isArray(d.casesDone)&&d.casesDone.includes(id))
  }
}
