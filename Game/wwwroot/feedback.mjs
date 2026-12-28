// Run at 80% pace with the original simulation increment. This preserves
// jump range and keeps two 120 Hz motor ticks per ordinary step.
export const simulationHz=48;

export function createFeedback(reduced) {
  let slow=0, camera=0, impact, blockedId, hitFace, previous;
  let distance=0, run=0, lean=0, flutter=0;
  return {
    step(pressed,interrupt){
      if(interrupt)pressed=new Set(['pause']);
      const dt=slow>0 ? .55/60 : 1/60;
      if(slow>0)slow--;
      return {actions:pressed,dt};
    },
    update(frame,dt){
      const {p,events,mode}=frame;
      // Events from several simulation ticks can share one rendered frame.
      if(frame.impact)impact=frame.impact;
      if(events.includes('block'))blockedId=frame.blockedId;
      if(events.includes('hit'))hitFace=p.face;
      if(mode!=='run')return;
      if(!previous || events.includes('fall') || frame.time===0 || Math.abs(previous.x-p.x)>40){
        slow=distance=run=lean=flutter=0;
        camera=frame.camera;
      }else{
        if(events.includes('bossKill') && !reduced.matches)slow=18;
        else if(!reduced.matches && (events.includes('parry')||events.includes('kill')))slow=Math.max(slow,2);
        else if(!reduced.matches && events.includes("hit"))slow=Math.max(slow,1);
        // A small, damped follow instead of swinging the camera on reversal.
        const target=Math.max(0,Math.min((frame.exit??3980)-800,p.x-310+Math.min(0,p.vx)*.05));
        camera+=(target-camera)*(1-Math.exp(-dt*12));
        const speed=Math.min(1,Math.abs(p.vx)/390);
        if(p.grounded && previous.grounded && !p.dash)
          distance+=Math.abs(p.x-previous.x);
        const goal=p.grounded?speed:0;
        run+=(goal-run)*(1-Math.exp(-dt*(goal>run?18:21)));
        const tilt=p.braking?-.13:Math.sign(p.vx)*p.face*speed*.16;
        lean+=(tilt-lean)*(1-Math.exp(-dt*16));
        flutter+=dt*(6+speed*6);
      }
      previous=p;
    },
    view(){return {camera,impact,blockedId,hitFace,distance,run,lean,flutter}}
  };
}

