import { useRef, useState } from 'react'
import { supabase } from '../auth/supabase'
import type { Wallet } from '../features/wallet/useWallet'
import Cabinet from './Cabinet'
import VipCabinet from './VipCabinet'
import type { Game, Session } from './rules'

import PennyGame from '../house/PennyGame'
import type { Penny } from '../house/places'
type Board = Session & { revision:string;penny?:{reels:number[];paid:number} }
type Props = {
  game:Game|Penny
  practice:Session
  savePractice:(next:Session)=>void
  wallet:Wallet
  member:boolean
  signIn:()=>void
}

export default function WalletCabinet({game,practice,savePractice,wallet,member,signIn}:Props){
  const isPenny=game==='moon'||game==='berry'||game==='bell'
  const [vip,setVip]=useState(game==='legacy')
  const [board,setBoard]=useState<Board|null>(null)
  const [pending,setPending]=useState(false)
  const [error,setError]=useState(false)
  const sending=useRef(false)

  async function request(index?:number):Promise<Board|null>{
    if(!supabase||!member||sending.current)return null
    sending.current=true
    setPending(true)
    setError(false)
    try {
      const penny=index!==undefined&&isPenny
      const params=index===undefined?{}:penny?{p_revision:board!.revision,p_game:game}:{
        p_revision:board!.revision,p_game:game,p_bet:board!.bet,p_index:index
      }
      const {data,error}=await supabase.rpc(penny?'elsewhere_penny':'elsewhere_play',params)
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
      <button disabled={pending} aria-pressed={!board&&!vip} onClick={()=>{setVip(false);setBoard(null);setError(false)}}>Practice</button>
      <button disabled={pending||wallet.loading} aria-pressed={!!board}
        onClick={()=>{setVip(false);if(member)void request();else signIn()}}>
        {member?board?'Wallet CR · Refresh':'Play with wallet CR':'Sign in for wallet play'}
      </button>
      {game==='legacy'&&<button disabled={pending} aria-pressed={vip} onClick={()=>{setVip(true);setBoard(null);setError(false)}}>VIP Loop · Practice</button>}
    </div>
    {error&&<div role="alert" className="sync-error">
      Couldn’t confirm the current round. Reload before playing again.
      <button disabled={pending} onClick={()=>void request()}>Reload wallet</button>
    </div>}
    {pending&&<div role="status" className="sync-status">Syncing wallet…</div>}
    <div inert={pending||error}>
      {vip?<VipCabinet/>:isPenny?<PennyGame key={board?'member':'practice'} id={game} balance={board?.credits??practice.credits}
        spin={board?async()=>(await request(-1))?.penny??null:undefined}
        refill={amount=>savePractice({...practice,credits:amount})}/>:board?<Cabinet key="wallet" game={game} s={board}
        commit={next=>setBoard({...board,bet:next.bet})} settle={request}/>:
        <Cabinet key="practice" game={game} s={practice} commit={savePractice}/>}
    </div>
  </>
}
