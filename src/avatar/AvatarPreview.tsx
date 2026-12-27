import {useEffect,useRef} from 'react'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import type {Expression,ImportedAvatar} from './vrmAvatar'
export default function AvatarPreview({file,walking,expression,portrait,onResult}:{file:Blob;walking:boolean;expression:Expression;portrait:boolean;onResult:(error:string|null)=>void}){
 const host=useRef<HTMLDivElement>(null),settings=useRef({walking,expression,portrait}),reset=useRef<()=>void>(()=>{})
 useEffect(()=>{settings.current={walking,expression,portrait};reset.current()},[walking,expression,portrait])
 useEffect(()=>{
  const el=host.current!;let renderer:T.WebGLRenderer
  try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{onResult('WebGL is unavailable on this device.');return}
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.NeutralToneMapping
  renderer.domElement.setAttribute('aria-label','Interactive imported avatar preview')
  el.appendChild(renderer.domElement)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,30)
  camera.position.set(0,1.15,3.9)
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.88,0)
  controls.enablePan=false;controls.enableDamping=true;controls.minDistance=.65;controls.maxDistance=5.6;controls.maxPolarAngle=Math.PI*.67;controls.update()
  const key=new T.DirectionalLight(0xfff4f9,2.5);key.position.set(1,3,4)
  const rim=new T.DirectionalLight(0xa0c4ff,2.2);rim.position.set(-2,3,-3)
  scene.add(new T.HemisphereLight(0xfff8ff,0x8f83be,2),key,rim)
  const base=new T.Mesh(new T.CylinderGeometry(.65,.72,.055,64),new T.MeshStandardMaterial({color:0x16192d,metalness:.64,roughness:.24}));base.position.y=-.03;scene.add(base)
  const ring=new T.Mesh(new T.TorusGeometry(.68,.015,6,64),new T.MeshBasicMaterial({color:0xbdaaff}));ring.rotation.x=-Math.PI/2;ring.position.y=.01;scene.add(ring)
  let model:ImportedAvatar|undefined,done=false,frame=0
  let previousPortrait=false
  reset.current=()=>{const p=settings.current.portrait;if(p===previousPortrait)return;previousPortrait=p;controls.target.set(0,p?(model?.headY??1.49):.88,0);camera.position.set(0,p?(model?.headY??1.49)+.03:1.15,p?1.1:3.9);controls.update()}
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  const obs=new ResizeObserver(resize);obs.observe(el);resize()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const tick=(time:number)=>{if(done)return;model?.pose(reduced?0:time,!reduced&&settings.current.walking,settings.current.expression);controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(tick)}
  frame=requestAnimationFrame(tick)
  void import('./vrmAvatar').then(({loadVrm})=>loadVrm(file)).then(result=>{if(done){result.dispose();return}model=result;scene.add(result.group);onResult(null);reset.current()}).catch(error=>{if(!done)onResult(error instanceof Error?error.message:'Could not load this avatar.')})
  return()=>{done=true;cancelAnimationFrame(frame);obs.disconnect();controls.dispose();model?.dispose();base.geometry.dispose();base.material.dispose();ring.geometry.dispose();ring.material.dispose();renderer.dispose();renderer.domElement.remove();reset.current=()=>{}}
 },[file,onResult])
 return <div ref={host} className="avatar-viewport"/>
}
