import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { items, names, prizes, rooms, spots } from './places'
import type { Look, Prize, Progress, RoomId } from './places'
import {person,release} from './people'
import './house.css'

type Save={data:Progress;update:(patch:Partial<Progress>)=>void}
export function Rewards({data,update,claim=false}:Save&{claim?:boolean}){
  return <div className="souvenirs">{(Object.keys(prizes) as Prize[]).map(id=>{
    const [name,text,need]=prizes[id],owned=data.owned.includes(id),held=data.look.carry===id
    if(!claim&&!owned)return null
    return <article key={id}>
      <strong>{name}</strong><p>{text}</p>
      {owned?<button onClick={()=>update({look:{...data.look,carry:held?'':id}})}>{held?'Put away':'Carry'}</button>:
      <button disabled={data.found.length<need} onClick={()=>update({owned:[...data.owned,id],look:{...data.look,carry:id}})}>{data.found.length>=need?'Claim & carry':need+' finds needed'}</button>}
    </article>
  })}</div>
}
function Mirror({look}:{look:Look}){
  const host=useRef<HTMLDivElement>(null)
  const refresh=useRef<((next:Look)=>void)|null>(null)
  useEffect(()=>{
    const el=host.current!
    let renderer:T.WebGLRenderer
    try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{return}
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,2/3,.1,10)
    camera.position.set(0,1.08,3.85);camera.lookAt(0,.95,0)
    renderer.setSize(320,480,false);el.appendChild(renderer.domElement)
    let model:ReturnType<typeof person>|undefined
    const lamp=new T.DirectionalLight(0xffe7dc,2.15);lamp.position.set(1,3,4)
    scene.add(lamp,new T.HemisphereLight(0xfff5ff,0xb4aaff,1.85))
    let frame=0
    const draw=(t:number)=>{
      if(!model)return
      model.group.rotation.y=.38*Math.sin(t*.001)
      model.pose(t,false);renderer.render(scene,camera)
      frame=requestAnimationFrame(draw)
    }
    refresh.current=next=>{
      if(model)release(model.group)
      model=person(next);scene.add(model.group)
      renderer.render(scene,camera)
      if(!frame&&!matchMedia('(prefers-reduced-motion: reduce)').matches)frame=requestAnimationFrame(draw)
    }
    return ()=>{
      refresh.current=null
      cancelAnimationFrame(frame)
      if(model)release(model.group)
      renderer.dispose();renderer.domElement.remove()
    }
  },[])
  useEffect(()=>{refresh.current?.(look)},[look])
  return <div className="mirror" ref={host} aria-label="Character preview"/>
}
export function Chart({room,data,position,guide=false}:{room:RoomId;data:Progress;position?:{x:number;z:number};guide?:boolean}){
  const known=spots[room].filter(t=>t.id in items?data.found.includes(t.id as keyof typeof items):guide||data.seen.includes(t.id))
  const ids=[...new Set(known.map(t=>t.id))]
  return <div className="atlas">
    <svg viewBox="-15 -16 30 32" aria-label={rooms[room]+' map'}>
      <path d="M0 -16V16M-15 0H15" stroke="#d6c7ff33" strokeWidth=".12" strokeDasharray=".5 .5"/>
      <g stroke="#dfbd8966" strokeWidth=".16" fill="#d0c8ff0d">
        <path d="M-14 -15H14V15H-14Z M-2 14V1H2V14" fill="none"/>
        {room==='reception'?<>
          <circle cx="0" cy="-5" r="3.8"/><circle cx="6.5" cy="1.5" r="1"/>
          <path d="M-12 -15v3h5v-3M7 -15v3h5v-3M-12 1v7h2v-7Z M7 5h4v1H7Z M7 10h4v1H7Z"/>
        </>:room==='gaming'?<>
          <circle cx="0" cy="-6" r="3.3"/>
          {[-8.4,8.4].flatMap(x=>[-7,0,7].map(z=><circle key={x+','+z} cx={x} cy={z} r="1.5"/>))}
        </>:<rect x="-4" y="-5" width="8" height="2"/>}
      </g>
      {known.map(({x,z,id})=><g key={id+z} transform={'translate('+x+' '+z+')'}>
        <circle r=".95" fill={id in items?'#9aebdc':'#fed19e'}/>
        <text y=".41" textAnchor="middle" fill="#170d26" fontSize="1.26">{ids.indexOf(id)+1}</text>
      </g>)}
      {position&&<circle cx={position.x} cy={position.z} r=".6" fill="#ff4899" stroke="white" strokeWidth=".17"/>}
    </svg>
    <div>{position&&<b>● You</b>}{!ids.length&&<p>Locations appear as you approach them.</p>}{ids.map((id,i)=><div key={id}>{i+1} · {names[id]}</div>)}</div>
  </div>
}
const pages=['Map','Inventory','Style','Settings']
export default function Menu({room,data,update,position,sound,view,toggleView}:Save&{
 room:RoomId;position:{x:number;z:number};sound:React.ReactNode;view:string;toggleView:()=>void
}){
  const [tab,page]=useState('Map')
  const [floor,show]=useState(room)
  const look=data.look
  const edit=(patch:Partial<Look>)=>update({look:{...look,...patch}})
  return <div className="folio">
    <nav>{pages.map(p=><button key={p} aria-pressed={p===tab} onClick={()=>page(p)}>{p}</button>)}</nav>
    {tab==='Map'?<>
      <h2>{rooms[floor]}</h2>
      <div className="floors">{(Object.keys(rooms) as RoomId[]).map(id=><button disabled={!data.visited.includes(id)} key={id} aria-pressed={floor===id} onClick={()=>show(id)}>{data.visited.includes(id)?rooms[id]:'? ? ?'}</button>)}</div>
      <Chart room={floor} data={data} position={floor===room?position:undefined}/>
      <p>Move with WASD or the arrows. Press E or tap the prompt to interact. {floor==='reception'?'Find the penny machines on the left. The far doors lead to games on the left and prizes on the right.':floor==='gaming'?'Poker is on the left, reels ahead and crystals on the right. Return behind you.':'Go straight to the counter. The return lift is behind you.'}</p>
    </>:tab==='Inventory'?<>
      <h2>Things that followed you</h2><strong>{data.found.length} / 6 clues · {data.owned.length} / 4 prizes</strong>
      <Rewards data={data} update={update}/>
      {data.found.map(id=><details key={id}><summary>{items[id][0]}</summary><p>{items[id][1]}</p></details>)}
      <p>Look for gold sparks near the floor. Take your finds to Lost & Found via the right lift in reception.</p>
    </>:tab==='Style'?<div className="wardrobe">
      <Mirror look={look}/><div>
      {([['shape','Silhouette',['Curved','Straight']],['style','Hair',['Twin buns','Crop','Cascade']],['outfit','Outfit',['Midnight','Gala','Circuit']]] as const).map(([key,label,values])=>
        <label key={key}>{label}<select value={look[key]} onChange={e=>edit({[key]:e.target.value})}>{values.map(v=><option key={v}>{v}</option>)}</select></label>)}
      {(['skin','hair','eyes'] as const).map(key=><label key={key}>{key} color<input type="color" value={look[key]} onChange={e=>edit({[key]:e.target.value})}/></label>)}
      </div>
    </div>:<>
      <h2>House settings</h2>{sound} <button onClick={toggleView}>Camera · {view} person</button>
      <p>Move with WASD, arrows or the direction pad. Drag to look. Click the room to lock the mouse. Press E or tap the nearby prompt. Esc closes a panel or frees the mouse. M opens this menu.</p>
      <p>Wardrobe, finds and prizes save on this browser for the current profile. Wallet credits sync through your account.</p>
    </>}
  </div>
}
