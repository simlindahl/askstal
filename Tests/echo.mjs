import assert from 'node:assert/strict';
import * as replayKit from '../vendor/playkit/web/runtime/replay.mjs';
const createEcho=(level,best,initial)=>makeEcho(level,best,initial,replayKit);
import {createEcho as makeEcho} from '../Game/wwwroot/echo.mjs';
let raw;
globalThis.localStorage={getItem:()=>raw,setItem:(key,value)=>{raw=value}};
const frame=x=>({exit:2000,camera:0,p:{x,y:400,vx:300,grounded:true},mode:'run',events:[],foes:[],gears:[],hazards:[],shots:[]});
function run(previous,assisted=false){
  const echo=createEcho(1,previous,frame(120));
  for(let i=1;i<=192;i++)echo.update(i,{...frame(120+5*i),assisted});
  return echo;
}
const win={saved:true,record:true,best:4};
run(null,true).save(win);
assert.equal(raw,undefined);
run(4).save({...win,record:false});
assert.ok(raw);
const replay=createEcho(1,4,frame(120));
assert.equal(replay.update(40,frame(120)).x,320);
assert.ok(replay.update(41,frame(120)).body);
assert.equal(replay.update(42,{...frame(120),foes:[{x:330}]}).body,0);
assert.ok(replay.update(43,frame(400)).passed);
assert.equal(replay.update(44,frame(410)).passed,false);
assert.equal(replay.update(45,{...frame(420),events:['fall']}),null);
assert.equal(replay.update(60,frame(450)),null);
assert.equal(createEcho(1,3,frame(120)).update(2,frame(125)),null);
assert.equal(createEcho(1,4,frame(120)).update(2,{...frame(125),assisted:true}),null);
raw='bad';
assert.equal(createEcho(1,4,frame(120)).update(2,frame(125)),null);
globalThis.localStorage.setItem=()=>{throw Error('quota')};
run(null).save(win);


// A pass exactly on a sample boundary depends on the segment just traversed.
function replayPath(path){
  raw=JSON.stringify({best:3,exit:2000,path});
  return createEcho(1,3,frame(120));
}
const retreat=replayPath([[0,700,400,3],[40,500,400,3],[144,500,400,1]]);
const turn=replayPath([[0,500,400,1],[40,700,400,1],[144,500,400,3]]);
for(let t=0;t<=40;t++){
  assert.equal(retreat.update(t,frame(501+t)).passed,false);
  assert.equal(turn.update(t,frame(421+8*t)).passed,t===40);
}
assert.equal(turn.update(41,{...frame(749),events:['warn']}).pulse,0);
assert.equal(turn.update(42,frame(757)).pulse,0);
for(const event of ['parry','block','kill']){
  const e=replayPath([[0,700,400,1],[144,700,400,1]]);
  e.update(1,frame(500));
  assert.equal(e.update(40,{...frame(741),events:[event]}).passed,false);
}
const hidden=replayPath([[0,700,400,3],[40,500,400,3],[144,500,400,1]]);
hidden.update(1,frame(580));
assert.equal(hidden.update(2,{...frame(580),challenges:{active:true}}),null);
assert.equal(hidden.update(42,frame(581)).passed,false);

// A points record or training run must never replace the unassisted time trial.
{
  const {finish,readProgress}=await import('../Game/wwwroot/records.mjs');
  const storage=new Map();
  globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
  const progress=readProgress();
  const key='askstal.echo.v1.1';
  function complete(seconds,mask,assisted=false){
    const echo=createEcho(1,progress.best[0],frame(120));
    for(let i=1;i<=seconds*48;i++)echo.update(i,{...frame(120+i*3),assisted});
    const result=finish(progress,1,seconds,mask,[],{assisted,exit:2000});
    echo.save(result);
    return result;
  }
  complete(4,0);
  const original=storage.get(key);
  assert.equal(JSON.parse(original).best,4);
  assert.ok(complete(4,7).pointRecord);
  assert.equal(storage.get(key),original);
  complete(5,7);
  complete(2,7,true);
  assert.equal(storage.get(key),original);
  complete(3,0);
  assert.equal(JSON.parse(storage.get(key)).best,3);
  assert.equal(readProgress().training[0],2);
  assert.equal(readProgress().best[0],3);
}
