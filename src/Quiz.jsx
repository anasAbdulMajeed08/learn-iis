import {useState,useRef} from 'react'
import {ArrowLeft,ArrowRight, Brain,Check,CheckCircle2,ChevronRight,CircleX,RotateCcw,Shuffle,Trophy} from 'lucide-react'
import {NextGuide} from './guide/Practice'
import exams from './course/exams'
import {Art,useCourse,PageHead,Meter} from './ui'
import {ActivityMeter,Filters,SectionProgress} from './Home'
import {modules,pad,nextItem,activityLabel,items,bank} from './model'

export function Quizzes(){
  const {data}=useCourse()
  const [level,setLevel]=useState('All levels')
  const visible=modules.filter(m=>level==='All levels'||level===m.level)
  return <div className="page">
    <PageHead kicker="Knowledge checks" title="Quizzes" description="Take on five scenarios per module. Score at least 80% to pass, or mix topics for a 12-question practice round.">
      <a href="#/review" className="btn primary"><Shuffle/>Mixed practice</a>
    </PageHead>
    {data.missed.length>0&&<div className="panel review-panel">
      <div><h3>Review mistakes</h3><p>{data.missed.length} {data.missed.length===1?'question':'questions'} to revisit. A correct answer clears the question from your list.</p></div>
      <a href="#/mistakes" className="btn ghost">Practice missed questions<ArrowRight/></a>
    </div>}
    <SectionProgress title="Module quizzes" keys={visible.map(m=>'quiz/'+m.id)} verb="passed"><Filters level={level} setLevel={setLevel}/></SectionProgress>
    <div className="rows panel">
      {visible.map(m=>{
        const key='quiz/'+m.id
        const attempts=data.attempts[key]||0
        return <a href={'#/'+key} className="row" key={key}><Art id={m.id}/><div className="row-main"><small>Module {pad(m.id)} · {m.level}</small><b>{m.title}</b></div>
          <div className="quiz-record">
            {data.scores[key]!=null?<><span className={data.done.includes(key)?'lime':''}>Best {data.scores[key]}%</span><small>{attempts} {attempts===1?'attempt':'attempts'}</small></>:<small>5 questions</small>}
          </div>
          {data.done.includes(key)?<CheckCircle2 className="lime"/>:<ChevronRight/>}
        </a>
      })}
    </div>
  </div>
}
function shuffle(arr){
  const copy=[...arr]
  for(let k=arr.length-1;k>0;k--){
    const j=Math.floor(Math.random()*(k+1))
    ;[copy[k],copy[j]]=[copy[j],copy[k]]
  }
  return copy
}
export function QuizPage({m}){
  const {data,route}=useCourse()
  const missed=route==='mistakes'
  const [questions]=useState(()=>{
    if(m)return exams[m.id-1]
    const set=missed?bank.filter(q=>data.missed.includes(q.prompt)):exams.map((set,i)=>({...shuffle(set)[0],module:i+1}))
    return shuffle(set).map(q=>{
      const choices=shuffle(q.choices)
      return {...q,choices,answer:choices.indexOf(q.choices[q.answer])}
    })
  })
  return <div className="page quiz-page">
    <a className="back" href="#/quizzes"><ArrowLeft/>Quizzes</a>
    <h1>{m?m.title:missed?'Review mistakes':'Mixed practice'}</h1>
    {questions.length?<Questions m={m} questions={questions}/>:<p>Your review list is clear.</p>}
  </div>
}
export function Questions({m,questions,lesson}){
  const {data,complete,route,update}=useCourse()
  const box=useRef(null)
  const [answers,setAnswers]=useState([])
  const [index,setIndex]=useState(0)
  const q=questions[index]
  const picked=answers[index]
  const correct=answers.filter((v,i)=>questions[i].answer===v).length
  const results=questions.map((item,i)=>answers[i]==null?false:answers[i]===item.answer?true:'missed')
  const score=Math.round(100*correct/questions.length)
  const pass=score>=(lesson?100:80)
  const next=lesson?items(m)[lesson.id]:nextItem(data,route)
  function choose(i){
    setAnswers([...answers,i])
    const missed = data.missed.filter(text=>text!==q.prompt)
    if(i!==q.answer) missed.push(q.prompt)
    update({missed})
  }
  function move(to){
    if(to===questions.length && m){
      const extra={scores:{...data.scores,[route]:Math.max(data.scores[route]||0,score)},attempts:{...data.attempts,[route]:(data.attempts[route]||0)+1}}
      if(pass)complete(route,extra)
      else update(extra)
    }
    if(to===0)setAnswers([])
    setIndex(to)
    box.current.scrollIntoView({block:'start'})
    box.current.focus({preventScroll:true})
  }
  return <div className="panel questions" ref={box} tabIndex={-1}>
    {q?<><div className="spaced">
      <div className="eyebrow"><Brain size={19}/>Question {pad(index+1)} / {pad(questions.length)}</div>
      <small>{lesson?'2 / 2 to pass':m?'80% to pass':'Practice'}</small>
    </div>
    <div className="question-track">
      {questions.length<=20?<ActivityMeter steps={results} label="Questions answered" current={index}/>:<Meter value={answers.length} max={questions.length}/>}
      <small aria-live="polite">{answers.length?correct+' correct · '+(answers.length-correct)+' missed':questions.length+' to answer'}</small>
    </div>
    <h3>{q.prompt}</h3>
    <div className="options">
      {q.choices.map((option,i)=>{
        const right=picked!=null && i===q.answer
        return <button key={i} onClick={()=>choose(i)} disabled={picked!=null} className={'option '+(right?'right':i===picked?'wrong':'')}>
          <span>{'ABCD'[i]}</span><b>{option}</b>{right?<CheckCircle2/>:i===picked?<CircleX/>:null}
        </button>
      })}
    </div>
    {picked!=null?<div aria-live="polite"><div className={'feedback '+(picked===q.answer?'':'incorrect')}>
      <strong>{picked===q.answer?'Correct':'Not quite'}</strong><p>{q.why}</p>
    </div>
    <button className="btn primary" onClick={()=>move(index+1)}>{index===questions.length-1?'See results':'Next question'}<ArrowRight/></button></div>:<p className="instruction">Select an answer for instant feedback.</p>}
    </>:<div className="results">
      {pass?<Trophy/>:<Brain/>}
      <h2>{correct} / {questions.length} correct</h2>
      <p>{!m?'Practice complete.':pass?(lesson?'Lesson complete.':'Quiz passed.'):'Review the explanations and try again.'} {score}% accuracy</p>
      {questions.length<=20&&<ActivityMeter steps={results} label="Questions answered"/>}
      {m&&<div className="result-meta"><small>Attempt {data.attempts[route]}</small><small>Best score {data.scores[route]}%</small><a href="#/progress">View progress<ArrowRight size={14}/></a></div>}
      {questions.map((item,i)=>answers[i]!==item.answer?<details key={i}>
        <summary>{item.prompt}</summary>
        <strong>{item.choices[item.answer]}</strong><p>{item.why}</p>
        {!lesson&&<a className="reference" href={'#/lesson/'+(m?.id||item.module)+'/'+(item.lesson||1)}>Review {item.lesson?'lesson':'module'} <ArrowRight size={16}/></a>}
      </details>:null)}
      <div className="actions">
        {pass&&m&&(data.guided?<NextGuide/>:<a className="btn primary" href={'#/'+next}>{next==='progress'?'See progress':'Next · '+activityLabel(next)}<ArrowRight/></a>)}
        {!m&&<a className="btn primary" href="#/quizzes">All quizzes<Check/></a>}
        <button className={'btn '+(pass||!m?'ghost':'primary')} onClick={()=>move(0)}><RotateCcw/>Try again</button>
      </div>
    </div>}
  </div>
}
