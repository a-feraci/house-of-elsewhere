import type { Progress,Destination } from './places.ts'
export const quests=[
 {id:'arrival',type:'Main story',title:'Welcome back, stranger',description:'Complete Vesper’s orientation.',reward:30,npc:null,done:(p:Progress)=>p.tourDone},
 {id:'fragments',type:'Main story',title:'Pieces of a stranger',description:'Complete orientation and recover three different memories.',reward:50,npc:null,done:(p:Progress)=>p.tourDone&&p.found.length>=3},
 {id:'archive',type:'Main story',title:'The lost register',description:'Find all six memories and speak with Lumi.',reward:100,npc:null,done:(p:Progress)=>p.tourDone&&p.found.length===6&&p.talked.includes('lumi')},
 {id:'cat',type:'Side quests',title:'A cat knows',description:'Find the brass key that Möbius seems to recognize.',reward:25,npc:'mobius',done:(p:Progress)=>p.found.includes('key')},
 {id:'glitch',type:'Side quests',title:'Signal interference',description:'Clear Signal Lock for Cipher.',reward:40,npc:'cipher',done:(p:Progress)=>p.arcadeClears.includes('signal')},
 {id:'thread',type:'Side quests',title:'A thread out of time',description:'Find the violet thread for Lumi.',reward:30,npc:'lumi',done:(p:Progress)=>p.found.includes('thread')},
 {id:'stranger',type:'Side quests',title:'The familiar face',description:'Discover the folded receipt for Ione.',reward:25,npc:'guest',done:(p:Progress)=>p.found.includes('note')}
] as const
export type Quest=typeof quests[number]
export function questStatus(q:Quest,p:Progress){
 if(p.questClaimed.includes(q.id))return 'Claimed'
 if(q.npc&&!p.questAccepted.includes(q.id))return 'Locked'
 return q.done(p)?'Ready':'In progress'
}
export function offered(id:Destination){return quests.find(q=>q.npc===id)}
