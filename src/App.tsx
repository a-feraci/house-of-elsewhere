import { useCallback, useEffect, useRef, useState } from 'react'
import { loadSession, persist } from './games/session'
import { soundOn } from './games/Sound'
import WalletCabinet from './games/WalletCabinet'
import { brand } from './components/brand'
import MembershipTerminal from './auth/MembershipTerminal'
import {useAppearance} from './auth/useAppearance'
import type {Look} from './house/places'
import { useMembership } from './auth/useMembership'
import { useWallet } from './features/wallet/useWallet'
import WalletPanel from './features/wallet/WalletPanel'
import { createReception } from './world/reception/ReceptionWorld'
import type { Destination, RoomId, View, WorldController, WorldState } from './world/reception/ReceptionWorld'

import { items, names, rooms, otherFloors, readProgress, addSlot, prizes, type Progress, type Find, type Prize } from './house/places'
import Hotbar from './house/Hotbar'
import Studio from './house/Studio'
import {useAvatar} from './avatar/useAvatar'
import AvatarLab from './avatar/AvatarLab'
import MemoryLens from './features/photo/MemoryLens'
import DialogueBox from './house/DialogueBox'
import ArcadeCabinet from './games/ArcadeCabinet'
import {arcadeNames,type ArcadeId} from './games/arcadeRules'
import {offered,questStatus,type Quest} from './house/quests'
import {tourStops,advanceTour,dialogue,type ControlMode} from './house/tour'
import './house/arrival.css'
import Menu,{ Rewards, WardrobeShop } from './house/Menu'
import { fx } from './games/Sound'
import type { Membership } from './auth/useMembership'

export default function App() {
  const membership=useMembership()
  return <House key={membership.session?.user.id??'guest'} membership={membership}/>
}

function preference(key:string){
  try{return localStorage.getItem(key)}catch{return null}
}

