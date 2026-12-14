import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newMachine,decodeMachine,serviceChange,updateMachine} from '../src/sandbox/machine.js'
import {runCommand} from '../src/sandbox/commands.js'
import {visit} from '../src/sandbox/serve.js'
import {findEntry} from '../src/sandbox/disk.js'

function terminal(){
  let machine=newMachine(),cwd='C:\\'
  return {run(command){
    const result=runCommand(machine,cwd,command)
    if(result.cwd)cwd=result.cwd
    if(result.patch)machine=updateMachine(machine,result.patch)
    return result.text
  },get machine(){return machine}}
}
test('PowerShell creates a website backed by the same disk as Explorer and reloads it',()=>{
  const env=terminal()
  const {run}=env
  run('cd C:\\Sites')
  run('mkdir "Demo Site"')
  run('cd "Demo Site"')
  run('Set-Content index.html "<h1>Our first site</h1>"')
  assert.equal(run('Get-Content INDEX.HTML'),'<h1>Our first site</h1>')
  assert.match(run('ls'),/index.html/)
  assert.match(run('New-Website -Name Demo -Port 8089 -PhysicalPath "C:\\Sites\\Demo Site" -HostHeader Demo.test'),/demo.test:8089/)
  assert.match(run('Invoke-WebRequest http://demo.test:8089/'),/200 OK[\s\S]+Our first site/)
  run('Stop-WebAppPool DefaultAppPool')
  assert.match(run('Get-WebAppPoolState DefaultAppPool'),/Stopped/)
  assert.match(run('iwr demo.test:8089'),/503/)
  run('Start-WebAppPool DefaultAppPool')
  assert.match(run('iwr demo.test:8089'),/200 OK/)
  const restored=decodeMachine(JSON.stringify(env.machine))
  assert.deepEqual(restored.badges,['publish','unavailable','repair'])
  assert.equal(visit(restored,'demo.test:8089').body,findEntry(restored.entries,'C:\\Sites\\Demo Site\\Index.html').text)
  assert.throws(()=>run('New-Website -Name Another -Port 8089 -PhysicalPath "C:\\Sites\\Demo Site" -HostHeader demo.test'),/binding already exists/)
  assert.throws(()=>run('Invoke-Expression "not a command"'),/Unsupported command/)
})
test('Role removal and service changes have observable effects on requests and PIDs',()=>{
  const env=terminal()
  const {run}=env
  run('Stop-Service W3SVC')
  run('Stop-Service WAS')
  assert.equal(env.machine.world.pools[0].pid,null)
  assert.match(run('curl localhost'),/Connection refused/)
  run('Start-Service W3SVC')
  assert.equal(env.machine.was,true)
  assert.match(run('curl localhost'),/200 OK/)
  assert.ok(env.machine.world.pools[0].pid)
  const offline=updateMachine(env.machine,serviceChange(env.machine,'role','stop'))
  assert.equal(visit(offline,'localhost').result.status,'Connection refused')
  const {patch}=runCommand(offline,'C:\\','Install-WindowsFeature Web-Server')
  assert.equal(visit(updateMachine(offline,patch),'localhost').result.status,'200 OK')
})
test('Invalid snapshots are rejected and a clean machine has no shared mutable disk or progress',()=>{
  const first=newMachine()
  first.badges.push('repair')
  first.entries[1].path='Z:\\'
  assert.throws(()=>decodeMachine(JSON.stringify(first)))
  assert.deepEqual(newMachine().badges,[])
  const broken=newMachine()
  broken.world.sites[0].pool='no-such-pool'
  assert.throws(()=>decodeMachine(JSON.stringify(broken)))
  assert.throws(()=>decodeMachine('invalid JSON'))
})
