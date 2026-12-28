export const chapters=['Stormexpressen','Neonhamnen','Frostlinjen','Magmagruvan','Himmelstaden','Åskcitadellet'];
export const stages=[
  'Uppvaknandet','Full fart','Kortslutning','Järnjätten',
  'Nattkajen','Kranjakten','Djupström','Kraken',
  'Norrsken','Isdrift','Polarpuls','Frostkäften',
  'Nedstigningen','Glödspåret','Lavaregn','Smältaren',
  'Molnbryggan','Jetströmmen','Luftduellen','Vindfursten',
  'Stormporten','Tornrusning','Svart blixt','Stormkungen'
];
export const chapterIndex=level=>Math.floor((level-1)/4);
export const number=level=>(chapterIndex(level)+1)+'–'+((level-1)%4+1);
const prefix='askstal.stormexpressen.v';
const version=6;
const key=prefix+version;
export function clock(seconds){
  if(seconds==null)return '–:––';
  const pad=x=>String(x).padStart(2,'0');
  return pad(Math.floor(seconds/60))+':'+pad(seconds%60);
}
const time=x=>Number.isSafeInteger(x)&&x>0&&x<86400?x:null;
// v1 had four short routes. Only the opening route was full length in v2.
// Preserve completion and pickups even when the previous time is incomparable.
function checkpoints(value,parse=time){
  return Array.isArray(value)?value.slice(0,3).map(parse):null;
}
export function readProgress(){
  let data,source=version;
  for(;source>0;source--){
    try{
      data=JSON.parse(localStorage.getItem(prefix+source));
      if(Array.isArray(data?.best))break;
      data=null;
    }catch{data=null}
  }
  const divisor=source<5?100:source===5?10:1;
  const parse=x=>Number.isSafeInteger(x)?time(Math.round(x/divisor)):null;
  const best=stages.map((_,i)=>parse(data?.best?.[i]));
  const first=best.indexOf(null);
  const completed=first<0?stages.length:first+1;
  const previousLimit=source<4?4:stages.length;
  const saved=Number.isInteger(data?.unlocked)?Math.min(previousLimit,data.unlocked):1;
  const unlocked=Math.max(completed,saved,data?.chapterComplete===true?5:1);
  const training=stages.map((_,i)=>parse(data?.training?.[i]));
  const points=key=>stages.map((_,i)=>Math.min(10000,time(data?.[key]?.[i])||0));
  const gears=best.map((t,i)=>t||training[i]||i+1<unlocked?(data?.gears?.[i]&7):0);
  if(source<3)best.fill(null,source===2?1:0);
  const splits=best.map((t,i)=>t?checkpoints(data?.splits?.[i],parse):null);
  return {best,gears,splits,unlocked,training,points:points("points"),practice:points("practice")};
}
export function medal(total){
  return total>=9500?'Diamant':total>=8000?'Guld':total>=6000?'Silver':'Brons';
}
// Allow for acceleration, moving roofs and a longer final fight. A fast route
// takes about 94% of uninterrupted running time (390 px/s at 80% simulation).
export function scoreRun(level,seconds,mask,vitality,exit){
  const par=.94*(exit-120)/312+(level%4===0?5:0);
  const speed=Math.max(0,Math.round(4000-20*Math.max(0,seconds-par)));
  const health=Math.round(3000*Math.max(0,Math.min(1,vitality)));
  const gears=1000*((mask&1)+((mask>>1)&1)+((mask>>2)&1));
  const total=speed+health+gears;
  return {speed,health,gears,total,medal:medal(total)};
}
export function hasCompleted(progress,level){
  return level<progress.unlocked||!!(progress.best[level-1]||progress.training[level-1]);
}
export function finish(progress,level,seconds,mask,split,{assisted=false,vitality=1,exit=64000}={}){
  const i=level-1;
  if(!time(seconds)||!Number.isInteger(level)||level<1||level>progress.unlocked)throw Error('Invalid finish');
  const firstWin=!hasCompleted(progress,level);
  const times=assisted?progress.training:progress.best;
  const scores=assisted?progress.practice:progress.points;
  const score=scoreRun(level,seconds,mask,vitality,exit);
  const oldPoints=scores[i],pointRecord=score.total>oldPoints;
  if(pointRecord)scores[i]=score.total;
  const previous=times[i],record=previous==null||seconds<previous;
  if(record){
    times[i]=seconds;
    if(!assisted)progress.splits[i]=checkpoints(split);
  }
  progress.gears[i]|=mask&7;
  progress.unlocked=Math.min(stages.length,Math.max(progress.unlocked,level+1));
  let saved=true;
  try{localStorage.setItem(key,JSON.stringify(progress))}catch{saved=false}
  return {firstWin,previous,record,saved,score,oldPoints,pointRecord,assisted,best:times[i]};
}
