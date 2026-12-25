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

const destinations = {
  concierge: { name: 'Concierge', title: 'Welcome back, stranger.', body: 'Welcome to the House of Elsewhere. Please take your time finding your way around. If anything seems familiar, that is perfectly normal.', note: 'The concierge tilts its head. For a moment, it seems to recognize you.' },
  terminal: { name: 'Membership terminal', title: 'Establish membership', body: 'Personal membership and cross-device accounts are not active in this build. You can explore freely as a guest.', note: 'Account services will be connected in the authentication milestone.' },
  gaming: { name: 'FATE//SYSTEM', title: 'The gaming floor', body: 'Explore the first showcase of the House’s original arcade cabinets.', note: 'Start with practice credits or choose your member wallet inside a game. All credits are fictional.' },
  reception: { name: 'Reception', title: 'Return to reception', body: 'The concierge and membership terminal are waiting.', note: 'Your membership and wallet travel with you.' },
  legacy: { name: 'FateL00p.exe', title: 'FateL00p.exe', body: 'Practice cabinet', note: 'Fictional credits only.' },
  neon: { name: 'Neon Circuit', title: 'Neon Circuit', body: 'Practice cabinet', note: 'Fictional credits only.' },
  quantum: { name: 'Quantum Fracture', title: 'Quantum Fracture', body: 'Practice cabinet', note: 'Fictional credits only.' },
  elevator: { name: 'Transit elevator', title: 'Destination unavailable', body: 'Reception and the gaming floor are the only registered destinations. Please check back after the next expansion.', note: 'A fourth button flickers briefly, then disappears.' },
}

