import { useRef, useState } from 'react'
import { supabase } from '../auth/supabase'
import type { Wallet } from '../features/wallet/useWallet'
import Cabinet from './Cabinet'
import type { Game, Session } from './rules'

type Board = Session & { revision:string }
type Props = {
  game:Game
  switchTo:(id:Game)=>void
  practice:Session
  savePractice:(next:Session)=>void
  wallet:Wallet
  member:boolean
  signIn:()=>void
}

export default function WalletCabinet({game,switchTo,practice,savePractice,wallet,member,signIn}:Props){
  const [board,setBoard]=useState<Board|null>(null)
  const [pending,setPending]=useState(false)
  const [error,setError]=useState(false)
  const sending=useRef(false)

  async function request(index?:number):Promise<Session|null>{
    if(!supabase||!member||sending.current)return null
    sending.current=true
    setPending(true)
    setError(false)
    try {
      const params=index===undefined?{}:{
        p_revision:board!.revision,p_game:game,p_bet:board!.bet,p_index:index
      }
      const {data,error}=await supabase.rpc('elsewhere_play',params)
      if(error||!data||typeof data.revision!=='string'||!Number.isSafeInteger(data.credits))throw error
      setBoard(data)
      return data
    }catch{
      // An interrupted request may have settled. Never retry a charge automatically.
      setError(true)
      return null
    }finally{
      wallet.refresh()
      sending.current=false
      setPending(false)
    }
  }

  return <>
    <div className="play-source" role="group" aria-label="Credit source">
      <button disabled={pending} aria-pressed={!board} onClick={()=>{setBoard(null);setError(false)}}>Practice</button>
      <button disabled={pending||wallet.loading} aria-pressed={!!board}
        onClick={()=>member?void request():signIn()}>
        {member?board?'Wallet CR · Refresh':'Play with wallet CR':'Sign in for wallet play'}
      </button>
    </div>
    {error&&<div role="alert" className="sync-error">
      Couldn’t confirm the current round. Reload before playing again.
      <button disabled={pending} onClick={()=>void request()}>Reload wallet</button>
    </div>}
    {pending&&<div role="status" className="sync-status">Syncing wallet…</div>}
    <div inert={pending||error}>
      {board?<Cabinet key="wallet" game={game} switchTo={switchTo} s={board}
        commit={next=>setBoard({...board,bet:next.bet})} settle={request}/>:
        <Cabinet key="practice" game={game} switchTo={switchTo} s={practice} commit={savePractice}/>}
    </div>
  </>
}
