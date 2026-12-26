// Short, original impact and surface noises. Audio only starts on a gesture.
export function makeSound() {
  let ctx,master,noise
  function init(){
    if(!globalThis.AudioContext)return false
    if(!ctx) {
      ctx=new AudioContext()
      master=ctx.createGain()
      master.gain.value=.46;master.connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate*.6,ctx.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    return true
  }
  function strike(net=false,bounce=false) {
    if(!ctx)return
    const at=ctx.currentTime
    const band=ctx.createBiquadFilter()
    band.type='bandpass';band.frequency.value=net?3500:bounce?1460:1900
    band.Q.value=net?.52:1.2
    const amp=ctx.createGain()
    amp.gain.setValueAtTime(net?.42:bounce?.47:.82,at)
    amp.gain.exponentialRampToValueAtTime(.0001,at+(net?.24:bounce?.18:.115))
    const source=ctx.createBufferSource();source.buffer=noise
    source.connect(band).connect(amp).connect(master)
    source.start();source.stop(at+.28)
    if(net)return
    for(const frequency of bounce?[140,244]:[195,416,581]){
      const g=ctx.createGain()
      g.gain.setValueAtTime(bounce?.205:.24,at)
      g.gain.exponentialRampToValueAtTime(.0001,at+(bounce?.105:.174))
      const o=ctx.createOscillator()
      o.type='sine';o.frequency.setValueAtTime(frequency,at)
      o.frequency.exponentialRampToValueAtTime(frequency*.61,at+.064)
      o.connect(g).connect(master)
      o.start(at);o.stop(at+.19)
    }
  }
  return {init,strike}
}
