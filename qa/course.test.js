import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {modules,items,empty,path,resume,stats} from '../src/model.js'
import exams from '../src/course/exams.js'
import labs,{capacity} from '../src/course/labs.js'
import fieldwork from '../src/course/fieldwork.js'
import dictionary from '../src/course/glossary.js'
import {solutions} from './solutions.js'

test('All lessons, practice guides, glossary entries and questions are complete',()=>{
  for(const set of [modules,exams,labs,fieldwork]) assert.equal(set.length,12)
  const prompts=new Set()
  function question(q){
    assert.equal(q.choices.length,4)
    assert.equal(new Set(q.choices).size,4)
    assert.ok(q.why && q.choices[q.answer])
    assert.ok(!prompts.has(q.prompt))
    prompts.add(q.prompt)
  }
  function source(ref){
    assert.ok(ref[0] && new URL(ref[1]).hostname==='learn.microsoft.com')
  }
  modules.forEach((m,i)=>{
    assert.equal(m.lessons.length,4)
    assert.equal(exams[i].length,5)
    exams[i].forEach(question)
    assert.ok(fieldwork[i].steps.length>=3 && fieldwork[i].steps.every(s=>s.task && s.observe))
    source(fieldwork[i].reference)
    const x=m.extra
    source(x.reference)
    assert.ok(m.lessons[x.lesson-1] && x.title && x.lead && x.challenge && x.explanation)
    assert.ok(x.sections.length===2 && x.sections.every(s=>s.title && s.body))
    assert.ok(m.lessons[labs[i].lesson-1])
    for(const l of m.lessons){
      assert.ok(l.title && l.minutes && l.lead && l.example.code && l.example.label && l.example.explain && l.pitfall)
      assert.ok(l.sections.length>=3 && l.sections.every(s=>s.title && s.body))
      assert.equal(l.questions.length,2)
      l.questions.forEach(question)
      source(l.reference)
    }
  })
  assert.equal(prompts.size,156)
  assert.equal(new Set(dictionary.map(([term])=>term)).size,69)
  dictionary.forEach(([term,d,m,l])=>assert.ok(term && d && modules[m-1].lessons[l-1]))
})
for(const [i,lab] of labs.entries())test('Check sim '+lab.title,()=>{
  const defaults=lab.fields.map(f=>f.start)
  assert.ok(lab.test(defaults).some(([ok])=>!ok))
  const target=solutions[i]
  for(const [n,f] of lab.fields.entries()){
    if(f.choices) assert.ok(f.choices.includes(target[n]))
    if(f.type==='order') assert.deepEqual(new Set(target[n]),new Set(f.start))
    if(f.type==='range') assert.ok(target[n]>=f.min && target[n]<=f.max)
  }
  assert.ok(lab.preview(target).length>10)
  assert.ok(lab.test(target).every(([ok,r])=>ok && r))
})
test('Web farm capacity accounts for failed nodes and overflow',()=>{
  assert.equal(capacity([2,100,100]).refused,2000)
  assert.equal(capacity([3,100,100]).fail,0)
})
test('Progress resumes, wraps, and reaches 100% only after all activities',()=>{
  assert.equal(path.length,72)
  const d={...empty,done:[]}
  for(const p of path){
    assert.equal(resume(d),p)
    assert.ok(stats(d).percent<100)
    d.last=p
    d.done.push(p)
  }
  assert.deepEqual(stats(d),{xp:2160,lessons:48,quizzes:12,labs:12,percent:100})
  assert.equal(resume(d),'progress')
  d.done.shift()
  assert.equal(resume(d),items(modules[0])[0])
})
