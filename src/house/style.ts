export const sliders={
  height:'Height',width:'Body width',headSize:'Head size',shoulders:'Shoulder width',chest:'Chest depth',waist:'Waist width',hips:'Hip width',
  face:'Face width',jaw:'Jaw shape',nose:'Nose width',noseProfile:'Nose projection',lips:'Lip fullness',mouthWidth:'Mouth width',eyeSize:'Eye size',spacing:'Eye spacing',
  tilt:'Eye tilt',brow:'Brow arch',browHeight:'Brow height',iris:'Iris size',lashes:'Lash length',liner:'Wing length',shadow:'Eye shadow',blush:'Blush',
  lipstick:'Lip color',freckles:'Freckles',volume:'Hair volume',tailVolume:'Ponytail / pigtail volume',hairLength:'Hair length',streaks:'Highlights'
}
export type Slider=keyof typeof sliders
export const settings={
  height:50,width:50,headSize:50,shoulders:50,chest:50,waist:50,hips:50,face:50,jaw:50,nose:50,noseProfile:50,lips:50,mouthWidth:50,eyeSize:50,spacing:50,
  tilt:53,brow:50,browHeight:50,iris:50,lashes:50,liner:36,shadow:32,blush:34,lipstick:60,freckles:14,volume:50,tailVolume:50,hairLength:50,streaks:30,
  lipColor:'#b72c59',shadowColor:'#792c69',cheekColor:'#ec5d6a',highlight:'#ffc8df',trim:'#ffd386',
  fabricColor:'',finish:'Satin',adornment:'None',part:'Side',mouthStyle:'Rounded',noseStyle:'Button',eyeStyle:'Almond',bangs:'Side sweep',shoes:'Tech boots',accessory:'None',headwear:'None',facewear:'None',hairAccessory:'None',accessoryColor:'#f5b9fa',bowColor:'#ff78c5',shoeColor:'#29243c',soleColor:'#98e5ff',headShape:'Oval'
}
export const colors:Record<string,string>={Midnight:'#27203f',Gala:'#90143c',Circuit:'#126176',Equinox:'#412a60',Cyberline:'#161b32',Prism:'#62248b',Techwear:'#23323d','Fairy corset':'#b589f1','Cyber pleats':'#271c42'}
export const palettes={
  Bare:{lipstick:0,shadow:0,blush:0,liner:0,lashes:0,freckles:0},
  Rose:{lipColor:'#ba3864',shadowColor:'#984464',cheekColor:'#fa6978',lipstick:66,shadow:38,blush:45,liner:28,lashes:55},
  Eclipse:{lipColor:'#4a092c',shadowColor:'#401673',cheekColor:'#c63968',lipstick:95,shadow:91,blush:30,liner:92,lashes:94},
  Lagoon:{lipColor:'#b22855',shadowColor:'#00aab8',cheekColor:'#ed795e',lipstick:76,shadow:90,blush:37,liner:61,lashes:76}
}
export function scale(value:number,span:number){return 1+(value-50)*span/50}
export function normalizeStyle(raw:Partial<typeof settings>){
  const result={...settings,...raw}
  for(const k of Object.keys(sliders) as Slider[]){
    const n=result[k]
    result[k]=Number.isFinite(n)?Math.min(100,Math.max(0,n)):settings[k]
  }
  return result
}
