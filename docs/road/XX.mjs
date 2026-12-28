import * as animation from '../../vendor/playkit/web/runtime/animation.mjs';
import assert from 'node:assert/strict'
const media={matches:false}
globalThis.matchMedia=()=>media
const {draw}=await import('../../Game/wwwroot/scene.mjs')
const s={mode:'run',events:[],level:4,time:1,exit:1210,camera:200,platforms:[[0,420,1500]],sections:[0,2300,4200,6100,8300],hazards:[],shots:[],gears:[],checkpoints:[],p:{x:515,y:420,vx:0,vy:0,grounded:true,face:1,swing:0,combo:1,hp:5}}
function sample(level,hp,timer,slow){
  let cracks=0,arm,depth=0
  media.matches=slow
  const ctx=new Proxy({save(){depth++},restore(){depth--},moveTo(x,y){if(Math.abs(x)===34&&y===-89)cracks++},translate(x,y){if(x>=40&&x<=58&&y===0)arm=x}},{get:(t,k)=>t[k]??(()=>{})})
  const foe={id:1,kind:'boss',x:690,y:420,hp,maxHp:6,face:-1,tactic:'boss',phase:3,state:'attack',windup:.6,timer,reach:145}
  draw(ctx,{...s,level,foes:[Object.freeze(foe)]},animation)
  assert.equal(depth,0)
  return [cracks/2,arm]
}
for(let level=4;level<=24;level+=4)for(let slow of [false,true])for(let [hp,count] of [[6,0],[4,0],[3,1],[2,2],[1,2]]){
  assert.deepEqual(sample(level,hp,.12,slow),[count,58])
  assert.deepEqual(sample(level,hp,0,slow),[count,40])
  assert.equal(sample(level,hp,.04,slow)[1],slow?49:53.5)
}