function House({membership}:{membership:Membership}){
  const [practice,setPractice]=useState(loadSession)
  const scope=membership.session?.user.id??'guest'
  const storage='house.explorer.v1.'+scope
  const avatar=useAvatar(scope)
  const [worldAvatarStatus,setWorldAvatarStatus]=useState('Original avatar active')
  const [data,save]=useState(()=>readProgress(storage))
  const [storageError,warn]=useState(false)
  const restoreAppearance=useCallback((look:Omit<Look,'carry'|'carryClue'>)=>save(prev=>({...prev,look:{...prev.look,...look}})),[])
  const appearance=useAppearance(membership.session?.user.id,restoreAppearance)
  const update=(patch:Partial<Progress>)=>{save(prev=>({...prev,...patch}));if(patch.look)appearance.sync(patch.look)}
  const shopLock=useRef(new Set<string>())
  const purchase=(id:string,price:number,look:Partial<Look>)=>{
    if(data.wardrobe.includes(id)||shopLock.current.has(id)||practice.credits<price)return
    shopLock.current.add(id)
    const next={...practice,credits:practice.credits-price}
    setPractice(next);persist(next);update({wardrobe:[...data.wardrobe,id],look:{...data.look,...look}});fx('win')
  }
  useEffect(()=>{
    try{localStorage.setItem(storage,JSON.stringify(data))}catch{queueMicrotask(()=>warn(true))}
  },[storage,data])
  const wallet=useWallet(membership.profile?.id)
  const [room,setRoom]=useState<RoomId>('reception')
  const host = useRef<HTMLDivElement>(null)
  const controller = useRef<WorldController | null>(null)
  const [state,setState] = useState<WorldState>({nearby:null,locked:false})
  const [view,setView] = useState<View>(()=>preference('house.view')==='first'?'first':'third')
  const [dialog,setDialog] = useState<Destination | 'wallet' | 'style' | 'avatar' | null>(null)
  const [photo,setPhoto]=useState<WorldController|null>(null)
  const [failure,setFailure] = useState(false)
  const [audible,setAudible]=useState(()=>preference('house.sound')!=='off')
  const [position,locate]=useState({x:0,z:10.8})
  useEffect(()=>{
    try{localStorage.setItem('house.sound',audible?'on':'off');localStorage.setItem('house.view',view)}catch{queueMicrotask(()=>warn(true))}
  },[audible,view])
  useEffect(()=>{
    if(!audible)return
    function start(){soundOn(true)}
    window.addEventListener('pointerdown',start,{once:true})
    window.addEventListener('keydown',start,{once:true})
    return ()=>{window.removeEventListener('pointerdown',start);window.removeEventListener('keydown',start)}
  },[audible])
  const soundButton=<button className="hud-button sound" aria-label="Sound effects" aria-pressed={audible} onClick={()=>setAudible(soundOn(!audible))}>{audible?'Sound on':'Sound off'}</button>
  useEffect(()=>{
    const click=(e:MouseEvent)=>{if((e.target as HTMLElement)?.closest('button,select,input'))fx('ui')}
    document.addEventListener('click',click);return ()=>{document.removeEventListener('click',click);soundOn(false)}
  },[])
  const [help,setHelp] = useState(()=>!membership.recovery)
  const [entered,enter]=useState(false)
  const [pendingTour,setPendingTour]=useState<ControlMode|null>(null)
  const claimLock=useRef(new Set<string>())
  const claimQuest=(q:Quest)=>{if(questStatus(q,data)!=='Ready'||claimLock.current.has(q.id))return;claimLock.current.add(q.id);save(prev=>({...prev,questClaimed:[...prev.questClaimed,q.id]}));setPractice(prev=>{const next={...prev,credits:prev.credits+q.reward};persist(next);return next});fx('win')}
  const [tour,setTour]=useState<{mode:ControlMode;step:number}|null>(null)
  const tourRef=useRef(tour)
  const stop=tour?tourStops[tour.step]:null
  const setOrientation=(value:typeof tour)=>{tourRef.current=value;setTour(value)}
  const visitStop=useCallback((id:Destination,zone:RoomId)=>{
    const current=tourRef.current
    if(!current)return
    const step=advanceTour(current.step,id,zone)
    if(step===current.step)return
    if(step===tourStops.length){tourRef.current=null;setTour(null);save(prev=>({...prev,tourDone:true}))}
    else{const next={...current,step};tourRef.current=next;setTour(next)}
  },[])
  useEffect(()=>{
    if(!host.current)return
    try {
      const world=createReception(host.current,next=>{
        setState(next)
        const id=next.nearby
        if(id)save(prev=>prev.seen.includes(id)?prev:{...prev,seen:[...prev.seen,id]})
      },id=>{
        if(id in items){
          const found=id as Find
          save(prev=>prev.found.includes(found)?prev:{...prev,found:[...prev.found,found],slots:addSlot(prev.slots,found)})
          fx('win')
        }else fx('tap')
        if(id in dialogue)save(prev=>prev.talked.includes(id)?prev:{...prev,talked:[...prev.talked,id]})
        if(id!=='elevator')visitStop(id,room)
        setDialog(id)
      },room)
      controller.current=world
      return ()=>{world.dispose();controller.current=null}
    } catch(error) {
      console.error('Elsewhere scene unavailable:',error)
      const frame = requestAnimationFrame(()=>setFailure(true))
      return ()=>cancelAnimationFrame(frame)
    }
  },[room,visitStop])
  useEffect(()=>{controller.current?.setGuide(stop??null)},[stop,room])
  useEffect(()=>{
    controller.current?.setImported(avatar.record?.enabled?avatar.record.file:null,setWorldAvatarStatus)
  },[avatar.record?.enabled,avatar.record?.file,room])
  useEffect(()=>{controller.current?.setFound(data.found);if(stop?.id==='key'&&data.found.includes('key'))visitStop('key','reception')},[data.found,room,stop,visitStop])
  useEffect(()=>{
    controller.current?.dress(data.look)
  },[data.look,room])
  useEffect(()=>{
    controller.current?.setView(view)
  },[view,room])
  useEffect(()=>{
    function close(e:KeyboardEvent){
      if(e.key==='Escape'){setDialog(null);setHelp(false);setPhoto(null)}
      if(e.key.toLowerCase()==='p'&&!e.repeat&&!dialog&&!help&&!membership.recovery&&!failure&&!e.metaKey&&!e.ctrlKey&&!(e.target as HTMLElement)?.closest?.('input,textarea,select')){if(document.pointerLockElement)document.exitPointerLock();const current=controller.current;setPhoto(x=>x?null:current);return}
      if(e.key.toLowerCase()==='m'&&!photo&&!e.repeat&&!dialog&&!membership.recovery&&!e.metaKey&&!e.ctrlKey){
        if(document.pointerLockElement)document.exitPointerLock()
        locate(controller.current?.position()??{x:0,z:10.8})
        setHelp(x=>!x)
      }
    }
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[dialog,help,membership.recovery,photo,failure])
  const openMembership=()=>{if(document.pointerLockElement)document.exitPointerLock();setDialog('terminal');setHelp(false)}
  const travel=(next:RoomId)=>{if(next==='gaming')visitStop('elevator',room);if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();if(document.pointerLockElement)document.exitPointerLock();setState({nearby:null,locked:false});setFailure(false);setDialog(null);setHelp(false);setRoom(next);if(!data.visited.includes(next))update({visited:[...data.visited,next]})}
  const startTour=(mode:ControlMode)=>{setPendingTour(mode);setHelp(false);setDialog('style')}
  const beginTour=(mode:ControlMode)=>{
    setPendingTour(null)
    if(document.pointerLockElement)document.exitPointerLock()
    setOrientation({mode,step:0});setHelp(false);setDialog(null);enter(true)
    if(room!=='reception'){setState({nearby:null,locked:false});setFailure(false);setRoom('reception')}else controller.current?.reset()
  }
  const activateSlot=useCallback((i:number)=>{
    const id=data.slots[i]
    if(!id)return
    fx('tap')
    if(id in prizes){
      const carry=id as Prize
      save(prev=>({...prev,look:{...prev.look,carry:prev.look.carry===carry?'':carry,carryClue:''}}))
    }else if(data.found.includes(id as Find)){
      if(document.pointerLockElement)document.exitPointerLock()
      const clue=id as Find,already=data.look.carryClue===clue
      save(prev=>({...prev,look:{...prev.look,carry:'',carryClue:already?'':clue}}))
      if(!already)setDialog(clue)
    }
  },[data.slots,data.found,data.look.carryClue])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(photo||dialog||help||membership.recovery||e.repeat||e.ctrlKey||e.metaKey||(e.target as HTMLElement)?.closest?.('input,textarea,select'))return
      if(/^[1-5]$/.test(e.key)){e.preventDefault();activateSlot(Number(e.key)-1)}
    }
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
  },[photo,dialog,help,membership.recovery,activateSlot])
  const speaker=dialog&&dialog in dialogue?dialogue[dialog as keyof typeof dialogue]:null
  const quest=speaker?offered(dialog as Destination):undefined
  const arcade=dialog&&dialog in arcadeNames?dialog as ArcadeId:null
  const openWallet=()=>{if(document.pointerLockElement)document.exitPointerLock();setDialog('wallet');setHelp(false)}
  const game=dialog==='legacy'||dialog==='neon'||dialog==='quantum'||dialog==='moon'||dialog==='berry'||dialog==='bell'?dialog:null
  const relic=dialog&&dialog in items?items[dialog as Find]:null
  const next=dialog==='gaming'||dialog==='reception'?dialog:null
  const title=dialog==='avatar'?'Avatar Lab':dialog==='style'?'Character creation':dialog&&dialog!=='wallet'?names[dialog]:'House menu'
  const toggleView=()=>setView(v=>v==='first'?'third':'first')
  const walletOpen=dialog==='wallet'&&!membership.recovery
  const terminalOpen=dialog==='terminal'||membership.recovery
  const toggleHelp=()=>{if(document.pointerLockElement)document.exitPointerLock();locate(controller.current?.position()??{x:0,z:10.8});setHelp(x=>!x)}
  return (
    <main className={'elsewhere'+(photo?' photo-active':'')}>
      <div inert={Boolean(dialog||help||membership.recovery)}>
      <div ref={host} className="world-host"/>
      <div className="vignette" aria-hidden="true"/>
      <header className="hud-top">
        <div className="wordmark"><img className="brand-emblem" src={brand.mark} alt="" aria-hidden="true"/><h1 className="brand-logotype"><img src={brand.wordmark} alt="The House of Elsewhere"/></h1></div>
        <div className="hud-actions">
          {soundButton}
          <button className="hud-button wallet-hud" aria-label="Open credit wallet" onClick={openWallet}><span>{wallet.balance===null?'—':wallet.balance.toLocaleString()}</span> CR</button>
          <button className="guest member-hud" onClick={openMembership} title="Open membership terminal"><span className="live-dot"/>{membership.profile?.username??(membership.session?'MEMBER':'GUEST')}</button>
          <button className="hud-button" onClick={toggleView}>{view==='first'?'1ST':'3RD'} PERSON</button>
          <button className="hud-button help-button" onClick={toggleHelp} aria-label="House menu and settings">?</button>
        </div>
      </header>
      <div className="location"><span className="location-marker"/> {rooms[room].toUpperCase()} <span className="location-sub">FATE//SYSTEM</span></div>
      <button className="hud-button room-nav menu-open" onClick={toggleHelp}>M · Menu</button>
      <div className="room-nav trail">{room==='reception'?'Penny slots ← · Elevator ahead':room==='gaming'?'Arcade ← · FateL00p ↑ · Arcade →':'Prize counter ↑'}</div>
      {state.locked&&!dialog&&!help&&!membership.recovery&&<div className="crosshair" aria-hidden="true"/>}
      {failure&&<section className="fallback"><h2>3D room unavailable</h2><p>Enable WebGL to explore the House. Your account and wallet are still available.</p><button className="primary" onClick={()=>location.reload()}>Retry</button></section>}
      {!failure&&stop&&<aside className="tour-card" aria-live="polite">
        <div className="tour-heading"><span>VESPER · ORIENTATION {tour!.step+1}/{tourStops.length}</span><button onClick={()=>setOrientation(null)}>End tour</button></div>
        <strong>{stop.title}</strong><p>{stop.line}</p>
        <div>{room!==stop.room?'Return to '+rooms[stop.room]+' to continue.':stop.hint} {tour?.mode==='mobile'?'Use the direction pad, drag to look, then tap the interaction button.':'Use WASD to move, drag to look, then press E near the target.'}</div>
      </aside>}
      {!failure&&<Hotbar data={data} activateSlot={activateSlot} selected={data.look.carry||data.look.carryClue||null}/>}
      {!failure&&<footer className="hud-bottom">
        <div className="movement" aria-label="Movement controls">
          <div className="dpad">
            {([{key:'w',label:'↑',cls:'up'},{key:'a',label:'←',cls:'left'},{key:'s',label:'↓',cls:'down'},{key:'d',label:'→',cls:'right'}]).map(k=>
              <button key={k.key} className={'direction '+k.cls} aria-label={'Move '+k.key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);controller.current?.setMovement(k.key,true)}} onPointerUp={()=>controller.current?.setMovement(k.key,false)} onPointerCancel={()=>controller.current?.setMovement(k.key,false)} onLostPointerCapture={()=>controller.current?.setMovement(k.key,false)}>{k.label}</button>)}
          </div>
          <div className="movement-copy"><b>WASD</b> Move <span>·</span> {view==='third'?'Drag to orbit':'Drag to look'}<br/><span className="desktop-hint">{view==='third'?'Scroll to zoom · F front · C center':'Click scene for mouse look · Esc to release'}</span></div>
        </div>
        <div className="interaction">
          {state.nearby?<button className="interact" onClick={()=>controller.current?.interact()}><kbd>{tour?.mode==='mobile'?'Tap':'E'}</kbd>{names[state.nearby]}</button>:<span className="explore-hint">Explore the {rooms[room]}</span>}
        </div>
        <div className="world-camera-tools">
          <button className="hud-button" onClick={()=>{if(document.pointerLockElement)document.exitPointerLock();setPhoto(controller.current)}} title="Memory Lens (P)">◉ Photo mode</button>
          {view==='third'&&<div className="orbit-buttons" aria-label="Third-person camera controls">
            <button className="hud-button" title="Front view (F)" onClick={()=>controller.current?.frontCamera()}><span aria-hidden="true">◎</span> Front view</button>
            <button className="hud-button" title="Re-center camera (C)" onClick={()=>controller.current?.recenterCamera()}><span aria-hidden="true">↻</span> Re-center</button>
          </div>}
          <button className="hud-button reset" onClick={()=>controller.current?.reset()}>Reset position</button>
        </div>
      </footer>}
      </div>
      {photo&&!dialog&&!help&&!membership.recovery&&!failure&&<MemoryLens world={photo} imported={worldAvatarStatus.startsWith('Imported avatar active')} onClose={()=>setPhoto(null)}/>}
      {(dialog||help||membership.recovery)&&<div className={'overlay'+(speaker?' dialogue-overlay':'')} onClick={()=>{setDialog(null);setHelp(false)}}>
        <section className={terminalOpen?'modal membership-modal':walletOpen?'modal wallet-modal':game||arcade?'modal game-modal':help||dialog==='style'||dialog==='avatar'||dialog==='counter'?'modal book':'modal'} role="dialog" aria-modal="true" aria-label={terminalOpen?'Membership terminal':walletOpen?'Credit wallet':title} onClick={e=>e.stopPropagation()}>
          <div className="modal-top"><span>{terminalOpen?'MEMBERSHIP TERMINAL':walletOpen?'PLAYER WALLET':game||arcade?'FATE//SYSTEM':title}</span>{(game||arcade)&&soundButton}{!membership.recovery&&<button autoFocus className="close" onClick={()=>{setDialog(null);setHelp(false)}} aria-label="Close">×</button>}</div>
          {terminalOpen?<MembershipTerminal membership={membership} onClose={()=>{setDialog(null);setHelp(false)}}/>:walletOpen?<WalletPanel wallet={wallet} member={Boolean(membership.profile)} onMembership={openMembership}/>:arcade?<ArcadeCabinet key={arcade} id={arcade} onClear={()=>save(prev=>prev.arcadeClears.includes(arcade)?prev:{...prev,arcadeClears:[...prev.arcadeClears,arcade]})}/>:dialog==='avatar'?<><AvatarLab avatar={avatar} worldStatus={worldAvatarStatus}/><button onClick={()=>setDialog(pendingTour?'style':null)}>{pendingTour?'Back to orientation':'Return to the House'}</button></>:dialog==='style'?<><h2>Before we begin...</h2><p>Vesper: “The House remembers your face. But it can wait while you make it yours.” Save your look before starting.</p><Studio look={data.look} owned={data.wardrobe} save={look=>update({look})}/><p role="status">{appearance.status}</p><button onClick={()=>setDialog('avatar')}>Optional · Import a VRM avatar</button><button className="primary" onClick={()=>beginTour(pendingTour??'desktop')}>Begin orientation</button></>:game?<WalletCabinet key={membership.profile?.id??'guest'} member={!!membership.profile} wallet={wallet} signIn={openMembership} practice={practice} savePractice={next=>{setPractice(next);persist(next)}} game={game}/>:help?<>
            {storageError&&<p role="alert">Saving is unavailable. Changes last until you reload.</p>}
            {!data.tourDone&&!entered&&<div className="tour-start"><h3>Welcome back, stranger.</h3><p>Let Vesper show you the House.</p><div className="tour-options"><button onClick={()=>startTour('desktop')}>Desktop tour</button><button onClick={()=>startTour('mobile')}>Mobile tour</button></div></div>}
            <Menu data={data} update={update} room={room} position={position} sound={soundButton} view={view} toggleView={toggleView} onTour={startTour} claimQuest={claimQuest} syncStatus={appearance.status} avatar={avatar} worldAvatarStatus={worldAvatarStatus}/>
            <button className="primary" onClick={()=>{fx('tap');enter(true);setHelp(false)}}>{entered?'Resume':'Enter the House'}</button>
          </>:dialog==='elevator'?<><h2>House elevator</h2><p>Current floor: {rooms[room]}</p><div className="tour-options">{otherFloors(room).map(f=><button key={f} onClick={()=>travel(f)}>{rooms[f]}</button>)}</div></>:dialog==='counter'?<>
            <h2>Lost &amp; Found</h2><p>{data.found.length} of 6 clues recovered. Claims are free and you keep your clues.</p>
            <Rewards claim data={data} update={update}/><WardrobeShop data={data} update={update} credits={practice.credits} purchase={purchase}/>
          </>:speaker?<DialogueBox key={dialog} speaker={speaker} quest={quest} accepted={Boolean(quest&&data.questAccepted.includes(quest.id))} accept={()=>{if(quest)save(prev=>prev.questAccepted.includes(quest.id)?prev:{...prev,questAccepted:[...prev.questAccepted,quest.id]})}} close={()=>setDialog(null)}/>:<>
            <h2>{relic?relic[0]:next?rooms[next]:'Welcome back, '+(membership.profile?.username??'stranger')+'.'}</h2>
            <p>{relic?relic[1]:next==='gaming'?'Walk up to a machine and press E. You can also tap its name when it appears.':next?'Return to the lobby and penny arcade.':'“I’m Vesper. I keep the night register. You left six things behind last time. Start by the sofas.”'}</p>
            {relic&&<p className="note">Filed in Inventory · {data.found.length} / 6 recovered</p>}
            <button className="primary" onClick={()=>next?travel(next):setDialog(null)}>{next?'Enter '+rooms[next]:'Continue exploring'}</button>
          </>}
        </section>
      </div>}
    </main>
  )
}
