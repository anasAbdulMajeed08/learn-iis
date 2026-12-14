import {useLayoutEffect} from 'react'
import {findEntry} from './disk.js'

// Only the foreground app can report an in-progress check. Keep raw keystrokes
// and file contents inside the app. Send match results only when they change.
export function useGuideChecks({active,guide,reportChecks},app,status){
  const id=guide?.id
  const {fields,tip,issue,prefix}=status||{}
  const bits=id&&active===app&&fields?fields.map(v=>v?'1':'0').join(''):''
  const count=fields?.filter(Boolean).length||0
  const ready=!!bits&&count===bits.length&&!issue
  const message=issue||(ready?(count>1?count+'/'+count+' · ':'')+tip:
    bits.length>1?count+' of '+bits.length+' fields match':'Check the highlighted value')
  useLayoutEffect(()=>{
    if(!bits)return
    reportChecks({id,bits,message,ready,prefix})
    return ()=>reportChecks(null)
  },[bits,id,message,ready,prefix,reportChecks])
}

// Highlight the next character in the example, including on a folded guide.
export function typingChecks(value,target,tip){
  if(!target||!value)return null
  const input=value.toLowerCase()
  const expected=target.toLowerCase()
  let prefix=0
  while(prefix<expected.length&&expected[prefix]===input[prefix])prefix++
  const matches=input===expected
  const issue=matches?'':prefix===target.length?'Remove the extra characters':
    input.length>prefix?'Character '+(prefix+1)+' should be “'+target[prefix]+'”':
    'Next · '+target.slice(prefix)
  return {fields:[matches],prefix,tip,issue}
}

export function bindingChecks({guide,entries},{kind,binding:original},site,{name,path,poolName,start,binding:b}){
  const host=b.host.trim().toLowerCase()
  const port=/^\d+$/.test(b.port)?String(Number(b.port)):''
  if(guide?.id==='site'&&kind==='addSite'&&!guide.site){
    const checks=[name.toLowerCase()===guide.name.toLowerCase(),
      findEntry(entries,path.trim())?.path.toLowerCase()===guide.root.toLowerCase(),
      port===guide.port,host===guide.host]
    const issue=b.type!=='http'?'Choose HTTP for this step':
      poolName&&poolName.toLowerCase()!==guide.name.toLowerCase()?'Use a dedicated pool':
      !start?'Select Start Website immediately':''
    return {fields:checks,tip:'Click OK to create the site',issue}
  }
  if(guide?.id==='tls'&&kind==='binding'&&site===guide.site){
    const checks=[host===guide.host,port==='443']
    const issue=original?.type==='http'?'Keep HTTP · Cancel, then choose Add':
      b.type!=='https'?'Choose HTTPS':
      checks[0]&&b.cert!==guide.host&&b.cert!==':new'?'Choose the matching certificate':
      checks[0]&&!b.sni?'Enable Server Name Indication':''
    return {fields:checks,tip:'Click OK to save the binding',issue}
  }
  return null
}