// Interpolate presentation only. Never blend across respawns or menu changes.
export function interpolate(a,b,u){
  if(!a || a.mode!==b.mode || b.mode!=='run' || b.events.includes('fall') ||
    Math.abs(a.p.x-b.p.x)>40)return b;
  const mix=(x,y)=>x+(y-x)*u;
  const point=(old,next)=>({...next,x:mix(old.x,next.x),y:mix(old.y,next.y)});
  const p=point(a.p,b.p);
  if(a.p.swing>=b.p.swing)p.swing=mix(a.p.swing,b.p.swing);
  const foes=b.foes.map(f=>{
    const old=a.foes.find(v=>v.id===f.id);
    return old?point(old,f):f;
  });
  const shots=b.shots.map((s,i)=>{
    const old=a.shots[i];
    return old && old.vx===s.vx && Math.abs(old.x-s.x)<12 && old.y===s.y?point(old,s):s;
  });
  const hazards=b.hazards.map(h=>{
    const old=a.hazards.find(o=>o.x===h.x);
    return old?point(old,h):h;
  });
  // The visible train cars slide through a culled window. Array indices change.
  const platforms=b.platforms?.map(([x,y,w])=>{
    const old=a.platforms?.find(car=>car[0]===x);
    return [x,old?mix(old[1],y):y,w];
  });
  const result={...b,p,foes,shots,hazards,platforms};
  for(const key of ['time','camera','distance','run','lean','flutter'])
    result[key]=mix(a[key],b[key]);
  return result;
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

// Keep PlayKit's shared sound bank immutable. Only duck competing action cues.
export function createMix(cues){
  const bank={...cues};
  function scale(key,factor){
    return cues[key].map(([wave,from,to,duration,gain])=>[wave,from,to,duration,gain*factor]);
  }
  const action=new Set(['slash','dash','hit','kill','shot','block']);
  for(const key of action)bank[key+'Quiet']=scale(key,10**(-3/20));
  const swings=['slash','slashLow','slashHigh'];
  for(const suffix of ['','Quiet']){
    for(const [name,ratio] of [['slashLow',.96],['slashHigh',1.04]]){
      bank[name+suffix]=bank['slash'+suffix].map(([wave,a,b,d,v])=>[wave,a*ratio,b*ratio,d,v]);
    }
  }
  let swing=0;
  bank.landSoft=scale('land',.73);
  bank.landMedium=scale('land',.86);
  return {bank,select(events,vy){
    if(events.some(key=>key.startsWith("vista")) && events.some(key=>["warn","hurt","fall","checkpoint","gear","parry","bossKill","record"].includes(key)))
      events=events.filter(key=>!key.startsWith("vista"));
    const priority=events.some(key=>['warn','gear','bossKill','record','checkpoint','win'].includes(key));
    return [...new Set(events)].map(key=>{
      if(key==='slash')return swings[swing++%3]+(priority?'Quiet':'');
      if(key==='land')return vy<300?'landSoft':vy<475?'landMedium':'land';
      return priority&&action.has(key)?key+'Quiet':key;
    });
  }};
}

// Keep warning volume independent of distance. Only projectiles recede.
export function spatialCue(key,dx){
  const direction=Math.max(-1,Math.min(1,dx/400));
  return {pan:.32*direction,gain:key==='warn'?1:10**(-Math.abs(direction)/10)};
}

// Presentation only. Never delay the motor or change hitboxes for a gesture.
export function expression(state,frame,dt,reduced){
  const {p,time,events=[],foes=[],gears=[]}=frame;
  const active=frame.mode==='run' && !reduced;
  const busy=p.swing>0||p.dash>0||p.hurt>0||events.some(x=>['slash','hurt','jump','doubleJump','dash'].includes(x));
  if(events.includes('gear')&&frame.collected===7)state.prize=time;
  if(!active||busy)state.prize=undefined;
  if(events.some(x=>['hit','kill','parry','hurt'].includes(x)))state.fight=time;
  const ahead=o=>(o.x-p.x)*p.face;
  const danger=active&&foes.some(f=>ahead(f)>0&&ahead(f)<240&&Math.abs(f.y-p.y)<125);
  const calm=active&&!busy&&!danger&&p.grounded&&Math.abs(p.vx)<40;
  const blend=(name,target)=>state[name]=active?target+((state[name]??0)-target)*Math.exp(-dt*13):0;
  const joy=Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,time-(state.prize??-10))/.48)));
  return {
    joy:joy>.001?joy:0,
    focus:blend('focus',danger?1:0),
    curious:blend('curious',calm&&gears.some(g=>!g.taken&&ahead(g)>0&&ahead(g)<210&&Math.abs(g.y-p.y)<160)?1:0),
    breath:blend('breath',calm?Math.max(0,1-(time-(state.fight??-10))/3):0),
    surprise:blend('surprise',!busy&&!p.grounded&&p.vy< -380?1:0)
  };
}

// Blend local pose channels on simulation time. Never feed pose data into physics.
export function poseChannel(channels,key,pose,target,t,duration){
  const old=channels[key];
  if(!old||t<old.t){
    channels[key]={pose,t,start:t-duration,from:target,value:target};
    return target;
  }
  if(old.pose!==pose){
    old.from=old.value;
    old.start=old.t;
    old.pose=pose;
  }
  old.t=t;
  const u=duration?Math.min(1,(t-old.start)/duration):1;
  old.value=old.from+(target-old.from)*u*u*(3-2*u);
  return old.value;
}

export function compression(remaining){
  const age=.12-remaining;
  if(age<=0||remaining<=0)return 0;
  return age<.032?Math.sin(Math.PI*.5*age/.032):remaining/.088;
}

// A boot bears weight from phase 0 to 38. The other boot follows 62 px later.
export function gait(stride,run){
  const cycle=Math.PI*stride/62;
  const load=Math.cos(2*Math.PI*(stride-19)/62)*run;
  const shoulder=Math.cos(cycle+Math.PI*5/62)*run;
  return {
    bounce:2.15*load-1.5*run,
    twist:.035*shoulder,
    width:1+.015*load,
    arm:-10*shoulder,
    hand:-10*Math.cos(cycle)*run
  };
}

