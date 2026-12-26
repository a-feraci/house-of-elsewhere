import {useCallback,useEffect,useRef,useState} from 'react'
import {supabase} from './supabase'
import {appearanceOf} from '../house/appearance'
import type {Look} from '../house/places'
export function useAppearance(id:string|undefined,onLoad:(look:ReturnType<typeof appearanceOf>)=>void){
 const [status,setStatus]=useState(id?'Checking cloud wardrobe…':'Guest · saved on this device')
 const changed=useRef(false),queue=useRef(Promise.resolve())
 useEffect(()=>{
  if(!id||!supabase)return
  let active=true
  void supabase.from('avatar_appearances').select('appearance').eq('user_id',id).maybeSingle().then(({data,error})=>{
   if(!active||changed.current)return
   if(error){setStatus('Cloud unavailable · saved on this device');return}
   if(data){onLoad(appearanceOf(data.appearance));setStatus('Appearance restored from your account')}
   else setStatus('No cloud appearance yet · Save look to sync')
  })
  return ()=>{active=false}
 },[id,onLoad])
 const sync=useCallback((look:Look)=>{
  if(!id||!supabase)return
  const client=supabase
  changed.current=true;setStatus('Saving appearance…')
  const appearance=appearanceOf(look)
  queue.current=queue.current.then(async()=>{
   const {error}=await client.from('avatar_appearances').upsert({user_id:id,appearance},{onConflict:'user_id'})
   setStatus(error?'Cloud save failed · saved on this device':'Appearance synced to your account')
  }).catch(()=>setStatus('Cloud save failed · saved on this device'))
 },[id])
 return {status,sync}
}
