import { useEffect, useRef, useState } from 'react'
import { Jewel } from './Art'
import { fx, chargeFx } from './Sound'
import { symbols, weights, triples, fours, tripleBonus, fourBonus } from './rules'
import { newVip, vipBets, vipMeters, vipSpin, vipBoard, nearLine } from './vipMath'
import './vip.css'
import RtpLab from './RtpLab'

const key='house.fatel00p.vip.practice.v1'
const defaultBoard=[1,3,0,5,2,4,5,0,3,1,0,2]
function restore(storage:string){
  try{
    const data=JSON.parse(localStorage.getItem(storage)??'null')
    if(data&&[data.state.credits,data.state.free,data.state.rounds,data.bet,...data.state.meters,...data.state.tokens].every(n=>Number.isSafeInteger(n)&&n>=0)&&
      data.state.meters.length===4&&data.state.meters.every((n:number)=>n<5)&&data.state.tokens.length===3&&vipBets.includes(data.bet))return data as {state:ReturnType<typeof newVip>;bet:number}
  }catch{/* Local practice can start fresh if storage is unavailable. */}
  return {state:newVip(),bet:10}
}
export default function VipCabinet(){
  const [rows,setRows]=useState<3|4>(3)
  const [busy,setBusy]=useState(false)
  return <><div className="vip-layout-control" aria-label="Reel layout">
    <button disabled={busy} aria-pressed={rows===3} onClick={()=>setRows(3)}>Original 3 × 4</button>
    <button disabled={busy} aria-pressed={rows===4} onClick={()=>setRows(4)}>Anomaly 4 × 4</button>
  </div><VipMachine key={rows} rows={rows} onBusy={setBusy}/></>
}
function VipMachine({rows,onBusy}:{rows:3|4;onBusy:(busy:boolean)=>void}){
  const storage=rows===3?key:key+'.expanded'
  const initialBoard=rows===3?defaultBoard:[...defaultBoard,4,2,1,0]
  const [saved,setSaved]=useState(()=>restore(storage))
  const {state,bet}=saved
  const [displayState,setDisplayState]=useState(state)
  const [board,setBoard]=useState(initialBoard)
  const [rolling,setRolling]=useState<number[]>([])
  const [result,setResult]=useState<ReturnType<typeof vipSpin>>(null)
  const [notice,setNotice]=useState('')
  const timers=useRef<number[]>([])
  const locked=useRef(false)
  useEffect(()=>()=>timers.current.forEach(clearTimeout),[])
  useEffect(()=>{try{localStorage.setItem(storage,JSON.stringify(saved))}catch{/* Practice stays in memory. */}},[saved,storage])
  function run(forced?:number[]){
    if(locked.current)return
    const next=vipSpin(state,bet,forced??vipBoard(rows))
    if(!next)return
    locked.current=true;onBusy(true)
    setNotice('')
    setResult(null)
    // Settle immediately, then reveal the already determined result, one reel at a time.
    setSaved({state:next.next,bet})
    const done=()=>{
      setBoard(next.board);setRolling([]);setResult(next);setDisplayState(next.next);locked.current=false;onBusy(false)
      if(next.paid)fx('win')
      next.charge.forEach((n,i)=>{if(n)chargeFx(vipMeters[i].id,next.activated.includes(vipMeters[i].name),i*.13)})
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
  const near=result&&!result.paid?nearLine(result.board,bet):[]
  const jackpot=result?.hits.some(h=>h.symbol===5)
  function reset(){
    if(locked.current)return
    const initial=newVip();setSaved({state:initial,bet:10});setDisplayState(initial);setBoard(initialBoard);setResult(null);setNotice('Practice balance reset.')
  }
  return <div className={'machine legacy vip-cabinet'+(jackpot?' vip-jackpot':'')}>
    <div className="marquee"><i/><i/><small>FATE//SYSTEM · {rows===3?'ORIGINAL VIP LOOP':'ANOMALY PROTOCOL'}</small><h2>FateL00p.exe</h2><div className="vip-sub">VIP LOOP &middot; PRACTICE</div></div>
    {import.meta.env.DEV&&<details className="vip-lab-top"><summary>Developer Lab · RTP & forced outcomes</summary><RtpLab key={rows+'-'+bet} rows={rows} bet={bet}/><div className="vip-test">{[0,3,4,2,5].map((symbol,i)=><button key={symbol} disabled={busy||(!state.free&&state.credits<bet)} onClick={()=>run(Array(rows*4).fill(symbol))}>{['Orbital','Robot','Alien','Starlight','Kiss'][i]} test</button>)}<button disabled={busy||(!state.free&&state.credits<bet)} onClick={()=>run(rows===3?[5,5,1,0,1,2,3,4,2,3,4,0]:[5,5,1,0,1,2,3,4,2,3,4,0,0,1,2,3])}>Near-line test</button></div></details>}
    <div className="vip-meters vip-arcade-meters">{vipMeters.map((m,i)=>{
      const charged=result?.activated.includes(m.name),increment=result?.charge[i]??0
      return <div className={'vip-meter meter-'+m.id+(charged?' charged':'')+(increment?' energized':'')} key={m.id}>
        <div className="meter-visual" key={displayState.rounds+'-'+m.id}><div className="meter-orbit"/><div className="meter-aura"/><Jewel index={m.id}/><div className="meter-thrusters"/>{increment>0&&<div className="meter-sparks" aria-hidden="true">{Array.from({length:8},(_,n)=><i key={n} style={{transform:"rotate("+n*45+"deg)",animationDelay:n*.04+"s"}}/>)}</div>}{increment>0&&<span className="meter-gain">+{increment}</span>}</div>
        <div className="meter-text"><b>{m.name}</b><div className="vip-segments" role="meter" aria-label={m.name+' charge'} aria-valuemin={0} aria-valuemax={5} aria-valuenow={displayState.meters[i]}>{[0,1,2,3,4].map(n=><i className={n<displayState.meters[i]?'filled':''} key={displayState.rounds+'-'+n} style={{animationDelay:n*.10+'s'}}/>)}</div><small>{charged?'ACTIVATED':m.multiplier+'× · '+m.free+' free'}</small></div>
      </div>
    })}</div>
    {result?.activated.length? <div className="vip-event" key={displayState.rounds}><div className="vip-event-icon">{result.activated.map(n=><Jewel key={n} index={vipMeters.find(m=>m.name===n)!.id}/>)}</div><strong>{result.activated.join(' + ')} online</strong><small>VIP charge complete</small></div>:null}
    <div className={"vip-bezel"+(result?.anomaly?" anomaly-reveal":"")}>
      <div className="vip-lamps" aria-hidden="true">{Array.from({length:20},(_,i)=><i key={i} style={{animationDelay:i*.065+'s'}}/>)}</div>
      <div className="vip-reels" aria-label={"Four spinning reels, "+rows+" visible symbols each"} aria-busy={busy}>
        {[0,1,2,3].map(col=><div className={'vip-reel'+(rolling.includes(col)?' tumbling':'')} key={col}>
          <div className="vip-reel-window">
            {Array.from({length:rows},(_,i)=>i).map(row=><div className={'vip-symbol'+(hits.has(row*4+col)?' lit':near.includes(row*4+col)?' near-symbol':'')} key={row}><Jewel index={board[row*4+col]}/></div>)}
            {rolling.includes(col)&&<div className="vip-moving" aria-hidden="true">{Array.from({length:12},(_,j)=><div key={j}><Jewel index={(j+col)%6}/></div>)}</div>}
          </div>
        </div>)}
        {!busy&&!!result?.hits.length&&<svg className="vip-paylines" viewBox={'0 0 400 '+rows*100} preserveAspectRatio="none" aria-hidden="true">{result.hits.map((h,i)=><polyline key={i} points={h.cells.map(c=>((c%4)*100+50)+','+(Math.floor(c/4)*100+50)).join(' ')} fill="none" stroke={i?'#f8a7ff':'#81faff'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>)}</svg>}
      </div>
      <div className="vip-lamps" aria-hidden="true">{Array.from({length:20},(_,i)=><i key={i} style={{animationDelay:i*.065+'s'}}/>)}</div>
    </div>
    <div className="vip-result" role="status">{busy?'Reels in motion…':notice||(!result?'Choose your stake. '+(rows===3?'Five':'Six')+' active paylines.':result.paid? (jackpot?'JACKPOT · ':'')+'+'+result.paid+' CR'+(result.free?' · +'+result.free+' free spins':'')+(result.activated.length?' · '+result.activated.join(' + ')+' VIP bonus':''):near.length?'Two matching symbols · No payout':'No paying line')}{!busy&&result?.anomaly&&<span className="anomaly-message">✦ Four-corner resonance discovered!</span>}</div>
    <div className="console vip-console">
      <div><small>Practice CR</small><strong>{displayState.credits.toLocaleString()}</strong></div>
      <div><small>Stake</small><select aria-label="VIP stake" value={bet} disabled={busy||state.free>0} onChange={e=>setSaved({...saved,bet:Number(e.target.value)})}>{vipBets.map(n=><option key={n}>{n}</option>)}</select></div>
      <div><small>Free spins</small><strong>{displayState.free}</strong></div>
      <button className="fire" disabled={busy||(!state.free&&state.credits<bet)} onClick={()=>run()}>{busy?'Spinning':state.free?'Free spin':'Spin'}</button>
    </div>
    <div className="vip-tokens"><span>Collectibles</span>{rows===4&&<div><b>{displayState.anomalies??0}</b> Anomalies</div>}{['Orbit','Pulse','Jackpot'].map((n,i)=><div key={n}><b>{displayState.tokens[i]}</b> {n}</div>)}</div>
    <details><summary>Paytable & rules</summary><p>{rows===3?'Five paylines: three horizontal rows and two three-symbol diagonals.':'Six paylines: four horizontal rows and two four-symbol diagonals. Four equal corners uncover an Anomaly collectible; it has no payout.'} Four across pays once. Only the first two matching lines pay, evaluated top to bottom, then diagonals. Free spins use the same stake. VIP meters reward symbol appearances and paying matches.</p><table><thead><tr><th>Symbol</th><th>Weight</th><th>3 / free</th><th>4 / free</th></tr></thead><tbody>{symbols.map((s,i)=><tr key={s}><td><Jewel index={i}/></td><td>{weights[i]}%</td><td>{triples[i]}× / {tripleBonus[i]}</td><td>{fours[i]}× / {fourBonus[i]}</td></tr>)}</tbody></table></details>
    <button className="vip-reset" disabled={busy} onClick={reset}>Reset VIP practice</button>
    <div className="disclaimer">Separate browser-only practice balance · No cash value · Wallet unaffected</div>
  </div>
}
