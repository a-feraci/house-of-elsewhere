import type {Penny} from './places'
export const machines={
  moon:{symbols:['🌙','🥛','⭐','☁️','🪐'],rule:'Any pair pays 1 CR. Three alike pay 12 CR.'},
  berry:{symbols:['🍒','🍓','🍇','🍑','🍋'],rule:'Two cherries pay 5 CR. Any triple pays 10 CR.'},
  bell:{symbols:['🔔','🗝️','🧳','🕰️','💌'],rule:'A twin at both ends pays 3 CR. Three bells pay 40 CR.'}
}
export function pennyPay(id:Penny,[a,b,c]:number[]){
  const triple=a===b&&b===c
  if(id==='moon')return triple?12:new Set([a,b,c]).size===2?1:0
  if(id==='berry')return triple?10:[a,b,c].filter(v=>v===0).length===2?5:0
  return triple&&a===0?40:a===c?3:0
}
