// Decode during play, then schedule on the gesture-unlocked sample clock.
export function createVictory(){
  let ctx,voice,octave;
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
    if(octave){octave.stop();octave=null}
    if(voice){if(voice.buffer)voice.stop();voice=null}
  }
  async function play(kind,double=false){
    stop();
    unlock();
    if(!ctx)return;
    const source=voice=ctx.createBufferSource();
    const buffer=await clips[kind] || await clips[0];
    if(!buffer||source!==voice)return;
    const gain=ctx.createGain();
    gain.gain.value=double?.5:.64;
    source.buffer=buffer;
    source.connect(gain).connect(ctx.destination);
    source.onended=()=>{source.disconnect();gain.disconnect();if(source===voice)voice=null};
    const start=ctx.currentTime+.55;
    source.start(start);
    if(double){
      // A bright octave answer from the same unlocked fanfare.
      const reply=octave=ctx.createBufferSource(),level=ctx.createGain();
      reply.buffer=buffer;reply.playbackRate.value=2;level.gain.value=.14;
      reply.connect(level).connect(ctx.destination);
      reply.onended=()=>{reply.disconnect();level.disconnect();if(octave===reply)octave=null};
      reply.start(start+.12);
    }
  }
  return {unlock,stop,play};
}
