import * as T from 'three'
import type {Look,Prize} from './places'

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
export function person(look:Look){
  const group=new T.Group(),head=new T.Group(),body=new T.Group()
  group.add(body);body.add(head);head.position.y=1.59
  const curved=look.shape==='Curved', long=look.outfit==='Gala', jacket=look.outfit==='Circuit'
  const skin=fabric(look.skin),hair=fabric(look.hair),ink=fabric('#151124'),gold=fabric('#ffcd7d',true)
  const cloth=fabric(long?'#9c1649':jacket?'#147991':'#292047'),accent=fabric(jacket?'#88ffef':'#f1bb68',true)
  const eye=fabric(look.eyes),white=fabric('#fff2ee'),lip=fabric('#ab3856')
  function tailored(rows:number[][],m:T.Material){
    const dress=new T.Mesh(new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),32),m)
    dress.scale.z=.72;body.add(dress)
  }
  tailored([[.16,.78],[curved ? .208:.171,.88],[curved ? .133:.163,1.03],[curved ? .211:.181,1.22],[.21,1.32],[.082,1.37]],cloth)
  tailored([[curved ? .151:.173,1],[curved ? .145:.175,1.048]],gold)
  if(long)tailored([[.36,.45],[.24,.72],[.21,.9]],cloth)
  oval(body,skin,0,1.398,0,.071,.104,.073)
  oval(body,accent,0,1.276,.145,.024,.04,.013)
  oval(head,skin,0,.002,0,.151,.186,.145)
  oval(head,skin,0,-.059,.036,.122,.122,.114)
  oval(head,skin,0,-.046,.146,.019,.029,.02)
  oval(head,lip,0,-.094,.145,.037,.009,.009)
  oval(head,hair,0,.065,-.031,.169,.164,.169)
  oval(head,hair,-.047,.122,.096,.134,.056,.06,.38)
  oval(head,hair,.093,.108,.091,.08,.05,.054,-.63)
  const arms:T.Group[]=[],legs:T.Group[]=[],eyes:T.Group[]=[]
  for(const side of [-1,1]){
    const socket=new T.Group();socket.position.set(side*.062,.001,.137);socket.rotation.y=side*.32;head.add(socket);eyes.push(socket)
    oval(socket,white,0,0,0,.034,.019,.01)
    oval(socket,eye,0,0,.009,.015,.018,.006)
    oval(socket,ink,0,0,.014,.008,.013,.003)
    oval(socket,white,-.004,.007,.018,.004,.004,.002)
    oval(socket,ink,side*.004,.016,.006,.039,.004,.006,side*.13)
    oval(head,ink,side*.061,.045,.13,.036,.006,.008,-side*.12)
    oval(head,skin,side*.146,-.022,0,.025,.045,.024)
    oval(head,gold,side*.16,-.075,.025,.014,.029,.014)
    const locks=look.style==='Cascade'
    if(look.style!=='Crop')oval(head,hair,side*.135,locks?-.133:-.009,-.047,.058,locks ? .294:.129,.119,side*.06)
    if(look.style==='Twin buns')oval(head,hair,side*.149,.178,-.055,.094,.094,.1)
    const arm=new T.Group(),leg=new T.Group()
    body.add(arm,leg);arms.push(arm);legs.push(leg)
    arm.position.set(.208*side,1.295,0);arm.rotation.z=side*.12
    oval(arm,cloth,0,-.114,0,.067,.186,.075)
    oval(arm,jacket?cloth:skin,0,-.374,.026,.049,.16,.052,-side*.05)
    oval(arm,gold,0,-.492,.043,.05,.019,.053)
    oval(arm,skin,0,-.565,.055,.044,.083,.044)
    oval(arm,skin,-side*.032,-.549,.081,.018,.044,.017,side*.28)
    leg.position.set(.101*side,.846,0)
    oval(leg,long?skin:ink,0,-.177,0,curved ? .101:.087,.279,.103)
    oval(leg,ink,0,-.576,0,.072,.231,.075)
    oval(leg,accent,0,-.512,0,.074,.014,.079)
    oval(leg,ink,0,-.778,.044,.081,.071,.144)
    if(side===1&&look.carry){
      const plush=toy(look.carry);plush.scale.setScalar(.32);plush.position.set(.045,-.61,.18);arm.add(plush)
    }
  }
  if(look.style==='Cascade')oval(head,hair,0,-.185,-.119,.185,.353,.105)
  return {group,pose(time:number,moving:boolean){
    const step=moving?Math.sin(time*.01):0
    body.position.y=moving ? .028*Math.abs(step):.005*Math.sin(time*.003)
    head.rotation.y=.072*Math.sin(time*.0014)
    for(let i=0;i<2;i++){
      const v=i===0?1:-1
      legs[i].rotation.x=v*step*.42;arms[i].rotation.x=-v*step*.29-.06
      eyes[i].scale.y=time%4100>3990 ? .08:1
    }
  }}
}
export function release(root:T.Object3D){
  root.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}})
  root.removeFromParent()
}
