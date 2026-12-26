import {walkable,type Destination,type RoomId} from './places.ts'
export type ControlMode='desktop'|'mobile'
export const tourStops=[
  {id:'concierge',room:'reception',x:0,z:-.45,title:'Meet Vesper',line:'Welcome back, stranger. Oh, forgive me. I suppose you wouldn’t remember.',hint:'Come to the reception desk and speak to me.'},
  {id:'mobius',room:'reception',x:-3.1,z:4.1,title:'A curious resident',line:'That’s Möbius. Don’t mind him. He’s been here longer than most of us.',hint:'Follow me and say hello to the black cat.'},
  {id:'key',room:'reception',x:5.5,z:7.7,title:'Something left behind',line:'Oh! That looks familiar. Put it somewhere you can find it again.',hint:'Pick up the brass key near the sofas. It will appear in your hotbar.'},
  {id:'terminal',room:'reception',x:5.1,z:1.5,title:'Check in',line:'Your membership keeps your credits with you, even when you change devices.',hint:'Approach the membership terminal and open it. You may stay a guest.'},
  {id:'gaming',room:'reception',x:-9.4,z:-11.35,title:'The gaming floor',line:'Come along. The machines are just through here. The other lift leads to Lost & Found.',hint:'Approach the cyan door and enter the gaming floor.'},
  {id:'legacy',room:'gaming',x:0,z:-2.7,title:'FateL00p.exe',line:'Our oldest machine. It feels as though it remembers every visitor.',hint:'Follow me to the orbital cabinet. Open it to complete your orientation.'}
] as const satisfies readonly {id:Destination;room:RoomId;x:number;z:number;title:string;line:string;hint:string}[]
export type Stop=typeof tourStops[number]
export type Point={x:number;z:number}
export function advanceTour(step:number,id:Destination,room:RoomId){
  const stop=tourStops[step]
  return stop?.id===id&&stop.room===room?step+1:step
}
// Route a guide through the same collision map as the player. Half-unit grid.
export function guideRoute(room:RoomId,from:Point,to:Point):Point[]{
  const allowed=walkable(room),snap=(n:number)=>Math.round(n*2)
  const start=[snap(from.x),snap(from.z)], end=[snap(to.x),snap(to.z)]
  const k=(x:number,z:number)=>x+','+z
  const queue=[start], prev=new Map<string,number[]|null>([[k(...start as [number,number]),null]])
  let best=start,dist=Infinity
  for(let i=0;i<queue.length;i++){
    const [x,z]=queue[i],d=Math.hypot(x-end[0],z-end[1])
    if(d<dist){best=queue[i];dist=d}
    if(d===0)break
    for(const [u,v] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
      const key=k(u,v)
      if(!prev.has(key)&&allowed(u/2,v/2)){prev.set(key,[x,z]);queue.push([u,v])}
    }
  }
  const path:Point[]=[]
  let here:number[]|null=best
  while(here){path.push({x:here[0]/2,z:here[1]/2});here=prev.get(k(here[0],here[1]))??null}
  path.reverse();return path.slice(1)
}
export const dialogue={
 concierge:{name:'Vesper',role:'Concierge',line:'Welcome back, stranger. I keep the night register. You left six things behind last time.',after:'Start by the sofas. And if the cat recognizes you, try not to look surprised.'},
  mobius:{name:'Möbius',role:'Resident cat',line:'Möbius watches you for a long moment. Then he winks. Did he just…?',after:'You could swear you heard a very quiet “finally.”'},
  cipher:{name:'Cipher',role:'Machine technician',line:'You’re back? Huh. Your file says you’ve never checked in before. Must be a software bug.',after:'“If the screens start showing your reflection from the wrong angle, tell me. Or don’t.”'},
  lumi:{name:'Lumi',role:'Lost & Found attendant',line:'I keep the things people forget. Sometimes people forget things they haven’t lost yet.',after:'“Bring me your finds. We’ll see what belongs to you.”'},
  guest:{name:'Ione',role:'Guest',line:'I’ve been waiting for somebody for what feels like a century. Funny. I only checked in yesterday.',after:'She studies your face, then looks away.'}
}
