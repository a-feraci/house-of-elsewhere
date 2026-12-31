import * as THREE from 'three'
import { display, polishedFloor, pendant } from './finish'
import { brand } from '../../components/brand'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {filters,photoFrame,type PhotoSettings} from '../../features/photo/photoSettings'
import type {ImportedAvatar} from '../../avatar/vrmAvatar'
import {DEFAULT_ORBIT,clamp,headingFromMovement,frontHeading,orbitOffset,orbitRoomFraction,mirrorResolution} from './cameraOrbit'
import { fx } from '../../games/Sound'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { defaultLook, items, names, nearest, pennies, spots, walkable } from '../../house/places'
import type { Destination, Look, RoomId, Find } from '../../house/places'
import { person, release, toy, residentCat, clueProp } from '../../house/people'
import { guideRoute, type Stop, type Point } from '../../house/tour'
export type { Destination, RoomId } from '../../house/places'
export type View = 'first' | 'third'
export type WorldState = { nearby: Destination | null; locked: boolean }
export interface WorldController {
  position(): {x:number;z:number}
  dress(look:Look):void
  setFound(found:Find[]):void
  setImported(file:Blob|null,report:(status:string)=>void):void
  setGuide(stop:Stop|null):void
  reset(): void
  recenterCamera():void
  frontCamera():void
  setPhoto(settings:PhotoSettings|null):void
  capturePhoto():Promise<Blob>
  setView(view: View): void
  setMovement(key: string, pressed: boolean): void
  interact(): void
  dispose(): void
}
const colors = { cyan: 0x00e5ff, pink: 0xff42b3, violet: 0x884dff }
export function createReception(host: HTMLElement, onState: (s: WorldState) => void, onInteract: (id: Destination) => void, zone: RoomId = 'reception'): WorldController {
  const gaming = zone === 'gaming'
  const animations: Array<(now:number)=>void> = []
  const prizes=zone==='prizes'
  const vesperLook:Look={...defaultLook,style:'Bob',hair:'#eccda1',highlight:'#fff3ac',outfit:'Gala',skin:'#a56749',eyes:'#789177',lipColor:'#740a39',lipstick:91,liner:72,shadow:58,adornment:'Hoops',jaw:61}
  let guide:ReturnType<typeof person>|null=null, guidePath:Point[]=[], guideActive=false
  let guideStop:Stop|null=null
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
  renderer.domElement.setAttribute('aria-label', '3D '+(gaming?'gaming floor':prizes?'prize floor':'reception lobby')+'. Drag or click to look, use WASD or the on-screen controls to move.')
  host.appendChild(renderer.domElement)
  const camera = new THREE.PerspectiveCamera(65, 1, .1, 110)
  scene.add(camera)
  let handItem:THREE.Group|null=null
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
  const gold=new THREE.MeshStandardMaterial({color:0xefbc7b,metalness:.86,roughness:.21})
  const champagne=neon(0xffdfab)
  const floor=polishedFloor()
  scene.add(floor)
  pendant(scene,gold)
  for(const side of [-1,1]){
    for(const z of [-10,-3,4,11]){
      const rod=box(.046,5,.046,champagne,side*12.9,6.4,z)
      rod.rotation.z=side*.12
      cylinder(.105,.16,.32,gold,side*13.2,3.86,z)
    }
    for(const x of [2.4,2.48,10.4,10.56])box(.023,.01,32,gold,x*side,.009,0)
    for(const y of [1.05,6.8,6.94])box(.16,.06,32,gold,14.63*side,y,0)
  }
  ring(5.72,.025,gold,0,.058,-4.7)
  ring(5.79,.012,champagne,0,.058,-4.7)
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
  if(prizes){
    sign(['L O S T   &   F O U N D','REDEMPTION   •   FLOOR 03'],18,4.5,0,5.9,-15.8,'#ffdcb2')
    box(8,1.03,2.2,dark,0,.52,-4.1)
    box(8.25,.11,2.4,gold,0,1.1,-4.1)
    sign(['CLAIM PRIZES'],6,1.3,0,.57,-2.98,'#ffedcc')
    const collection=['bunny','cat','duck','star'] as const
    collection.forEach((kind,i)=>{
      const x=i*2.02-3.03
      const figure=toy(kind)
      figure.position.set(x,1.98,-4);figure.scale.setScalar(1.23);scene.add(figure)
      ring(.79,.025,luminous[i%3],x,1.2,-4)
      animations.push(t=>{figure.position.y=1.98+.06*Math.sin(t*.002+i);figure.rotation.y=.36*Math.sin(t*.001+i)})
      const hoop=mesh(new THREE.TorusGeometry(1.33,.044,10,48),gold,x*1.6,3,-9)
      const mascot=toy(kind);mascot.scale.setScalar(1.7);hoop.add(mascot)
    })
    for(const side of [-1,1]){
      box(.12,5,.18,pink,side*2.5,2.5,15.85)
      for(let j=0;j<5;j++){
        const drape=cylinder(.86,.88,9,j%2?dark:violet,side*(7+j*1.5),4.5,-15)
        drape.scale.z=.5
      }
    }
    const back=sign(['HOUSE ELEVATOR','SELECT YOUR FLOOR'],6,2,0,4.8,15.7,'#ffdcaa')
    back.rotation.y=Math.PI
    ring(3,.04,pink,0,.07,-3.5)
  }else if (!gaming) {
  // Suspended ceiling feature: orbital rings.
  const orbit=new THREE.Group(); orbit.position.set(0,7.9,-4.7); scene.add(orbit)
  ring(5.1,.2,gold,0,0,0,orbit)
  ring(4.85,.055,cyan,0,-.12,0,orbit); ring(5.35,.055,pink,0,-.12,0,orbit)
  ring(3.4,.12,chrome,0,-.3,0,orbit); ring(3.23,.045,violet,0,-.42,0,orbit)
  for(let a=0;a<Math.PI*2;a+=Math.PI/8) {
    const x=Math.cos(a)*5.1, z=Math.sin(a)*5.1
    cylinder(.08,.08,1.8,chrome,x,.9,z,orbit)
  }
  // Reception: tiered, sculpted circular black-chrome desk.
  cylinder(3.5,3.75,.28,gold,0,.14,-5)
  cylinder(3.23,3.38,1.06,dark,0,.8,-5)
  ring(3.3,.047,pink,0,.38,-5)
  ring(3.25,.055,cyan,0,1.24,-5)
  cylinder(3.48,3.31,.17,gold,0,1.42,-5)
  cylinder(3.01,3.01,.04,black,0,1.52,-5)
  const concierge=person(vesperLook);guide=concierge
  const attendant=concierge.group
  attendant.position.set(0,.38,-2.64);attendant.scale.setScalar(1.27);scene.add(attendant)
  animations.push(t=>{if(!guideActive)concierge.pose(t,false)})
  for(const x of [-1.9,1.9]) {
    const screen=box(.95,.6,.1,black,x,1.9,-4.6); screen.rotation.x=-.2
    sign(['CHECK-IN'],.86,.3,x,1.91,-4.53,'#6feaff')
  }
  // Official House identity mounted as an illuminated chrome-backed wall sign.
  box(10.75,6.35,.10,gold,0,5.04,-16.05)
  box(10.62,6.22,.12,black,0,5.04,-15.94)
  const brandTexture=new THREE.TextureLoader().load(brand.lockup)
  brandTexture.colorSpace=THREE.SRGBColorSpace
  const brandMaterial=new THREE.MeshBasicMaterial({map:brandTexture,transparent:true,toneMapped:false,depthWrite:false})
  mesh(new THREE.PlaneGeometry(10.4,10.4*800/1360),brandMaterial,0,5.04,-15.86)
  const deskMark=new THREE.TextureLoader().load(brand.mark)
  deskMark.colorSpace=THREE.SRGBColorSpace
  mesh(new THREE.PlaneGeometry(.82,.79),new THREE.MeshBasicMaterial({map:deskMark,transparent:true,depthWrite:false,toneMapped:false}),0,.86,-1.61)
  // Narrow accent strips highlight the plaque without changing the brand palette.
  box(10.72,.045,.12,violet,0,8.27,-15.82)
  box(10.72,.045,.12,cyan,0,1.81,-15.82)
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
  door(-9.4,'HOUSE ELEVATOR','SELECT YOUR FLOOR',cyan,'#80f3ff')
  box(4.6,5.1,.3,dark,9.4,2.55,-15.7);sign(['ELSEWHERE','PRIVATE WING'],4.8,1.2,9.4,5.4,-15.4,'#b2a4e6')
  // Kiosk with angled terminal display and illuminated base.
  const kiosk=new THREE.Group(); kiosk.position.set(6.5,0,1.5); kiosk.rotation.y=-.32; scene.add(kiosk)
  cylinder(.95,1.13,.16,chrome,0,.08,0,kiosk); ring(.92,.044,pink,0,.2,0,kiosk)
  box(.9,1.5,.65,dark,0,.95,0,kiosk); box(.12,1.35,.04,cyan,0,1,.34,kiosk)
  box(1.55,1.22,.24,chrome,0,2.05,0,kiosk); box(1.41,1.08,.06,black,0,2.05,.15,kiosk)
  sign(['MEMBERSHIP','CHECK-IN'],1.35,.66,0,2.06,.2,'#e0c1ff',kiosk)
  // The three low-stake lobby machines.
  for(let i=0;i<3;i++) {
    const g=new THREE.Group(); g.position.set(-10.8,0,1.6+i*2.75); g.rotation.y=Math.PI/2; scene.add(g)
    box(1.35,.2,1.15,chrome,0,.1,0,g); box(1.15,2.45,.84,dark,0,1.42,0,g)
    box(1.04,1.06,.13,black,0,1.82,.49,g)
    const mat=luminous[i]; box(.9,.08,.17,mat,0,2.42,.5,g); box(.06,1.05,.13,mat,-.53,1.83,.55,g); box(.06,1.05,.13,mat,.53,1.83,.55,g)
    sign([names[pennies[i]].toUpperCase(),'1 CR'],1.52,.65,0,2.71,.56,'#fff1cb',g)
    for(let j=-1;j<=1;j++) box(.24,.42,.09,mat,j*.3,1.83,.58,g)
    sign([['☾  ☾  ☾','♥  ♥  ♥','♦  ♦  ♦'][i]],1.23,.53,0,1.84,.65,'#ffffff',g)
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
  animations.push(now=>{sculpture.rotation.y=now*.00045;hoops.forEach((h,i)=>h.rotation.z=now*.0003*(i+1))})
  } else {
    // FATE//SYSTEM: a walkable showcase for the original game and future cabinets.
    const lightArc=new THREE.Group(); lightArc.position.set(0,7.9,-4.7); scene.add(lightArc)
    ring(5.25,.23,gold,0,0,0,lightArc);ring(5.05,.062,pink,0,-.15,0,lightArc)
    ring(3.98,.16,chrome,0,-.35,0,lightArc);ring(3.83,.05,cyan,0,-.47,0,lightArc)
    for(let a=0;a<Math.PI*2;a+=Math.PI/10) cylinder(.075,.075,1.5,chrome,Math.cos(a)*5.25,.95,Math.sin(a)*5.25,lightArc)
    box(11,4.4,.2,chrome,0,5.65,-16.02);box(10.83,4.22,.25,black,0,5.65,-15.89)
    sign(['F A T E // S Y S T E M','GAMING FLOOR'],10.6,2.8,0,5.65,-15.69,'#d4e7ff')
    box(11,.055,.15,cyan,0,7.9,-15.64);box(11,.055,.15,pink,0,3.44,-15.64)
    // A glowing central walkway and a dark pedestal make the legacy cabinet the visual focus.
    cylinder(3.1,3.25,.18,chrome,0,.09,-6.3);cylinder(2.92,2.92,.025,black,0,.19,-6.3)
    ring(3.1,.058,cyan,0,.23,-6.3);ring(3.27,.025,violet,0,.09,-6.3)
    for(const x of [-4,4]) {box(.055,.035,25,cyan,x,.025,0);box(.035,.03,25,pink,x*1.065,.032,0)}
    // Attract mode. The cabinet dialog handles gameplay.
    const cards=display(true),crystals=display(false)
    function cabinet(x:number,z:number,yaw:number,title:string,accent:THREE.Material,featured=false) {
      const g=new THREE.Group();g.position.set(x,featured ? .22 : 0,z);g.rotation.y=yaw;scene.add(g)
      const scale=featured?1.55:1;g.scale.setScalar(scale)
      if(!featured){
        const themes:Record<string,number>={'NEON CIRCUIT':0xff57b6,'ECHO MATCH':0x60f8d0,'SIGNAL LOCK':0xb68aff,'QUANTUM':0x915dff,'ASTRAL WHEEL':0xffbd67,'BINARY DICE':0x75b9ff}
        accent=neon(themes[title]??colors.cyan)
        const shape=title==='ASTRAL WHEEL'?new THREE.TorusGeometry(.42,.07,12,40):title==='BINARY DICE'?new THREE.BoxGeometry(.47,.47,.47):title==='ECHO MATCH'?new THREE.OctahedronGeometry(.34):new THREE.IcosahedronGeometry(.29,0)
        const beacon=mesh(shape,accent,0,3.83,.05,g)
        animations.push(now=>{beacon.rotation.y=now*.0007;beacon.rotation.z=Math.sin(now*.0007)*.28;beacon.position.y=3.82+Math.sin(now*.0018+x)*.12})
        for(const side of [-1,1]){box(.11,2.4,.18,accent,side*.83,1.55,.13,g);box(.13,.57,.29,chrome,side*.83,.35,.15,g)}
      }
      box(1.7,.18,1.25,chrome,0,.09,0,g)
      box(1.43,2.65,1.02,dark,0,1.51,0,g)
      box(1.55,.48,1.04,gold,0,2.98,0,g);box(1.41,.39,.08,black,0,2.98,.56,g)
      sign([title],1.39,.36,0,2.99,.62,featured?'#d7ecff':x<0?'#ff95b9':'#96fff4',g)
      box(1.45,.065,.1,accent,0,2.75,.6,g)
      box(1.36,1.18,.06,black,0,1.93,.55,g)
      for(const side of [-1,1])box(.045,1.18,.12,accent,side*.71,1.93,.6,g)
      for(const side of [-1,1])box(.028,2.58,.04,gold,side*.746,1.53,.5,g)
      if(!featured){
        if(title==='NEON CIRCUIT'||title==='QUANTUM')mesh(new THREE.PlaneGeometry(1.31,1.09),x<0?cards:crystals,0,1.93,.591,g)
        else sign([title==='ECHO MATCH'?'◈  ?  ◈':title==='SIGNAL LOCK'?'☾  ✦  ⚡':title==='ASTRAL WHEEL'?'◉  ✦  ◉':'⚄  ⚅'],1.31,1.09,0,1.93,.592,'#d8f7ff',g)
        const crest=mesh(new THREE.OctahedronGeometry(.25),accent,0,3.55,0,g)
        if(x<0){
          crest.visible=false
          sign(['♠  ♥  ♣'],2.1,.78,0,3.57,.3,'#ffc292',g)
        }else animations.push(now=>{crest.rotation.y=now*.001})
      }else{
      // Create an idle reel texture with abstract symbols, not a playable paytable.
      const strip=document.createElement('canvas');strip.width=128;strip.height=512
      const ctx=strip.getContext('2d')!;ctx.fillStyle='#171b30';ctx.fillRect(0,0,128,512)
      const symbols=['🛸','🌙','✨','🤖','👽','💋','🌙','✨']
      symbols.forEach((symbol,i)=>{ctx.fillStyle=i%2?'#ffc4ed':'#c3f8ff';ctx.font='bold 42px Arial';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(symbol,64,i*64+32);ctx.strokeStyle='#6a5679';ctx.strokeRect(0,i*64,128,64)})
      const texture=new THREE.CanvasTexture(strip);texture.colorSpace=THREE.SRGBColorSpace
      const reelmat=new THREE.MeshBasicMaterial({map:texture,toneMapped:false})
      for(let j=-1.5;j<=1.5;j++){
        const reel=mesh(new THREE.CylinderGeometry(.22,.22,.29,24,1,true),reelmat,j*.32,1.94,.6,g)
        reel.rotation.z=Math.PI/2;reel.rotation.x=j*.7
        animations.push(now=>{reel.rotation.x=j*.7+Math.floor(now/4000)*Math.PI/4+Math.min(1,Math.max(0,(now%4000-3100-j*120)/500))*Math.PI/4})
      }
      box(1.25,.05,.11,accent,0,1.66,.67,g);box(1.25,.05,.11,accent,0,2.21,.67,g)
      }
      box(1.55,.2,1,chrome,0,1.12,.48,g)
      for(let j=-1;j<=1;j++)cylinder(.095,.095,.065,j===1?pink:accent,j*.34,1.25,.75,g)
      box(.12,.77,.08,accent,0,.49,.56,g)
      if(featured) {
        const crown=mesh(new THREE.TorusGeometry(.54,.045,12,48),accent,0,3.75,0,g);crown.rotation.y=.15
        mesh(new THREE.OctahedronGeometry(.35),chrome,0,3.75,0,g)
        animations.push(now=>{crown.rotation.z=now*.00035})
      }
    }
    cabinet(0,-6.3,0,'FateL00p.exe',cyan,true)
    for(const [i,z] of [-7,0,7].entries()) {cabinet(-8.4,z,Math.PI/2,['NEON CIRCUIT','ECHO MATCH','SIGNAL LOCK'][i],pink);cabinet(8.4,z,-Math.PI/2,['QUANTUM','ASTRAL WHEEL','BINARY DICE'][i],violet)}
    // Physical return portal on the southern wall.
    const exit=new THREE.Group();exit.position.set(0,0,15.7);exit.rotation.y=Math.PI;scene.add(exit)
    box(5.2,5.9,.5,chrome,0,2.95,0,exit);box(4.9,5.6,.55,black,0,2.8,.05,exit)
    for(const dx of [-2.28,2.28])box(.075,5.3,.1,cyan,dx,2.65,.37,exit)
    box(4.6,.075,.1,cyan,0,5.3,.37,exit);sign(['HOUSE ELEVATOR','SELECT YOUR FLOOR'],5.2,1.1,0,6.15,.4,'#b0f6ff',exit)
    // Accent pods make the arcade wings feel like connected districts.
    for(const side of [-1,1])for(const z of [-10.5,3.5]){
      cylinder(.64,.75,.22,chrome,side*11.5,.11,z);ring(.62,.04,side===-1?pink:violet,side*11.5,.25,z)
      const orb=mesh(new THREE.IcosahedronGeometry(.46,1),side===-1?pink:violet,side*11.5,1.5,z)
      animations.push(now=>{orb.rotation.y=now*.00055;orb.position.y=1.5+Math.sin(now*.0015+z)*.14})
    }
  }
  // Residents have their own faces, outfits and short dialogue encounters.
  const targets=new Map<Destination,THREE.Object3D>()
  const residentLooks:Partial<Record<Destination,Look>>={
    guest:{...defaultLook,shape:'Straight',style:'Cascade',hair:'#322d59',highlight:'#a3baff',skin:'#d3a886',outfit:'Equinox',eyes:'#c8a9ff',lipstick:26,adornment:'None'},
    cipher:{...defaultLook,shape:'Straight',style:'Crop',hair:'#dcebf4',highlight:'#947fe7',skin:'#93644d',outfit:'Circuit',eyes:'#80e6f5',lipstick:0,liner:0,lashes:4,shadow:0,blush:0,adornment:'None',shoulders:85,jaw:84},
    lumi:{...defaultLook,style:'Twin buns',hair:'#e8a1ff',highlight:'#81fff0',skin:'#f0c2a1',outfit:'Gala',fabricColor:'#68295e',eyes:'#b5dffd',adornment:'Drops'}
  }
  for(const spot of spots[zone]){
    const look=residentLooks[spot.id]
    if(look){
      const npc=person(look);npc.group.position.set(spot.x,0,spot.z);scene.add(npc.group);targets.set(spot.id,npc.group)
      npc.group.rotation.y=spot.x<0?.3:-.35
      const label=sign([names[spot.id]],1.4,.36,spot.x,2.05,spot.z+.24,'#d8dcff')
      animations.push(t=>{npc.pose(t,false);label.quaternion.copy(camera.quaternion)})
    }
    if(spot.id==='mobius'){
      const cat=residentCat();cat.group.position.set(spot.x,0,spot.z);cat.group.scale.setScalar(.82);scene.add(cat.group);targets.set(spot.id,cat.group)
      const label=sign(['MÖBIUS'],1.2,.32,spot.x,.88,spot.z+.18,'#c9b9ff')
      animations.push(t=>{cat.pose(t);label.quaternion.copy(camera.quaternion)})
    }
  }
  const guideBeacon=new THREE.Group();scene.add(guideBeacon);guideBeacon.visible=false
  ring(.7,.04,cyan,0,.08,0,guideBeacon);ring(.52,.023,pink,0,.09,0,guideBeacon)
  const beaconPoint=mesh(new THREE.OctahedronGeometry(.115),cyan,0,2.26,0,guideBeacon)
  // Fine dust points provide depth without obscuring navigation.
  const dust=new Float32Array(450*3)
  for(let i=0;i<dust.length;i+=3){dust[i]=(Math.random()-.5)*27; dust[i+1]=Math.random()*8.5+.3; dust[i+2]=(Math.random()-.5)*29}
  const dustGeo=new THREE.BufferGeometry(); dustGeo.setAttribute('position',new THREE.BufferAttribute(dust,3))
  const particles=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xb6befb,size:.025,transparent:true,opacity:.48})); scene.add(particles)
  // Player and exploratory camera.
  const relics=new Map<Find,THREE.Group>();let collected:Find[]=[]
  for(const {id,x,z} of spots[zone]){
    if(!(id in items))continue
    const relic=new THREE.Group();scene.add(relic);relic.position.set(x,.42,z);relics.set(id as Find,relic)
    if(id==='key'){
      mesh(new THREE.TorusGeometry(.095,.023,8,20),gold,0,.12,0,relic)
      box(.04,.26,.035,gold,0,-.1,0,relic);box(.1,.05,.04,gold,.05,-.19,0,relic)
    }else if(id==='thread'||id==='token'){
      mesh(new THREE.TorusGeometry(.14,id==='thread' ? .045:.02,12,30),id==='thread'?violet:chrome,0,0,0,relic)
      if(id==='token')box(.11,.11,.035,champagne,0,0,0,relic).rotation.z=.785
    }else{
      box(.24,.34,.03,id==='echo'?cyan:ivory,0,0,0,relic)
      for(let i=0;i<3;i++)box(.15,.015,.04,gold,0,.07-.063*i,0,relic)
    }
    ring(.32,.016,champagne,0,-.345,0,relic)
    mesh(new THREE.OctahedronGeometry(.05),champagne,0,.36,0,relic)
    animations.push(t=>{relic.rotation.y=t*.001;relic.position.y=.46+.05*Math.sin(t*.003)})
  }
  let model=person(defaultLook),imported:ImportedAvatar|null=null,importRevision=0,disposed=false
  const avatar=new THREE.Group();scene.add(avatar);avatar.add(model.group);avatar.visible=false
  const pos=new THREE.Vector3(0,0,10.8)
  // One live reflection per room; render the normally hidden first-person avatar only in the reflection.
  const compactMirror=window.matchMedia('(max-width: 760px), (pointer: coarse)').matches
  const mirror=new Reflector(new THREE.PlaneGeometry(3.0,3.0),{textureWidth:1024,textureHeight:1024,multisample:compactMirror?0:Math.min(2,renderer.capabilities.maxSamples),color:0xc3d7ed,clipBias:.003})
  mirror.position.set(-13.65,1.68,11.7);mirror.rotation.y=Math.PI/2;scene.add(mirror)
  box(.14,3.25,3.25,chrome,-13.78,1.68,11.7)
  for(const z of [10.07,13.33])box(.12,3.4,.075,cyan,-13.54,1.68,z)
  const reflect=mirror.onBeforeRender.bind(mirror)
  mirror.onBeforeRender=(r,sc,c,g,m,group)=>{
    if(c!==camera)return
    const visible=avatar.visible, floorVisible=floor.visible, handVisible=handItem?.visible
    avatar.visible=true;floor.visible=false;if(handItem)handItem.visible=false
    try{reflect(r,sc,c,g,m,group)}finally{avatar.visible=visible;floor.visible=floorVisible;if(handItem)handItem.visible=handVisible??true}
  }

  let yaw=0,pitch=-.035,facing=0,orbitElevation=DEFAULT_ORBIT.elevation,orbitDistance=DEFAULT_ORBIT.distance,view:View='first',locked=false,nearby:Destination|null=null
  let photo:PhotoSettings|null=null
  let previousCamera:{view:View;yaw:number;pitch:number;elevation:number;distance:number}|null=null
  const keys=new Set<string>()
  const allowed=walkable(zone)
  function emit(){onState({nearby,locked})}
  function recenterCamera(){yaw=facing;pitch=-.035;orbitElevation=photo?.framing==='portrait'?.02:DEFAULT_ORBIT.elevation;if(!photo)orbitDistance=DEFAULT_ORBIT.distance}
  function frontCamera(){if(view==='third'){yaw=frontHeading(facing);orbitElevation=photo?.framing==='portrait'?.02:.12;if(!photo)orbitDistance=3.0}}
  function turnCamera(dx:number,dy:number,rate:number){
    yaw-=dx*rate
    if(view==='first'){pitch=clamp(pitch-dy*rate,-.9,.8);facing=yaw}
    else orbitElevation=clamp(orbitElevation-dy*rate,-.12,1.05)
  }
  const interact=()=>{if(!photo&&nearby){if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();keys.clear();const target=nearby==='concierge'?guide?.group:targets.get(nearby);if(target){const focus=target.position.clone().add(new THREE.Vector3(0,nearby==='mobius'?.5:1.3*target.scale.y,0));const dir=pos.clone().sub(target.position);dir.y=0;if(dir.length()<.5)dir.set(0,0,1);dir.normalize();const side=new THREE.Vector3(dir.z,0,-dir.x);target.rotation.y=Math.atan2(dir.x,dir.z);avatar.position.copy(target.position).addScaledVector(side,nearby==='mobius'?.85:1.0).addScaledVector(dir,.35);avatar.position.y=0;avatar.rotation.y=Math.atan2(dir.x-side.x*.45,dir.z-side.z*.45);avatar.visible=true;focus.addScaledVector(side,.38);focus.y=nearby==='mobius'?1.02:Math.max(1.2,focus.y);camera.position.copy(focus).addScaledVector(dir,3.35).add(new THREE.Vector3(0,.36,0));camera.lookAt(focus);renderer.render(scene,camera)}onInteract(nearby)}}
  const keydown=(e:KeyboardEvent)=>{
    if(document.querySelector('[aria-modal="true"]')||(e.target as HTMLElement)?.closest?.('input,textarea,select,[role="dialog"]'))return
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(photo)return
    const k=e.key.toLowerCase(); if(view==='third'&&(k==='c'||k==='f')&&!e.repeat){e.preventDefault();if(k==='c')recenterCamera();else frontCamera();return}
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e','shift'].includes(k)){e.preventDefault();keys.add(k)}
    if(k==='e'&&!e.repeat)interact()
  }
  const keyup=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase())
  const blur=()=>keys.clear()
  const lockChange=()=>{locked=document.pointerLockElement===renderer.domElement;emit()}
  let drag=false,lastX=0,lastY=0,dragDistance=0
  const pointerDown=(e:PointerEvent)=>{
    if(document.pointerLockElement||!e.isPrimary)return
    try{renderer.domElement.setPointerCapture(e.pointerId)}
    catch{drag=false;return}
    drag=true;dragDistance=0;lastX=e.clientX;lastY=e.clientY
  }
  const pointerMove=(e:PointerEvent)=>{
    if(locked){turnCamera(e.movementX,e.movementY,.0025)}
    else if(drag){const dx=e.clientX-lastX,dy=e.clientY-lastY;dragDistance+=Math.abs(dx)+Math.abs(dy);turnCamera(dx,dy,.004);lastX=e.clientX;lastY=e.clientY}
  }
  const pointerUp=(e:PointerEvent)=>{drag=false;if(!photo&&e.pointerType==='mouse'&&dragDistance<5&&!locked){try{const result=renderer.domElement.requestPointerLock();if(result)void result.catch(()=>{})}catch{/* drag mode remains available */}}}
  const pointerCancel=()=>{drag=false}
  const wheel=(e:WheelEvent)=>{if(view==='third'){e.preventDefault();const units=e.deltaMode===1?16:e.deltaMode===2?host.clientHeight:1;orbitDistance=clamp(orbitDistance+e.deltaY*units*.002,photo?.framing==='portrait'?.55:1.5,photo?6.5:5.8)}}
  renderer.domElement.addEventListener('wheel',wheel,{passive:false})
  renderer.domElement.addEventListener('pointerdown',pointerDown)
  renderer.domElement.addEventListener('pointermove',pointerMove)
  renderer.domElement.addEventListener('pointerup',pointerUp)
  renderer.domElement.addEventListener('pointercancel',pointerCancel)
  document.addEventListener('pointerlockchange',lockChange)
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur)
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
    const pixels=renderer.getDrawingBufferSize(new THREE.Vector2())
    const target=mirrorResolution(pixels.x,pixels.y,compactMirror,renderer.capabilities.maxTextureSize)
    const rt=mirror.getRenderTarget();if(rt.width!==target.width||rt.height!==target.height)rt.setSize(target.width,target.height)
  }
  const observer=new ResizeObserver(resize);observer.observe(host);resize()
  let frame=0,last=performance.now()
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let rendered=false
  function setGuide(stop:Stop|null){
    guideStop=stop?.room===zone?stop:null
    guideBeacon.visible=!!guideStop
    if(!guideStop){
      guideActive=false;guidePath=[]
      if(guide){if(zone==='reception'){guide.group.position.set(0,.38,-2.64);guide.group.scale.setScalar(1.27);guide.group.rotation.y=0}else{release(guide.group);guide=null}}
      return
    }
    guideBeacon.position.set(guideStop.x,0,guideStop.z)
    if(!guide){guide=person(vesperLook);scene.add(guide.group);guide.group.position.set(-.9,0,8.7)}
    if(!guideActive&&zone==='reception'){guide.group.position.set(0,0,-.45);guide.group.scale.setScalar(1.05)}
    guideActive=true;guidePath=guideRoute(zone,guide.group.position,guideStop)
  }

  function tick(now:number){
    if(host.closest("[inert]")&&rendered){keys.clear();last=now;if(document.querySelector(".dialogue-overlay")&&!reduced){animations.forEach(animate=>animate(now));imported?.pose(now,false);renderer.render(scene,camera)}frame=requestAnimationFrame(tick);return}
    const dt=Math.min((now-last)/1000,.04);last=now
    const look=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw))
    const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
    const dir=new THREE.Vector3()
    if(keys.has('w')||keys.has('arrowup'))dir.add(look)
    if(keys.has('s')||keys.has('arrowdown'))dir.sub(look)
    if(keys.has('a')||keys.has('arrowleft'))dir.sub(right)
    if(keys.has('d')||keys.has('arrowright'))dir.add(right)
    if(dir.lengthSq()){
      if(view==='third')facing=headingFromMovement(dir.x,dir.z,facing)
      dir.normalize().multiplyScalar(dt*(keys.has('shift')?5.8:3.4));if(allowed(pos.x+dir.x,pos.z))pos.x+=dir.x;if(allowed(pos.x,pos.z+dir.z))pos.z+=dir.z
    }
    if(view==='first')facing=yaw
    avatar.position.copy(pos);avatar.rotation.y=facing+Math.PI
    if(photo){if(imported)imported.pose(reduced?0:now,false,photo.expression,photo.pose);else model.pose(reduced?0:now,false)}
    else if(!reduced){if(imported)imported.pose(now,dir.lengthSq()>0);else model.pose(now,dir.lengthSq()>0)}
    avatar.visible=view==='third'
    const ray=new THREE.Vector3(look.x*Math.cos(pitch),Math.sin(pitch),look.z*Math.cos(pitch))
    if(view==='first'){camera.position.copy(pos).add(new THREE.Vector3(0,1.72,0));camera.lookAt(camera.position.clone().add(ray))}
    else {
      const target=pos.clone().add(new THREE.Vector3(0,photo?photoFrame(photo.framing,photo.zoom,imported?.headY??1.5).height:1.03,0))
      const offset=orbitOffset(yaw,orbitElevation,orbitDistance)
      const distance=orbitRoomFraction(pos.x,pos.z,offset.x,offset.z)
      camera.position.copy(target).add(new THREE.Vector3(offset.x,offset.y,offset.z).multiplyScalar(distance))
      camera.lookAt(target)
    }
    const n=nearest(zone,pos.x,pos.z,collected)
    if(n!==nearby){nearby=n;if(n&&['legacy','neon','quantum','echoMatch','signal','astral','dice','moon','berry','bell'].includes(n))fx('ui');emit()}
    if(guideActive&&guide){
      const point=guidePath[0],gp=guide.group.position
      if(point){
        const dx=point.x-gp.x,dz=point.z-gp.z,dist=Math.hypot(dx,dz),step=Math.min(dist,dt*2.6)
        if(dist<.045)guidePath.shift()
        else{gp.x+=dx/dist*step;gp.z+=dz/dist*step;guide.group.rotation.y=Math.atan2(dx,dz)}
      }else guide.group.rotation.y=Math.atan2(pos.x-gp.x,pos.z-gp.z)
      if(!reduced)guide.pose(now,!!point)
    }
    if(guideStop&&!reduced){beaconPoint.position.y=2.26+.12*Math.sin(now*.003);beaconPoint.rotation.y=now*.0015}
    if(handItem)handItem.visible=view==='first'
    if(!reduced){animations.forEach(fn=>fn(now));particles.rotation.y=now*.000009}
    renderer.render(scene,camera);rendered=true;frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  return {
    position(){return {x:pos.x,z:pos.z}},
    dress(look){
      release(model.group);model=person(look);model.group.visible=!imported;avatar.add(model.group)
      if(handItem){release(handItem);handItem=null}
      if(look.carry||look.carryClue){handItem=look.carry?toy(look.carry):clueProp(look.carryClue as Find);handItem.position.set(.37,-.30,-.82);handItem.scale.setScalar(.42);handItem.rotation.y=-.3;camera.add(handItem)}
    },
    setImported(file,report){
      const revision=++importRevision
      imported?.dispose();imported=null;model.group.visible=true
      if(!file){report('Original avatar active');return}
      report('Loading imported avatar…')
      void import('../../avatar/vrmAvatar').then(({loadVrm})=>loadVrm(file)).then(next=>{
        if(disposed||revision!==importRevision){next.dispose();return}
        imported=next;avatar.add(next.group);model.group.visible=false;report('Imported avatar active in the House')
      }).catch(error=>{if(!disposed&&revision===importRevision)report('Import could not load in the House · original avatar active. '+(error instanceof Error?error.message:''))})
    },
    setFound(found){collected=[...found];for(const [id,g] of relics)g.visible=!collected.includes(id);const n=nearest(zone,pos.x,pos.z,collected);if(n!==nearby){nearby=n;emit()}},
    setGuide,
    reset(){pos.set(0,0,10.8);facing=0;recenterCamera();keys.clear()},
    recenterCamera,frontCamera,
    setPhoto(settings){
      if(settings){
        if(!photo){
          previousCamera={view,yaw,pitch,elevation:orbitElevation,distance:orbitDistance}
          if(document.pointerLockElement===renderer.domElement)document.exitPointerLock()
          keys.clear();view='third';yaw=frontHeading(facing);orbitElevation=.08
        }
        if(!photo||settings.framing!==photo.framing||settings.zoom!==photo.zoom){
          orbitDistance=photoFrame(settings.framing,settings.zoom,imported?.headY??1.5).distance
          if(!photo||settings.framing!==photo.framing)orbitElevation=settings.framing==='portrait'?.02:.08
        }
        photo=settings;renderer.domElement.style.filter=filters[settings.filter]
      }else if(photo){
        photo=null;renderer.domElement.style.filter='';keys.clear()
        if(previousCamera){view=previousCamera.view;yaw=previousCamera.yaw;pitch=previousCamera.pitch;orbitElevation=previousCamera.elevation;orbitDistance=previousCamera.distance;previousCamera=null}
        imported?.pose(performance.now(),false)
      }
    },
    capturePhoto(){
      if(!photo||disposed)return Promise.reject(Error('Open Memory Lens first.'))
      // Draw while the WebGL frame is valid; no persistent drawing buffer or HUD.
      renderer.render(scene,camera)
      const canvas=document.createElement('canvas')
      canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height
      const ctx=canvas.getContext('2d')
      if(!ctx)return Promise.reject(Error('Photo capture is unavailable.'))
      ctx.filter=filters[photo.filter];ctx.drawImage(renderer.domElement,0,0)
      return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not encode the photo.')),'image/png'))
    },
    setView(v){if(view!==v){recenterCamera();view=v}},
    setMovement(k,pressed){if(photo)return;if(pressed)keys.add(k);else keys.delete(k)},
    interact,
    dispose(){disposed=true;++importRevision;imported?.dispose();imported=null;cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener('wheel',wheel);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);document.removeEventListener('pointerlockchange',lockChange);if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();floor.getRenderTarget().dispose();mirror.getRenderTarget().dispose();scene.traverse(o=>{if(o instanceof THREE.InstancedMesh)o.dispose();if(o instanceof THREE.Mesh||o instanceof THREE.Points){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if('map' in m&&m.map instanceof THREE.Texture)m.map.dispose();m.dispose()}}});env.dispose();renderer.dispose();renderer.domElement.remove()}
  }
}
