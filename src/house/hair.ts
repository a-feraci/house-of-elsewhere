import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Look} from './places'
import {scale} from './style'

type Point=[number,number,number]
export function hairstyle(head:T.Group,l:Look){
  const tint=new T.Color(l.hair)
  const tones=[tint.clone().multiplyScalar(.52),tint,tint.clone().lerp(new T.Color(l.highlight),l.streaks*.01)]
  const batches:T.BufferGeometry[][]=[[],[],[]]
  const vol=scale(l.volume,.15)
  // Sweep an elliptical section along each lock, with a narrow ribbon of reflected light.
  function lock(points:Point[],r:number,depth:number,tone=1,end=.04){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const seg=20,sides=10
    const frames=curve.computeFrenetFrames(seg,false)
    const geo=new T.TubeGeometry(curve,seg,1,sides,false)
    const attr=geo.getAttribute('position')
    const streak=[]
    for(let i=0;i<=seg;i++){
      const t=i/seg,center=curve.getPointAt(t)
      const size=Math.pow(Math.max(.001,Math.sin(Math.PI*(.21+.79*t))),.66)*(1-end)+end
      for(let j=0;j<=sides;j++){
        const a=2*Math.PI*j/sides
        const v=frames.normals[i].clone().multiplyScalar(-Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a))
        v.multiply(new T.Vector3(r,r,depth)).multiplyScalar(size).add(center)
        attr.setXYZ(i*(sides+1)+j,v.x,v.y,v.z)
      }
      streak.push(center.clone().add(new T.Vector3(0,0,depth*size)))
    }
    geo.computeVertexNormals();batches[tone].push(geo)
    if(r>.015&&l.streaks>0)batches[2].push(new T.TubeGeometry(new T.CatmullRomCurve3(streak.slice(2,18)),15,.00155,4,false))
  }
  const cap=new T.SphereGeometry(1,48,24)
  cap.scale(.147*vol**.32,.158*vol**.35,.157);cap.translate(0,.049,-.036)
  batches[0].push(cap)
  const crop=['Crop','Undercut','Messy pixie','Spiked crop'].includes(l.style),buns=['Twin buns','Space knots'].includes(l.style),pony=l.style==='High pony',twins=['Twin tails','Curly pigtails'].includes(l.style),curly=['Curly pigtails','Goddess curls'].includes(l.style),tail=scale(l.tailVolume,.48)
  const lengthScale=scale(l.hairLength,.28)
  const part=l.part==='Center'?0:.046
  if(l.bangs!=='Side sweep'){
    for(let i=-4;i<=4;i++){
      const x=i*.028
      if(l.bangs==='Curtain'&&Math.abs(i)<2)continue
      const y=l.bangs==='V bangs'?.017+Math.abs(i)*.022:l.bangs==='Micro'?.107:l.bangs==='Blunt'?.054:.046-Math.abs(i)*.007
      lock([[x*.38,.184,.045],[x*.82,.148,.109],[x,.105,.143],[x*1.08,y,.157]],.024,.018,i%2?1:2,l.bangs==='Blunt'?.6:.04)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const f=i/5
      if(l.style==='Undercut'&&s===-1&&i>1)continue
      lock([[part,.176-f*.024,.042+f*.05],[s*.088,.173-f*.072,.077+f*.05],
        [s*.139*vol**.45,.115-f*.086,.019+f*.064],[s*.144*vol**.5,.036-f*.089,-.076+f*.093]],
        .041*vol,.032,i%3===0?0:1)
    }
    lock([[s*.109,.079,.089],[s*.133,.022,.082],[s*.126,-.052,.091],
       [s*.141,crop?-.02:-.141,.098],[s*.119,crop?-.038:-.223,.104]],.013,.014)
    if(buns){
      const knot=l.style==='Space knots',size=(knot?.065:.087)*tail
      const bun=new T.SphereGeometry(size,24,16)
      bun.translate((knot?.11:.141)*s,knot?.204:.146,-.065);batches[0].push(bun)
      for(let i=0;i<7;i++){
        const ring=new T.TorusGeometry(.9*size,.014*tail,7,32)
        ring.rotateY(i*.45);ring.rotateZ(.8*s);ring.translate((knot?.11:.141)*s,knot?.204:.146,-.065)
        batches[i%3===1?2:1].push(ring)
      }
    }
    for(let i=0;i<6;i++){
      const f=i/5,x=s*(.018+.12*f)
      const length=(crop ? .065:buns||twins ? .15:pony ? .11:['Bob','Cyber bob'].includes(l.style) ? .22:.53)*lengthScale
      const offset=pony ? .8:1
      lock([[s*.024,.174,0],[x*.85,.12,-.14+.06*f],[x*vol*offset,.012,-.166+.083*f],
        [x*vol*offset*1.12,-length*.57,-.159+.06*f],
        [x*vol*offset,-length*(.9+.1*Math.cos(i*7)),-.17+.04*f]],
        (pony ? .027:.04)*vol,.044,i%3===2?0:1,['Bob','Cyber bob'].includes(l.style) ? .55:.08)
    }
    if(twins&&!curly)for(let j=0;j<7;j++){
      const f=j/6
      lock([[s*.122,.135,-.078],[s*(.19+.025*f),.13,-.075-.04*f],[s*(.235+.03*f),-.08,-.06-.055*f],[s*(.24+.02*f),-.24*lengthScale,-.09-.04*f],[s*(.215+.035*f),-.43*lengthScale,-.065-.035*f]],.031*tail,.035*tail,j%3===0?0:1)
    }
    if(curly){
      const pigtail=l.style==='Curly pigtails'
      for(let j=0;j<8;j++){
        const points:Point[]=[]
        const length=(pigtail?.48:.75)*lengthScale
        for(let n=0;n<=24;n++){
          const t=n/24,a=t*Math.PI*(pigtail?6:9)+j*.8
          const radius=(pigtail?.053:.039)*tail*(.65+.35*Math.sin(t*Math.PI))
          points.push([s*((pigtail?.18:.11)+.05*t+j*.009)+Math.cos(a)*radius,.12-t*length,-.085-j*.008+Math.sin(a)*radius])
        }
        lock(points,.022*tail,.021*tail,j%3===0?0:1)
      }
    }
    if(l.style==='Spiked crop'||l.style==='Messy pixie'){
      for(let j=0;j<5;j++){
        const x=s*(.015+j*.02),h=l.style==='Spiked crop'?.27:.21
        lock([[x,.13,.025],[x+s*.019,h,.008],[x+s*.045,h-.018,-.045]],.028*vol,.027,j%2?1:2)
      }
    }
    if(l.style==='Cascade'||['Bob','Cyber bob'].includes(l.style)){
      for(let j=0;j<4;j++){
        const x=s*(.136+j*.011)*vol**.5
        const end=(l.style==='Cyber bob'?(s===1?-.24:-.095):l.style==='Bob'?-.205:-.435+j*.03)*lengthScale
        lock([[s*.092,.137,.01],[x,.037,.013-j*.026],[x*1.03,-.113,.03-j*.025],
          [x*1.18,end*.76,.084-j*.052],[x*.94,end,.136-j*.086]],.032,.038,j===2?0:1,['Bob','Cyber bob'].includes(l.style) ? .55:.04)
      }
    }
  }
  if(pony)for(let i=-3;i<=3;i++){
    lock([[0,.144,-.118],[i*.01,.197,-.19],[i*.018,.064,-.242],
      [i*.021,-.154*lengthScale,-.247],[i*.018,-.39*lengthScale,-.21]],.034*tail,.044*tail,i%2?1:0)
  }
  batches.forEach((geos,i)=>{
    if(!geos.length)return
    const merged=mergeGeometries(geos)
    head.add(new T.Mesh(merged,new T.MeshStandardMaterial({color:tones[i],roughness:.48})))
    geos.forEach(g=>g.dispose())
  })
}
