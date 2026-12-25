import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

export function polishedFloor(){
  const size=window.innerWidth<760?384:768
  const floor=new Reflector(new THREE.PlaneGeometry(30,35),{
    textureWidth:size,textureHeight:size,multisample:0,clipBias:.001,
    shader:{
      name:'Obsidian',
      uniforms:{color:{value:null},textureMatrix:{value:null},tDiffuse:{value:null}},
      vertexShader:`
        uniform mat4 textureMatrix;
        varying vec4 mirror;
        varying vec2 stone;
        void main(){
          mirror=textureMatrix*vec4(position,1.);
          stone=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D tDiffuse;
        varying vec4 mirror;
        varying vec2 stone;
        float grain(vec2 p){
          vec3 a=fract(vec3(p.xyx)*.1031);
          a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        float cloud(vec2 p){
          vec2 i=floor(p), f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
            mix(grain(i+vec2(0,1)),grain(i+vec2(1)),f.x),f.y);
        }
        void main(){
          vec2 p=stone*vec2(.8,1.35);
          float v=cloud(p)*.6+.22*cloud(p*3.)+.12*cloud(p*8.)+.06*cloud(p*21.);
          float seam=abs(sin(.84*p.x+.41*p.y+v*3.));
          float vein=1.-smoothstep(.0,.035+fwidth(seam),seam);
          vec3 marble=vec3(.006,.006,.014)+vec3(.022,.018,.029)*v*v
            +vec3(.095,.069,.052)*vein*v;
          vec3 reflection=texture2DProj(tDiffuse,mirror).rgb;
          gl_FragColor=vec4(marble+min(reflection,vec3(2.))*.235,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }
  })
  floor.rotation.x=-Math.PI/2
  return floor
}

// Instancing keeps the suspended crystal fringe to two draw calls per pass.
export function pendant(scene:THREE.Scene,metal:THREE.Material){
  const count=120
  const cuts=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshStandardMaterial({
    color:0xffe7be,metalness:.64,roughness:.13,emissive:0xb78348,emissiveIntensity:.52,flatShading:true
  }),count)
  const wires=new THREE.InstancedMesh(new THREE.CylinderGeometry(.009,.009,1,5),metal,count)
  const dummy=new THREE.Object3D()
  for(let i=0;i<count;i++){
    const a=i*Math.PI/30,r=i<60?4.5:3.65
    const length=(i<60 ? .64 : 1.05)+.43*Math.sin(5*a+(i<60?0:1.6))
    dummy.position.set(Math.sin(a)*r,7.5-length,-4.7+Math.cos(a)*r)
    dummy.scale.set(.078,.22+.11*length,.078)
    dummy.updateMatrix()
    cuts.setMatrixAt(i,dummy.matrix)
    dummy.position.y+=length/2+.22
    dummy.scale.set(1,length+.44,1)
    dummy.updateMatrix()
    wires.setMatrixAt(i,dummy.matrix)
  }
  scene.add(cuts,wires)
}

export function display(poker:boolean){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=416
  const pen=canvas.getContext('2d')!
  const color=poker?'#ff729b':'#78fff1'
  const bg=pen.createRadialGradient(256,224,4,256,220,305)
  bg.addColorStop(0,poker?'#951140':'#5939ae')
  bg.addColorStop(1,'#09081c')
  pen.fillStyle=bg;pen.fillRect(0,0,512,416)
  pen.translate(256,205)
  pen.strokeStyle=color;pen.shadowColor=color;pen.shadowBlur=13
  pen.lineWidth=3
  if(poker){
    for(const i of [-1,1,0]){
      pen.save();pen.translate(i*95,Math.abs(i)*22);pen.rotate(i*.36)
      pen.fillStyle='#fff0d6';pen.fillRect(-73,-123,146,246)
      pen.strokeRect(-68,-118,136,236)
      pen.fillStyle=i===0?'#ae1646':'#17112b'
      pen.font='bold 48px Georgia';pen.fillText('A',-58,-65)
      pen.font='112px Georgia';pen.fillText(['♠','♥','♣'][i+1],-43,48)
      pen.restore()
    }
  }else{
    for(let i=0;i<6;i++){
      pen.rotate(Math.PI/6);pen.strokeRect(-124,-124,248,248)
    }
    pen.fillStyle=color;pen.font='192px Georgia';pen.textAlign='center';pen.fillText('♦',0,63)
  }
  const texture=new THREE.CanvasTexture(canvas)
  texture.colorSpace=THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({map:texture,toneMapped:false})
}
