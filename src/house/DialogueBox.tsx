import {useEffect,useState} from 'react'
import {fx} from '../games/Sound'
import type {Quest} from './quests'
export default function DialogueBox({speaker,quest,accepted,accept,close}:{speaker:{name:string;role:string;line:string;after:string};quest?:Quest;accepted:boolean;accept:()=>void;close:()=>void}){
 const [count,setCount]=useState(0)
 const line=speaker.line+'\n'+speaker.after
 useEffect(()=>{
  let i=0
  const timer=window.setInterval(()=>{i+=2;setCount(old=>Math.max(old,i));if(i%6===0)fx('voice');if(i>=line.length)clearInterval(timer)},24)
  return ()=>{clearInterval(timer);if('speechSynthesis' in window)speechSynthesis.cancel()}
 },[line])
 return <div className="npc-dialog live-dialog"><small>{speaker.role}</small><h2>{speaker.name}</h2>
 <p className="type-line" aria-label={line}>{line.slice(0,count)}</p>
 {quest&&<div className="quest-offer"><b>{quest.title}</b><p>{quest.description}</p>{accepted?<small>Added to your quest journal</small>:<button onClick={accept}>Accept quest · +{quest.reward} CR</button>}</div>}
 <div className="dialog-actions">{'speechSynthesis' in window&&<button onClick={()=>{speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(line))}}>Read aloud</button>}{count<line.length?<button onClick={()=>setCount(line.length)}>Show all</button>:null}<button className="primary" onClick={()=>{if('speechSynthesis' in window)speechSynthesis.cancel();close()}}>Continue</button></div></div>
}
