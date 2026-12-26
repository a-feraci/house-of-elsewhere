// Short mechanical effects and filtered room air. Optional original soundtrack asset.
const tracks=import.meta.glob('../assets/music/*.{wav,mp3,m4a}',{eager:true,query:'?url',import:'default'}) as Record<string,string>
let music:HTMLAudioElement|undefined
let ctx:AudioContext|undefined
let noise:AudioBuffer
let master:GainNode
let enabled=false
export function soundOn(on:boolean){
  if(on&&!ctx){
    if(!window.AudioContext)return false
    ctx=new AudioContext()
    master=ctx.createGain()
    master.gain.value=0
    master.connect(ctx.destination)
    noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    const air=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
    air.buffer=noise
    air.loop=true
    filter.type='lowpass'
    filter.frequency.value=310
    level.gain.value=.19
    air.connect(filter).connect(level).connect(master)
    air.start()
  }
  enabled=on
  if(on&&!music&&Object.values(tracks)[0]){music=new Audio(Object.values(tracks)[0]);music.loop=true;music.volume=.23}
  if(music){if(on)void music.play().catch(()=>{});else music.pause()}
  if(ctx){
    if(on)void ctx.resume()
    master.gain.setTargetAtTime(on ? .48 : 0,ctx.currentTime,.025)
  }
  return enabled
}
export function fx(kind:'spin'|'deal'|'tap'|'win'|'break'|'voice'|'ui',delay=0){
  if(!ctx||!enabled)return
  const audio=ctx
  const pulse=(time:number,hz:number,duration:number,volume:number)=>{
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
    src.buffer=noise
    filter.type='bandpass'
    filter.frequency.value=hz
    filter.Q.value=kind==='win'?24:1.8
    const t=audio.currentTime+delay+time
    gain.gain.setValueAtTime(volume,t)
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
    src.connect(filter).connect(gain).connect(master)
    src.start(t,Math.random())
    src.stop(t+duration)
  }
  if(kind==='spin'){
    for(let i=0;i<18;i++)pulse(.04*i,1200-i*35,.055,.22)
    for(let i=0;i<4;i++)pulse(.59+.115*i,350,.14,.85)
  }else if(kind==='deal'){
    for(let i=0;i<5;i++)pulse(i*.062,2400,.13,.28)
  }else if(kind==='win'){
    for(let i=0;i<8;i++)pulse(i*.037,2600+Math.random()*2600,.36,.52)
  }else if(kind==='break')pulse(0,190,.65,1)
  else if(kind==='voice')pulse(0,1200+Math.random()*800,.045,.12)
  else if(kind==='ui')pulse(0,2100,.04,.16)
  else pulse(0,1750,.09,.55)
}

// Mechanical non-musical character effects; routed through the existing master mute.
export function chargeFx(symbol:number,full:boolean,delay=0){
  if(!ctx||!enabled)return
  const audio=ctx, start=audio.currentTime+delay
  const sweep=(at:number,from:number,to:number,length:number,type:OscillatorType,volume:number)=>{
    const o=audio.createOscillator(),g=audio.createGain()
    const t=start+at
    o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length)
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+Math.min(.035,length/3));g.gain.exponentialRampToValueAtTime(.0001,t+length)
    o.connect(g).connect(master);o.start(t);o.stop(t+length+.01)
  }
  if(symbol===0){sweep(0,105,540,full?.65:.22,'triangle',.095);if(full)sweep(.2,340,82,.5,'sine',.08)}
  else if(symbol===3){for(let n=0;n<(full?4:2);n++)sweep(n*.075,190+n*110,85+n*70,.09,'square',.025)}
  else if(symbol===4){sweep(0,870,230,.17,'sine',.065);if(full)sweep(.19,270,990,.24,'triangle',.05)}
  else {sweep(0,1800,730,.19,'sine',.045);if(full)sweep(.18,2800,1100,.26,'sine',.035)}
}
