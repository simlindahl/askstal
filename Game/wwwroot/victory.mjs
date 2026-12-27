// Decode during play, then schedule on the gesture-unlocked sample clock.
export function createVictory(){
  let ctx,voice;
  const clips=[];
  function unlock(){
    if(!globalThis.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext({sampleRate:32000});
      for(let i=0;i<3;i++){
        clips[i]=fetch(new URL('victory'+i+'.mp3',import.meta.url))
          .then(r=>r.arrayBuffer()).then(raw=>ctx.decodeAudioData(raw))
          .catch(()=>null);
      }
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function stop(){
    if(voice){if(voice.buffer)voice.stop();voice=null}
  }
  async function play(kind){
    stop();
    unlock();
    if(!ctx)return;
    const source=voice=ctx.createBufferSource();
    const buffer=await clips[kind] || await clips[0];
    if(!buffer||source!==voice)return;
    const gain=ctx.createGain();
    gain.gain.value=.64;
    source.buffer=buffer;
    source.connect(gain).connect(ctx.destination);
    source.onended=()=>{source.disconnect();gain.disconnect();if(source===voice)voice=null};
    source.start(ctx.currentTime+.55);
  }
  return {unlock,stop,play};
}
