import {settings,normalizeStyle} from "./style.ts"
export type RoomId='reception'|'gaming'|'prizes'
export const rooms={reception:'Reception',gaming:'Gaming floor',prizes:'Lost & Found'}
export const pennies=['moon','berry','bell'] as const
export type Penny=typeof pennies[number]
export const items={
  key:['Room zero','A brass key with a warm tooth. “If the room is missing, slip the key under the door.”'],
  note:['Carbon copy','A receipt for one extra minute, signed by you. The date is tomorrow.'],
  echo:['Voice chip','The recording is almost silent. Then the concierge whispers, “Don’t let them hear you remember.”'],
  token:['Two-headed token','One side shows the House. The other shows the same building underwater.'],
  thread:['Loose thread','A violet thread leads out of a plush rabbit’s paw. Pull it and the elevator dings.'],
  tag:['Luggage tag','The return address reads “Wherever you were going before you came here.”']
}
export const prizes={
  bunny:['Velvet Hare','A lilac plush with one stitched star. It listens through both ears.',1],
  cat:['Static Cat','The little black cat purrs in dial tones.',3],
  duck:['Assistant Manager','A gold rubber duck with veto power over the weather.',5],
  star:['Spare midnight','A fallen star that keeps a minute in reserve.',6]
} as const
export type Find=keyof typeof items
export type Prize=keyof typeof prizes
export type Destination=Find|Penny|'concierge'|'terminal'|'gaming'|'reception'|'legacy'|'neon'|'quantum'|'elevator'|'counter'|'mobius'|'cipher'|'lumi'|'guest'|'echoMatch'|'signal'|'astral'|'dice'
export const names:Record<Destination,string>={
  concierge:'Concierge',terminal:'Membership',gaming:'Gaming floor',reception:'Reception',elevator:'House elevator',counter:'Claim prizes',
  legacy:'FateL00p.exe',neon:'Neon Circuit',quantum:'Quantum Fracture',moon:'Moon Milk',berry:'Cherry Hex',bell:'Bellhop',
  echoMatch:'Echo Match',signal:'Signal Lock',astral:'Astral Wheel',dice:'Binary Dice',mobius:'Möbius',cipher:'Cipher',lumi:'Lumi',guest:'Ione',
  key:'Brass key',note:'Folded receipt',echo:'Voice chip',token:'Silver token',thread:'Violet thread',tag:'Luggage tag'
}
export type Target={id:Destination;x:number;z:number;radius:number}
export const spots:Record<RoomId,Target[]>={
  reception:[
    {id:'concierge',x:0,z:-5,radius:5.2},{id:'terminal',x:6.5,z:1.5,radius:2.4},
    {id:'elevator',x:-9.4,z:-13,radius:3.3},
    ...pennies.map((id,i)=>({id,x:-9.6,z:1.6+i*2.75,radius:2.05})),
    {id:'mobius',x:-3.6,z:5.4,radius:1.9},{id:'guest',x:-6.9,z:-4.9,radius:1.6},{id:'key',x:6.8,z:8,radius:1.65},{id:'note',x:-5,z:-8,radius:1.65}],
  gaming:[
    {id:'elevator',x:0,z:13.7,radius:2.35},{id:'legacy',x:0,z:-4.2,radius:2.8},
    ...([-7,0,7].flatMap((z,i)=>[{id:(['neon','echoMatch','signal'] as const)[i],x:-6.3,z,radius:2.3},{id:(['quantum','astral','dice'] as const)[i],x:6.3,z,radius:2.3}])),
    {id:'cipher',x:-4,z:8,radius:1.8},{id:'echo',x:10,z:10,radius:1.65},{id:'token',x:-5,z:-11,radius:1.65}],
  prizes:[{id:'counter',x:0,z:-2,radius:3.5},{id:'elevator',x:0,z:13.7,radius:2.35},
    {id:'lumi',x:5.1,z:.2,radius:1.9},{id:'thread',x:-8,z:0,radius:1.65},{id:'tag',x:7,z:-8,radius:1.65}]
}
export function nearest(room:RoomId,x:number,z:number,found:Find[]=[]){
  let near:Destination|null=null,distance=Infinity
  for(const t of spots[room]){
    if(found.includes(t.id as Find))continue
    const d=Math.hypot(x-t.x,z-t.z)
    if(d<t.radius&&d<distance){near=t.id;distance=d}
  }
  return near
}
export const otherFloors=(room:RoomId)=>(Object.keys(rooms) as RoomId[]).filter(id=>id!==room)
export const defaultLook={...settings,shape:'Curved',skin:'#d99572',hair:'#ff3c8d',style:'Twin buns',outfit:'Cyberline',eyes:'#41b7bd',carry:'' as Prize|'',carryClue:'' as Find|''}
export type Look=typeof defaultLook
export type InventoryItem=Find|Prize
export type Slot=InventoryItem|null
export const inventoryName=(id:InventoryItem)=>id in items?items[id as Find][0]:prizes[id as Prize][0]
export const inventoryIcon:Record<InventoryItem,string>={key:'🗝',note:'📜',echo:'◉',token:'◈',thread:'🧵',tag:'🏷',bunny:'🐇',cat:'🐈‍⬛',duck:'🐤',star:'✦'}
export function slotsFor(found:Find[],owned:Prize[],raw?:unknown):Slot[]{
  const valid=new Set<InventoryItem>([...found,...owned]), used=new Set<InventoryItem>()
  const source=Array.isArray(raw)?raw:[...found,...owned]
  return Array.from({length:5},(_,i)=>{
    const id=source[i] as InventoryItem
    if(!valid.has(id)||used.has(id))return null
    used.add(id);return id
  })
}
export function addSlot(slots:Slot[],id:InventoryItem):Slot[]{
  if(slots.includes(id)||!slots.includes(null))return slots
  const next=[...slots];next[next.indexOf(null)]=id;return next
}
export function assignSlot(slots:Slot[],index:number,id:Slot):Slot[]{
  if(index<0||index>=5)return slots
  const next=slots.map(x=>x===id?null:x);next[index]=id;return next
}
export function fresh(){
  return {look:defaultLook,found:[] as Find[],owned:[] as Prize[],visited:['reception'] as RoomId[],seen:[] as Destination[],slots:Array<Slot>(5).fill(null),tourDone:false,talked:[] as Destination[],questAccepted:[] as string[],questClaimed:[] as string[],arcadeClears:[] as string[],wardrobe:[] as string[]}
}
export type Progress=ReturnType<typeof fresh>
export function readProgress(key:string):Progress{
  try{
    const data=JSON.parse(localStorage.getItem(key)??'null')
    if(data?.look&&['found','owned','visited','seen'].every(k=>Array.isArray(data[k])))return {...fresh(),...data,slots:slotsFor(data.found,data.owned,data.slots),tourDone:data.tourDone===true,look:{...defaultLook,...normalizeStyle(data.look),headwear:data.look.headwear??(['Halo','Kitty ears','Headset'].includes(data.look.accessory)?data.look.accessory:'None'),facewear:data.look.facewear??(['Visor','Chrome visor'].includes(data.look.accessory)?data.look.accessory:'None')}}
  }catch{ /* private browsing */ }
  return fresh()
}

export function walkable(room:RoomId){
  const gaming=room==='gaming',prizes=room==='prizes'
  const bounds=prizes?[-3,-1,1,3].map(x=>({x,z:-4.1,r:1.68})):gaming?[{x:0,z:-6.3,r:3.25},...[-7,0,7].flatMap(z=>[{x:-8.4,z,r:1.4},{x:8.4,z,r:1.4}])]:[...pennies.map((_,i)=>({x:-10.8,z:1.6+i*2.75,r:1.13})),{x:0,z:-5,r:3.85},{x:6.5,z:1.5,r:1.05},{x:-7.3,z:9.1,r:1.4},{x:9,z:6,r:1.8},{x:9,z:10,r:1.8}]
  const allowed=(x:number,z:number)=>Math.abs(x)<13.25&&z>-14.1&&z<15&&bounds.every(o=>Math.hypot(x-o.x,z-o.z)>o.r)
  return allowed
}
