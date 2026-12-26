import { useEffect,useRef,useState } from 'react'
import * as T from 'three'
import {person,release} from './people'
import {colors,palettes,scale,settings,sliders,type Slider} from './style'
import type {Look} from './places'
import './studio.css'

const groups={
  Face:['face','jaw','nose','noseProfile','lips','mouthWidth','eyeSize','iris','spacing','tilt','brow','browHeight'],
  Makeup:['lashes','liner','shadow','blush','lipstick','freckles'],
  Hair:['volume','tailVolume','hairLength','streaks'],
  Body:['height','width','headSize','shoulders','chest','waist','hips'],
  Outfit:[],Accessories:[]
} as const
type Panel=keyof typeof groups
type Zoom='Portrait'|'Outfit'|'Full'
const zooms:Zoom[]=['Portrait','Outfit','Full']
const panels=Object.keys(groups) as Panel[]
type Choice='shape'|'style'|'part'|'finish'|'outfit'|'adornment'|'mouthStyle'|'noseStyle'|'eyeStyle'|'bangs'|'shoes'|'accessory'|'headwear'|'facewear'|'hairAccessory'|'headShape'
type Tint='skin'|'hair'|'highlight'|'eyes'|'shadowColor'|'lipColor'|'cheekColor'|'fabricColor'|'trim'|'accessoryColor'|'bowColor'|'shoeColor'|'soleColor'

export function Mirror({look,zoom,angle}:{look:Look;zoom:Zoom;angle:number}){
  const host=useRef<HTMLDivElement>(null)
  const update=useRef<((l:Look,z:Zoom,a:number)=>void)|null>(null)
  useEffect(()=>{
    const el=host.current!
    let renderer:T.WebGLRenderer
    try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{el.textContent='Preview needs WebGL';return}
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,.78,.025,10)
    renderer.setSize(624,800,false);el.appendChild(renderer.domElement)
    const key=new T.DirectionalLight(0xffeee7,1.67);key.position.set(-3,4,4)
    const rim=new T.DirectionalLight(0xc8aaff,2.5);rim.position.set(2,2,-3)
    scene.add(key,rim,new T.HemisphereLight(0xfff6ff,0xffdbdf,1.28))
    let model:ReturnType<typeof person>|undefined,previous:Look|undefined,frame=0
    update.current=(l,z,a)=>{
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        if(!model||l!==previous){
          if(model)release(model.group)
          model=person(l);previous=l;scene.add(model.group)
        }
        const factor=scale(l.height,.24)
        const y=(z==='Portrait'?1.566:z==='Outfit'?1.16:.93)*(z==='Full'?1:factor)
        const distance=z==='Portrait'?1.22:z==='Outfit'?2.65:5.1
        camera.position.set(0,y+.026,distance);camera.lookAt(0,y,0)
        model.group.rotation.y=a*Math.PI/180
        renderer.render(scene,camera)
      })
    }
    return ()=>{
      cancelAnimationFrame(frame);update.current=null
      if(model)release(model.group)
      renderer.dispose();renderer.domElement.remove()
    }
  },[])
  useEffect(()=>{update.current?.(look,zoom,angle)},[look,zoom,angle])
  return <div className="studio-mirror" ref={host} aria-label="Character preview"/>
}

