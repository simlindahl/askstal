export const stages=['Uppvaknandet','Full fart','Kortslutning','Järnjätten'];
const key='askstal.stormexpressen.v1';
export function clock(cs){
  if(cs==null)return '–:––,––';
  const pad=x=>String(x).padStart(2,'0');
  return pad(Math.floor(cs/6000))+':'+pad(Math.floor(cs/100)%60)+','+pad(cs%100);
}
const time=x=>Number.isSafeInteger(x)&&x>0&&x<8640000?x:null;
export function readProgress(){
  let data;
  try{data=JSON.parse(localStorage.getItem(key))}catch{}
  const best=stages.map((_,i)=>time(data?.best?.[i]));
  const gears=best.map((t,i)=>t?(data?.gears?.[i]&7):0);
  const splits=best.map((t,i)=>t?time(data?.splits?.[i]):null);
  const first=best.indexOf(null);
  return {best,gears,splits,unlocked:first<0?4:first+1};
}
export function finish(progress,level,cs,mask,split){
  const i=level-1;
  if(!time(cs)||!Number.isInteger(level)||level<1||level>progress.unlocked)throw Error('Invalid finish');
  const previous=progress.best[i], record=previous==null||cs<previous;
  if(record){
    progress.best[i]=cs;
    progress.splits[i]=time(split);
  }
  progress.gears[i]|=mask&7;
  progress.unlocked=Math.min(4,Math.max(progress.unlocked,level+1));
  let saved=true;
  try{localStorage.setItem(key,JSON.stringify(progress))}catch{saved=false}
  return {previous,record,saved};
}
