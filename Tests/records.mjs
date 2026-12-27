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
  assert.equal(clock(6012),'01:00,12');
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

  const v2=JSON.stringify({best:[21000,1470,1800,2200],gears:[7,6,5,7],splits:[marks,670,800,910],unlocked:4});
  store.set('askstal.stormexpressen.v2',v2);
  store.delete('askstal.stormexpressen.v4');
  const migrated=readProgress();
  assert.deepEqual(firstChapter(migrated),{best:[21000,null,null,null],splits:[marks,null,null,null],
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
  store.delete('askstal.stormexpressen.v4');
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
  assert.equal(done.best[3],21300);
  assert.equal(done.best[23],20124);
  assert.ok(done.gears.every(n=>n===7));
  assert.deepEqual(done.splits[23],marks);
  assert.equal(store.get('askstal.stormexpressen.v3'),v3);
}finally{
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else delete globalThis.localStorage;
}

import {scoreRun,medal} from '../Game/wwwroot/records.mjs';
assert.deepEqual(scoreRun(1,18000,7,1,64000),{speed:4000,health:3000,gears:3000,total:10000,medal:'Diamant'});
assert.deepEqual([5999,6000,8000,9500].map(medal),['Brons','Silver','Guld','Diamant']);
{
  const p=readProgress();
  const fast=finish(p,1,20000,1,[5000,10000,15000],{vitality:.4});
  const careful=finish(p,1,22000,7,[5100,10500,15500]);
  assert.ok(careful.pointRecord && !careful.record && careful.score.total>fast.score.total);
  finish(p,1,16000,7,[4000,8000,12000],{assisted:true});
  assert.equal(p.best[0],20000);
  assert.deepEqual(p.splits[0],[5000,10000,15000]);
  assert.equal(p.points[0],careful.score.total);
  assert.equal(p.training[0],16000);
  assert.equal(p.practice[0],10000);
}
