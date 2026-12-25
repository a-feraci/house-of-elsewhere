import { useEffect, useRef, useState } from 'react'
import { games, symbols, triples, fours, tripleBonus, fourBonus, ranks, suits, hands, pays, ladder, play } from './rules'
import type { Game, Session } from './rules'
import { Jewel } from './Art'
import { fx } from './Sound'
import './cabinet.css'
import './luxe.css'

const ids=Object.keys(games) as Game[]
const titles={legacy:'Orbital reels',neon:'Jacks or better',quantum:'Crystal vault'}
export default function Cabinet({game,switchTo,s,commit,settle}:{game:Game,switchTo:(id:Game)=>void,s:Session,commit:(next:Session)=>void,settle?:(index:number)=>Promise<Session|null>}){
  const [celebration,setCelebration]=useState<{game:Game;amount:number;serial:number}|null>(null)
  const [busy,setBusy]=useState(false)
  const timer=useRef<number>(0)
  useEffect(()=>()=>clearTimeout(timer.current),[])
  const slot=game==='legacy', poker=game==='neon'
  const locked=s.drawing||s.active||s.free>0
  const ongoing=slot?s.free>0:poker?s.drawing:s.active
  const poor=!ongoing&&s.credits<s.bet
  async function act(i=-1){
    if(busy)return
    const next=settle?await settle(i):play(s,game,i)
    if(!next)return
    const cost=ongoing?0:s.bet
    const paid=next.credits-s.credits+cost
    const net=paid-(slot?cost:s.bet)
    const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:slot ? .96 : poker ? .36 : 0
    fx(slot?'spin':poker&&i===-1?'deal':game==='quantum'&&s.active&&next.traps.includes(i)?'break':'tap')
    if(net>0)fx('win',delay)
    setCelebration(prev=>net>0?{game,amount:net,serial:(prev?.serial??0)+1}:null)
    if(!settle)commit(next)
    if(i===-1&&(slot||poker)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      setBusy(true)
      timer.current=window.setTimeout(()=>setBusy(false),slot?960:360)
    }
  }
  const amount=s.bet*ladder[s.picks.length]/10
  const action=slot?s.free?'Free spin':'Spin':poker?s.drawing?'Draw':'Deal':s.active?'Bank '+amount+' CR':'Start round'
  return <div className={'machine '+game+(busy?' rolling':'')}>
    <nav aria-label="Choose a cabinet">{ids.map(id=><button key={id} disabled={busy} aria-pressed={game===id} onClick={()=>{setCelebration(null);switchTo(id)}}>{games[id]}</button>)}</nav>
    <div className="marquee"><i aria-hidden="true"/><i aria-hidden="true"/><small>0{ids.indexOf(game)+1}  /  {titles[game]}</small><h2>{games[game]}</h2></div>
    <div className={'glass '+(slot?'reels':poker?'cards':'vault')} aria-busy={busy}>
      {slot?s.reels.map((v,i)=><span key={i} className={s.hits.includes(i)?'hit':''}><Jewel index={v}/></span>):
      poker?Array.from({length:5},(_,i)=>{
        const c=s.cards[i], suit=Math.floor(c/13), held=s.held.includes(i)
        return <button key={i} disabled={!s.drawing||busy} aria-pressed={held} className={c===undefined?'back':suit%2?'red':''} onClick={()=>act(i)}>
          {c===undefined?'✦':<>{ranks[c%13].replace('T','10')}<b>{suits[suit]}</b><small>{held?'HELD':s.drawing?'HOLD':''}</small></>}
        </button>
      }):Array.from({length:12},(_,i)=>{
        const open=s.picks.includes(i), bomb=s.traps.includes(i)
        const face=open||(!s.active&&s.traps.length>0)
        return <button key={i} aria-label={'Tile '+(i+1)+(face?bomb?' fracture':' crystal':' sealed')} className={face?(bomb?'broken':'gem')+(open?' picked':''):''} disabled={!s.active||open} onClick={()=>act(i)}><Jewel index={face?bomb?7:6:8}/></button>
      })}
    </div>
    <div className="readout" role="status">
      {!busy&&celebration?.game===game&&<div className="prize" key={celebration.serial}>
        <b>+{celebration.amount} CR</b>
        {Array.from({length:14},(_,j)=><i key={j} style={{left:(j+1)*6.6+'%',animationDelay:(j%4)*.08+'s'}}/>)}
      </div>}{busy?slot?'Spinning…':'Dealing…':s.result[game]}</div>
    <div className="console">
      <div><small>{settle?'Wallet CR':'Practice CR'}</small><strong>{s.credits.toLocaleString()}</strong></div>
      <div><small>Stake</small><select aria-label="Stake" disabled={locked||busy} value={s.bet} onChange={e=>commit({...s,bet:Number(e.target.value)})}>{[10,20,50].map(n=><option key={n}>{n}</option>)}</select></div>
      <button className="fire" disabled={busy||poor||(!slot&&!poker&&s.active&&!s.picks.length)} onClick={()=>act()}>{action}</button>
    </div>
    <div className="ticker" inert={busy}>{s.free>0&&<button onClick={()=>switchTo('legacy')}>{s.free} free spins</button>}{s.drawing&&<button onClick={()=>switchTo('neon')}>Hand in play</button>}{s.active&&<button onClick={()=>switchTo('quantum')}>Next crystal • {ladder[s.picks.length+1]/10}×</button>}</div>
    {poor&&!locked&&!settle&&<button className="refill" onClick={()=>commit({...s,credits:500})}>Refill practice credits to 500</button>}
    {poor&&locked&&<div>Finish the open rounds above to change stakes.</div>}
    {poor&&!locked&&settle&&<div>Insufficient wallet credits. Lower the stake or switch to practice.</div>}
    <details><summary>How to play & payouts</summary>
      <p>Returns include the stake. Stakes stay fixed until all rounds and free spins finish.</p>
      {slot?<><p>Match three adjacent symbols on any row or either diagonal from a top corner. Four in a row pays once. Lines add up. Free spins can award more spins.</p>
        <table><thead><tr><th>Symbol</th><th>Three / free</th><th>Four / free</th></tr></thead><tbody>{symbols.map((v,i)=><tr key={v}><td><Jewel index={i}/></td><td>{triples[i]}× / {tripleBonus[i]}</td><td>{fours[i]}× / {fourBonus[i]}</td></tr>)}</tbody></table></>:
        poker?<><p>Hold any cards, then replace the rest from a single 52-card deck. Only the best hand pays.</p>{hands.map((h,i)=>i>0&&<div key={h}>{h} · {pays[i]}×</div>)}</>:
        <><p>Nine crystals and three fractures. Bank after any safe pick. A fracture ends the round with zero return. The ninth crystal banks automatically.</p>{ladder.slice(1).map((n,i)=><div key={n}>{i+1} safe · {n/10}×</div>)}</>}
    </details>
    <details><summary>Recent rounds · net credits</summary>{s.history.length?s.history.map((v,i)=><div key={i}>{v}</div>):'No completed rounds yet.'}</details>
    <div className="disclaimer">{settle?'Member wallet · Stakes and payouts saved to your account · No cash value':'Practice only · Saved in this tab · Member wallet unchanged'}</div>
  </div>
}
