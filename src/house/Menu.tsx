import { useState,useRef,useEffect } from 'react'
import Studio,{Mirror} from './Studio'
import AvatarLab from '../avatar/AvatarLab'
import type {AvatarState} from '../avatar/useAvatar'
import Journal from './Journal'
import type {Quest} from './quests'
import { items, names, prizes, rooms, spots, addSlot, assignSlot, inventoryName } from './places'
import type { Look, Prize, Progress, RoomId, Slot } from './places'

import './house.css'

type Save={data:Progress;update:(patch:Partial<Progress>)=>void}
export function Rewards({data,update,claim=false}:Save&{claim?:boolean}){
  return <div className="souvenirs">{(Object.keys(prizes) as Prize[]).map(id=>{
    const [name,text,need]=prizes[id],owned=data.owned.includes(id),held=data.look.carry===id
    if(!claim&&!owned)return null
    return <article key={id}>
      <strong>{name}</strong><p>{text}</p>
      {owned?<button onClick={()=>update({look:{...data.look,carry:held?'':id,carryClue:''}})}>{held?'Put away':'Carry'}</button>:
      <button disabled={data.found.length<need} onClick={()=>update({owned:[...data.owned,id],slots:addSlot(data.slots,id),look:{...data.look,carry:id,carryClue:''}})}>{data.found.length>=need?'Claim & carry':need+' finds needed'}</button>}
    </article>
  })}</div>
}
const cosmetics: {id:string;name:string;description:string;need:number;price?:number;find?:keyof typeof items;look:Partial<Look>}[]=[
 {id:'chrome',name:'Chromatic Visor',description:'An iridescent translucent face shield.',need:1,look:{facewear:'Chrome visor'}},
 {id:'platforms',name:'Chrome Platforms',description:'Chunky boots with luminous soles.',need:2,look:{shoes:'Chrome platforms'}},
 {id:'kitten',name:'Kitty Firmware',description:'A pair of luminous cat ears, approved by Möbius.',need:3,look:{headwear:'Kitty ears',accessoryColor:'#ff9cd7'}},
 {id:'halo',name:'Midnight Halo',description:'A little piece of the sky, calibrated to your outfit.',need:4,look:{headwear:'Halo',accessoryColor:'#a7b6ff'}},
 {id:'prism',name:'Prism Runner',description:'A neon-purple techwear suit.',need:5,look:{outfit:'Prism',fabricColor:'',trim:'#80f8ff'}},
 {id:'butterfly',name:'Butterfly Visor',description:'A luminous lavender face shield.',need:0,price:75,look:{facewear:'Butterfly visor',accessoryColor:'#ba83ff'}},
 {id:'star-crown',name:'Crown of the Returning Star',description:'Bring proof of Room Zero.',need:0,find:'key',look:{headwear:'Star crown',accessoryColor:'#b7e9ff'}}
]
export function WardrobeShop({data,update,credits=0,purchase}:Save&{credits?:number;purchase?:(id:string,price:number,look:Partial<Look>)=>void}){
 const [selected,select]=useState<string|null>(null),[angle,rotate]=useState(0)
 const item=cosmetics.find(c=>c.id===selected)
 const fitting=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(selected)fitting.current?.scrollIntoView({block:'nearest'})},[selected])
 return <><h3>Cosmetic collection</h3>{purchase&&<p>Practice credits: {credits.toLocaleString()} CR · Finds are not consumed.</p>}
 {item&&<div className="fitting-room" ref={fitting}><h3>Fitting room · {item.name}</h3>
 <Mirror look={{...data.look,...item.look}} zoom="Full" angle={angle}/>
 <div className="fitting-controls"><label>Turn</label><input aria-label="Turn fitting room preview" type="range" min="-180" max="180" value={angle} onChange={e=>rotate(+e.target.value)}/><button onClick={()=>select(null)}>Close preview</button></div>
 <small>Preview only. Your equipped outfit is unchanged.</small></div>}
 <div className="souvenirs">{cosmetics.map(c=>{
  const owned=data.wardrobe.includes(c.id),available=data.found.length>=c.need&&(!c.find||data.found.includes(c.find))&&(!c.price||Boolean(purchase&&credits>=c.price))
  return <article key={c.id}><strong>{c.name}</strong><p>{c.description}</p><button onClick={()=>{select(c.id);rotate(0)}}>Try on</button><button disabled={!available&&!owned} onClick={()=>{if(c.price&&!owned){purchase?.(c.id,c.price,c.look);return}update({wardrobe:owned?data.wardrobe:[...data.wardrobe,c.id],look:{...data.look,...c.look}})}}>{owned?'Equip':c.price?c.price+' practice CR':available?'Claim & equip':c.find?'Requires '+items[c.find][0]:c.need+' finds needed'}</button></article>
 })}</div></>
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
const pages=['Map','Quests','Inventory','Style','Avatar Lab','Settings']
export default function Menu({room,data,update,position,sound,view,toggleView,onTour,claimQuest,syncStatus,avatar,worldAvatarStatus}:Save&{
 room:RoomId;position:{x:number;z:number};sound:React.ReactNode;view:string;toggleView:()=>void;onTour:(mode:'desktop'|'mobile')=>void;claimQuest:(q:Quest)=>void;syncStatus:string;avatar:AvatarState;worldAvatarStatus:string
}){
  const [tab,page]=useState('Map')
  const [floor,show]=useState(room)
  return <div className="folio">
    <nav>{pages.map(p=><button key={p} aria-pressed={p===tab} onClick={()=>page(p)}>{p}</button>)}</nav>
    {tab==='Map'?<>
      <h2>{rooms[floor]}</h2>
      <div className="floors">{(Object.keys(rooms) as RoomId[]).map(id=><button disabled={!data.visited.includes(id)} key={id} aria-pressed={floor===id} onClick={()=>show(id)}>{data.visited.includes(id)?rooms[id]:'? ? ?'}</button>)}</div>
      <Chart room={floor} data={data} position={floor===room?position:undefined}/>
      <p>Move with WASD or the arrows. Press E or tap the prompt to interact. {floor==='reception'?'Find the penny machines on the left. Use the elevator ahead on the left to choose any floor.':floor==='gaming'?'Six unique arcade cabinets flank the central FateL00p machine. Return behind you.':'Go straight to the counter. The return lift is behind you.'}</p>
    </>:tab==='Quests'?<Journal data={data} claim={claimQuest}/>:tab==='Inventory'?<>
      <h2>Things that followed you</h2><strong>{data.found.length} / 6 clues · {data.owned.length} / 4 prizes</strong>
      <div className="slot-editor">{data.slots.map((id,i)=><label key={i}>Slot {i+1}<select aria-label={'Assign slot '+(i+1)} value={id??''} onChange={e=>update({slots:assignSlot(data.slots,i,(e.target.value||null) as Slot)})}>
        <option value="">Empty</option>{[...data.found,...data.owned].map(v=><option key={v} value={v}>{inventoryName(v)}</option>)}
      </select></label>)}</div>
      <Rewards data={data} update={update}/><WardrobeShop data={data} update={update}/>
      {data.found.map(id=><details key={id}><summary>{items[id][0]}</summary><p>{items[id][1]}</p></details>)}
      <p>Look for gold sparks near the floor. Take your finds to Lost & Found via the House elevator.</p>
    </>:tab==='Avatar Lab'?<AvatarLab avatar={avatar} worldStatus={worldAvatarStatus}/>:tab==='Style'?<>{avatar.record?.enabled&&<p>Imported avatar active. These controls edit your original avatar, which you can restore in Avatar Lab.</p>}<Studio look={data.look} owned={data.wardrobe} save={look=>update({look})}/><p role="status">{syncStatus}</p></>:<>
      <h2>House settings</h2><div className="tour-options"><button onClick={()=>onTour('desktop')}>Desktop tutorial</button><button onClick={()=>onTour('mobile')}>Mobile tutorial</button></div>{sound} <button onClick={toggleView}>Camera · {view} person</button>
      <p>Move with WASD, arrows or the direction pad. In third person, drag to orbit independently, scroll to zoom, F for front view and C to re-center. In first person, drag to look. Click the room to lock the mouse. Press E or tap the nearby prompt. Esc closes a panel or frees the mouse. M opens this menu.</p>
      <p>Appearance syncs to your account when the cloud wardrobe is available. Finds, purchases and quests remain local. Wallet credits sync separately.</p>
    </>}
  </div>
}
