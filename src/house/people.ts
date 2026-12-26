import * as T from 'three'
import type {Look,Prize,Find} from './places'

function fabric(color:string,shine=false){
  return new T.MeshStandardMaterial({color,roughness:shine ? .28:.72,metalness:shine ? .5:.04})
}
function oval(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
  const obj=new T.Mesh(new T.SphereGeometry(1,18,14),m)
  obj.scale.set(w,h,d);obj.position.set(x,y,z);obj.rotation.z=angle;parent.add(obj)
  return obj
}
export function toy(kind:Prize){
  const g=new T.Group()
  const fur=fabric({bunny:'#c997ff',cat:'#393354',duck:'#ffbc33',star:'#ffe5a1'}[kind])
  const dark=fabric('#140d26'),pink=fabric('#ff8fae'),gold=fabric('#ff8542')
  if(kind==='star'){
    const star=new T.Shape()
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,r=i%2 ? .24:.51
      star[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
    }
    g.add(new T.Mesh(new T.ExtrudeGeometry(star,{depth:.1,bevelSize:.04,bevelThickness:.05}),fur))
  }else{
    oval(g,fur,0,-.19,0,.35,.31,.32);oval(g,fur,0,.14,.07,.38,.31,.33)
    for(const side of [-1,1]){
      oval(g,fur,side*.24,-.38,.19,.14,.11,.16)
      if(kind==='bunny'){
        oval(g,fur,side*.18,.59,.02,.115,.31,.12,-side*.2)
        oval(g,pink,side*.18,.59,.115,.057,.21,.04,-side*.2)
      }
      if(kind==='cat'){
        const ear=new T.Mesh(new T.ConeGeometry(.15,.27,4),fur)
        ear.position.set(side*.23,.44,.03);ear.rotation.z=-side*.23;g.add(ear)
      }
    }
    oval(g,kind==='duck'?gold:pink,0,.075,.398,kind==='duck' ? .19:.045,.042,.06)
  }
  for(const side of [-1,1]){
    const z=kind==='star' ? .15:.38
    oval(g,dark,side*.131,.15,z,.038,.052,.03)
    oval(g,fabric('#ffffff'),side*.131-.008,.17,z+.027,.011,.012,.009)
  }
  return g
}

import {colors,scale} from './style'
import {portrait} from './portrait'
import {hairstyle} from './hair'

type Section=[number,number,number,number?]
function cut(parent:T.Group,material:T.Material,rows:Section[],pleats=0){
  const segments=48
  const geo=new T.LatheGeometry(rows.map(([y,x])=>new T.Vector2(x,y)),segments)
  const vertices=geo.getAttribute('position')
  for(let i=0;i<vertices.count;i++){
    const [,,d,z=0]=rows[i%rows.length]
    const a=Math.floor(i/rows.length)*Math.PI*2/segments
    const fold=1+pleats*Math.cos(a*12)
    vertices.setX(i,vertices.getX(i)*fold);vertices.setZ(i,z+d*fold*Math.cos(a))
  }
  geo.computeVertexNormals();parent.add(new T.Mesh(geo,material))
}
function piping(parent:T.Group,m:T.Material,r:number,...points:[number,number,number][]){
  const line=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  parent.add(new T.Mesh(new T.TubeGeometry(line,18,r,6,false),m))
}

