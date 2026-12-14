import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,modules,path,stats} from '../src/model.js'
import {guideFields,guideItems,guideKeys,guideRoutes,isComplete,mapRoutes,nextGuide,plan,stages} from '../src/guide/plan.js'
import {shellSteps,promptFor,checkCommand} from '../src/guide/shell.js'
import {inspections,predictions} from '../src/guide/checks.js'
import {initialWorld} from '../src/manager/engine.js'
import {resolveRequest} from '../src/manager/resolve.js'

const numbers=n=>Array.from({length:n},(_,i)=>i+1)
const core={...empty,done:[...path],managerDone:numbers(12)}
const complete={...core,guideDone:[...guideKeys],casesDone:numbers(5)}

test('The 143 steps proceed from Windows through 12 full modules to the migration cases',()=>{
  const expected=[
    ...numbers(20).map(i=>'guide/0/'+i),
    ...numbers(10).map(i=>'guide/1/'+i),
    ...numbers(12).flatMap(id=>[
      ...numbers(4).map(n=>'lesson/'+id+'/'+n),
      ...['manager','browser','lab','dive','quiz'].map(type=>type+'/'+id)
    ]),
    ...numbers(5).map(i=>'capstone/'+i)
  ]
  assert.equal(guideItems.length,143)
  assert.equal(guideRoutes.size,143)
  assert.deepEqual(guideItems.map(i=>i.route),expected)
  assert.deepEqual(guideRoutes,new Set(expected))
  assert.deepEqual(mapRoutes,new Set(stages.map(s=>'guide/'+s.id)))
  assert.deepEqual(stages.map(s=>guideItems.filter(i=>i.stage===s.id).length),[20,10,36,36,36,5])
  assert.deepEqual(guideKeys,expected.filter(r=>/^(guide|dive|browser)\//.test(r)))
  for(const [i,item] of guideItems.entries()){
    assert.ok(item.title.trim()&&item.kind.trim())
    if(i)assert.ok(item.stage>=guideItems[i-1].stage,item.route)
  }
})

test('New learners start at the first desktop action and earn credit only for completed steps',()=>{
  assert.deepEqual(plan(empty),{finished:0,total:143,target:guideItems[0],percent:0})
  const skipped={...empty,guided:true,guideDone:['guide/1/1','browser/1','dive/1'],managerDone:[1],casesDone:[5]}
  assert.equal(plan(skipped).finished,5)
  assert.equal(plan(skipped).target.route,'guide/0/1')
  assert.equal(stats(skipped).xp,0)
  assert.equal(nextGuide(skipped,'guide/0/20').route,'guide/1/2')
  assert.equal(nextGuide(skipped,'lesson/1/4').route,'lab/1')
  assert.equal(nextGuide(skipped,'lab/1').route,'quiz/1')
  assert.equal(nextGuide(skipped,'capstone/4').route,'guide/0/1')
  assert.equal(nextGuide(skipped,'guide').route,'guide/0/1')
})

test('Legacy saves keep their lessons and Manager completions, with separate path credit and XP',()=>{
  const legacy={done:[...path],managerDone:numbers(12)}
  const restored={...empty,...legacy,...guideFields(legacy)}
  assert.equal(restored.guided,false)
  assert.deepEqual(restored.guideDone,[])
  assert.deepEqual(restored.casesDone,[])
  assert.equal(plan(restored).finished,84)
  assert.equal(plan(restored).target.route,'guide/0/1')
  assert.equal(nextGuide(restored,'guide/1/10').route,'browser/1')
  assert.deepEqual(stats(restored),{lessons:48,labs:12,quizzes:12,xp:2160,percent:100})
  assert.deepEqual(stats(complete),stats(restored))
})

test('The final outstanding action can be reached from the end, then the guide returns to the map',()=>{
  const almost={...complete,guideDone:guideKeys.filter(key=>key!=='browser/4')}
  assert.equal(plan(almost).finished,142)
  assert.equal(plan(almost).percent,99)
  assert.equal(plan(almost).target.route,'browser/4')
  assert.equal(nextGuide(almost,'capstone/5').route,'browser/4')
  assert.equal(guideItems.every(item=>isComplete(complete,item)),true)
  assert.deepEqual(plan(complete),{finished:143,total:143,target:undefined,percent:100})
  assert.equal(nextGuide(complete,'capstone/5').route,'guide')
})

test('Only unique recognized keys, numeric case IDs and strict booleans survive guide imports',()=>{
  const malicious=JSON.parse('{"guided":"true","guideDone":["browser/3","guide/0/1","guide/0/1","lesson/1/1","quiz/1","lab/1","manager/2","capstone/2","guide/0/0","guide/1/11","browser/13","dive/0","__proto__",null,{},1],"casesDone":[5,5,0,-1,2,"1",4.2,6,null,{}],"__proto__":{"guided":true},"xp":999999}')
  const safe=guideFields(malicious)
  assert.deepEqual(safe,{guided:false,guideDone:['guide/0/1','browser/3'],casesDone:[2,5]})
  assert.equal(plan({...empty,...safe}).finished,4)
  assert.equal(stats({...empty,...safe}).xp,0)
  assert.deepEqual(guideFields({guided:true,guideDone:'browser/1',casesDone:{1:true}}),{guided:true,guideDone:[],casesDone:[]})
})

test('All ten shell commands, aliases, working folders and interpretation answers line up',()=>{
  const answers=[/current folder/,/prompt now shows/,/^iisstart\.htm$/, /check services/,/^WAS$/, /properties shown/, /HTTP port/, /Read and execute/, /answered locally/, /-I requested headers only/]
  assert.equal(shellSteps.length,10)
  for(const [index,step] of shellSteps.entries()){
    assert.equal(promptFor(index),index<2?'C:\\Users\\LabAdmin':'C:\\inetpub\\wwwroot')
    for(const command of [step.command,...(step.aliases||[])]){
      assert.equal(checkCommand(step,'  '+command+'  '),'',command)
      assert.ok(checkCommand(step,command+' | Get-Location'),command)
    }
    assert.ok(checkCommand(step,'PS '+promptFor(index)+'> '+step.command))
    assert.ok(checkCommand(step,''))
    assert.ok(step.question&&step.success&&step.ubuntu&&step.why)
    assert.equal(new Set(step.choices).size,step.choices.length)
    assert.ok(step.choices.length>=2)
    assert.match(step.choices[step.answer],answers[index])
    if(index===1)assert.equal(step.output,'')
    else assert.ok(step.output.trim())
  }
  assert.equal(checkCommand(shellSteps[5],'get-service WAS, W3SVC|Select-Object Name, Status'),'')
  assert.match(checkCommand(shellSteps[4],'systemctl status nginx'),/Get-Service/)
  assert.match(checkCommand(shellSteps[1],'cd /var/www/html'),/Windows/)
  assert.match(checkCommand(shellSteps[8],'curl -I http://localhost/'),/curl\.exe/i)
})

test('Only the capital curl -I flag matches the exercise that produces the HEAD log entry',()=>{
  assert.equal(checkCommand(shellSteps[8],'curl.exe -I http://localhost/'),'')
  assert.ok(checkCommand(shellSteps[8],'curl.exe -i http://localhost/'),'lowercase -i still sends a GET')
  assert.match(shellSteps[9].output,/HEAD \/ 200 0/)
})

test('All browser checks work on their original task worlds and refer to visible tools or flow stages',()=>{
  assert.equal(inspections.length,modules.length)
  const expected=['404 Not Found','200 OK','200 OK','200 OK','200 OK','404.7 File extension denied','200 OK','Protocol mismatch','200 OK','404 Not Found','200 OK','200 OK']
  for(const [i,check] of inspections.entries()){
    const w=initialWorld(i+1)
    const {result,steps}=resolveRequest(w,check.url)
    assert.equal(result.status,expected[i],check.title)
    assert.equal(check.accept(result,2),true,check.title)
    assert.equal(check.accept(result,1),i!==11,check.title)
    const failure=resolveRequest(w,'http://unmapped.test/').result
    assert.equal(check.accept(failure,2),false,check.title)
    const available=check.inspector?['Route','Headers','Logs','History','Compare']:steps.map(s=>s.label)
    assert.ok(available.includes(check.action),check.title+' requires '+check.action)
    assert.ok(check.why.trim())
  }
})

test('Deep-dive predictions identify the key evidence in each module’s case',()=>{
  const expected=[
    [/different protocols/,/different|separate HTTP/],
    [/transfer and listing/,/data connection/],
    [/permissions and locks/,/lock state/],
    [/process-local cart/,/memory is lost/],
    [/module and schema/,/schema/],
    [/FastCGI request limits/,/instanceMaxRequests/],
    [/identity received/,/identity/],
    [/certificate filename/,/matching filename/],
    [/upstream path and upgrade/,/upgrade/],
    [/dependency timings/,/dependency timings/],
    [/report engine/,/report engine/],
    [/original assignment/,/original assignment/]
  ]
  assert.equal(predictions.length,modules.length)
  for(const [i,[options,correct]] of predictions.entries()){
    const extra=modules[i].extra
    assert.ok(extra.challenge.trim())
    assert.equal(options.length,3)
    assert.equal(new Set(options).size,3)
    assert.ok(Number.isInteger(correct)&&correct>=0&&correct<options.length)
    assert.match(options[correct],expected[i][0],extra.title)
    assert.match(extra.explanation,expected[i][1],extra.title)
  }
})
