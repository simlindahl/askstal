// Fixed-step presentation timing. Keep input edges while the simulation freezes.
export function createFeedback(reduced) {
  let freeze=0, slow=0, lead=0, camera=0, impact;
  const pending=new Set();
  return {
    step(dt,pressed,mode,interrupt){
      for(const key of pressed)pending.add(key);
      if(mode==='run' && !interrupt && !pending.has('pause')){
        if(freeze>0){freeze--;return;}
        if(slow>0){slow--;dt*=.38;}
      }
      const actions=new Set(pending);
      pending.clear();
      if(interrupt || actions.has('pause')){
        actions.clear();
        actions.add('pause');
        freeze=0;
      }
      return {actions,dt};
    },
    update(frame,dt){
      const {p,events,mode}=frame;
      if(frame.impact)impact=frame.impact;
      if(mode==='pause')return;
      if(events.includes('fall') || frame.time===0 || mode!=='run'){
        freeze=slow=lead=0;
        camera=frame.camera;
        return;
      }
      if(!reduced.matches){
        if(events.includes('bossKill')){slow=34;freeze=4;}
        else if(events.includes('hit') || events.includes('parry'))freeze=2;
        const direction=Math.sign(p.vx);
        // Keep the landing site visible, including when reversing at speed.
        const target=direction<0?-300:direction>0?42:0;
        lead+=(target-lead)*(1-Math.exp(-dt*5));
        camera=Math.round(Math.max(0,Math.min(3180,p.x-310+lead)));
      }else camera=frame.camera;
    },
    view(){return {camera,impact}}
  };
}

export function rumble(events){
  const cue=events.includes('bossKill')?[250,.65]:events.includes('hurt')?[110,.45]:
    events.includes('hit')?[65,.32]:events.includes('land')?[35,.13]:null;
  if(!cue)return;
  try{
    const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.vibrationActuator);
    pad?.vibrationActuator.playEffect?.('dual-rumble',{
      duration:cue[0],strongMagnitude:cue[1],weakMagnitude:cue[1]*.7
    })?.catch(()=>{});
  }catch{ /* Unavailable in some embedded browsers. */ }
}
