export const games = { legacy:'FateL00p.exe', neon:'Neon Circuit', quantum:'Quantum Fracture' }
export type Game = keyof typeof games
export const symbols = ['🛸','🌙','✨','🤖','👽','💋']
export const weights = [28,24,22,16,8,2]
export const triples = [2,2.2,2.5,3,4,7]
export const fours = [4,5,6,7,9,16]
export const tripleBonus = [0,0,1,1,1,3]
export const fourBonus = [1,1,1,3,3,5]
const lines = [[0,1,2,3],[4,5,6,7],[8,9,10,11],[0,5,10],[3,6,9]]
export function spin(random=Math.random){
  return Array.from({length:12},()=>{
    let n=random()*100
    return weights.findIndex(w=>(n-=w)<0)
  })
}
export function score(board:number[],bet:number){
  let win=0, bonus=0
  const hits:number[]=[]
  for(const line of lines){
    const same=(ids:number[])=>ids.every(i=>board[i]===board[ids[0]])
    const match=same(line)?line:same(line.slice(0,3))?line.slice(0,3):
      line.length===4&&same(line.slice(1))?line.slice(1):[]
    if(!match.length)continue
    const s=board[match[0]]
    win+=Math.round(bet*(match.length===4?fours:triples)[s])
    bonus+=(match.length===4?fourBonus:tripleBonus)[s]
    hits.push(...match)
  }
  return {win,bonus,hits}
}

export function shuffle(size:number,random=Math.random){
  const deck=Array.from({length:size},(_,i)=>i)
  for(let i=size-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return deck
}
export const ranks='23456789TJQKA'
export const suits='♣♦♠♥'
export const hands=['No paying hand','Jacks or better','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush','Royal flush']
export const pays=[0,1,2,3,4,6,9,25,50,250]
export function evaluate(cards:number[]){
  const values=cards.map(c=>c%13).sort((a,b)=>a-b)
  const groups=[...new Set(values)]
  const count=(v:number)=>values.filter(x=>x===v).length
  const flush=cards.every(c=>Math.floor(c/13)===Math.floor(cards[0]/13))
  const straight=groups.length===5&&(values[4]-values[0]===4||values.join()==='0,1,2,3,12')
  if(straight&&flush)return values[0]===8?9:8
  if(groups.some(v=>count(v)===4))return 7
  if(groups.length===2)return 6
  if(flush)return 5
  if(straight)return 4
  if(groups.some(v=>count(v)===3))return 3
  if(groups.length===3)return 2
  return groups.some(v=>v>=9&&count(v)===2)?1:0
}
// Gross return per safe pick, in tenths of the stake.
export const ladder=[0,12,17,24,36,58,101,202,505,2020]
export function start(){
  return {
    credits:500, bet:10, free:0,
    reels:[1,3,0,5,2,4,5,0,3,1,0,2], hits:[] as number[],
    cards:[] as number[], held:[] as number[], drawing:false,
    traps:[] as number[], picks:[] as number[], active:false,
    result:{legacy:'Five lines • Match three or four',neon:'Deal five cards to begin',quantum:'Find the crystals • Avoid three fractures'},
    history:[] as string[]
  }
}
export type Session=ReturnType<typeof start>
export function play(old:Session,g:Game,i=-1,random=Math.random){
  const s=structuredClone(old)
  const bet=s.bet
  const finish=(label:string,win:number,cost=bet)=>{
    s.credits+=win
    const delta=win-cost
    s.result[g]=label+(win?'  ·  '+win+' CR paid':'')
    s.history.unshift(games[g]+'  /  '+label+'  /  '+(delta>0?'+':'')+delta+' CR')
    s.history.length=Math.min(8,s.history.length)
  }
  const ongoing=g==='neon'?s.drawing:g==='quantum'?s.active:s.free>0
  if(!ongoing){
    if(s.credits<bet||i!==-1)return old
    s.credits-=bet
  }
  if(g==='legacy'){
    if(ongoing)s.free--
    s.reels=spin(random)
    const {win,bonus,hits}=score(s.reels,bet)
    s.free+=bonus
    s.hits=hits
    finish((win?'Line win':'No match')+(bonus?' • +'+bonus+' free':''),win,ongoing?0:bet)
  }else if(g==='neon'){
    if(!s.drawing){
      s.cards=shuffle(52,random).slice(0,10)
      s.held=[]
      s.drawing=true
      s.result.neon='Tap cards to hold, then draw once'
    }else if(i>=0&&i<5){
      s.held=s.held.includes(i)?s.held.filter(x=>x!==i):[...s.held,i]
    }else{
      let next=5
      s.cards=s.cards.slice(0,5).map((c,j)=>s.held.includes(j)?c:s.cards[next++])
      s.drawing=false
      const rank=evaluate(s.cards)
      finish(hands[rank],bet*pays[rank])
    }
  }else if(!s.active){
    s.active=true
    s.picks=[]
    s.traps=shuffle(12,random).slice(0,3)
    s.result.quantum='Choose a sealed tile'
  }else if(i===-1&&s.picks.length){
    s.active=false
    finish('Banked',bet*ladder[s.picks.length]/10)
  }else if(i>=0&&i<12&&!s.picks.includes(i)){
    s.picks.push(i)
    if(s.traps.includes(i)){
      s.active=false
      finish('Fracture • Round lost',0)
    }else if(s.picks.length===9){
      s.active=false
      finish('Perfect sweep',bet*ladder[9]/10)
    }else s.result.quantum='Safe • Bank or pick again'
  }
  return s
}