export function person(look:Look){
  const group=new T.Group(),head=new T.Group(),body=new T.Group()
  group.add(body);body.add(head);head.position.y=1.589
  group.scale.y=scale(look.height,.24);group.scale.x=scale(look.width,.22)
  const headScale=.87*scale(look.headSize,.13)
  head.scale.set(headScale/group.scale.x,headScale/group.scale.y,headScale)
  const curved=look.shape==='Curved',gala=look.outfit==='Gala',circuit=['Circuit','Cyberline','Prism','Techwear'].includes(look.outfit),coat=look.outfit==='Equinox',fairy=look.outfit==='Fairy corset',pleated=look.outfit==='Cyber pleats',skirt=fairy||pleated
  const skin=fabric(look.skin),ink=fabric('#16132a'),gold=fabric(look.trim,true)
  const cloth=fabric(look.fabricColor||colors[look.outfit]||colors.Midnight)
  cloth.roughness=look.finish==='Velvet' ? .91:look.finish==='Gloss' ? .19:.43
  cloth.metalness=look.finish==='Gloss' ? .33:.09
  const lining=fabric('#18142b'),gem=fabric(look.eyes,true)
  if(circuit){gold.emissive.set(look.trim);gold.emissiveIntensity=.53}
  const shoulder=.194*scale(look.shoulders,.13)
  const hips=(curved ? .199:.167)*scale(look.hips,.14)
  const waist=(curved ? .137:.157)*scale(look.waist,.14)
  const chest=(curved ? .146:.114)*scale(look.chest,.2)
  const hem=gala ? .387:coat ? .292:skirt?.31:hips
  const depth=hips*.72
  cut(body,cloth,[[.765,hips*.92,depth*.96],[.83,hips,depth],[.892,hips,depth],
    [.97,waist*1.065,waist*.75],[1.02,waist,waist*.72],[1.09,waist*1.045,waist*.76],
    [1.157,shoulder*.91,chest*.94,.011],[1.212,shoulder*.99,chest,.014],
    [1.267,shoulder,.129],[1.31,shoulder*1.09,.104],[1.344,.134,.086],[1.36,.06,.064]])
  if(gala||coat||skirt){
    const bottom=skirt?.57:gala ? .36:.61
    cut(body,cloth,[[bottom,hem,.258],[.7,hips*1.18,.188],[.859,hips*1.035,depth*1.04],[.96,waist*1.12,waist*.82]],skirt?.13:.047)
    cut(body,gold,[[bottom,hem+.002,.259],[bottom+.014,hem-.002,.258]],skirt?.13:.047)
  }
  cut(body,lining,[[.978,waist*1.09,waist*.78],[1.028,waist*1.026,waist*.75],[1.065,waist*1.06,waist*.775]])
  for(const y of [.979,1.061]){
    const r=y<1?1.1:1.065
    cut(body,gold,[[y,waist*r,waist*.79],[y+.007,waist*r,waist*.79]])
  }
  oval(body,gold,0,1.019,waist*.78,.04,.032,.012)
  oval(body,gem,0,1.019,waist*.78+.012,.023,.017,.009)
  cut(body,skin,[[1.327,.083,.078],[1.389,.055,.058],[1.51,.059,.061,-.012]])
  cut(body,lining,[[1.346,.094,.09],[1.39,.067,.067]])
  cut(body,gold,[[1.382,.074,.075],[1.39,.069,.069]])
  const face=portrait(look)
  head.add(face.mesh);hairstyle(head,look)
  const acc=fabric(look.accessoryColor,true),bow=fabric(look.bowColor),shoe=fabric(look.shoeColor,true),sole=fabric(look.soleColor)
  const wear=(k:string)=>[look.headwear,look.facewear,look.hairAccessory].includes(k)
  if(fairy||pleated){
    for(let k=-2;k<=2;k++){const x=k*.027
      piping(body,gold,.004,[x,1.065,waist*.77],[x*1.1,1.16,chest*.98],[x*.75,1.23,chest+.01])
    }
    for(let k=0;k<4;k++){const y=1.10+k*.035;piping(body,gold,.003,[-.035,y,chest*.91],[.035,y+.024,chest*.96]);piping(body,gold,.003,[.035,y,chest*.91],[-.035,y+.024,chest*.96])}
  }
  if(wear('Visor')||wear('Chrome visor')||wear('Butterfly visor')){
    const visor=fabric(look.accessoryColor,true);visor.metalness=.7;visor.transparent=true;visor.opacity=.64
    if(wear('Butterfly visor')){for(const sign of [-1,1])oval(head,visor,sign*.063,.01,.145,.073,.038,.025,sign*.25);oval(head,acc,0,.013,.163,.018,.012,.014)}
    else oval(head,visor,0,.005,.138,.135,.031,.027)
  }
  if(wear('Halo')||wear('Star crown')){const halo=new T.Mesh(new T.TorusGeometry(.18,.008,8,48),acc);halo.rotation.x=Math.PI/2;halo.position.y=.27;head.add(halo);if(wear('Star crown'))for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const star=new T.Mesh(new T.OctahedronGeometry(.024),acc);star.position.set(Math.cos(a)*.18,.29,Math.sin(a)*.18);head.add(star)}}
  for(const s of [-1,1]){
    if(wear('Kitty ears')){const ear=new T.Mesh(new T.ConeGeometry(.055,.12,4),acc);ear.position.set(s*.106,.21,0);ear.rotation.z=-s*.35;head.add(ear)}
    if(look.hairAccessory==='Twin bows'){
      const x=s*.17,y=.145,z=-.024
      oval(head,bow,x-.036,y,z,.04,.025,.015,.5);oval(head,bow,x+.036,y,z,.04,.025,.015,-.5);oval(head,acc,x,y,z+.014,.017,.02,.014)
      oval(head,bow,x-.02,y-.041,z,.015,.039,.008,-.35);oval(head,bow,x+.02,y-.041,z,.015,.039,.008,.35)
    }
    if(wear('Headset')){oval(head,ink,s*.148,-.018,0,.04,.048,.048);oval(head,acc,s*.18,-.018,0,.012,.034,.038)}
  }
  const arms:T.Group[]=[],legs:T.Group[]=[]
  for(const side of [-1,1]){
    const s=side
    oval(head,skin,s*.135,-.024,0,.021,.034,.02)
    if(look.adornment!=='None'){
      oval(head,gold,s*.144,-.051,.022,.012,.012,.009)
      if(look.adornment==='Drops'){
        piping(head,gold,.002,[s*.144,-.05,.022],[s*.15,-.086,.043])
        oval(head,gem,s*.15,-.099,.043,.01,.021,.009)
      }else{
        const hoop=new T.Mesh(new T.TorusGeometry(.031,.004,7,28),gold)
        hoop.position.set(s*.149,-.08,.028);hoop.rotation.y=s*.52;head.add(hoop)
      }
    }
    // Collar piping, brooch and back seams follow the garment profile.
    piping(body,gold,circuit ? .006:.0035,[s*.117,1.344,.052],[s*.089,1.289,.113],[0,1.232,chest+.022])
    piping(body,gold,.003,[s*.155,1.313,-.09],[s*.11,1.236,-.111],[s*.056,1.097,-waist*.746],[s*.04,1.055,-waist*.73])
    if(coat||!gala){
      for(const y of [1.188,1.145,1.099]){
        oval(body,gold,s*.031,y,y>1.17?chest+.012:y>1.12?chest*.86+.019:waist*.76+.009,.008,.008,.008)
      }
    }
    const arm=new T.Group(),leg=new T.Group()
    body.add(arm,leg);arms.push(arm);legs.push(leg)
    arm.position.set(shoulder*s,1.295,0);arm.rotation.z=s*(.105+Math.max(0,hips-shoulder)*1.7)
    const sleeve=circuit||coat
    if(circuit){oval(arm,lining,0,-.012,0,.086,.054,.085);oval(arm,gold,s*.052,-.015,.046,.025,.024,.04)
      piping(arm,gold,.005,[s*.031,-.12,.063],[s*.047,-.22,.054],[s*.025,-.33,.066])}
    cut(arm,pleated?skin:cloth,[[-.285,.046,.052],[-.185,.06,.067],[-.065,.071,.078],[.004,.065,.07],[.036,.045,.042],[.048,.002,.002]])
    cut(arm,gold,[[-.256,.054,.059],[-.243,.055,.06]])
    cut(arm,fairy?cloth:sleeve?cloth:skin,[[-.514,.03,.033,.055],[-.4,.043,.046,.03],[-.335,.05,.052,.014],[-.269,.045,.049]])
    if(fairy)cut(arm,cloth,[[-.53,.118,.123,.055],[-.43,.09,.087,.029],[-.31,.05,.054,.014]],.1)
    if(pleated)piping(arm,gold,.005,[s*.052,-.03,.057],[s*.06,-.09,.063],[s*.04,-.15,.069])
    cut(arm,gold,[[-.502,.037,.04,.053],[-.482,.038,.041,.049]])
    oval(arm,skin,0,-.545,.059,.031,.057,.039)
    oval(arm,skin,-s*.027,-.554,.088,.015,.036,.015,-s*.36)
    for(let j=0;j<4;j++)oval(arm,skin,0,-.601+.006*Math.abs(1-j),.031+.017*j,.016,.038-.004*Math.abs(1-j),.009)
    leg.position.set((.084+(hips-.16)*.32)*s,.828,0)
    const w=hips*.49
    cut(leg,gala||skirt?skin:ink,[[-.61,.05,.054],[-.48,.068,.067],[-.411,.06,.062,.012],
      [-.34,.066,.072,.018],[-.18,w*.89,.092],[0,w,.114],[.038,w*.87,.092]])
    if(pleated){cut(leg,ink,[[-.61,.052,.056],[-.42,.065,.069],[-.30,.072,.078],[-.17,w*.90,.093]]);cut(leg,gold,[[-.18,w*.91,.095],[-.16,w*.91,.095]])}
    cut(leg,shoe,[[-.779,.061,.072],[-.667,.049,.055],[-.56,.07,.074],[-.46,.072,.075]])
    cut(leg,gold,[[-.479,.073,.077],[-.465,.074,.078]])
    oval(leg,shoe,0,-.763,.045,.069,.061,.137)
    oval(leg,sole,0,-.804,.046,.071,.021,.14)
    if(look.shoes.includes('platform')||look.shoes==='Platform boots'){
      const platform=new T.Mesh(new T.BoxGeometry(.145,.096,.265),sole);platform.position.set(0,-.776,.052);leg.add(platform)
      oval(leg,shoe,0,-.72,.055,.076,.064,.137)
      for(let j=0;j<3;j++){const tread=new T.Mesh(new T.BoxGeometry(.15,.009,.23),ink);tread.position.set(0,-.815+j*.018,.052);leg.add(tread)}
    }else if(look.shoes==='Sneakers'){oval(leg,shoe,0,-.75,.065,.077,.057,.14);oval(leg,sole,0,-.789,.07,.078,.009,.143)}
    else if(circuit){piping(leg,gold,.005,[s*.062,-.57,.047],[s*.055,-.675,.054],[s*.066,-.763,.13])}
    oval(leg,gold,s*.061,-.688,.018,.009,.015,.02)
    if(s===1&&(look.carry||look.carryClue)){
      const plush=look.carry?toy(look.carry):clueProp(look.carryClue as Find);plush.scale.setScalar(.32);plush.position.set(.045,-.61,.18);arm.add(plush)
    }
  }
  oval(body,gold,0,1.228,chest+.023,.022,.032,.009)
  oval(body,gem,0,1.228,chest+.032,.014,.023,.005)
  return {group,pose(time:number,moving:boolean){
    const step=moving?Math.sin(time*.01):0
    body.position.y=moving ? .028*Math.abs(step):.004*Math.sin(time*.003)
    head.rotation.y=.048*Math.sin(time*.0014)
    face.blink(time%4100>3990)
    for(let i=0;i<2;i++){
      const v=i===0?1:-1
      legs[i].rotation.x=v*step*(gala ? .27:.42);arms[i].rotation.x=-v*step*.29-.06
    }
  }}
}
export function release(root:T.Object3D){
  const materials=new Set<T.Material>()
  root.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();materials.add(o.material)}})
  materials.forEach(m=>m.dispose())
  root.removeFromParent()
}