// Correct only the drawn boot, relative to its supporting roof. Distance and
// cadence are still supplied by the motor. Work in world axes across turns.
export function bootPose(state,p,t,roof,phase,x,y){
  const mode=p.dash>0?'dash':p.grounded?'ground':'air';
  // Unfold before touchdown so the boot is planted as the dash ends.
  if(mode==='dash'&&p.grounded&&p.dash<.065){
    const u=p.dash/.065;
    const foot=phase<38?19-phase:-19*Math.cos(Math.PI*(phase-38)/86);
    x=foot+(x-foot)*u*u*(3-2*u);
    y*=u;
  }
  const world=x*p.face;
  const dt=t-state.time;
  if(!(dt>=0&&dt<.15)){
    Object.assign(state,{mode,face:p.face,start:t,period:0,offset:0});
  }
  if(mode!==state.mode||p.face!==state.face){
    state.period=mode==='dash'?.065:mode==='air'?.09:p.face!==state.face?.06:0;
    state.start=state.time;
    state.from=state.local;
    state.fromY=state.y;
    state.offset=0;
    state.mode=mode;
    state.face=p.face;
  }
  const u=state.period?Math.min(1,(t-state.start)/state.period):1;
  const mix=u*u*(3-2*u);
  const local=u<1?state.from+(world-state.from)*mix:world;
  if(u<1&&(mode==='dash'||!p.grounded))y=state.fromY+(y-state.fromY)*mix;
  const base=p.x+local;
  const planted=mode==='ground'&&roof&&phase<38&&u===1&&base>=roof[0]&&base<=roof[0]+roof[2];
  const clamp=(n,max)=>Math.max(-max,Math.min(max,n));
  const contact=planted&&state.roof===roof[0]&&phase>=state.phase&&dt>=0&&dt<.15;
  const target=contact?clamp(state.offset+state.base-base,4):0;
  if(dt>=0&&dt<.15)state.offset+=clamp(target-state.offset,90*dt);
  if(planted)y+=clamp(roof[1]-p.y,3);
  Object.assign(state,{time:t,base,local:local+state.offset,y,phase,roof:planted?roof[0]:null});
  return {x:state.local*p.face,y};
}


export function captionX(x,camera){
  return Math.max(camera+92,Math.min(camera+868,x));
}

export function hidesWarning(x,camera,foes){
  const center=captionX(x,camera);
  return foes.some(f=>f.state==='windup' && Math.abs(f.x-center)<125);
}

// Local drawing coordinates. Bombs and reflectors absorb hits at their centre.
export function shieldOffset(tactic){
  if(tactic==='boss')return [68,-55];
  if(tactic==='bomb'||tactic==='reflector'||tactic==='drone'||tactic==='gunner')return [0,0];
  return [34,0];
}

export function combatCaption(current,kind,time){
  if(kind==='parry')return 'KLANG!';
  if(current?.word==='KLANG!' && time-current.born<.16)return null;
  return kind==='hit'?'ZAP!':'BOOM!';
}

export function recoilAt(age){
  return Math.max(0,Math.min(1,age/.025)) * Math.max(0,1-age/.15);
}

const wings={
  drone:[10,.24],gunner:[7,.10],guard:[6,.13],charger:[13,.08],
  crab:[5,.09],bomb:[11,.17],reflector:[8,.15]
};
export function enemyPose(memory,f,t,reduced){
  const old=memory.get(f.id);
  const warning=f.state==='windup'||f.state==='attack';
  const noticed=f.state==='chase'&&old?.state==='patrol'?t:old?.noticed??-1;
  const recovery=f.state==='defend'&&old?.state==='attack'?t:old?.recovery??-1;
  const changed=old&&f.phase!==old.phase;
  const pending=changed||old?.pending;
  const flare=pending&&!warning?t:old?.flare??-1;
  const [speed,amplitude]=wings[f.tactic]??wings.drone;
  const target=f.face*(f.state==='patrol'?Math.sin(t*3+f.id)*2:3);
  const lens=!old||reduced?target:old.lens+(target-old.lens)*(1-Math.exp(-22*Math.max(0,t-old.t)));
  memory.set(f.id,{t,noticed,recovery,flare,lens,state:f.state,phase:f.phase,pending:pending&&warning});
  const pulse=(start,length)=>reduced||warning?0:Math.sin(Math.PI*Math.min(1,Math.max(0,t-start)/length));
  const alert=f.state==='chase'?pulse(noticed,.15):0;
  const rest=f.state==='defend'?pulse(recovery,.23):0;
  const fuse=f.tactic==='bomb'&&f.fuse>=0?Math.max(0,1-f.fuse/.9):0;
  return {lens:lens*f.face,alert,rest,flare:pulse(flare,.36),
    flap:reduced?0:Math.sin(t*speed+f.id)*amplitude-.32*alert+.35*rest,
    tremor:reduced?0:fuse*2*Math.sin(35*t+12*fuse*fuse),
    open:!f.shield&&['guard','charger','crab','boss'].includes(f.tactic)};
}