export default function Studio({look,save,owned=[]}:{look:Look;save:(next:Look)=>void;owned?:string[]}){
  const [draft,set]=useState(look)
  const [panel,choose]=useState<Panel>('Face')
  const [zoom,focus]=useState<Zoom>('Portrait')
  const [angle,rotate]=useState(0)
  const [saved,confirm]=useState(false)
  function edit(patch:Partial<Look>){set(old=>({...old,...patch}));confirm(false)}
  function select(k:Choice,label:string,values:string[]){
    return <label>{label}<select value={draft[k]} onChange={e=>edit({[k]:e.target.value,...(k==='outfit'?{fabricColor:''}:{})})}>
      {values.map(v=><option key={v}>{v}</option>)}
    </select></label>
  }
  function color(k:Tint,label:string){
    return <label>{label}<input type="color" value={draft[k]||colors[draft.outfit]} onChange={e=>edit({[k]:e.target.value})}/></label>
  }
  function slider(k:Slider){
    return <label className="adjust" key={k}><span>{sliders[k]}</span><output>{draft[k]}</output>
      <input aria-label={sliders[k]} type="range" value={draft[k]} min="0" max="100" onChange={e=>edit({[k]:+e.target.value})}/>
    </label>
  }
  return <div className="studio">
    <div className="studio-tabs">{panels.map(p=><button key={p} aria-pressed={panel===p} onClick={()=>{
      choose(p);focus(p==='Body'?'Full':p==='Outfit'?'Full':'Portrait')
    }}>{p}</button>)}</div>
    <div className="studio-layout">
      <div className="studio-preview">
        <Mirror look={draft} zoom={zoom} angle={angle}/>
        <div className="studio-tabs">{zooms.map(z=><button key={z} aria-pressed={z===zoom} onClick={()=>focus(z)}>{z}</button>)}</div>
        <label>Turn<input type="range" aria-label="Turn character" min="-180" max="180" value={angle} onChange={e=>rotate(+e.target.value)}/></label>
        <button className="straight" onClick={()=>rotate(0)}>Face forward</button>
      </div>
      <div className="studio-controls" key={panel}>
        {panel==='Face'&&<>{color('skin','Skin')}{color('eyes','Iris')}{select('headShape','Head shape',['Oval','Round','Heart','Angular'])}{select('eyeStyle','Eye shape',['Almond','Round','Upturned'])}{select('noseStyle','Nose shape',['Button','Classic','Straight'])}{select('mouthStyle','Mouth shape',['Rounded','Cupid','Soft smile'])}</>}
        {panel==='Hair'&&<>{select('style','Cut',['Twin buns','Crop','Cascade','Bob','High pony','Twin tails','Cyber bob','Space knots','Curly pigtails','Goddess curls','Undercut','Messy pixie','Spiked crop'])}{select('part','Part',['Center','Side'])}{select('bangs','Bangs',['Side sweep','V bangs','Blunt','Micro','Curtain'])}{color('hair','Base color')}{color('highlight','Highlight color')}</>}
        {panel==='Body'&&select('shape','Silhouette',['Curved','Straight'])}
        {panel==='Makeup'&&<>
          <div className="presets">{Object.entries(palettes).map(([name,p])=><button key={name} onClick={()=>edit(p)}>{name}</button>)}</div>
          {color('lipColor','Lip shade')}{color('cheekColor','Blush shade')}{color('shadowColor','Shadow shade')}
        </>}
        {panel==='Outfit'&&<>
          {select('outfit','Cut',Object.keys(colors))}{select('finish','Finish',['Satin','Velvet','Gloss'])}
          {color('fabricColor','Fabric')}{color('trim','Trim')}{select('shoes','Shoes',['Tech boots','Platform boots','Sneakers','Chrome platforms'])}{color('shoeColor','Shoe color')}{color('soleColor','Sole color')}
        </>}
        {panel==='Accessories'&&<>{select('headwear','Headwear',['None','Halo','Kitty ears','Headset',...(owned.includes('star-crown')||draft.headwear==='Star crown'?['Star crown']:[])])}{select('facewear','Face accessory',['None','Visor','Chrome visor',...(owned.includes('butterfly')||draft.facewear==='Butterfly visor'?['Butterfly visor']:[])])}{select('hairAccessory','Hair accessory',['None','Twin bows','Kitty ears','Halo'])}{select('adornment','Earrings',['None','Drops','Hoops'])}{color('accessoryColor','Accessory color')}{color('bowColor','Bow color')}</>}
        {groups[panel].map(slider)}
        <button onClick={()=>edit(Object.fromEntries(groups[panel].map(k=>[k,settings[k]])))} hidden={!groups[panel].length}>Reset sliders</button>
      </div>
    </div>
    <div className="studio-bottom">
      <button onClick={()=>{set(look);confirm(false)}}>Revert</button>
      <small role="status">{saved?'Look saved':draft===look?'Your current look':'Preview · Save to keep'}</small>
      <button onClick={()=>{save(draft);confirm(true)}}>Save look</button>
    </div>
  </div>
}