// A living feline rather than the collectible plush model.
export function residentCat(){
  const group=new T.Group(),fur=fabric('#171726'),chest=fabric('#353244'),pink=fabric('#ac638c'),iris=fabric('#b9f89f',true),dark=fabric('#08070e'),silver=fabric('#d5dfea',true)
  const body=new T.Group();group.add(body)
  oval(body,fur,0,.27,-.1,.21,.25,.4)
  oval(body,chest,0,.29,.16,.15,.19,.19)
  const head=new T.Group();head.position.set(0,.55,.22);body.add(head)
  oval(head,fur,0,0,0,.22,.19,.18)
  for(const side of [-1,1]){
    const ear=new T.Mesh(new T.ConeGeometry(.10,.25,4),fur);ear.position.set(side*.143,.18,-.018);ear.rotation.z=-side*.25;head.add(ear)
    const inner=new T.Mesh(new T.ConeGeometry(.06,.15,4),pink);inner.position.set(side*.143,.168,.052);inner.rotation.z=-side*.25;head.add(inner)
    oval(body,fur,side*.125,.115,.23,.073,.155,.073);oval(body,fur,side*.125,.06,.29,.09,.055,.10)
    oval(body,fur,side*.14,.105,-.34,.105,.12,.16)
    oval(head,chest,side*.06,-.071,.15,.09,.06,.06)
    for(let i=0;i<3;i++)piping(head,silver,.0015,[side*.075,-.06+i*.02,.187],[side*.205,-.075+i*.038,.19],[side*.30,-.08+i*.05,.12])
  }
  oval(head,pink,0,-.044,.207,.038,.021,.018)
  const eyes=[-1,1].map(s=>{
    const eye=new T.Group();eye.position.set(s*.095,.034,.151);eye.rotation.y=s*.23;head.add(eye)
    oval(eye,iris,0,0,0,.062,.041,.024);oval(eye,dark,0,0,.021,.013,.036,.006);oval(eye,silver,-.018,.012,.024,.009,.009,.006)
    return eye
  })
  const collar=new T.Mesh(new T.TorusGeometry(.142,.014,8,32),silver);collar.rotation.x=Math.PI/2;collar.position.set(0,.4,.12);body.add(collar)
  oval(body,pink,0,.368,.266,.03,.044,.017)
  const tail=new T.Group();tail.position.set(0,.27,-.42);body.add(tail)
  piping(tail,fur,.047,[0,0,0],[.04,.14,-.19],[.20,.28,-.25],[.31,.35,-.19],[.32,.31,-.09])
  return {group,pose(time:number,forceWink=false){
    tail.rotation.y=.35*Math.sin(time*.002);head.rotation.y=.11*Math.sin(time*.001)
    const wink=forceWink||time%5500>5030
    eyes[0].scale.y=wink?.09:1;eyes[1].scale.y=time%7300>7150?.09:1
    body.position.y=.006*Math.sin(time*.003)
  }}
}

