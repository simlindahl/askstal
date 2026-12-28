import * as feel from '../vendor/playkit/web/runtime/feel.mjs';
import {varyCue} from '../vendor/playkit/web/runtime/effects.mjs'
import assert from 'node:assert/strict';
import {createFeedback,interpolate,simulationHz} from '../Game/wwwroot/feedback.mjs';

const dt=1/60;
const state={mode:'run',time:2,p:{x:1200,y:400,vx:390,face:1,grounded:true,swing:0},
  camera:890,events:['hit'],foes:[],shots:[],hazards:[]};
const feedback=createFeedback({matches:false},feel);
const tick=(...keys)=>feedback.step(new Set(keys),false);
assert.equal(simulationHz*dt,.8);
feedback.update(state,dt);
assert.equal(tick('jump').actions.has('jump'),true);
assert.equal(tick('attack').dt,dt);
const a={...state,...feedback.view()};
const next={...state,time:2+dt,p:{...state.p,x:1194,vx:-390,face:-1}};
feedback.update(next,dt);
const b={...next,...feedback.view()};
assert.ok(Math.abs(a.camera-b.camera)<10,'No reversal snap');
assert.equal(b.distance,6);
assert.equal(interpolate(a,b,.5).distance,3);
assert.equal(interpolate(a,b,.5).p.x,1197);
assert.equal(interpolate(a,{...b,events:['fall']},.5).p.x,1194);
feedback.update({...state,events:['bossKill']},dt);
assert.ok(tick('pause').actions.has('pause'));
assert.ok(tick().dt<dt);
for(let i=0;i<18;i++)tick();
assert.equal(tick().dt,dt);
const reduced=createFeedback({matches:true},feel);
reduced.update(state,dt);
assert.equal(reduced.view().camera,890);
assert.equal(reduced.step(new Set(),false).dt,dt);
const long={...state,exit:64000,p:{...state.p,x:40000},camera:39690,platforms:[[39000,420,800],[40000,400,600]]};
feedback.update(long,dt);
feedback.update({...long,p:{...long.p,x:40006}},dt);
assert.ok(feedback.view().camera>=39690,'Follow the train beyond the old finish');
const windowShift=interpolate(long,{...long,platforms:[[40000,410,600],[41000,430,700]]},.5);
assert.deepEqual(windowShift.platforms,[[40000,405,600],[41000,430,700]]);

import {inArena,hud} from '../Game/wwwroot/hud.mjs';
const finale={...long,level:4,foes:[{kind:'boss',phase:1}],checkpoints:[13000,36000,62000]};
assert.equal(inArena(finale),false);
const arena={...finale,p:{...finale.p,x:finale.exit-870}};
assert.equal(inArena(arena),true);
assert.equal(inArena({...arena,foes:[]}),false);
const labels=[];
const ctx={save(){},restore(){},translate(){},transform(){},fillRect(){},fillText(t){labels.push(t)}};
hud(ctx,{...finale,foes:[]},0);
assert.deepEqual(labels,[]);
hud(ctx,arena,0);
hud(ctx,{...arena,foes:[]},0);
assert.deepEqual(labels,['JÄRNJÄTTEN   /   FAS 1','TILL LOKET  →']);
for(let n=5;n<=24;n++){
  assert.equal(inArena({...arena,level:n}),n%4===0);
}

import {createMix} from '../Game/wwwroot/feedback.mjs';
const bank=Object.fromEntries(['land','slash','dash','hit','kill','shot','block'].map(k=>[k,[['noise',500,90,.085,.12]]]));
const mix=createMix(bank,varyCue);
assert.deepEqual(mix.select(['warn','slash','land'],220),['warn','slashQuiet','landSoft']);
assert.deepEqual(mix.select(['gear','dash','land'],350),['gear','dashQuiet','landMedium']);
assert.deepEqual(mix.select(['hit','land'],800),['hit','land']);
assert.ok(Math.abs(mix.bank.hitQuiet[0][4]/bank.hit[0][4]-.708)<.001);

import {spatialCue} from '../Game/wwwroot/feedback.mjs';
assert.deepEqual(spatialCue('warn',-800),{pan:-.32,gain:1});
assert.deepEqual(spatialCue('shot',0),{pan:0,gain:1});
assert.equal(spatialCue('shot',510).pan,.32);
assert.ok(Math.abs(spatialCue('shot',510).gain-.7943)<.001);

import {expression} from '../Game/wwwroot/feedback.mjs';
{
  const face={},frame={...state,collected:7,events:['gear']};
  expression(face,frame,dt,false);
  const happy={...frame,time:2.24,events:[]};
  assert.equal(expression(face,happy,dt,false).joy,1);
  for(const key of ['jump','dash','hurt','slash']){
    face.prize=2;
    assert.equal(expression(face,{...happy,events:[key]},dt,false).joy,0);
    assert.equal(expression(face,happy,dt,false).joy,0);
  }
  assert.equal(expression({}, {...frame,collected:3},dt,false).joy,0);
  assert.equal(expression({}, {...happy,foes:[{x:1300,y:400}]},dt,true).focus,0);
  assert.ok(expression({}, {...happy,foes:[{x:1300,y:400}]},dt,false).focus>0);
}