export default function App() {
  const [practice,setPractice]=useState(loadSession)
  const membership=useMembership()
  const wallet=useWallet(membership.profile?.id)
  const [room,setRoom]=useState<RoomId>('reception')
  const host = useRef<HTMLDivElement>(null)
  const controller = useRef<WorldController | null>(null)
  const [state,setState] = useState<WorldState>({nearby:null,locked:false})
  const [view,setView] = useState<View>('first')
  const [dialog,setDialog] = useState<Destination | 'wallet' | null>(null)
  const [failure,setFailure] = useState(false)
  const [audible,setAudible]=useState(false)
  const soundButton=<button className="hud-button sound" aria-label="Sound effects" aria-pressed={audible} onClick={()=>setAudible(soundOn(!audible))}>{audible?'Sound on':'Sound off'}</button>
  useEffect(()=>()=>{soundOn(false)},[])
  const [help,setHelp] = useState(false)
  useEffect(()=>{
    if(!host.current)return
    try {
      const world=createReception(host.current,setState,setDialog,room)
      controller.current=world
      return ()=>{world.dispose();controller.current=null}
    } catch(error) {
      console.error('Elsewhere scene unavailable:',error)
      const frame = requestAnimationFrame(()=>setFailure(true))
      return ()=>cancelAnimationFrame(frame)
    }
  },[room])
  useEffect(()=>{
    controller.current?.setView(view)
  },[view,room])
  useEffect(()=>{
    function close(e:KeyboardEvent){if(e.key==='Escape'){setDialog(null);setHelp(false)}}
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[])
  const openMembership=()=>{if(document.pointerLockElement)document.exitPointerLock();setDialog('terminal');setHelp(false)}
  const travel=(next:RoomId)=>{if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();if(document.pointerLockElement)document.exitPointerLock();setState({nearby:null,locked:false});setFailure(false);setDialog(null);setHelp(false);setRoom(next)}
  const openWallet=()=>{if(document.pointerLockElement)document.exitPointerLock();setDialog('wallet');setHelp(false)}
  const game=dialog==='legacy'||dialog==='neon'||dialog==='quantum'?dialog:null
  const story=dialog&&dialog!=='wallet'?destinations[dialog]:null
  const walletOpen=dialog==='wallet'&&!membership.recovery
  const terminalOpen=dialog==='terminal'||membership.recovery
  const toggleHelp=()=>{if(document.pointerLockElement)document.exitPointerLock();setHelp(x=>!x)}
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
          <button className="hud-button" onClick={()=>setView(v=>v==='first'?'third':'first')}>{view==='first'?'1ST':'3RD'} PERSON</button>
          <button className="hud-button help-button" onClick={toggleHelp} aria-label="Controls and information">?</button>
        </div>
      </header>
      <div className="location"><span className="location-marker"/> {room==='reception'?'RECEPTION':'GAMING FLOOR'} <span className="location-sub">FATE//SYSTEM</span></div>
      <button className="hud-button room-nav" onClick={()=>travel(room==='reception'?'gaming':'reception')}>{room==='reception'?'Visit gaming floor ↗':'← Return to reception'}</button>
      {room==='gaming'&&<button className="hud-button room-nav play-now" onClick={()=>{if(document.pointerLockElement)document.exitPointerLock();setDialog('legacy')}}>✦ Play games</button>}
      {state.locked&&!dialog&&!help&&!membership.recovery&&<div className="crosshair" aria-hidden="true"/>}
      {failure&&<section className="fallback"><p>THE HOUSE OF ELSEWHERE</p><h2>3D room unavailable</h2><p>3D rendering could not start on this device. You can still open destinations and play games.</p><div className="fallback-actions">{(Object.keys(destinations) as Destination[]).filter(id=>room==='reception'?['concierge','terminal','gaming','elevator'].includes(id):['reception','legacy','neon','quantum'].includes(id)).map(id=><button key={id} onClick={()=>setDialog(id)}>{destinations[id].name}</button>)}</div></section>}
      {!failure&&<footer className="hud-bottom">
        <div className="movement" aria-label="Movement controls">
          <div className="dpad">
            {([{key:'w',label:'↑',cls:'up'},{key:'a',label:'←',cls:'left'},{key:'s',label:'↓',cls:'down'},{key:'d',label:'→',cls:'right'}]).map(k=>
              <button key={k.key} className={'direction '+k.cls} aria-label={'Move '+k.key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);controller.current?.setMovement(k.key,true)}} onPointerUp={()=>controller.current?.setMovement(k.key,false)} onPointerCancel={()=>controller.current?.setMovement(k.key,false)} onLostPointerCapture={()=>controller.current?.setMovement(k.key,false)}>{k.label}</button>)}
          </div>
          <div className="movement-copy"><b>WASD</b> Move <span>·</span> Drag to look<br/><span className="desktop-hint">Click scene for mouse look · Esc to release</span></div>
        </div>
        <div className="interaction">
          {state.nearby?<button className="interact" onClick={()=>controller.current?.interact()}><kbd>E</kbd>{destinations[state.nearby].name}</button>:<span className="explore-hint">Explore the {room==='reception'?'reception':'gaming floor'}</span>}
        </div>
        <button className="hud-button reset" onClick={()=>controller.current?.reset()}>Reset position</button>
      </footer>}
      </div>
      {(dialog||help||membership.recovery)&&<div className="overlay" onClick={()=>{setDialog(null);setHelp(false)}}>
        <section className={terminalOpen?'modal membership-modal':walletOpen?'modal wallet-modal':game?'modal game-modal':'modal'} role="dialog" aria-modal="true" aria-label={terminalOpen?'Membership terminal':walletOpen?'Credit wallet':help?'Controls':story?.name??'Elsewhere'} onClick={e=>e.stopPropagation()}>
          <div className="modal-top"><span>{terminalOpen?'MEMBERSHIP TERMINAL':walletOpen?'PLAYER WALLET':help?'WORLD GUIDE':game?'FATE//SYSTEM':story?.name}</span>{game&&soundButton}{!membership.recovery&&<button autoFocus className="close" onClick={()=>{setDialog(null);setHelp(false)}} aria-label="Close">×</button>}</div>
          {terminalOpen?<MembershipTerminal membership={membership} onClose={()=>{setDialog(null);setHelp(false)}}/>:walletOpen?<WalletPanel wallet={wallet} member={Boolean(membership.profile)} onMembership={openMembership}/>:game?<WalletCabinet key={membership.profile?.id??'guest'} member={!!membership.profile} wallet={wallet} signIn={openMembership} practice={practice} savePractice={next=>{setPractice(next);persist(next)}} game={game} switchTo={setDialog}/>:help?<><h2>Make yourself at home.</h2><p>Move using WASD, arrow keys, or the directional buttons. Drag the scene to look around, or click it to lock the mouse. Escape releases the mouse. Press E near a destination to interact.</p><p>Switch camera perspective in the top toolbar. Reset position returns you to the starting point.</p></>:<><h2>{dialog==='concierge'&&membership.profile?'Welcome back, '+membership.profile.username+'.':story?.title}</h2><p>{story?.body}</p><p className="note">{story?.note}</p></>}
          {!terminalOpen&&!walletOpen&&!game&&<button className="primary" onClick={()=>{if(dialog==='gaming'){travel('gaming');return}if(dialog==='reception'){travel('reception');return}setDialog(null);setHelp(false)}}>{dialog==='gaming'?'Enter gaming floor':dialog==='reception'?'Return to reception':'Continue exploring'}</button>}
        </section>
      </div>}
    </main>
  )
}
