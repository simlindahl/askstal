// Both arrangements include extra audio after the downbeat at the loop point.
// Mix the tail into the intro once, then let Web Audio repeat on the sample clock.
export function prepareLoop(buffer, bars) {
  const end=Math.round(buffer.sampleRate*bars*4*60/144);
  const overlap=buffer.sampleRate;
  if(buffer.length<end+overlap)throw new Error('Incomplete soundtrack');
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
    const data=buffer.getChannelData(ch);
    for(let i=0;i<overlap;i++){
      const angle=Math.PI*.5*i/overlap;
      data[end+i]=data[end+i]*Math.cos(angle)+data[i]*Math.sin(angle);
    }
  }
  return (end+overlap)/buffer.sampleRate;
}

export function createScore(){
  let ctx,active,wanted,playing=false;
  const tracks=new Map();
  async function load(name,bars){
    const response=await fetch(new URL(name+'.mp3',import.meta.url));
    if(!response.ok)throw new Error(name+' '+response.status);
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    tracks.set(name,{buffer,end:prepareLoop(buffer,bars)});
    transition();
  }
  function unlock(){
    if(!globalThis.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext({sampleRate:32000});
      load('askjagaren',56).catch(console.warn)
        .then(()=>load('jarnjatten',28)).catch(console.warn);
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function transition(){
    if(!ctx || !playing || active?.name===wanted)return;
    const track=tracks.get(wanted);
    if(!track)return;
    const now=ctx.currentTime,fade=active ? .75 : .025;
    const voice=ctx.createBufferSource(), gain=ctx.createGain();
    voice.buffer=track.buffer;
    voice.loop=true;
    voice.loopStart=1;
    voice.loopEnd=track.end;
    voice.connect(gain).connect(ctx.destination);
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(.38,now+fade);
    if(active){
      const old=active.gain.gain;
      const level=old.value;
      old.cancelScheduledValues(now);
      old.setValueAtTime(level,now);
      old.linearRampToValueAtTime(0,now+fade);
      active.voice.stop(now+fade);
    }
    voice.onended=()=>{voice.disconnect();gain.disconnect()};
    voice.start(now);
    active={voice,gain,name:wanted};
  }
  return {
    unlock,
    sync(name,enabled){
      wanted=name;
      playing=enabled;
      if(!enabled){
        if(ctx)ctx.suspend().catch(()=>{});
        return;
      }
      unlock();
      transition();
    },
    reset(){
      active?.voice.stop();
      active=undefined;
    }
  };
}
