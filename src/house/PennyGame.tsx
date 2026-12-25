import {useEffect,useRef,useState} from 'react'
import {machines,pennyPay} from './penny'
import {names,type Penny} from './places'
import {fx} from '../games/Sound'

export default function PennyGame({id,balance,spin,refill}:{id:Penny;balance:number;spin?:()=>Promise<{reels:number[];paid:number}|null>;refill?:(amount:number)=>void}){
  const [reels,setReels]=useState([0,1,2])
  const [result,setResult]=useState('1 CR per spin')
  const [rolling,roll]=useState(false)
  const timer=useRef(0)
  useEffect(()=>()=>clearTimeout(timer.current),[])
  async function play(){
    if(rolling||balance<1)return
    roll(true)
    const values=Array.from({length:3},()=>Math.floor(Math.random()*5))
    const out=spin?await spin():{reels:values,paid:pennyPay(id,values)}
    if(!out){roll(false);return}
    if(!spin)refill?.(balance-1+out.paid)
    fx('spin')
    setReels(out.reels)
    timer.current=window.setTimeout(()=>{
      roll(false)
      if(out.paid>1)fx('win')
      setResult(out.paid?'Paid '+out.paid+' CR · Net '+(out.paid-1)+' CR':'No match · −1 CR')
    },matchMedia('(prefers-reduced-motion: reduce)').matches?0:960)
  }
  return <div className={'machine penny '+id+(rolling?' rolling':'')}>
    <div className="marquee"><small>Penny arcade · 1 CR</small><h2>{names[id]}</h2></div>
    <div className="glass reels">{reels.map((v,i)=><span key={i}>{machines[id].symbols[v]}</span>)}</div>
    <p role="status">{rolling?'Spinning…':result}</p>
    <div className="console"><div><small>{spin?'Wallet':'Practice'} CR</small><strong>{balance}</strong></div>
      <button className="fire" disabled={rolling||!balance} onClick={play}>Spin · 1 CR</button>
    </div>
    {!spin&&!balance&&!rolling&&<button onClick={()=>refill?.(500)}>Refill practice credits</button>}
    <p>{machines[id].rule}</p>
    <div className="disclaimer">One center line · Returns include stake · No cash value</div>
  </div>
}
