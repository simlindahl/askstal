export const stages=['Uppvaknandet','Full fart','Kortslutning','Järnjätten'];
const legacyKey='askstal.stormexpressen.v1';
const key='askstal.stormexpressen.v2';
export function clock(cs){
  if(cs==null)return '–:––,––';
  const pad=x=>String(x).padStart(2,'0');
  return pad(Math.floor(cs/6000))+':'+pad(Math.floor(cs/100)%60)+','+pad(cs%100);
}
const time=x=>Number.isSafeInteger(x)&&x>0&&x<8640000?x:null;
// Keep the short course record in v1. Its time cannot be beaten on the new route.
function checkpoints(value){
  return Array.isArray(value)?value.slice(0,3).map(time):time(value);
}
export function readProgress(){
  let data,legacy=false;
  try{
    data=JSON.parse(localStorage.getItem(key));
    if(!data){
      data=JSON.parse(localStorage.getItem(legacyKey));
      legacy=true;
    }
  }catch{}
  const best=stages.map((_,i)=>time(data?.best?.[i]));
  const first=best.indexOf(null);
  const completed=first<0?4:first+1;
  const unlocked=Number.isInteger(data?.unlocked)?Math.min(4,Math.max(completed,data.unlocked)):completed;
  const gears=best.map((t,i)=>t||i+1<unlocked?(data?.gears?.[i]&7):0);
  if(legacy)best[0]=null;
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
  progress.unlocked=Math.min(4,Math.max(progress.unlocked,level+1));
  let saved=true;
  try{localStorage.setItem(key,JSON.stringify(progress))}catch{saved=false}
  return {previous,record,saved};
}
