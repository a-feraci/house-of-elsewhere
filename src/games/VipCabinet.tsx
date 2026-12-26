import { useEffect, useRef, useState } from 'react'
import { Jewel } from './Art'
import { fx } from './Sound'
import { spin, symbols, weights, triples, fours, tripleBonus, fourBonus } from './rules'
import { newVip, vipBets, vipMeters, vipSpin } from './vipMath'
import './vip.css'

const key='house.fatel00p.vip.practice.v1'
const defaultBoard=[1,3,0,5,2,4,5,0,3,1,0,2]
function restore(){
  try{
    const data=JSON.parse(localStorage.getItem(key)??'null')
    if(data&&[data.state.credits,data.state.free,data.state.rounds,data.bet,...data.state.meters,...data.state.tokens].every(n=>Number.isSafeInteger(n)&&n>=0)&&
      data.state.meters.length===4&&data.state.meters.every((n:number)=>n<5)&&data.state.tokens.length===3&&vipBets.includes(data.bet))return data as {state:ReturnType<typeof newVip>;bet:number}
  }catch{/* Local practice can start fresh if storage is unavailable. */}
  return {state:newVip(),bet:10}
}
export default function VipCabinet(){
  const [saved,setSaved]=useState(restore)
  const {state,bet}=saved
  const [displayState,setDisplayState]=useState(state)
  const [board,setBoard]=useState(defaultBoard)
  const [rolling,setRolling]=useState<number[]>([])
  const [result,setResult]=useState<ReturnType<typeof vipSpin>>(null)
  const [notice,setNotice]=useState('')
  const timers=useRef<number[]>([])
  const locked=useRef(false)
  useEffect(()=>()=>timers.current.forEach(clearTimeout),[])
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(saved))}catch{/* Practice stays in memory. */}},[saved])
  function run(forced?:number[]){
    if(locked.current)return
    const next=vipSpin(state,bet,forced??spin())
    if(!next)return
    locked.current=true
    setNotice('')
    setResult(null)
    // Settle immediately, then reveal the already determined result, one reel at a time.
    setSaved({state:next.next,bet})
    const done=()=>{
      setBoard(next.board);setRolling([]);setResult(next);setDisplayState(next.next);locked.current=false
      if(next.paid)fx('win')
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
    fx('spin')
    setRolling([0,1,2,3])
    timers.current.forEach(clearTimeout)
    timers.current=[0,1,2,3].map(col=>window.setTimeout(()=>{
      setBoard(prev=>prev.map((v,i)=>i%4===col?next.board[i]:v))
      setRolling(prev=>prev.filter(n=>n!==col))
      if(col===3)done()
    },570+col*160))
  }
  const busy=rolling.length>0
  const hits=new Set(result?.hits.flatMap(h=>h.cells)??[])
  const jackpot=result?.hits.some(h=>h.symbol===5)
  function reset(){
    if(locked.current)return
    const initial=newVip();setSaved({state:initial,bet:10});setDisplayState(initial);setBoard(defaultBoard);setResult(null);setNotice('Practice balance reset.')
  }
  return <div className={'machine legacy vip-cabinet'+(jackpot?' vip-jackpot':'')}>
    <div className="marquee"><i/><i/><small>FATE//SYSTEM · ORIGINAL VIP LOOP</small><h2>FateL00p.exe</h2><div className="vip-sub">VIP LOOP &middot; PRACTICE</div></div>
    <div className="vip-bezel">
      <div className="vip-lamps" aria-hidden="true">{Array.from({length:20},(_,i)=><i key={i} style={{animationDelay:i*.065+'s'}}/>)}</div>
      <div className="vip-reels" aria-label="Four spinning reels, three visible symbols each" aria-busy={busy}>
        {[0,1,2,3].map(col=><div className={'vip-reel'+(rolling.includes(col)?' tumbling':'')} key={col}>
          <div className="vip-reel-window">
            {[0,1,2].map(row=><div className={'vip-symbol'+(hits.has(row*4+col)?' lit':'')} key={row}><Jewel index={board[row*4+col]}/></div>)}
            {rolling.includes(col)&&<div className="vip-moving" aria-hidden="true">{Array.from({length:12},(_,j)=><div key={j}><Jewel index={(j+col)%6}/></div>)}</div>}
          </div>
        </div>)}
      </div>
      <div className="vip-lamps" aria-hidden="true">{Array.from({length:20},(_,i)=><i key={i} style={{animationDelay:i*.065+'s'}}/>)}</div>
    </div>
    <div className="vip-result" role="status">{busy?'Reels in motion…':notice||(!result?'Choose your stake. Five active paylines.':result.paid? (jackpot?'JACKPOT · ':'')+'+'+result.paid+' CR'+(result.free?' · +'+result.free+' free spins':'')+(result.activated.length?' · '+result.activated.join(' + ')+' VIP bonus':''):'No paying line')}</div>
    <div className="console vip-console">
      <div><small>Practice CR</small><strong>{displayState.credits.toLocaleString()}</strong></div>
      <div><small>Stake</small><select aria-label="VIP stake" value={bet} disabled={busy||state.free>0} onChange={e=>setSaved({...saved,bet:Number(e.target.value)})}>{vipBets.map(n=><option key={n}>{n}</option>)}</select></div>
      <div><small>Free spins</small><strong>{displayState.free}</strong></div>
      <button className="fire" disabled={busy||(!state.free&&state.credits<bet)} onClick={()=>run()}>{busy?'Spinning':state.free?'Free spin':'Spin'}</button>
    </div>
    <div className="vip-meters">{vipMeters.map((m,i)=><div className={'vip-meter'+(result?.activated.includes(m.name)?' charged':'')} key={m.id}>
      <Jewel index={m.id}/><div><b>{m.name}</b><div className="vip-segments" role="meter" aria-label={m.name+' charge'} aria-valuemin={0} aria-valuemax={5} aria-valuenow={displayState.meters[i]}>{[0,1,2,3,4].map(n=><i className={n<displayState.meters[i]?'filled':''} key={n}/>)}</div><small>{m.multiplier}× · {m.free} free</small></div>
    </div>)}</div>
    <div className="vip-tokens"><span>Collectibles</span>{['Orbit','Pulse','Jackpot'].map((n,i)=><div key={n}><b>{displayState.tokens[i]}</b> {n}</div>)}</div>
    <details><summary>Original paytable & rules</summary><p>Five paylines: three horizontal rows and two three-symbol diagonals. Four across pays once. Only the first two matching lines pay, evaluated top to bottom, then diagonals. Free spins use the same stake. VIP meters reward symbol appearances and paying matches.</p><table><thead><tr><th>Symbol</th><th>Weight</th><th>3 / free</th><th>4 / free</th></tr></thead><tbody>{symbols.map((s,i)=><tr key={s}><td><Jewel index={i}/></td><td>{weights[i]}%</td><td>{triples[i]}× / {tripleBonus[i]}</td><td>{fours[i]}× / {fourBonus[i]}</td></tr>)}</tbody></table></details>
    {import.meta.env.DEV&&<details><summary>Developer lab · local only</summary><p>These test boards do not affect wallet credits.</p><div className="vip-test"><button disabled={busy||(!state.free&&state.credits<bet)} onClick={()=>run([5,5,5,5,0,1,2,3,4,0,1,2])}>Force kiss 4</button><button disabled={busy||(!state.free&&state.credits<bet)} onClick={()=>run([2,2,2,0,2,2,2,1,3,4,1,0])}>Force sparkle</button></div></details>}
    <button className="vip-reset" disabled={busy} onClick={reset}>Reset VIP practice</button>
    <div className="disclaimer">Separate browser-only practice balance · No cash value · Wallet unaffected</div>
  </div>
}
