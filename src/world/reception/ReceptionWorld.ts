import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export type Destination = 'concierge' | 'terminal' | 'gaming' | 'elevator'
export type View = 'first' | 'third'
export type WorldState = { nearby: Destination | null; locked: boolean }
export interface WorldController {
  reset(): void
  setView(view: View): void
  setMovement(key: string, pressed: boolean): void
  interact(): void
  dispose(): void
}
const colors = { cyan: 0x00e5ff, pink: 0xff42b3, violet: 0x884dff }
const targets: { id: Destination; x: number; z: number; radius: number }[] = [
  { id: 'concierge', x: 0, z: -4.9, radius: 3.6 },
  { id: 'terminal', x: 6.5, z: 1.5, radius: 2.4 },
  { id: 'gaming', x: -9.4, z: -13, radius: 3.3 },
  { id: 'elevator', x: 9.4, z: -13, radius: 3.3 },
]

export function createReception(host: HTMLElement, onState: (s: WorldState) => void, onInteract: (id: Destination) => void): WorldController {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x090913)
  scene.fog = new THREE.FogExp2(0x10091c, .018)
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.3
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.className = 'world-canvas'
  renderer.domElement.tabIndex = 0
  renderer.domElement.setAttribute('aria-label', '3D reception lobby. Drag or click to look, use WASD or the on-screen controls to move.')
  host.appendChild(renderer.domElement)
  const camera = new THREE.PerspectiveCamera(65, 1, .1, 110)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = pmrem.fromScene(room, .05)
  scene.environment = env.texture
  room.dispose()
  pmrem.dispose()
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc1c8e0, metalness: .93, roughness: .18 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x222338, metalness: .72, roughness: .24 })
  const black = new THREE.MeshStandardMaterial({ color: 0x0b0d1a, metalness: .45, roughness: .24 })
  const ivory = new THREE.MeshStandardMaterial({ color: 0xa4a4ce, metalness: .65, roughness: .31 })
  const neon = (c: number) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false })
  const cyan = neon(colors.cyan), pink = neon(colors.pink), violet = neon(colors.violet)
  const luminous = [cyan, pink, violet]
  function mesh(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) {
    const o = new THREE.Mesh(g,m); o.position.set(x,y,z); parent.add(o); return o
  }
  function box(w: number,h: number,d: number,m: THREE.Material,x: number,y: number,z: number,p?: THREE.Object3D) {
    return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,p)
  }
  function ring(radius: number, thickness: number, m: THREE.Material, x: number,y: number,z: number, p?: THREE.Object3D) {
    const o=mesh(new THREE.TorusGeometry(radius,thickness,10,72),m,x,y,z,p); o.rotation.x=Math.PI/2; return o
  }
  function cylinder(rt: number,rb: number,h: number,m: THREE.Material,x: number,y: number,z: number,p?: THREE.Object3D) {
    return mesh(new THREE.CylinderGeometry(rt,rb,h,48),m,x,y,z,p)
  }
  function sign(lines: string[], width: number, height: number, x: number,y: number,z: number, color='#b5edff', p: THREE.Object3D=scene) {
    const canvas=document.createElement('canvas'); canvas.width=1024; canvas.height=256
    const ctx=canvas.getContext('2d')!
    ctx.clearRect(0,0,1024,256)
    ctx.textAlign='center'; ctx.textBaseline='middle'
    lines.forEach((line,i)=>{
      ctx.font= i===0 ? '600 62px Arial' : '400 29px Arial'
      ctx.fillStyle=color; ctx.shadowColor=color; ctx.shadowBlur=18
      ctx.fillText(line,512,lines.length===1?128:99+i*83,980)
    })
    const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace
    const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false})
    return mesh(new THREE.PlaneGeometry(width,height),mat,x,y,z,p)
  }
  // Material and lighting language: black chrome, frosted silver, candy-colored emissives.
  scene.add(new THREE.HemisphereLight(0xc1c9ff,0x211126,2.0))
  const key=new THREE.DirectionalLight(0xcceaff,2.1); key.position.set(1,9,6); scene.add(key)
  for (const [x,z,c] of [[-9,-3,colors.cyan],[9,-3,colors.pink],[0,-10,colors.violet],[0,11,colors.violet]]) {
    const light=new THREE.PointLight(c,50,23,2); light.position.set(x,4,z); scene.add(light)
  }
  // Floor, inlaid circuit paths, peripheral shell.
  box(30,.35,35,dark,0,-.18,0)
  for(let i=-14;i<=14;i+=2) {
    box(.026,.014,34,ivory,i,.012,0)
  }
  for(let i=-16;i<=16;i+=2) box(29,.014,.026,ivory,0,.013,i)
  cylinder(5.5,5.5,.03,black,0,.018,-4.7)
  ring(5.5,.035,cyan,0,.06,-4.7)
  ring(5.9,.018,violet,0,.055,-4.7)
  for (const x of [-2.15,2.15]) {
    box(.07,.035,14,cyan,x,.035,6.1)
    box(.035,.032,14,pink,x*1.17,.04,6.1)
  }
  box(30,10,.4,black,0,5,-16.5)
  box(.35,10,34,black,-14.9,5,0); box(.35,10,34,black,14.9,5,0)
  box(30,.4,34,dark,0,10.1,0)
  box(30,10,.4,dark,0,5,16.5)
  // Stacked structural ribs and glowing inset wall strips.
  for (const side of [-1,1]) {
    for(let z=-13;z<=13;z+=6.5) {
      const x=side*13.8
      cylinder(.62,.92,8.6,chrome,x,4.3,z)
      for(const y of [.35,1.2,7.5,8.6]) ring(.8,.055,luminous[(Math.round(z+13)/6.5|0)%3],x,y,z)
      box(.11,3.9,.12,side<0?cyan:pink,x-side*.72,4.5,z)
      box(1.2,.3,5.6,dark,side*14.3,6.6,z+2.7)
    }
    for(let i=0;i<3;i++) {
      box(.08,.07,30,i===1?pink:cyan,side*14.65,7.7+i*.3,0)
    }
  }
  for(let x=-12;x<=12;x+=3) {
    box(.08,7.7,.12,x%2?pink:violet,x,4.7,-16.15)
  }
  // Suspended ceiling feature: orbital rings.
  const orbit=new THREE.Group(); orbit.position.set(0,7.9,-4.7); scene.add(orbit)
  ring(5.1,.2,chrome,0,0,0,orbit)
  ring(4.85,.055,cyan,0,-.12,0,orbit); ring(5.35,.055,pink,0,-.12,0,orbit)
  ring(3.4,.12,chrome,0,-.3,0,orbit); ring(3.23,.045,violet,0,-.42,0,orbit)
  for(let a=0;a<Math.PI*2;a+=Math.PI/8) {
    const x=Math.cos(a)*5.1, z=Math.sin(a)*5.1
    cylinder(.08,.08,1.8,chrome,x,.9,z,orbit)
  }
  // Reception: tiered, sculpted circular black-chrome desk.
  cylinder(3.5,3.75,.28,chrome,0,.14,-5)
  cylinder(3.23,3.38,1.06,dark,0,.8,-5)
  ring(3.3,.047,pink,0,.38,-5)
  ring(3.25,.055,cyan,0,1.24,-5)
  cylinder(3.48,3.31,.17,chrome,0,1.42,-5)
  cylinder(3.01,3.01,.04,black,0,1.52,-5)
  // Reception emblem and concierge: original stylized android.
  const attendant=new THREE.Group(); attendant.position.set(0,1.52,-5); scene.add(attendant)
  cylinder(.28,.43,.58,chrome,0,.3,0,attendant)
  mesh(new THREE.SphereGeometry(.37,32,20),chrome,0,.94,0,attendant)
  const visor=mesh(new THREE.SphereGeometry(.31,32,16),black,0,1.01,.14,attendant); visor.scale.set(1,.58,.42)
  box(.38,.035,.05,cyan,0,1.02,.302,attendant)
  ring(.45,.025,violet,0,1.45,0,attendant)
  for(const x of [-1.9,1.9]) {
    const screen=box(.95,.6,.1,black,x,1.9,-4.6); screen.rotation.x=-.2
    sign(['CHECK-IN'],.86,.3,x,1.91,-4.53,'#6feaff')
  }
  // Back-wall branding: layered metallic portal.
  const wallLogo=new THREE.Group(); wallLogo.position.set(0,5.3,-15.75); scene.add(wallLogo)
  const logoOuter=mesh(new THREE.TorusGeometry(2.2,.12,12,64),chrome,0,0,0,wallLogo)
  logoOuter.scale.y=1.08
  mesh(new THREE.TorusGeometry(1.92,.035,12,64),violet,0,0,.12,wallLogo)
  const diamond=mesh(new THREE.OctahedronGeometry(1.2),chrome,0,0,.17,wallLogo); diamond.scale.set(.72,1.3,.5)
  sign(['THE HOUSE OF','E L S E W H E R E'],12,2,0,2.65,-15.9,'#d9dbff')
  // Doors and vestibules.
  function door(x: number, label: string, sub: string, m: THREE.Material, color: string) {
    box(5.2,5.9,.6,dark,x,2.95,-15.7)
    box(4.5,4.9,.5,black,x,2.45,-15.2)
    for(const dx of [-2.3,2.3]) box(.11,4.9,.16,m,x+dx,2.45,-14.86)
    box(4.7,.10,.14,m,x,4.9,-14.86)
    box(.035,4.6,.11,m,x,2.3,-14.86)
    sign([label,sub],5.3,1.3,x,5.65,-14.85,color)
    box(4.8,.035,4,m,x,.035,-12.7)
    box(4.55,.042,3.8,black,x,.065,-12.7)
  }
  door(-9.4,'FATE//SYSTEM','GAMING FLOOR',cyan,'#80f3ff')
  door(9.4,'TRANSIT','ELEVATOR',pink,'#ffa3e2')
  // Kiosk with angled terminal display and illuminated base.
  const kiosk=new THREE.Group(); kiosk.position.set(6.5,0,1.5); kiosk.rotation.y=-.32; scene.add(kiosk)
  cylinder(.95,1.13,.16,chrome,0,.08,0,kiosk); ring(.92,.044,pink,0,.2,0,kiosk)
  box(.9,1.5,.65,dark,0,.95,0,kiosk); box(.12,1.35,.04,cyan,0,1,.34,kiosk)
  box(1.55,1.22,.24,chrome,0,2.05,0,kiosk); box(1.41,1.08,.06,black,0,2.05,.15,kiosk)
  sign(['MEMBERSHIP','CHECK-IN'],1.35,.66,0,2.06,.2,'#e0c1ff',kiosk)
  // Preview arcade cabinets (scenery only).
  for(let i=0;i<3;i++) {
    const g=new THREE.Group(); g.position.set(-10.8,0,1.6+i*2.75); g.rotation.y=Math.PI/2; scene.add(g)
    box(1.35,.2,1.15,chrome,0,.1,0,g); box(1.15,2.45,.84,dark,0,1.42,0,g)
    box(1.04,1.06,.13,black,0,1.82,.49,g)
    const mat=luminous[i]; box(.9,.08,.17,mat,0,2.42,.5,g); box(.06,1.05,.13,mat,-.53,1.83,.55,g); box(.06,1.05,.13,mat,.53,1.83,.55,g)
    sign(['FATE//'],.96,.45,0,2.58,.51,'#d9d9ff',g)
    for(let j=-1;j<=1;j++) box(.24,.42,.09,mat,j*.3,1.83,.58,g)
    box(1.22,.18,.83,chrome,0,1,.55,g)
    for(let j=-1;j<=1;j++) cylinder(.08,.08,.055,mat,j*.3,1.12,.71,g)
  }
  // Low lounge seating and a holographic sculpture.
  for(const z of [6,10]) {
    box(3.2,.55,1.25,ivory,9,.45,z)
    box(3.2,.72,.24,dark,9,.97,z-.5)
    box(3.3,.09,1.35,chrome,9,.12,z)
  }
  const sculpture=new THREE.Group(); sculpture.position.set(-7.3,2.2,9.1); scene.add(sculpture)
  cylinder(1.15,1.3,.35,chrome,-7.3,.18,9.1); ring(1.04,.05,cyan,-7.3,.42,9.1)
  mesh(new THREE.IcosahedronGeometry(.84,1),chrome,0,0,0,sculpture)
  const hoops=[0,1,2].map(i=>{const h=mesh(new THREE.TorusGeometry(1.35+i*.15,.034,10,64),luminous[i],0,0,0,sculpture); h.rotation.set(i*.9,i*.7,0); return h})
  // Fine dust points provide depth without obscuring navigation.
  const dust=new Float32Array(450*3)
  for(let i=0;i<dust.length;i+=3){dust[i]=(Math.random()-.5)*27; dust[i+1]=Math.random()*8.5+.3; dust[i+2]=(Math.random()-.5)*29}
  const dustGeo=new THREE.BufferGeometry(); dustGeo.setAttribute('position',new THREE.BufferAttribute(dust,3))
  const particles=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xb6befb,size:.025,transparent:true,opacity:.48})); scene.add(particles)
  // Player and exploratory camera.
  const avatar=new THREE.Group(); scene.add(avatar); avatar.visible=false
  cylinder(.27,.36,.72,dark,0,.83,0,avatar); mesh(new THREE.SphereGeometry(.24,24,16),chrome,0,1.49,0,avatar)
  ring(.26,.027,cyan,0,1.49,0,avatar)
  const pos=new THREE.Vector3(0,0,10.8)
  let yaw=0,pitch=-.035,view:View='first',locked=false,nearby:Destination|null=null
  const keys=new Set<string>()
  const bounds=[{x:0,z:-5,r:3.85},{x:6.5,z:1.5,r:1.05},{x:-7.3,z:9.1,r:1.4},{x:9,z:6,r:1.8},{x:9,z:10,r:1.8}]
  const allowed=(x:number,z:number)=>Math.abs(x)<13.25&&z>-14.1&&z<15&&bounds.every(o=>Math.hypot(x-o.x,z-o.z)>o.r)
  function emit(){onState({nearby,locked})}
  const interact=()=>{if(nearby){if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();keys.clear();onInteract(nearby)}}
  const keydown=(e:KeyboardEvent)=>{
    if((e.target as HTMLElement)?.closest?.('input,button,textarea,select,[role="dialog"]'))return
    const k=e.key.toLowerCase(); if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e','shift'].includes(k)){e.preventDefault();keys.add(k)}
    if(k==='e'&&!e.repeat)interact()
  }
  const keyup=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase())
  const blur=()=>keys.clear()
  const lockChange=()=>{locked=document.pointerLockElement===renderer.domElement;emit()}
  let drag=false,lastX=0,lastY=0,dragDistance=0
  const pointerDown=(e:PointerEvent)=>{drag=true;dragDistance=0;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)}
  const pointerMove=(e:PointerEvent)=>{
    if(locked){yaw-=e.movementX*.0025;pitch=Math.max(-.9,Math.min(.8,pitch-e.movementY*.0025))}
    else if(drag){const dx=e.clientX-lastX,dy=e.clientY-lastY;dragDistance+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.004;pitch=Math.max(-.9,Math.min(.8,pitch-dy*.004));lastX=e.clientX;lastY=e.clientY}
  }
  const pointerUp=(e:PointerEvent)=>{drag=false;if(e.pointerType==='mouse'&&dragDistance<5&&!locked){try{const result=renderer.domElement.requestPointerLock();if(result)void result.catch(()=>{})}catch{/* drag mode remains available */}}}
  const pointerCancel=()=>{drag=false}
  renderer.domElement.addEventListener('pointerdown',pointerDown)
  renderer.domElement.addEventListener('pointermove',pointerMove)
  renderer.domElement.addEventListener('pointerup',pointerUp)
  renderer.domElement.addEventListener('pointercancel',pointerCancel)
  document.addEventListener('pointerlockchange',lockChange)
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur)
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  const observer=new ResizeObserver(resize);observer.observe(host);resize()
  let frame=0,last=performance.now()
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  function tick(now:number){
    const dt=Math.min((now-last)/1000,.04);last=now
    const look=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw))
    const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
    const dir=new THREE.Vector3()
    if(keys.has('w')||keys.has('arrowup'))dir.add(look)
    if(keys.has('s')||keys.has('arrowdown'))dir.sub(look)
    if(keys.has('a')||keys.has('arrowleft'))dir.sub(right)
    if(keys.has('d')||keys.has('arrowright'))dir.add(right)
    if(dir.lengthSq()){dir.normalize().multiplyScalar(dt*(keys.has('shift')?5.8:3.4));if(allowed(pos.x+dir.x,pos.z))pos.x+=dir.x;if(allowed(pos.x,pos.z+dir.z))pos.z+=dir.z}
    avatar.position.copy(pos);avatar.rotation.y=yaw;avatar.visible=view==='third'
    const ray=new THREE.Vector3(look.x*Math.cos(pitch),Math.sin(pitch),look.z*Math.cos(pitch))
    if(view==='first'){camera.position.copy(pos).add(new THREE.Vector3(0,1.72,0));camera.lookAt(camera.position.clone().add(ray))}
    else {camera.position.copy(pos).addScaledVector(look,-3.1).add(new THREE.Vector3(0,2.65,0));camera.position.x=THREE.MathUtils.clamp(camera.position.x,-13.9,13.9);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-15.5,15.5);camera.lookAt(pos.clone().addScaledVector(ray,2).add(new THREE.Vector3(0,1.1,0)))}
    let n:Destination|null=null,closest=Infinity
    for(const t of targets){const d=Math.hypot(pos.x-t.x,pos.z-t.z);if(d<t.radius&&d<closest){n=t.id;closest=d}}
    // Desk collision still permits interaction from its outer rim.
    if(!n&&Math.hypot(pos.x,pos.z+5)<5.15)n='concierge'
    if(n!==nearby){nearby=n;emit()}
    if(!reduced){diamond.rotation.y=now*.0005;sculpture.rotation.y=now*.00045;hoops.forEach((h,i)=>h.rotation.z=now*.0003*(i+1));attendant.position.y=1.52+Math.sin(now*.0017)*.025;particles.rotation.y=now*.000009}
    renderer.render(scene,camera);frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  return {
    reset(){pos.set(0,0,10.8);yaw=0;pitch=-.035;keys.clear()},
    setView(v){view=v},
    setMovement(k,pressed){if(pressed)keys.add(k);else keys.delete(k)},
    interact,
    dispose(){cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);document.removeEventListener('pointerlockchange',lockChange);if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if('map' in m&&m.map instanceof THREE.Texture)m.map.dispose();m.dispose()}}});env.dispose();renderer.dispose();renderer.domElement.remove()}
  }
}
