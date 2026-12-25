import { useEffect, useRef, useState } from 'react'
import { loadSession, persist } from './games/session'
import { soundOn } from './games/Sound'
import WalletCabinet from './games/WalletCabinet'
import { brand } from './components/brand'
import MembershipTerminal from './auth/MembershipTerminal'
import { useMembership } from './auth/useMembership'
import { useWallet } from './features/wallet/useWallet'
import WalletPanel from './features/wallet/WalletPanel'
import { createReception } from './world/reception/ReceptionWorld'
import type { Destination, RoomId, View, WorldController, WorldState } from './world/reception/ReceptionWorld'

import { items, names, rooms, readProgress, type Progress, type Find } from './house/places'
import Menu,{ Rewards } from './house/Menu'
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
  const storage='house.explorer.v1.'+(membership.session?.user.id??'guest')
  const [data,save]=useState(()=>readProgress(storage))
  const [storageError,warn]=useState(false)
  const update=(patch:Partial<Progress>)=>save(prev=>({...prev,...patch}))
  useEffect(()=>{
    try{localStorage.setItem(storage,JSON.stringify(data))}catch{queueMicrotask(()=>warn(true))}
  },[storage,data])
  const wallet=useWallet(membership.profile?.id)
  const [room,setRoom]=useState<RoomId>('reception')
  const host = useRef<HTMLDivElement>(null)
  const controller = useRef<WorldController | null>(null)
  const [state,setState] = useState<WorldState>({nearby:null,locked:false})
  const [view,setView] = useState<View>(()=>preference('house.view')==='first'?'first':'third')
  const [dialog,setDialog] = useState<Destination | 'wallet' | null>(null)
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
  useEffect(()=>()=>{soundOn(false)},[])
  const [help,setHelp] = useState(()=>!membership.recovery)
  const [entered,enter]=useState(false)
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
          save(prev=>prev.found.includes(found)?prev:{...prev,found:[...prev.found,found]})
          fx('win')
        }else fx('tap')
        setDialog(id)
      },room)
      controller.current=world
      return ()=>{world.dispose();controller.current=null}
    } catch(error) {
      console.error('Elsewhere scene unavailable:',error)
      const frame = requestAnimationFrame(()=>setFailure(true))
      return ()=>cancelAnimationFrame(frame)
    }
  },[room])
  useEffect(()=>{
    controller.current?.dress(data.look)
  },[data.look,room])
  useEffect(()=>{
    controller.current?.setView(view)
  },[view,room])
  useEffect(()=>{
    function close(e:KeyboardEvent){
      if(e.key==='Escape'){setDialog(null);setHelp(false)}
      if(e.key.toLowerCase()==='m'&&!e.repeat&&!dialog&&!membership.recovery&&!e.metaKey&&!e.ctrlKey){
        if(document.pointerLockElement)document.exitPointerLock()
        locate(controller.current?.position()??{x:0,z:10.8})
        setHelp(x=>!x)
      }
    }
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[dialog,membership.recovery])
  const openMembership=()=>{if(document.pointerLockElement)document.exitPointerLock();setDialog('terminal');setHelp(false)}
  const travel=(next:RoomId)=>{if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();if(document.pointerLockElement)document.exitPointerLock();setState({nearby:null,locked:false});setFailure(false);setDialog(null);setHelp(false);setRoom(next);if(!data.visited.includes(next))update({visited:[...data.visited,next]})}
  const openWallet=()=>{if(document.pointerLockElement)document.exitPointerLock();setDialog('wallet');setHelp(false)}
  const game=dialog==='legacy'||dialog==='neon'||dialog==='quantum'||dialog==='moon'||dialog==='berry'||dialog==='bell'?dialog:null
  const relic=dialog&&dialog in items?items[dialog as Find]:null
  const next=dialog==='elevator'?'prizes':dialog==='gaming'||dialog==='reception'?dialog:null
  const title=dialog&&dialog!=='wallet'?names[dialog]:'House menu'
  const toggleView=()=>setView(v=>v==='first'?'third':'first')
  const walletOpen=dialog==='wallet'&&!membership.recovery
  const terminalOpen=dialog==='terminal'||membership.recovery
  const toggleHelp=()=>{if(document.pointerLockElement)document.exitPointerLock();locate(controller.current?.position()??{x:0,z:10.8});setHelp(x=>!x)}
  return (
    <main className="elsewhere">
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
      <div className="room-nav trail">{room==='reception'?'Penny slots ← · Lifts ahead':room==='gaming'?'Poker ← · Reels ↑ · Vault →':'Prize counter ↑'}</div>
      {state.locked&&!dialog&&!help&&!membership.recovery&&<div className="crosshair" aria-hidden="true"/>}
      {failure&&<section className="fallback"><h2>3D room unavailable</h2><p>Enable WebGL to explore the House. Your account and wallet are still available.</p><button className="primary" onClick={()=>location.reload()}>Retry</button></section>}
      {!failure&&<footer className="hud-bottom">
        <div className="movement" aria-label="Movement controls">
          <div className="dpad">
            {([{key:'w',label:'↑',cls:'up'},{key:'a',label:'←',cls:'left'},{key:'s',label:'↓',cls:'down'},{key:'d',label:'→',cls:'right'}]).map(k=>
              <button key={k.key} className={'direction '+k.cls} aria-label={'Move '+k.key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);controller.current?.setMovement(k.key,true)}} onPointerUp={()=>controller.current?.setMovement(k.key,false)} onPointerCancel={()=>controller.current?.setMovement(k.key,false)} onLostPointerCapture={()=>controller.current?.setMovement(k.key,false)}>{k.label}</button>)}
          </div>
          <div className="movement-copy"><b>WASD</b> Move <span>·</span> Drag to look<br/><span className="desktop-hint">Click scene for mouse look · Esc to release</span></div>
        </div>
        <div className="interaction">
          {state.nearby?<button className="interact" onClick={()=>controller.current?.interact()}><kbd>E</kbd>{names[state.nearby]}</button>:<span className="explore-hint">Explore the {rooms[room]}</span>}
        </div>
        <button className="hud-button reset" onClick={()=>controller.current?.reset()}>Reset position</button>
      </footer>}
      </div>
      {(dialog||help||membership.recovery)&&<div className="overlay" onClick={()=>{setDialog(null);setHelp(false)}}>
        <section className={terminalOpen?'modal membership-modal':walletOpen?'modal wallet-modal':game?'modal game-modal':help||dialog==='counter'?'modal book':'modal'} role="dialog" aria-modal="true" aria-label={terminalOpen?'Membership terminal':walletOpen?'Credit wallet':title} onClick={e=>e.stopPropagation()}>
          <div className="modal-top"><span>{terminalOpen?'MEMBERSHIP TERMINAL':walletOpen?'PLAYER WALLET':game?'FATE//SYSTEM':title}</span>{game&&soundButton}{!membership.recovery&&<button autoFocus className="close" onClick={()=>{setDialog(null);setHelp(false)}} aria-label="Close">×</button>}</div>
          {terminalOpen?<MembershipTerminal membership={membership} onClose={()=>{setDialog(null);setHelp(false)}}/>:walletOpen?<WalletPanel wallet={wallet} member={Boolean(membership.profile)} onMembership={openMembership}/>:game?<WalletCabinet key={membership.profile?.id??'guest'} member={!!membership.profile} wallet={wallet} signIn={openMembership} practice={practice} savePractice={next=>{setPractice(next);persist(next)}} game={game}/>:help?<>
            {storageError&&<p role="alert">Saving is unavailable. Changes last until you reload.</p>}
            <Menu data={data} update={update} room={room} position={position} sound={soundButton} view={view} toggleView={toggleView}/>
            <button className="primary" onClick={()=>{fx('tap');enter(true);setHelp(false)}}>{entered?'Resume':'Enter the House'}</button>
          </>:dialog==='counter'?<>
            <h2>Lost &amp; Found</h2><p>{data.found.length} of 6 clues recovered. Claims are free and you keep your clues.</p>
            <Rewards claim data={data} update={update}/>
          </>:<>
            <h2>{relic?relic[0]:next?rooms[next]:'Welcome back, '+(membership.profile?.username??'stranger')+'.'}</h2>
            <p>{relic?relic[1]:next==='gaming'?'Walk up to a machine and press E. You can also tap its name when it appears.':next==='prizes'?'Ride the lift to trade stories for souvenirs.':next?'Return to the lobby and penny arcade.':'“I’m Vesper. I keep the night register. You left six things behind last time. Start by the sofas.”'}</p>
            {relic&&<p className="note">Filed in Inventory · {data.found.length} / 6 recovered</p>}
            <button className="primary" onClick={()=>next?travel(next):setDialog(null)}>{next?'Enter '+rooms[next]:'Continue exploring'}</button>
          </>}
        </section>
      </div>}
    </main>
  )
}