// Shared handheld clue meshes for third- and first-person views.
export function clueProp(id:Find){
  const g=new T.Group(),metal=fabric('#d2a777',true),silver=fabric('#bac7ee',true),violet=fabric('#bc83ff',true),paper=fabric('#e8d8b9')
  function shape(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m}
  if(id==='key'){
    shape(new T.TorusGeometry(.18,.043,10,32),metal,0,.25,0)
    shape(new T.BoxGeometry(.075,.58,.07),metal,0,-.09,0)
    shape(new T.BoxGeometry(.21,.075,.07),metal,.08,-.29,0)
    shape(new T.BoxGeometry(.16,.075,.07),metal,.05,-.39,0)
  }else if(id==='token'||id==='thread'){
    shape(new T.TorusGeometry(.27,id==='thread'?.075:.038,12,36),id==='thread'?violet:silver,0,0,0)
    if(id==='token'){const m=shape(new T.CylinderGeometry(.23,.23,.045,40),silver,0,0,0);m.rotation.x=Math.PI/2;shape(new T.OctahedronGeometry(.13),metal,0,0,.038)}
  }else{
    shape(new T.BoxGeometry(.38,.55,.045),id==='echo'?silver:paper,0,0,0)
    for(let i=0;i<4;i++)shape(new T.BoxGeometry(.27,.015,.009),id==='echo'?violet:metal,0,.17-i*.088,.03)
  }
  return g
}
