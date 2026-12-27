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
