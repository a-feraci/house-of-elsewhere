import {useEffect,useRef,useState} from 'react'
import type {WorldController} from '../../world/reception/ReceptionWorld'
import {defaultPhoto,expressions,poses,filters,type PhotoSettings,type PhotoFilter,type PhotoExpression,type PhotoPose} from './photoSettings'
import './photo.css'
const poseNames={relaxed:'Relaxed',wave:'Wave',salute:'Salute',hip:'Hand on hip',heart:'Heart gesture'}
export default function MemoryLens({world,imported,onClose}:{world:WorldController;imported:boolean;onClose:()=>void}){
 const [settings,setSettings]=useState<PhotoSettings>(defaultPhoto)
 const [hidden,setHidden]=useState(false),[delay,setDelay]=useState(false)
 const [count,setCount]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [shot,setShot]=useState<{url:string;name:string}|null>(null)
 const [flash,setFlash]=useState(false)
 const live=useRef(true),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),flashTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 const shotRef=useRef<string|null>(null),running=useRef(false)
 useEffect(()=>{live.current=true;return()=>{live.current=false;clearTimeout(timer.current);clearTimeout(flashTimer.current);if(shotRef.current)URL.revokeObjectURL(shotRef.current);world.setPhoto(null)}},[world])
 useEffect(()=>world.setPhoto(settings),[world,settings])
 const patch=(value:Partial<PhotoSettings>)=>setSettings(s=>({...s,...value}))
 async function take(){
  try{
   const blob=await world.capturePhoto()
   if(!live.current)return
   const url=URL.createObjectURL(blob)
   if(shotRef.current)URL.revokeObjectURL(shotRef.current)
   shotRef.current=url;setShot({url,name:'elsewhere-memory-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png'})
   setFlash(true);flashTimer.current=setTimeout(()=>setFlash(false),180)
  }catch(e){if(live.current)setError(e instanceof Error?e.message:'Photo failed. Try again.')}
  finally{running.current=false;if(live.current){setBusy(false);setCount(0)}}
 }
 function shutter(){
  if(running.current)return
  running.current=true;setBusy(true);setError('')
  if(!delay){void take();return}
  const step=(n:number)=>{setCount(n);timer.current=setTimeout(()=>{if(n===1)void take();else step(n-1)},1000)}
  step(3)
 }
 function cancel(){clearTimeout(timer.current);running.current=false;setCount(0);setBusy(false)}
 return <div className="memory-lens">
   <div className="lens-top"><div><small>ELSEWHERE · CAMERA</small><strong>Memory Lens</strong></div><div className="lens-tools"><button onClick={()=>setHidden(v=>!v)}>{hidden?'Show controls':'Hide controls'}</button><button onClick={onClose} aria-label="Exit photo mode">Exit ×</button></div></div>
   {!hidden&&<aside className="lens-panel" aria-label="Photo controls">
    <div className="lens-section"><label>Framing</label><div className="lens-options"><button aria-pressed={settings.framing==='full'} onClick={()=>patch({framing:'full',zoom:1})}>Full body</button><button aria-pressed={settings.framing==='portrait'} onClick={()=>patch({framing:'portrait',zoom:1})}>Portrait</button></div></div>
    <label className="lens-range">Zoom <span>{settings.zoom.toFixed(2)}×</span><input type="range" min=".65" max="1.8" step=".05" value={settings.zoom} onChange={e=>patch({zoom:Number(e.target.value)})}/></label>
    <div className="lens-options"><button onClick={()=>world.frontCamera()}>Front angle</button><button onClick={()=>world.recenterCamera()}>Behind</button></div>
    <label>Expression<select disabled={!imported} value={settings.expression} onChange={e=>patch({expression:e.target.value as PhotoExpression})}>{expressions.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
    <label>Pose / gesture<select disabled={!imported} value={settings.pose} onChange={e=>patch({pose:e.target.value as PhotoPose})}>{poses.map(x=><option key={x} value={x}>{poseNames[x]}</option>)}</select></label>
    {!imported&&<p>Equip a VRM avatar to use expression and gesture controls.</p>}
    <label>Photo filter<select value={settings.filter} onChange={e=>patch({filter:e.target.value as PhotoFilter})}>{Object.keys(filters).map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="lens-checkbox"><input type="checkbox" checked={delay} onChange={e=>setDelay(e.target.checked)}/> 3-second timer</label>
    <p>Drag the scene to orbit. Scroll to zoom. Photos never include the interface.</p>
   </aside>}
   {shot&&<div className="lens-preview"><img src={shot.url} alt="Latest photo"/><a href={shot.url} download={shot.name}>Save PNG ↓</a><button onClick={()=>{URL.revokeObjectURL(shot.url);shotRef.current=null;setShot(null)}} aria-label="Dismiss photo">×</button></div>}
   <div className="lens-shutter"><button className="lens-capture" disabled={busy} onClick={shutter} aria-label="Take photograph"><span/></button><span>{busy?'Capturing…':'Take photo'}</span>{count>0&&<button onClick={cancel}>Cancel timer</button>}{error&&<p role="alert">{error}</p>}</div>
   {count>0&&<div className="lens-count" role="status">{count}</div>}
   {flash&&<div className="lens-flash" aria-hidden="true"/>}
 </div>
}
