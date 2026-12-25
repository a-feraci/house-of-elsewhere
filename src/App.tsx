import { useEffect, useRef, useState } from 'react'
import { createReception } from './world/reception/ReceptionWorld'
import type { Destination, View, WorldController, WorldState } from './world/reception/ReceptionWorld'

const destinations = {
  concierge: { name: 'Concierge', title: 'Welcome back, stranger.', body: 'Welcome to the House of Elsewhere. Please take your time finding your way around. If anything seems familiar, that is perfectly normal.', note: 'The concierge tilts its head. For a moment, it seems to recognize you.' },
  terminal: { name: 'Membership terminal', title: 'Establish membership', body: 'Personal membership and cross-device accounts are not active in this build. You can explore freely as a guest.', note: 'Account services will be connected in the authentication milestone.' },
  gaming: { name: 'FATE//SYSTEM', title: 'The gaming floor', body: 'The original FateL00p.exe will return here as an interactive cabinet, alongside future games.', note: 'This door opens in a future build.' },
  elevator: { name: 'Transit elevator', title: 'Destination unavailable', body: 'Reception is currently the only registered destination. Please check back after the next expansion.', note: 'A fourth button flickers briefly, then disappears.' },
}

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const controller = useRef<WorldController | null>(null)
  const [state,setState] = useState<WorldState>({nearby:null,locked:false})
  const [view,setView] = useState<View>('first')
  const [dialog,setDialog] = useState<Destination | null>(null)
  const [failure,setFailure] = useState(false)
  const [help,setHelp] = useState(false)
  useEffect(()=>{
    if(!host.current)return
    try {
      const world=createReception(host.current,setState,setDialog)
      controller.current=world
      return ()=>{world.dispose();controller.current=null}
    } catch(error) {
      console.error('Elsewhere scene unavailable:',error)
      const frame = requestAnimationFrame(()=>setFailure(true))
      return ()=>cancelAnimationFrame(frame)
    }
  },[])
  useEffect(()=>{
    controller.current?.setView(view)
  },[view])
  useEffect(()=>{
    function close(e:KeyboardEvent){if(e.key==='Escape'){setDialog(null);setHelp(false)}}
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[])
  const toggleHelp=()=>{if(document.pointerLockElement)document.exitPointerLock();setHelp(x=>!x)}
  return (
    <main className="elsewhere">
      <div ref={host} className="world-host"/>
      <div className="vignette" aria-hidden="true"/>
      <header className="hud-top">
        <div className="wordmark"><span className="brand-symbol">◇</span><div><span className="brand-small">THE HOUSE OF</span><h1>ELSEWHERE</h1></div></div>
        <div className="hud-actions">
          <div className="guest"><span className="live-dot"/> GUEST</div>
          <button className="hud-button" onClick={()=>setView(v=>v==='first'?'third':'first')}>{view==='first'?'1ST':'3RD'} PERSON</button>
          <button className="hud-button help-button" onClick={toggleHelp} aria-label="Controls and information">?</button>
        </div>
      </header>
      <div className="location"><span className="location-marker"/> RECEPTION <span className="location-sub">FATE//SYSTEM</span></div>
      {state.locked&&!dialog&&!help&&<div className="crosshair" aria-hidden="true"/>}
      {failure&&<section className="fallback"><p>THE HOUSE OF ELSEWHERE</p><h2>Reception is unavailable</h2><p>3D rendering could not start on this device. You can still inspect the reception destinations.</p><div className="fallback-actions">{(Object.keys(destinations) as Destination[]).map(id=><button key={id} onClick={()=>setDialog(id)}>{destinations[id].name}</button>)}</div></section>}
      {!failure&&<footer className="hud-bottom">
        <div className="movement" aria-label="Movement controls">
          <div className="dpad">
            {([{key:'w',label:'↑',cls:'up'},{key:'a',label:'←',cls:'left'},{key:'s',label:'↓',cls:'down'},{key:'d',label:'→',cls:'right'}]).map(k=>
              <button key={k.key} className={'direction '+k.cls} aria-label={'Move '+k.key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);controller.current?.setMovement(k.key,true)}} onPointerUp={()=>controller.current?.setMovement(k.key,false)} onPointerCancel={()=>controller.current?.setMovement(k.key,false)} onLostPointerCapture={()=>controller.current?.setMovement(k.key,false)}>{k.label}</button>)}
          </div>
          <div className="movement-copy"><b>WASD</b> Move <span>·</span> Drag to look<br/><span className="desktop-hint">Click scene for mouse look · Esc to release</span></div>
        </div>
        <div className="interaction">
          {state.nearby?<button className="interact" onClick={()=>controller.current?.interact()}><kbd>E</kbd>{destinations[state.nearby].name}</button>:<span className="explore-hint">Explore the reception</span>}
        </div>
        <button className="hud-button reset" onClick={()=>controller.current?.reset()}>Reset position</button>
      </footer>}
      {(dialog||help)&&<div className="overlay" onClick={()=>{setDialog(null);setHelp(false)}}>
        <section className="modal" role="dialog" aria-modal="true" aria-label={help?'Controls':destinations[dialog!].name} onClick={e=>e.stopPropagation()}>
          <div className="modal-top"><span>{help?'RECEPTION GUIDE':destinations[dialog!].name}</span><button autoFocus className="close" onClick={()=>{setDialog(null);setHelp(false)}} aria-label="Close">×</button></div>
          {help?<><h2>Make yourself at home.</h2><p>Move using WASD, arrow keys, or the directional buttons. Drag the scene to look around, or click it to lock the mouse. Escape releases the mouse. Press E near a destination to interact.</p><p>Switch camera perspective in the top toolbar. Reset position returns you to the starting point.</p></>:<><h2>{destinations[dialog!].title}</h2><p>{destinations[dialog!].body}</p><p className="note">{destinations[dialog!].note}</p></>}
          <button className="primary" onClick={()=>{setDialog(null);setHelp(false)}}>Return to reception</button>
        </section>
      </div>}
    </main>
  )
}
