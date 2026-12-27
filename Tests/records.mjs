import assert from 'node:assert/strict';
import {clock,finish,readProgress} from '../Game/wwwroot/records.mjs';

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
  assert.equal(finish(p,1,900,1,450).record,true);
  assert.equal(finish(p,1,950,2,500).record,false);
  assert.equal(finish(p,1,900,4,475).record,false);
  assert.equal(readProgress().splits[0],450);
  assert.equal(finish(p,1,875,0,410).previous,900);
  finish(p,2,920,2,470);
  assert.deepEqual(readProgress(),{best:[875,920,null,null],gears:[7,2,0,0],splits:[410,470,null,null],unlocked:3});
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
  assert.deepEqual(p,{best:[null,1567,null,null],splits:[null,650,null,null],gears:[7,3,0,0],unlocked:3});
  finish(p,3,1400,4,700);
  assert.equal(readProgress().unlocked,4);
  assert.equal(readProgress().gears[0],7);
  const marks=[5400,10800,16200];
  assert.ok(finish(p,1,21000,3,marks).record);
  assert.ok(!finish(p,1,21200,4,[5500,10700,16000]).record);
  assert.deepEqual(readProgress().splits[0],marks);
  assert.equal(store.get('askstal.stormexpressen.v1'),archive);
}finally{
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else delete globalThis.localStorage;
}
