import {createFeedback,rumble,simulationHz,interpolate} from './feedback.mjs';
import {createScore} from './score.mjs';
import {draw} from './render.mjs';
import {createInput} from './runtime/input.mjs';
import {createLoop} from './runtime/loop.mjs';
import {createEffects} from './runtime/effects.mjs';

const cues={
  land:[['noise',500,90,.085,.12]],
  doubleJump:[['noise',650,2800,.16,.14]],
  kill:[['noise',2600,140,.22,.28]],
  bossKill:[['noise',1600,60,.85,.39],['sine',112,32,.74,.27]],
  jump:[['triangle',200,690,.18,.19]], dash:[['noise',420,4200,.32,.5]],
  slash:[['noise',5400,350,.23,.49]], hit:[['triangle',214,35,.23,.45],['noise',2700,145,.17,.48]],
  hurt:[['sawtooth',170,55,.31,.16]], fall:[['triangle',395,51,.55,.23]],
  parry:[['sine',1780,1200,.33,.15],['noise',4800,2600,.17,.39]],
  warn:[['square',175,360,.32,.075]], shot:[['sawtooth',820,130,.18,.11]],
  checkpoint:[['sine',640,1200,.4,.18]], win:[['sine',325,1500,.68,.26],['noise',600,3900,.5,.26]],
  lose:[['noise',465,62,.7,.33]]
};
const panels={
  title:['STORMEXPRESSEN','ÅSKSTÅL','Stoppa järnjätten. Rädda tåget!','SPELA'],
  pause:['STORMEXPRESSEN','PAUS','Slå mot en projektil för att ladda rusningen.','FORTSÄTT'],
  won:['UPPDRAG KLART','TÅGET RÄDDAT!','Järnjätten är besegrad.','SPELA IGEN'],
  lost:['SYSTEMSTOPP','NYTT FÖRSÖK','Hoppa två gånger för att nå längre.','FÖRSÖK IGEN']
};
function meter(c,x,y,width,n,total,color) {
  c.save();
  c.translate(x,y);
  c.transform(1,0,-.22,1,0,0);
  c.fillStyle='#0c1529';
  c.fillRect(-6,-5,width+9,24);
  for(let i=0;i<total;i++){
    c.fillStyle=i<n?color:'#35425e';
    c.fillRect(i*width/total,0,width/total-3,14);
  }
  c.restore();
}
const inArena=s=>s.p.x>=3110 && s.foes.some(f=>f.kind==='boss');
function hud(c,s,flag) {
  c.save();
  meter(c,33,26,168,s.p.hp,s.p.maxHp,'#ffca35');
  c.fillStyle='#0c1529'; c.fillRect(23,49,177,9);
  c.fillStyle='#53fff4'; c.fillRect(25,51,173*Math.max(0,1-s.p.cool/.8),5);
  const boss=s.foes.find(f=>f.kind==='boss');
  if(inArena(s)){
    c.fillStyle='#0c1529';c.fillRect(348,15,264,32);
    c.textAlign='center';c.font='bold 17px monospace';c.fillStyle='#fff';
    c.fillText('JÄRNJÄTTEN   /   FAS '+boss.phase,480,36);
    meter(c,353,49,257,boss.hp,boss.maxHp,'#ff5949');
  }else{
    c.fillStyle='#0c1529';c.fillRect(312,27,336,12);
    c.fillStyle='#56fff2';c.fillRect(315,30,330*Math.min(1,s.p.x/s.exit),6);
    c.fillStyle='#ffcb33';c.fillRect(315+330*s.checkpointX/s.exit,23,5,20);
    c.fillRect(643,23,5,20);
    if(flag>s.time || !boss){
      c.textAlign='center';c.font='900 18px Arial';
      c.fillStyle='#10182b';c.fillRect(350,58,260,34);
      c.fillStyle='#ffca35';c.fillText(boss?'KONTROLLPUNKT!':'TILL LOKET  →',480,81);
    }
  }
  c.restore();
}

