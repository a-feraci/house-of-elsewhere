import { useId } from 'react'

const names=['Flying saucer','Crescent moon','Starlight','Robot','Alien','Kiss','Crystal','Fracture','Seal']
const colors=['#5cffff','#ffcb68','#ff8acf','#94acff','#85ffc9','#ff537f','#54ffe9','#ff6589','#baa5ff']
const star='M32 3 Q35 28 58 32 Q35 36 32 61 Q29 36 6 32 Q29 28 32 3'
const drawings=[
  <g transform="rotate(-14 32 32)"><path d="M17 31a15 16 0 0 1 30 0"/><ellipse cx="32" cy="34" rx="28" ry="8"/><path fill="#112752" d="M9 38Q32 60 55 38Q32 46 9 38"/><path d="M22 24Q23 18 30 18M14 34h3m6 2h3m6 0h3m6 0h3m5-2h2" strokeWidth="3" fill="none"/></g>,
  <><path d="M40 6A26 26 0 1 0 57 43A24 24 0 0 1 40 6Z"/><path d={star} transform="translate(32 6) scale(.46)"/></>,
  <><path d={star}/><path d={star} transform="translate(40 -1) scale(.34)"/><path d={star} transform="translate(1 37) scale(.4)"/></>,
  <><path d="M32 10v10M5 28v14m54-14v14" strokeWidth="4"/><circle cx="32" cy="8" r="4"/><rect x="10" y="17" width="44" height="37" rx="12"/><rect x="15" y="23" width="34" height="18" rx="8" fill="#191639"/><path d="M24 30v4m16-4v4m-12 13h8" strokeWidth="4"/></>,
  <><path d="M32 58C18 57 5 32 10 19C17 0 47 0 54 19C59 32 46 57 32 58Z"/><path fill="#091031" d="M15 26Q29 28 29 41Q15 41 15 26M49 26Q35 28 35 41Q49 41 49 26"/><path d="M29 48h6"/></>,
  <g transform="rotate(-12 32 32)"><path d="M3 31C16 24 20 9 32 20C44 9 48 24 61 31Q32 67 3 31Z"/><path d="M4 31Q18 32 26 28Q32 31 38 28Q46 32 60 31Q32 42 4 31" fill="#4a0520"/><path d="M20 40q7 5 13 4" fill="none"/></g>,
  <><path d="M32 3L49 20 44 48 32 61 15 44 16 17Z"/><path d="M16 17L27 24 32 3 39 25 49 20 39 25 32 61 27 24 39 25" fill="#126e95"/></>,
  <path d="M40 3L12 36 28 35 20 61 54 25 36 27Z"/>,
  <><path fill="none" d="M32 5L55 32 32 59 9 32Z M32 13L47 32 32 51 17 32Z"/><path d={star} transform="translate(19 19) scale(.4)"/></>
]
export function Jewel({index}:{index:number}){
  const id=useId()
  return <svg className="jewel" viewBox="0 0 64 64" role="img" aria-label={names[index]} style={{color:colors[index]}}>
    <defs><linearGradient id={id} x2=".35" y2="1"><stop stopColor="white"/><stop offset=".4" stopColor="currentColor"/><stop offset="1" stopColor="#652aab"/></linearGradient></defs>
    <g fill={'url(#'+id+')'} stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">{drawings[index]}</g>
  </svg>
}
