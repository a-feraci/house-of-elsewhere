import * as T from 'three'
import type {Look} from './places'
import {scale} from './style'

// The paint coordinates follow longitude and height on the sculpt, including in profile.
function paint(l:Look,closed:boolean){
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1024
  const c=canvas.getContext('2d')!
  c.fillStyle=l.skin;c.fillRect(0,0,2048,1024)
  c.translate(1024,512)
  c.lineCap='round';c.lineJoin='round'
  function dot(x:number,y:number,r:number,color:string){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
  }
  function haze(x:number,y:number,rx:number,ry:number,color:string,a:number){
    c.save();c.translate(x,y);c.scale(rx,ry)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(1,color+'00')
    c.globalAlpha=a;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function path(d:string,color:string,width=0){
    const p=new Path2D(d)
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(p)}
    else{c.fillStyle=color;c.fill(p)}
  }
  const dark='#261321'
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    haze(258,70,177,128,l.cheekColor,l.blush*.008)
    haze(178,30,125,68,'#6c253a',.11)
    haze(236,40,74,22,'#fff4d9',.17)
    c.globalAlpha=.31
    for(let i=0;i<l.freckles*.68;i++){
      const a=i*109+side*21
      dot(28+Math.abs(Math.sin(a*.33))*236,72+Math.cos(a)*30+Math.sin(a*9)*16,1.6+i%3,'#642c25')
    }
    c.globalAlpha=1
    c.save();c.scale(scale(l.nose,.27),1)
    haze(35,106,21,48,'#702d2a',.24)
    path('M12 146 Q25 133 42 143 Q33 145 23 151Z','#602826')
    path('M39 150 Q59 140 43 121','#8c4c42',2)
    c.restore()
    c.save() // Keep the brow mirrored without inheriting eye size and tilt.
    c.translate(143+(l.spacing-50)*.46,-8)
    c.rotate((50-l.tilt)*.004)
    const size=scale(l.eyeSize,.2)
    c.scale(size,size)
    const arch=(l.brow-50)*.32
    haze(13,-32,140,87,l.shadowColor,l.shadow*.009)
    haze(65,-35,77,54,l.shadowColor,l.shadow*.007)
    path('M-65 -15 Q0 -65 80 -18','#46183050',3)
    const top=l.eyeStyle==='Round'?'M-73 6 Q-13 -70 50 -27 Q66 -14 80 -11':l.eyeStyle==='Upturned'?'M-73 6 Q-10 -47 49 -32 Q68 -28 80 -24':'M-73 6 Q-18 -42 49 -20 Q64 -15 80 -11'
    const bottom=l.eyeStyle==='Round'?' Q10 67 -73 6Z':' Q16 46 -73 6Z'
    const edge=closed?'M-73 6 Q0 37 80 -11':top
    if(!closed){
      const shape=new Path2D(top+bottom)
      c.save();c.clip(shape)
      c.fillStyle='#fff3e8';c.fillRect(-80,-45,170,90)
      const iris=scale(l.iris,.19)
      c.save();c.translate(-6,-1);c.scale(iris,iris);c.translate(6,1)
      dot(-6,-1,30,dark);dot(-6,-1,26,l.eyes)
      for(let n=0;n<32;n++){
        const a=n*Math.PI/16
        c.strokeStyle=n%2?'#130b384a':'#fffbc451';c.lineWidth=2;c.beginPath()
        c.moveTo(-6+13*Math.cos(a),-1+13*Math.sin(a));c.lineTo(-6+24*Math.cos(a),-1+24*Math.sin(a));c.stroke()
      }
      dot(-6,-1,14,'#100d1a');c.restore()
      haze(0,-21,95,27,'#301431',.59)
      dot(-6-side*11,-10,6,'#fff');dot(-6+side*8,8,2.6,'#fff')
      c.restore()
      path(l.eyeStyle==='Round'?'M-73 6 Q10 67 80 -11':l.eyeStyle==='Upturned'?'M-73 6 Q16 46 80 -24':'M-73 6 Q18 46 80 -11','#5c2a3899',2.8)
    }
    path(edge,dark,3+l.liner*.071)
    if(l.liner>0)path('M38 -22 Q76 -14 '+(80+l.liner*.57)+' '+(-12-l.liner*.45)+' Q90 -8 69 -2Z','#1d1123')
    if(l.lashes>0&&!closed){
      for(let j=0;j<10;j++){
        const x=4+j*8,y=(l.eyeStyle==='Round'?-31:l.eyeStyle==='Upturned'?-29:-22)+((x-30)**2)*.004
        const h=(.38+j*.075)*l.lashes*.58
        path('M'+x+' '+y+' q'+(h*.57)+' -1 '+h+' '+(-h*.92)+' q'+(-h*.54)+' '+(h+3)+' -'+(h+4)+' '+(h*.92+3)+'Z',dark)
      }
    }
    c.restore()
    c.save();c.translate(146+(l.spacing-50)*.46,(50-l.browHeight)*.55)
    path('M-79 -89 Q-65 -105 41 '+(-119-arch)+' Q76 '+(-123-arch)+' 122 -75 Q70 '+(-103-arch)+' 41 '+(-100-arch)+' L-67 -69Z','#351c2a')
    c.restore();c.restore()
  }
  haze(0,116,37,24,'#fff9dc',.31)
  haze(0,306,108,28,'#702538',.16)
  c.translate(0,247);c.scale(scale(l.mouthWidth,.23),scale(l.lips,.42))
  const color='#'+new T.Color(l.skin).lerp(new T.Color('#812837'),.56).lerp(new T.Color(l.lipColor),l.lipstick/100).getHexString()
  path(l.mouthStyle==='Rounded'?'M-104 -7 C-62 -8 -45 -36 0 -36 C45 -36 62 -8 104 -7 Q0 70 -104 -7Z':l.mouthStyle==='Soft smile'?'M-104 -16 Q0 -43 104 -16 Q0 66 -104 -16Z':'M-104 -7 C-52 -6 -38 -42 0 -25 C38 -42 52 -6 104 -7 Q0 70 -104 -7Z',color)
  path('M-103 -7 Q-51 0 -30 -3 Q0 2 30 -3 Q51 0 103 -7 Q0 16 -103 -7','#4d1324aa')
  path('M-37 15 Q-9 23 20 16','#ffdddc9c',4)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function portrait(l:Look){
  const verts=[],uv=[],tri=[]
  const w=112,h=84
  const bell=(x:number)=>Math.exp(-x*x)
  const width=scale(l.face,.09),nose=scale(l.nose,.27)
  for(let j=0;j<=h;j++){
    const v=j/h,y=(v-.5)*.36
    const curve=Math.sqrt(Math.max(0,1-(y/.18)**2))
    const jaw=1-((l.headShape==='Heart'?.28:l.headShape==='Angular'?.035:l.headShape==='Round'?.075:.145)-(l.jaw-50)*.0025)*bell((y+.124)/.056)
    for(let i=0;i<=w;i++){
      const u=i/w,a=(u-.5)*Math.PI*2
      const x=(l.headShape==='Round'?.147:.136)*Math.sin(a)*curve*jaw*width
      let z=.141*Math.cos(a)*curve
      if(Math.cos(a)>0){
        const eyeX=.058+(l.spacing-50)*.00017
        const dx=Math.abs(x)
        const profile=scale(l.noseProfile,.3)
        const relief=profile*(l.noseStyle==='Button'?.016:l.noseStyle==='Straight'?.022:.02)*bell((y+.045)/(l.noseStyle==='Button'?.015:.018))*bell(x/(.018*nose))
          +profile*(l.noseStyle==='Button'?.006:l.noseStyle==='Straight'?.026:.015)*bell((y+.012)/.057)*bell(x/(.013*nose))
          +profile*.005*bell((y+.051)/.012)*bell((dx-.016*nose)/.01)
          +.012*bell((y+.032)/.036)*bell((dx-.074)/.04)
          -.008*bell((y-.004)/.019)*bell((dx-eyeX)/.032)
          +.012*bell((y+.088)/.027)*bell(x/.045)
          +.027*bell((y+.139)/.038)*bell(x/.055)
          +.009*bell((y-.036)/.018)*bell((dx-eyeX)/.055)
        z+=relief*Math.cos(a)
      }
      verts.push(x,y,z);uv.push(u,v)
      if(i<w&&j<h){
        const n=j*(w+1)+i
        tri.push(n,n+1,n+w+1,n+1,n+w+2,n+w+1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(tri);geo.computeVertexNormals()
  const open=paint(l,false),shut=paint(l,true)
  const material=new T.MeshStandardMaterial({map:open,roughness:.8})
  material.addEventListener('dispose',()=>{open.dispose();shut.dispose()})
  return {mesh:new T.Mesh(geo,material),blink:(closed:boolean)=>{material.map=closed?shut:open}}
}
