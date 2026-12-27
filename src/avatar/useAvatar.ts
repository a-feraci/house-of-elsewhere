import {useCallback,useEffect,useRef,useState} from 'react'
import {readAvatar,saveAvatar,removeAvatar,type LocalAvatar} from './modelStore'
export function useAvatar(scope:string){
 const [record,setRecord]=useState<LocalAvatar|null>(null)
 const [status,setStatus]=useState('Checking this device…')
 const [ready,setReady]=useState(false)
 const queue=useRef(Promise.resolve()),version=useRef(0)
 useEffect(()=>{
  let alive=true
  void readAvatar(scope).then(value=>{if(alive){setRecord(value);setStatus(value?'Model saved on this device':'No imported model yet');setReady(true)}}).catch(()=>{if(alive){setStatus('Local file storage unavailable · session only');setReady(true)}})
  return()=>{alive=false}
 },[scope])
 const change=useCallback((next:LocalAvatar|null)=>{
  const current=++version.current
  setRecord(next);setStatus('Saving on this device…')
  queue.current=queue.current.then(async()=>{if(next)await saveAvatar(scope,next);else await removeAvatar(scope);if(current===version.current)setStatus(next?'Model saved on this device':'Imported model removed')}).catch(()=>{if(current===version.current)setStatus('Storage unavailable · session only')})
 },[scope])
 return {record,status,ready,change}
}
export type AvatarState=ReturnType<typeof useAvatar>
