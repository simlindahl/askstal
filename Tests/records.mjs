import assert from 'node:assert/strict';
import {clock,finish,readProgress} from '../Game/wwwroot/records.mjs';

const firstChapter=({best,gears,splits,unlocked})=>({
  best:best.slice(0,4),gears:gears.slice(0,4),splits:splits.slice(0,4),unlocked
});
let data='invalid';
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:()=>data,setItem:(_,value)=>{data=value}
}});
try{
  const p=readProgress();
  assert.equal(p.unlocked,1);
  assert.throws(()=>finish(p,2,900,1,400));
  assert.equal(clock(61),'01:01');
  assert.equal(finish(p,1,900,1,[200,450,700]).record,true);
  assert.equal(finish(p,1,950,2,[210,500,710]).record,false);
  assert.equal(finish(p,1,900,4,[220,475,730]).record,false);
  assert.equal(readProgress().splits[0][1],450);
  assert.equal(finish(p,1,875,0,[190,410,690]).previous,900);
  finish(p,2,920,2,[200,470,700]);
  assert.deepEqual(firstChapter(readProgress()),{best:[875,920,null,null],gears:[7,2,0,0],splits:[[190,410,690],[200,470,700],null,null],unlocked:3});
  delete globalThis.localStorage;
  assert.equal(finish(p,3,830,1,415).saved,false);
  assert.equal(p.unlocked,4);
}finally{
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else delete globalThis.localStorage;
}

const archive=JSON.stringify({best:[1244,1567,null,null],splits:[502,650,null,null],gears:[7,3,0,0],unlocked:3});
const store=new Map([['askstal.stormexpressen.v1',archive]]);
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)
}});
try{
  const p=readProgress();
  assert.deepEqual(firstChapter(p),{best:[null,null,null,null],splits:[null,null,null,null],gears:[7,3,0,0],unlocked:3});
  finish(p,3,1400,4,700);
  assert.equal(readProgress().unlocked,4);
  assert.equal(readProgress().gears[0],7);
  const marks=[5400,10800,16200];
  assert.ok(finish(p,1,21000,3,marks).record);
  assert.ok(!finish(p,1,21200,4,[5500,10700,16000]).record);
  assert.deepEqual(readProgress().splits[0],marks);
  assert.equal(store.get('askstal.stormexpressen.v1'),archive);

  const legacy=JSON.stringify({best:[20995],splits:[[5014,10005,15002]],training:[20004],points:[9201]});
  store.set('askstal.stormexpressen.v4',legacy);
  store.delete('askstal.stormexpressen.v6');
  const rounded=readProgress();
  assert.equal(rounded.training[0],200);
  assert.equal(rounded.points[0],9201);
  assert.equal(finish(rounded,1,210,7,marks).record,false);
  assert.deepEqual(readProgress().splits[0],[50,100,150]);
  assert.equal(store.get('askstal.stormexpressen.v4'),legacy);
  store.delete('askstal.stormexpressen.v4');
  store.delete('askstal.stormexpressen.v6');
  store.set('askstal.stormexpressen.v5',JSON.stringify({best:[1795],splits:[[599,904,1265]],training:[1814],points:[8999]}));
  const recent=readProgress();
  assert.equal(recent.best[0],180);
  assert.equal(recent.training[0],181);
  assert.equal(recent.points[0],8999);
  assert.deepEqual(recent.splits[0],[60,90,127]);
  assert.equal(finish(recent,1,180,7,marks).record,false);
  store.delete('askstal.stormexpressen.v5');
  const v2=JSON.stringify({best:[21000,1470,1800,2200],gears:[7,6,5,7],splits:[marks,670,800,910],unlocked:4});
  store.set('askstal.stormexpressen.v2',v2);
  store.delete('askstal.stormexpressen.v6');
  const migrated=readProgress();
  assert.deepEqual(firstChapter(migrated),{best:[210,null,null,null],splits:[marks.map(x=>x/100),null,null,null],
    gears:[7,6,5,7],unlocked:5});
  for(const n of [2,3,4]){
    assert.equal(finish(migrated,n,20000+n,1,marks).record,true);
    assert.equal(finish(migrated,n,21500,2,[5100,12300,16000]).record,false);
    const reloaded=readProgress();
    assert.equal(reloaded.best[n-1],20000+n);
    assert.deepEqual(reloaded.splits[n-1],marks);
    assert.equal(reloaded.gears[3],7);
    assert.equal(reloaded.unlocked,5);
  }
  assert.equal(store.get('askstal.stormexpressen.v2'),v2);
  store.delete('askstal.stormexpressen.v6');
  const v3=JSON.stringify({best:[21000,21100,21200,21300],gears:[7,7,7,7],
    splits:[marks,marks,marks,marks],unlocked:4,chapterComplete:true});
  store.set('askstal.stormexpressen.v3',v3);
  for(let n=5;n<=24;n++){
    const current=readProgress();
    assert.equal(current.unlocked,n);
    assert.throws(()=>finish(current,n+1,19900,7,marks));
    finish(current,n,20100+n,7,marks);
    assert.equal(finish(current,n,20200,0,marks).record,false);
  }
  const done=readProgress();
  assert.equal(done.unlocked,24);
  assert.equal(done.best[3],213);
  assert.equal(done.best[23],20124);
  assert.ok(done.gears.every(n=>n===7));
  assert.deepEqual(done.splits[23],marks);
  assert.equal(store.get('askstal.stormexpressen.v3'),v3);
}finally{
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else delete globalThis.localStorage;
}

assert.equal(clock(59),'00:59');
assert.equal(clock(60),'01:00');
import {scoreRun,medal} from '../Game/wwwroot/records.mjs';
assert.deepEqual(scoreRun(1,180,7,1,64000),{speed:4000,health:3000,gears:3000,total:10000,medal:'Diamant'});
assert.deepEqual([5999,6000,8000,9500].map(medal),['Brons','Silver','Guld','Diamant']);
{
  const p=readProgress();
  const fast=finish(p,1,200,1,[50,100,150],{vitality:.4});
  const careful=finish(p,1,220,7,[51,105,155]);
  assert.ok(careful.pointRecord && !careful.record && careful.score.total>fast.score.total);
  finish(p,1,160,7,[40,80,120],{assisted:true});
  assert.equal(p.best[0],200);
  assert.deepEqual(p.splits[0],[50,100,150]);
  assert.equal(p.points[0],careful.score.total);
  assert.equal(p.training[0],160);
  assert.equal(p.practice[0],10000);
}
