import { spin, triples, fours, tripleBonus, fourBonus } from './rules.ts'

export const vipMeters = [
  { id:2, name:'Starlight', thresholds:[3,6], multiplier:3, free:1 },
  { id:4, name:'Alien', thresholds:[2,4], multiplier:6, free:2 },
  { id:3, name:'Robot', thresholds:[2,4], multiplier:10, free:3 },
  { id:0, name:'Orbital', thresholds:[4,7], multiplier:15, free:5 },
] as const
export const vipBets=[5,10,15,20,25]
export const paylines=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[0,5,10],[3,6,9]]
export const expandedPaylines=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[0,5,10,15],[3,6,9,12]]
export function vipBoard(rows:3|4,random=Math.random){return rows===3?spin(random):[...spin(random),...spin(random).slice(0,4)]}
export type VipState={credits:number;free:number;meters:number[];tokens:number[];rounds:number;anomalies?:number}
export const newVip=():VipState=>({credits:222,free:0,meters:[0,0,0,0],tokens:[0,0,0],rounds:0})
export type Hit={cells:number[];symbol:number;paid:number;free:number}

export function vipScore(board:number[],bet:number){
  const hits:Hit[]=[]
  for(const line of (board.length===16?expandedPaylines:paylines)){
    const same=(cells:number[])=>cells.every(i=>board[i]===board[cells[0]])
    const cells=same(line)?line:same(line.slice(0,3))?line.slice(0,3):
      line.length===4&&same(line.slice(1))?line.slice(1):[]
    if(!cells.length)continue
    const symbol=board[cells[0]], four=cells.length===4
    hits.push({cells,symbol,paid:Math.round(bet*(four?fours:triples)[symbol]),free:(four?fourBonus:tripleBonus)[symbol]})
  }
  return hits.slice(0,2)
}
export function vipSpin(old:VipState,bet:number,board=spin()){
  if(!vipBets.includes(bet)||(!old.free&&old.credits<bet)||![12,16].includes(board.length)||board.some(n=>!Number.isInteger(n)||n<0||n>5))return null
  const hits=vipScore(board,bet)
  const cost=old.free?0:bet
  let paid=hits.reduce((n,h)=>n+h.paid,0), free=hits.reduce((n,h)=>n+h.free,0)
  const tokens=[...old.tokens]
  for(const hit of hits)tokens[hit.symbol===5?2:hit.symbol>=3?1:0]++
  const activated:string[]=[],charge:number[]=[]
  const meters=vipMeters.map((meter,i)=>{
    const count=board.filter(n=>n===meter.id).length
    const increment=meter.thresholds.filter(n=>count>=n).length+
      hits.filter(h=>h.symbol===meter.id).reduce((n,h)=>n+h.cells.length-2,0)
    charge.push(Math.min(3,increment))
    const next=Math.min(5,old.meters[i]+Math.min(3,increment))
    if(next===5){paid+=bet*meter.multiplier;free+=meter.free;activated.push(meter.name);return 0}
    return next
  })
  // A rare four-corner resonance is a collectible only; it pays no extra credits.
  const anomaly=board.length===16&&[3,12,15].every(i=>board[i]===board[0])
  return {board,hits,paid,free,cost,activated,charge,anomaly,next:{credits:old.credits-cost+paid,free:old.free-(old.free?1:0)+free,meters,tokens,rounds:old.rounds+1,anomalies:(old.anomalies??0)+(anomaly?1:0)}}
}

// Report a naturally occurring two-of-three pattern on losing boards; never alter the draw.
export function nearLine(board:number[],bet:number):number[]{
  if(vipScore(board,bet).length)return []
  const lines=board.length===16?expandedPaylines:paylines
  for(const line of lines)for(const ids of [line.slice(0,3),...(line.length===4?[line.slice(1)]:[])]){
    const s=board[ids[0]]
    if(s===board[ids[1]]&&s!==board[ids[2]])return ids.slice(0,2)
  }
  return []
}
export function simulateVip(rows:3|4,bet:number,rounds:number,seed=77){
  let state={...newVip(),credits:1e9},staked=0,paid=0,base=0,hits=0,freeUsed=0,freeAwarded=0
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<rounds;i++){
    const board=vipBoard(rows,random),r=vipSpin(state,bet,board)
    if(!r)throw Error('Invalid simulation input')
    base+=r.hits.reduce((n,h)=>n+h.paid,0);if(r.hits.length)hits++
    staked+=r.cost;paid+=r.paid;freeUsed+=r.cost===0?1:0;freeAwarded+=r.free;state=r.next
  }
  return {rounds,staked,paid,baseRtp:100*base/(rounds*bet),observedRtp:staked?100*paid/staked:null,hitRate:100*hits/rounds,freeUsed,freeAwarded,queued:state.free}
}
