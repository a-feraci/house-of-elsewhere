import {useEffect,useRef,useState} from 'react'
import {fx} from './Sound'
import {shuffle} from './rules'
import {arcadeNames,drawIndex,type ArcadeId} from './arcadeRules'
const glyphs=['◈','✦','☾','⚡']
export default function ArcadeCabinet({id,onClear}:{id:ArcadeId;onClear:()=>void}){
 const [deck,setDeck]=useState(()=>shuffle(8).map(n=>n%4))
 const [open,setOpen]=useState<number[]>([]),[matched,setMatched]=useState<number[]>([])
 const [code,setCode]=useState(()=>shuffle(4).slice(0,3)),[input,setInput]=useState<number[]>([])
 const [revealed,setRevealed]=useState(true),[result,setResult]=useState(''),[roll,setRoll]=useState<number[]>([]),[wheel,setWheel]=useState(0)
 const [turns,setTurns]=useState(0),[spinning,setSpinning]=useState(false)
 const timer=useRef<number|undefined>(undefined)
 useEffect(()=>()=>clearTimeout(timer.current),[])
 function clear(label:string){setResult(label);fx('win');onClear()}
 function choose(i:number){
 if(matched.includes(i)||open.includes(i)||open.length>=2)return
 fx('tap');if(open.length===0){setOpen([i]);return}
 const a=open[0];setOpen([a,i]);setTurns(n=>n+1)
 if(deck[a]===deck[i]){const next=[...matched,a,i];setMatched(next);setOpen([]);if(next.length===8)clear('All echoes recovered.')}
 }
 function signal(i:number){
 if(revealed||input.length===3)return
 const next=[...input,i];setInput(next);fx('tap')
 if(next.length===3){if(next.every((n,j)=>n===code[j]))clear('Signal synchronized.');else{setResult('Signal mismatch. Reveal and try again.');fx('break')}}
 }
 function spin(n:number){
  if(spinning)return
  const actual=drawIndex(4),angle=[45,315,135,225][actual]
  setSpinning(true);setResult('Wheel spinning…');setWheel(x=>x+1080+((angle-x%360+360)%360));fx('spin')
  timer.current=window.setTimeout(()=>{setSpinning(false);setResult('Result: '+glyphs[actual]+(n===actual?' · Match!':' · No match'));if(n===actual){fx('win');onClear()}},matchMedia('(prefers-reduced-motion: reduce)').matches?0:950)
 }
 function dice(n:number){const d=[1+drawIndex(6),1+drawIndex(6)],sum=d[0]+d[1];setRoll(d);fx('deal');setResult(sum===7?'Seven · Draw':(n===0?sum<7:sum>7)?'Correct · Match!':'No match');if(sum!==7&&(n===0?sum<7:sum>7))onClear()}
 function reset(){setDeck(shuffle(8).map(n=>n%4));setMatched([]);setOpen([]);setTurns(0);setCode(shuffle(4).slice(0,3));setInput([]);setRevealed(true);setResult('');setRoll([])}
 return <div className="arcade-cabinet"><h2>{arcadeNames[id]}</h2><p>Free play · no stake · no account wallet transactions</p>
 {id==='echoMatch'?<><p>Recover the four pairs. {turns} attempts.</p><div className="echo-grid">{deck.map((n,i)=><button key={i} disabled={matched.includes(i)||open.includes(i)||open.length===2} className={matched.includes(i)?'matched':''} onClick={()=>choose(i)}>{matched.includes(i)||open.includes(i)?glyphs[n]:'?'}</button>)}</div>{open.length===2&&<button onClick={()=>setOpen([])}>Turn cards over</button>}</>:id==='signal'?<><p>Memorize the three symbols, hide them, then repeat the sequence.</p><div className="signal-code">{(revealed?code:input).map((n,i)=><span key={i}>{glyphs[n]}</span>)}</div>{revealed?<button onClick={()=>{setRevealed(false);setInput([]);setResult('')}}>Hide sequence</button>:<div className="arcade-buttons">{glyphs.map((g,i)=><button key={g} onClick={()=>signal(i)}>{g}</button>)}</div>}{input.length===3&&<button onClick={()=>{setRevealed(true);setInput([])}}>Reveal sequence</button>}</>:id==='astral'?<><p>Pick one of four equal-probability symbols. Each has a 25% chance.</p><div className="astral-stage"><div className="astral-pointer" aria-hidden="true">▼</div><div className="astral-wheel" style={{transform:'rotate('+wheel+'deg)'}}>{glyphs.map(g=><span key={g}>{g}</span>)}</div></div><div className="arcade-buttons">{glyphs.map((g,i)=><button disabled={spinning} key={g} onClick={()=>spin(i)}>{g}</button>)}</div></>:<><p>Predict the total of two fair six-sided dice. Seven is a draw.</p><div className="dice-display">{roll.length?roll.map((d,i)=><span key={i}>{'⚀⚁⚂⚃⚄⚅'[d-1]}</span>):'⚄ ⚃'}</div><div className="arcade-buttons"><button onClick={()=>dice(0)}>Low · 2–6</button><button onClick={()=>dice(1)}>High · 8–12</button></div></>}
 <p role="status">{result||'Ready to play.'}</p><button disabled={spinning} onClick={reset}>Restart</button></div>
}
