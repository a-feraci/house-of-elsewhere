import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type Profile = { id: string; username: string; created_at: string }
type LoadedProfile = { userId: string; data: Profile | null; error: string | null }

export function useMembership() {
  const [session,setSession] = useState<Session | null>(null)
  const [ready,setReady] = useState(!supabase)
  const [recovery,setRecovery] = useState(false)
  const [loaded,setLoaded] = useState<LoadedProfile | null>(null)
  const [revision,setRevision] = useState(0)
  const id = session?.user.id
  useEffect(()=>{
    if(!supabase)return
    const {data:{subscription}} = supabase.auth.onAuthStateChange((event,next)=>{
      setSession(next)
      setReady(true)
      if(event==='PASSWORD_RECOVERY')setRecovery(true)
      if(event==='SIGNED_OUT')setRecovery(false)
    })
    return ()=>subscription.unsubscribe()
  },[])
  useEffect(()=>{
    if(!supabase||!id)return
    let active=true
    void supabase.from('profiles').select('id,username,created_at').eq('id',id).maybeSingle().then(({data,error})=>{
      if(active)setLoaded({userId:id,data:data as Profile|null,error:error?.message??null})
    })
    return ()=>{active=false}
  },[id,revision])
  const isCurrent = Boolean(id && loaded?.userId===id)
  return {
    configured: Boolean(supabase), ready, session, recovery,
    profile: isCurrent ? loaded!.data : null,
    profileError: isCurrent ? loaded!.error : null,
    profileLoading: Boolean(id&&!isCurrent),
    setRecovery,
    refreshProfile: ()=>setRevision(n=>n+1),
  }
}
export type Membership = ReturnType<typeof useMembership>
