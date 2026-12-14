import {Fragment,useState} from 'react'
import {ReadingProgress} from './ReadingProgress'
import {ArrowLeft, ArrowRight, BookText, ChevronDown, CircleAlert, Clock3, FlaskConical, MonitorCog, Images, Globe2} from 'lucide-react'
import {Art,useCourse,ModuleSteps,SaveButton,Code,Reference,Meter} from './ui'
import {Trace} from './Trace'
import {Examples} from './Examples'
import {pad} from './model'
import {moduleRoutes,routeDone} from './guide/plan'
import glossary from './course/glossary'
import {LessonBridge,DiveCheck} from './guide/Practice'
import {Questions} from './Quiz'

const dictionary = new Map(glossary.map(([term])=>[term.toLowerCase(),term]))
const terms = [...dictionary.keys()].sort((a,b)=>b.length-a.length).map(t=>t.replaceAll('.','\\.'))
const termPattern = new RegExp('\\b('+terms.join('|')+')\\b','gi')
function LinkedText({text}){
  const {setDialog}=useCourse()
  const used = new Set()
  return text.split(termPattern).map((part,i)=>{
    const term=dictionary.get(part.toLowerCase())
    if(i%2===0||!term||used.size>2||used.has(term))return part
    used.add(term)
    return <button key={i} className="term" title={'Define '+term} onClick={()=>setDialog({term})}>{part}</button>
  })
}
function ReaderTitle({title}){
  return <h1>{title.split(' ').map((word,i)=><Fragment key={i}>
    {i>0&&' '}<span style={{'--word':i}}>{word}</span>
  </Fragment>)}</h1>
}

export function Lesson({m,lesson:l}){
  const {data,setDialog}=useCourse()
  const [expanded,toggle]=useState(false)
  const routes=moduleRoutes(data,m)
  const total=routes.filter(k=>routeDone(data,k)).length
  return <div className="lesson-layout page">
    <aside>
      <a className="back" href="#/"><ArrowLeft/>Learning path</a>
      <div className="panel syllabus">
        <button className="syllabus-heading" onClick={()=>toggle(!expanded)} aria-expanded={expanded}>
          <Art id={m.id}/><span><span className="eyebrow">Module {pad(m.id)}</span>{m.title}</span><ChevronDown/>
        </button>
        <div className={expanded?'contents expanded':'contents'}>
          <ModuleSteps m={m} current={l.path}/>
          <div className="module-meter"><small>{total} of {routes.length} activities complete</small><Meter value={total} max={routes.length}/></div>
        </div>
      </div>
      <div className="lesson-tools">
        {!data.guided&&<><a href={'#/manager/'+m.id} className="back"><MonitorCog/>Practice in IIS Manager</a>
        <a href={'#/browser/'+m.id} className="back"><Globe2/>Open browser lab</a></>}
        <button className="back" onClick={()=>setDialog({gallery:m.id})}><Images/>IIS screenshots</button>
      </div>
      <button onClick={()=>setDialog('glossary')} className="back dictionary"><BookText/>IIS glossary</button>
    </aside>
    <article className="lesson">
      <div className="study-title" tabIndex={-1}>
        <div className="spaced"><div className="eyebrow"><i/>Lesson {pad(l.id)} / 04</div>
          <div className="meta"><span><Clock3/>{l.minutes} min</span><SaveButton path={l.path}/></div></div>
        <ReaderTitle title={l.title}/>
        <p>{l.lead}</p>
      </div>
      <ReadingProgress sections={l.sections}/>
      <LessonBridge/>
      {l.sections.map((s,i)=><section key={s.title} tabIndex={-1}>
        <h2>{s.title}</h2>
        <p><LinkedText text={s.body}/></p>
        {l.path==='lesson/1/1'&&i===0&&<Trace/>}
        {i===(l.path==='lesson/1/1'?1:0)&&<Examples m={m} lesson={l}/> }
      </section>)}
      <section tabIndex={-1}><h2>Worked example</h2><Code {...l.example}/><p>{l.example.explain}</p></section>
      <LessonBridge predict/>
      <div className="tip"><CircleAlert/><div><strong>Common mistake</strong><p>{l.pitfall}</p></div></div>
      {l.id===m.extra.lesson&&<a className="deep-link panel" href={'#/dive/'+m.id}>
        <div><span className="eyebrow">Deep dive</span><h3>{m.extra.title}</h3></div><ArrowRight/>
      </a>}
      <div className="sources"><Reference source={l.reference}/><a href={'#/lab/'+m.id} className="reference"><FlaskConical size={16}/>Try the lab</a></div>
      <section tabIndex={-1}><h2>Knowledge check</h2>
        <Questions questions={l.questions} lesson={l} m={m}/>
      </section>
    </article>
  </div>
}

export function DeepDive({m}){
  const {data}=useCourse()
  const extra=m.extra
  const [reveal,set]=useState(false)
  const related=m.lessons[extra.lesson-1]
  return <article className="page lesson dive">
    <a className="back" href="#/"><ArrowLeft/>Learning path</a>
    <div className="study-title" tabIndex={-1}>
      <div className="eyebrow"><i/>Deep dive · Module {pad(m.id)}</div>
      <ReaderTitle title={extra.title}/><p>{extra.lead}</p>
    </div>
    <ReadingProgress sections={extra.sections} deep/>
    {extra.sections.map(s=><section key={s.title} tabIndex={-1}><h2>{s.title}</h2><p><LinkedText text={s.body}/></p></section>)}
    <section className="challenge panel" tabIndex={-1}>
      <div className="eyebrow">Test your understanding</div>
      <h3>{extra.challenge}</h3>
      {data.guided?<DiveCheck m={m}/>:<>
      <button className="btn ghost" onClick={()=>set(!reveal)} aria-expanded={reveal}>{reveal?'Hide explanation':'Reveal explanation'}<ChevronDown/></button>
      {reveal&&<p>{extra.explanation}</p>}</>}
    </section>
    <div className="sources"><Reference source={extra.reference}/></div>
    <a className="deep-link panel" href={'#/'+related.path}>
      <div><span className="eyebrow">Related lesson</span><h3>{related.title}</h3></div><ArrowRight/>
    </a>
  </article>
}
