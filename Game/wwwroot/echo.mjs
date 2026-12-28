// Coordinates are sampled on the game clock. Pauses and rendering never advance it.
import {simulationHz as hz} from './feedback.mjs';
const limit=hz*900;
const flags=p=>(p.grounded?1:0)|(p.face<0?2:0)|(p.dash>0?4:0)|(p.airJump?8:0);
function load(key,best,exit){
  if(!best)return null;
  try{
    const a=JSON.parse(localStorage.getItem(key));
    if(a?.best!==best||a.exit!==exit||!Array.isArray(a.path))return null;
    const path=a.path;
    if(path.length<2||path.length>limit+1||path[0][0]!==0||
       Math.round(path.at(-1)[0]/hz)!==best)return null;
    for(let i=0;i<path.length;i++){
      const row=path[i];
      if(!Array.isArray(row)||row.length!==4||!row.every(Number.isSafeInteger))return null;
      const [t,x,y,b]=row;
      if(t<0||t>limit||(i&&t<=path[i-1][0])||x< -500||x>exit+1000||Math.abs(y)>2500||b<0||b>15)return null;
    }
    return path;
  }catch{return null}
}

export function createEcho(level,best,initial,{createRecorder,createPlayback}){
  const key='askstal.echo.v1.'+level,exit=initial.exit;
  const path=load(key,best,exit);
  const at=createPlayback(path);
  const maxStep=48;
  let recorder=createRecorder({maxTick:limit,maxStep,errorSquared:10});
  let quiet=0,behind=false,previousX,cooldown=0,flash=0,body=0;
  function sample(t,p){
    recorder?.sample(t,Math.round(p.x),Math.round(p.y),flags(p));
  }
  sample(0,initial.p);
  function save(verdict){
    if(!verdict.saved||verdict.assisted||!recorder||(!verdict.record&&path))return;
    const recording=recorder.snapshot();
    if(!recording||Math.round(recording.at(-1)[0]/hz)!==verdict.best)return;
    try{localStorage.setItem(key,JSON.stringify({best:verdict.best,exit,path:recording}))}catch{/* optional replay */}
  }
  function update(t,s){
    if(s.assisted)recorder=null;
    sample(t,s.p);
    if(!at||s.mode!=='run'||s.assisted||s.challenges?.active||
       (level%4===0&&s.p.x>=exit-870)||t>path.at(-1)[0]){
      behind=false;flash=body=0;
      return null;
    }
    const point=at(t);
    if(!point)return null;
    const {x,y,state:mask,ticks}=point,dx=x-s.p.x;
    const jump=Math.abs(point.dx)>maxStep*ticks||Math.abs(point.dy)>maxStep*ticks;
    if(jump||s.events.some(e=>e==='fall'||e==='hurt')){
      quiet=t+hz*2;behind=false;flash=body=0;
    }
    if(t<quiet)return null;
    const danger=s.foes.some(f=>Math.abs(f.x-x)<135)||
      s.hazards.some(h=>Math.abs(h.x-x)<95+h.w)||s.shots.some(f=>Math.abs(f.x-x)<100)||
      s.gears.some(g=>!g.taken&&Math.abs(g.x-x)<90);
    const safe=!danger&&!s.boosts?.some(r=>Math.abs(r.x-x)<85&&Math.abs(r.y-y+35)<95)&&!s.challenges?.rails?.some(r=>Math.abs(r.x+140-x)<100)&&Math.abs(dx)>108&&x>s.camera+45&&x<s.camera+915;
    body=safe?Math.min(1,body+.12):0;
    if(dx>65)behind=true;
    const busy=s.events.some(e=>['warn','gear','hit','checkpoint','kill','block','parry'].includes(e));
    if(busy)flash=0;
    // A turn in the recorded run can move the echo behind a slower player.
    const passed=behind&&dx< -40&&t>=cooldown&&s.p.vx>0&&x>=previousX&&!busy;
    previousX=x;
    if(dx< -40)behind=false;
    if(passed){cooldown=t+hz*8;flash=t+24}
    return {x,y,grounded:!!(mask&1),face:mask&2?-1:1,dash:mask&4?1:0,airJump:!!(mask&8),
      vx:point.dx*60/ticks,vy:point.dy*60/ticks,body,passed,pulse:Math.max(0,(flash-t)/24)};
  }
  return {update,save};
}