export async function start(sim) {
  const root=document.querySelector('main'), canvas=root.querySelector('canvas');
  let stage,c;
  if(new URLSearchParams(location.search).get('renderer')==='canvas'){
    c=canvas.getContext('2d');
  }else{
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=resolve;script.onerror=reject;
      script.src=new URL('./pixi.min.js',import.meta.url);
      document.head.appendChild(script);
    });
    const {createStage}=await import('./batch.mjs');
    const image=new Image();
    image.src=new URL('./atlas.png',import.meta.url);
    const frames=await (await fetch(new URL('./atlas.json',import.meta.url))).json();
    await image.decode();
    stage=await createStage(canvas,image,frames);
  }
  const go=root.querySelector('#go'), air=root.querySelector('#air');
  const step=(...args)=>sim.invokeMethod('Step',...args);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const feedback=createFeedback(reduced);
  let frame=step(0,0,false,false,false,false,false), flag=0, events=[], requestPause=false;
  const effects=createEffects(cues);
  const sound=root.querySelector('#sound');
  const music=createScore();
  let arena=false;
  function syncMusic(){
    music.sync(arena?'jarnjatten':'askjagaren',root.dataset.mode==='run' &&
      !document.hidden && !requestPause && sound.getAttribute('aria-pressed')==='true');
  }
  function unlockAudio(){
    effects.unlock();
    if(sound.getAttribute('aria-pressed')==='true')music.unlock();
    syncMusic();
  }
  function toggleSound(){
    const muted=sound.getAttribute('aria-pressed')==='true';
    sound.setAttribute('aria-pressed',String(!muted));
    effects.mute(muted);
    if(!muted)effects.unlock();
    syncMusic();
  }
  sound.onclick=toggleSound;
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)toggleSound();
    else unlockAudio();
  });
  root.addEventListener('pointerdown',unlockAudio);
  function show(mode) {
    if(mode===root.dataset.mode)return;
    root.dataset.mode=mode;
    if(mode==='lost'||mode==='won')music.reset();
    syncMusic();
    const run=mode==='run';
    (run?go:air).removeAttribute('data-action');
    (run?air:go).dataset.action='jump';
    if(!run) {
      const [chapter,title,mission,action]=panels[mode];
      root.querySelector('#chapter').textContent=chapter;
      root.querySelector('h1').textContent=title;
      root.querySelector('#mission').textContent=mission;
      go.querySelector('span').textContent=action;
    }
  }
  function suspend(){
    if(root.dataset.mode==='run')requestPause=true;
    syncMusic();
  }
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  const input=createInput({root,onDisconnect:suspend,bindings:{
    left:{keys:['ArrowLeft','KeyA'],buttons:[14],axis:[0,-1]},
    right:{keys:['ArrowRight','KeyD'],buttons:[15],axis:[0,1]},
    jump:{keys:['Space','ArrowUp','KeyW','Enter'],buttons:[0]},
    dash:{keys:['ShiftLeft','ShiftRight','KeyZ'],buttons:[1]},
    attack:{keys:['KeyX'],buttons:[2]},
    pause:{keys:['Escape','KeyP'],buttons:[9]}
  }});
  show('title');
  let previous, current;
  createLoop({
    hz:simulationHz,
    update(){
      const {held,pressed:edges}=input.sample();
      const mode=root.dataset.mode;
      const tick=feedback.step(edges,requestPause);
      const pressed=tick.actions;
      const jump=pressed.has('jump');
      if(pressed.size)effects.unlock();
      if(mode==='title'){
        if(jump){show('run');events.push('checkpoint')}
        return;
      }
      const pause=requestPause || pressed.has('pause') || (mode==='pause'&&jump);
      requestPause=false;
      frame=step(tick.dt,Number(held.has('right'))-Number(held.has('left')),jump&&mode!=='pause',
        pressed.has('dash'),pressed.has('attack'),pause,held.has('jump'));
      feedback.update(frame,tick.dt);
      previous=current;
      current={...frame,...feedback.view()};
      if(!reduced.matches && frame.events.length)rumble(frame.events);
      if(mode==='lost'||mode==='won')flag=0;
      if(frame.events.includes('checkpoint'))flag=frame.time+1.4;
      const nextArena=inArena(frame);
      const changed=arena!==nextArena;
      arena=nextArena;
      show(frame.mode);
      if(changed && mode===frame.mode)syncMusic();
      events.push(...frame.events);
    },
    render(alpha){
      const title=root.dataset.mode==='title';
      const view=current?interpolate(previous,current,alpha):frame;
      const state={...view,mode:root.dataset.mode,time:title?performance.now()/1000:view.time,events};
      if(stage)stage.paint(state,title?null:target=>hud(target,frame,flag));
      else{
        c.save();draw(c,state);c.restore();
        if(!title)hud(c,frame,flag);
      }
      if(events.length)effects.play(events);
      events=[];
    }
  }).start();
}