import {blendValue} from '../vendor/playkit/web/runtime/animation.mjs';
import {compression} from '../Game/wwwroot/feedback.mjs';
{
  const foot={};
  const boot=(air,x,t)=>blendValue(foot,air,x,t,air?.09:0);
  assert.equal(boot(false,-15,0),-15);
  assert.ok(Math.abs(boot(true,15,.045))<1e-8);
  assert.equal(boot(true,15,.1),15);
  assert.equal(boot(false,-7,.11),-7);
  assert.equal(boot(true,4,0),4);
  assert.equal(compression(0),0);
  assert.equal(compression(.12),0);
  assert.ok(Math.abs(compression(.088)-1)<1e-6);
}

import {gait} from '../Game/wwwroot/feedback.mjs';
assert.ok(gait(19,1).bounce>gait(50,1).bounce);
assert.equal(gait(19,0).width,1);
assert.equal(gait(0,1).hand,-10);
for(let i=0;i<124;i++){
  const g=gait(i,1),opposite=gait(i+62,1);
  assert.ok(Math.abs(g.bounce-opposite.bounce)<1e-10);
  assert.ok(Math.abs(g.twist+opposite.twist)<1e-10);
  assert.ok(Math.abs(g.width-1)<.015001);
  assert.ok(Math.abs(g.hand-g.arm)<2.54);
}

import {bootPose} from '../Game/wwwroot/feedback.mjs';
{
  const state={},p={face:1,x:80,y:410,grounded:true},roof=[0,410,300];
  const pose=(i,x)=>bootPose(state,p,i/60,roof,i,x,0);
  assert.equal(pose(0,10).x,10);
  p.x++;roof[1]++;
  const step=pose(1,10);
  assert.ok(Math.abs(p.x+step.x-90)<1e-6);
  assert.equal(step.y,1);
  for(let i=2;i<12;i++){p.x+=4;assert.ok(Math.abs(pose(i,10).x-10)<=4)}
  p.face=-1;
  assert.ok(pose(12,10).x<0);
  assert.equal(pose(18,10).x,10);
  p.dash=.1;
  assert.ok(pose(19,-18).x>0);
  assert.equal(pose(24,-18).x,-18);
  assert.equal(pose(0,2).x,2);
}

import {combatCaption,recoilAt} from '../Game/wwwroot/feedback.mjs';
for(const order of [['parry','hit','kill'],['hit','kill','parry']]){
  let label;
  for(const cue of order){
    const word=combatCaption(label,cue,1);
    if(word)label={word,born:1};
  }
  assert.equal(label.word,'KLANG!');
  assert.equal(combatCaption(label,'hit',1.1),null);
  assert.equal(combatCaption(label,'hit',1.2),'ZAP!');
}
assert.deepEqual(mix.select(['slash','slash'],0),['slashLow']);
assert.equal(mix.bank.slashLow[0][1],480);
assert.equal(mix.bank.slashHigh[0][1],520);
assert.equal(recoilAt(0),0);
assert.ok(recoilAt(.025)>.8);
assert.equal(recoilAt(.15),0);

import {enemyPose} from '../Game/wwwroot/feedback.mjs';
{
  const memo=new Map(),foe={id:1,tactic:'guard',face:1,phase:1,shield:true};
  const at=(state,t,extra={},slow=false)=>enemyPose(memo,{...foe,state,...extra},t,slow);
  assert.equal(at('patrol',0).open,false);
  at('chase',.1);
  assert.ok(at('chase',.17).alert>.9);
  assert.equal(at('windup',.18,{phase:2}).alert,0);
  assert.equal(at('attack',.35,{phase:2}).flare,0);
  at('defend',.5,{phase:2});
  const open=at('defend',.62,{shield:false,phase:2});
  assert.ok(open.open&&open.rest>.9&&open.flare>.7);
  assert.equal(at('defend',.63,{phase:2},true).flap,0);
}

import {hidesWarning,shieldOffset} from '../Game/wwwroot/feedback.mjs';
{
  const memo=createFeedback({matches:false},feel);
  memo.update({...state,events:['block','hit'],blockedId:0},dt);
  memo.update({...next,events:[],blockedId:null},dt);
  assert.equal(memo.view().blockedId,0);
  assert.equal(memo.view().hitFace,1);
  assert.deepEqual(shieldOffset('guard'),[34,0]);
  assert.deepEqual(shieldOffset('boss'),[68,-55]);
  assert.deepEqual(shieldOffset('reflector'),[0,0]);
  const warning=[{x:170,state:'windup'}];
  assert.ok(hidesWarning(0,0,warning)); // Caption clamped at the left edge.
  assert.ok(hidesWarning(170,0,warning));
  assert.ok(!hidesWarning(400,0,warning));
  assert.ok(!hidesWarning(170,0,[{x:170,state:'patrol'}]));
}

import {rumble} from '../Game/wwwroot/feedback.mjs';
{
  const calls=[];
  for(const events of [[],['land'],['hit','land'],['hurt','hit'],['hurt','bossKill']])
    rumble(events,(...args)=>calls.push(args));
  assert.deepEqual(calls,[[35,.13],[65,.32],[110,.45],[250,.65]].map(([ms,v])=>[ms,v,v*.7]));
  for(const [event,count] of [['hit',1],['kill',2],['parry',2],['bossKill',18]]){
    for(const matches of [false,true]){
      const f=createFeedback({matches},feel);
      f.update(state,dt);
      f.update({...state,events:[event]},dt);
      for(let i=0;i<=count;i++)
        assert.equal(f.step(new Set(),false).dt,!matches && i<count ? .55/60 : dt);
      f.update({...state,events:[event]},dt);
      f.update({...state,camera:17,events:['fall']},dt);
      assert.equal(f.view().camera,17);
      assert.equal(f.step(new Set(),false).dt,dt);
    }
  }
}
