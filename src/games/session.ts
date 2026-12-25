import { start, type Session } from './rules'
const key='elsewhere.practice.v1'
export function loadSession():Session{
  try {
    const saved=JSON.parse(sessionStorage.getItem(key)??'null')
    if(saved && Number.isSafeInteger(saved.credits)&&saved.credits>=0&&[10,20,50].includes(saved.bet)
      &&Object.keys(start()).every(k=>k in saved))return saved
  }catch { /* Memory-only play is still available */ }
  return start()
}
export function persist(next:Session){
  try{sessionStorage.setItem(key,JSON.stringify(next))}catch{ /* Keep the in-memory session */ }
}
