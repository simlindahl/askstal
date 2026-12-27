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
const version=4;
const key=prefix+version;
export function clock(cs){
  if(cs==null)return '–:––,––';
  const pad=x=>String(x).padStart(2,'0');
  return pad(Math.floor(cs/6000))+':'+pad(Math.floor(cs/100)%60)+','+pad(cs%100);
}
const time=x=>Number.isSafeInteger(x)&&x>0&&x<8640000?x:null;
// v1 had four short routes. Only the opening route was full length in v2.
// Preserve completion and pickups even when the previous time is incomparable.
function checkpoints(value){
  return Array.isArray(value)?value.slice(0,3).map(time):null;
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
  const best=stages.map((_,i)=>time(data?.best?.[i]));
  const first=best.indexOf(null);
  const completed=first<0?stages.length:first+1;
  const previousLimit=source<4?4:stages.length;
  const saved=Number.isInteger(data?.unlocked)?Math.min(previousLimit,data.unlocked):1;
  const unlocked=Math.max(completed,saved,data?.chapterComplete===true?5:1);
  const gears=best.map((t,i)=>t||i+1<unlocked?(data?.gears?.[i]&7):0);
  if(source<3)best.fill(null,source===2?1:0);
  const splits=best.map((t,i)=>t?checkpoints(data?.splits?.[i]):null);
  return {best,gears,splits,unlocked};
}
export function finish(progress,level,cs,mask,split){
  const i=level-1;
  if(!time(cs)||!Number.isInteger(level)||level<1||level>progress.unlocked)throw Error('Invalid finish');
  const previous=progress.best[i], record=previous==null||cs<previous;
  if(record){
    progress.best[i]=cs;
    progress.splits[i]=checkpoints(split);
  }
  progress.gears[i]|=mask&7;
  progress.unlocked=Math.min(stages.length,Math.max(progress.unlocked,level+1));
  let saved=true;
  try{localStorage.setItem(key,JSON.stringify(progress))}catch{saved=false}
  return {previous,record,saved};
}
