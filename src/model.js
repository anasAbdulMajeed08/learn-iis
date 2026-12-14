import basics from './course/foundation.js'
import pipeline from './course/pipeline.js'
import operations from './course/operations.js'
import basicsExtra from './course/extras1.js'
import pipelineExtra from './course/extras2.js'
import operationsExtra from './course/extras3.js'
import exams from './course/exams.js'

export const levels = ['Beginner', 'Intermediate', 'Advanced']
const readings = [...basicsExtra, ...pipelineExtra, ...operationsExtra]
export const modules = [...basics,...pipeline,...operations].map((m,i) => ({
  ...m, id:i+1, extra:readings[i], level:levels[Math.floor(i/4)], minutes:m.lessons.reduce((n,l)=>n+l.minutes,0),
  lessons:m.lessons.map((l,j)=>({...l,id:j+1, path:'lesson/'+(i+1)+'/'+(j+1)}))
}))
export const pad = n => String(n).padStart(2,'0')
export const empty = { done:[], scores:{}, saved:[], name:'', last:'', view:'grid', motion:true, attempts:{}, missed:[], managerDone:[],managerLast:null,practicalDone:[], guided:false,guideDone:[],casesDone:[] }
export const bank = modules.flatMap(m=>[
  ...exams[m.id-1].map(q=>({...q,module:m.id})),
  ...m.lessons.flatMap(l=>l.questions.map(q=>({...q,module:m.id,lesson:l.id})))
])
export const storageKey = 'stacklab-iis-v1'
export const items = m => [...m.lessons.map(l=>l.path),'lab/'+m.id,'quiz/'+m.id]
export const path = modules.flatMap(items)
export function stats(data) {
  const count = prefix => data.done.filter(key=>key.startsWith(prefix+'/')).length
  const lessons = count('lesson'), labs = count('lab'), quizzes = count('quiz')
  const xp = lessons*20 + labs*50 + quizzes*50
  const percent = Math.round(data.done.length / path.length * 100)
  return {lessons,labs,quizzes,xp,percent}
}
export const nextItem = (data,from) => {
  const i = path.indexOf(from)
  return [...path.slice(i+1),...path.slice(0,i+1)].find(p=>!data.done.includes(p)) || 'progress'
}
export const resume = data => data.last && path.includes(data.last) && !data.done.includes(data.last) ? data.last : nextItem(data,data.last)
export const activityLabel = key => {
  const [kind,id,l] = key.split('/')
  const m = modules[id-1]
  if(!m) return 'Course progress'
  if(kind==='lesson') return m.lessons[l-1]?.title
  if(kind==='dive') return m.extra.title
  return m.title + (kind==='lab'?' lab':kind==='quiz'?' quiz':'')
}
