import { useEffect, useState } from 'react'
import { supabase } from '../../auth/supabase'

export type Transaction = { id: string; delta: number; balance_after: number; reason: string; created_at: string }
type Snapshot = { owner: string; balance: number | null; transactions: Transaction[]; error: string | null }

export function useWallet(userId: string | undefined) {
  const [loaded,setLoaded] = useState<Snapshot|null>(null)
  const [revision,setRevision] = useState(0)
  useEffect(()=>{
    if(!supabase||!userId)return
    const client=supabase
    let active=true
    async function load() {
      try {
        const {data:balance,error}=await client.rpc('initialize_elsewhere_wallet')
        if(error)throw error
        if(typeof balance!=='number')throw new Error('Wallet returned an invalid balance.')
        const {data:ledger,error:ledgerError}=await client.from('wallet_transactions')
          .select('id,delta,balance_after,reason,created_at')
          .eq('user_id',userId).order('created_at',{ascending:false}).limit(20)
        if(ledgerError)throw ledgerError
        if(active)setLoaded({owner:userId!,balance,transactions:(ledger??[]) as Transaction[],error:null})
      } catch(err) {
        const message=typeof err==='object'&&err!==null&&'message' in err?String(err.message):'Could not load wallet.'
        if(active)setLoaded({owner:userId!,balance:null,transactions:[],error:message})
      }
    }
    void load()
    return ()=>{active=false}
  },[userId,revision])
  const current=Boolean(userId&&loaded?.owner===userId)
  return {
    balance:current?loaded!.balance:null,
    transactions:current?loaded!.transactions:[],
    error:current?loaded!.error:null,
    loading:Boolean(userId&&!current),
    refresh:()=>setRevision(n=>n+1),
  }
}
export type Wallet = ReturnType<typeof useWallet>
