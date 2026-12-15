import {useLayoutEffect} from 'react'
import {certificateChoice} from './hosting.js'
import {validateBinding} from '../manager/engine.js'
import {findEntry,isFolder} from './disk.js'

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

export function bindingChecks({guide,entries,world},{kind,binding:original},site,{name,path,poolName,start,binding:b}){
  const host=b.host.trim().toLowerCase()
  const port=/^\d+$/.test(b.port)?String(Number(b.port)):''
  if(guide?.action==='site'&&kind==='addSite'&&!guide.site){
    const folder=findEntry(entries,path.trim())
    const checks=[name.toLowerCase()===guide.name.toLowerCase(),
      isFolder(folder)&&folder.path.toLowerCase()===guide.root.toLowerCase(),
      port===guide.port,host===guide.host]
    const issue=b.type!=='http'?'Choose HTTP for this step':
      poolName&&poolName.toLowerCase()!==guide.name.toLowerCase()?'Use a dedicated pool':
      !start?'Select Start Website immediately':
      checks.every(Boolean)&&validateBinding(world,{...b,host,port})
    return {fields:checks,tip:'Click OK to create the site',issue}
  }
  if(kind==='binding'&&site===guide?.site&&['tls','restoreHttp'].includes(guide?.action)){
    const tls=guide.action==='tls'
    const target=tls?guide.tlsBinding:undefined
    const type=tls?'https':'http'
    const fields=[host===guide.host,port===(tls?'443':guide.port)]
    const check=(focus,issue)=>({fields,focus,issue})
    if(original!==target){
      const keep=original?'Keep '+original.type.toUpperCase():'Already added'
      return check('cancel',keep+' · Cancel, then '+(target?'Edit HTTPS':'Add…'))
    }
    if(b.type!==type)return check('type','Choose '+type.toUpperCase())
    if(!fields[0])return check('host','Enter '+guide.host)
    if(!fields[1])return check('port','Set port '+(tls?'443':guide.port))
    if(tls){
      if(!b.sni)return check('sni','Enable Server Name Indication')
      const choice=certificateChoice(world,host)
      if(b.cert!==choice.value)return check('cert',choice.value===':new'?'Issue lab certificate':'Select '+host)
      if(b.cert===':new'&&world.certs?.length>=40)return check('cancel','Lab certificate limit reached')
    }
    const conflict=validateBinding(world,{...b,host,port},original)
    if(conflict)return check('cancel',conflict)
    return {fields,focus:'ok',tip:'Click OK to save the binding'}
  }
  return null
}
