// Short mechanical effects and filtered room air. No samples or music.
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
  if(ctx){
    if(on)void ctx.resume()
    master.gain.setTargetAtTime(on ? .48 : 0,ctx.currentTime,.025)
  }
  return enabled
}
export function fx(kind:'spin'|'deal'|'tap'|'win'|'break',delay=0){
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
  else pulse(0,1750,.09,.55)
}
