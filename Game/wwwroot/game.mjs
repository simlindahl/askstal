import {createVictory} from './victory.mjs';
import {clock,finish,hasCompleted,readProgress,stages,chapters,chapterIndex,number} from './records.mjs';
import {createMap} from './map.mjs';
import {spatialCue,createMix,createFeedback,rumble,simulationHz,interpolate} from './feedback.mjs';
import {createScore} from './score.mjs';
import {draw,vistaPeak} from './scene.mjs';
import {createInput} from './runtime/input.mjs';
import {createLoop} from './runtime/loop.mjs';
import {createEffects} from './runtime/effects.mjs';

import {createEcho} from './echo.mjs';
const cues={
  passEcho:[['sine',510,1120,.22,.11]],
  vista1:[['noise',2800,86,.68,.18],['sine',126,43,.56,.11]],
  vista2:[['noise',490,1450,.92,.16]],
  vista3:[['noise',3900,620,.46,.12],['triangle',820,241,.27,.045]],
  vista4:[['noise',166,840,.74,.18],['sine',77,41,.63,.1]],
  vista5:[['noise',1400,240,.86,.14],['triangle',225,74,.68,.055]],
  vista6:[['sine',62,148,.84,.13],['noise',780,134,.65,.1]],
  memory0:[['triangle',360,680,.16,.28]],memory1:[['square',620,300,.12,.1]],
  memory2:[['sine',710,1300,.19,.28]],memoryWin:[['sine',510,1700,.45,.28]],
  block:[['noise',4200,140,.18,.38],['triangle',330,76,.14,.2]],
  gear:[['sine',1150,2100,.11,.13]],
  record:[['triangle',540,1840,.39,.2]],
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
import {hud,inArena} from './hud.mjs';

export async function start(sim) {
  const root=document.querySelector('main');
  let canvas=root.querySelector('canvas'),stage,c;
  const image=new Image();
  image.src=new URL('./noir-atlas.webp',import.meta.url);
  const frames=await (await fetch(new URL('./noir-atlas.json',import.meta.url))).json();
  await image.decode();
  if(new URLSearchParams(location.search).get('renderer')!=='canvas'){
    try{
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.onload=resolve;script.onerror=reject;
        script.src=new URL('./pixi.min.js',import.meta.url);
        document.head.appendChild(script);
      });
      const {createStage}=await import('./batch.mjs');
      stage=await createStage(canvas,image,frames);
    }catch(error){
      console.warn('WebGL unavailable. Using Canvas.',error);
      const replacement=canvas.cloneNode(false);
      canvas.replaceWith(replacement);canvas=replacement;
    }
  }
  root.dataset.renderer=stage?'pixi':'canvas';
  if(!stage){
    c=canvas.getContext('2d');
    c.tile=(key,x,y,w,h,color)=>{
      if(key==='halo'){
        c.save();
        c.translate(x+w/2,y+h/2);
        c.scale(w/2,h/2);
        const gradient=c.createRadialGradient(0,0,0,0,0,1);
        gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
        c.fillStyle=gradient;c.fillRect(-1,-1,2,2);
        c.restore();
      }else{
        const f=frames[key];
        c.drawImage(image,...f,x,y,w??f[2],h??f[3]);
        if(key==='sky' && color){
          c.save();
          c.globalCompositeOperation='multiply';
          c.fillStyle=color;
          c.fillRect(x,y,w,h);
          c.restore();
        }
      }
    };
  }
  const go=root.querySelector('#go'), air=root.querySelector('#air');
  const step=(...args)=>sim.invokeMethod('Step',...args);
  const awardText=score=>(score.total>=9500?'◆ ':'★ ')+score.medal.toUpperCase()+'  '+score.total;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let feedback=createFeedback(reduced);
  let frame=step(0,0,false,false,false,false,false), flag=0, events=[], requestPause=false;
  const mix=createMix(cues);
  let ctx, spatialBus, positions={};
  function sharedContext(options){
    ctx=new AudioContext(options);
    if(ctx.createStereoPanner){
      spatialBus=ctx.createGain();
      spatialBus.gain.value=.55;
      spatialBus.connect(ctx.destination);
    }
    return ctx;
  }
  const effects=createEffects(mix.bank,globalThis.AudioContext?sharedContext:null);
  function playCues(keys){
    const plain=[];
    for(const key of new Set(keys)){
      const dx=positions[key==='shotQuiet'?'shot':key];
      if(!spatialBus || dx==null){plain.push(key);continue}
      if(ctx.state!=='running'||sound.getAttribute('aria-pressed')!=='true')continue;
      const {pan,gain}=spatialCue(key,dx);
      const [wave,from,to,duration,volume]=mix.bank[key][0];
      const voice=ctx.createOscillator(),env=ctx.createGain(),stereo=ctx.createStereoPanner();
      const start=ctx.currentTime,end=start+duration;
      voice.type=wave;
      voice.frequency.setValueAtTime(from,start).exponentialRampToValueAtTime(to,end);
      env.gain.setValueAtTime(0,start).linearRampToValueAtTime(volume*gain,start+.005).exponentialRampToValueAtTime(.0001,end);
      stereo.pan.value=pan;
      voice.connect(env).connect(stereo).connect(spatialBus);
      voice.onended=()=>{voice.disconnect();env.disconnect();stereo.disconnect()};
      voice.start(start);voice.stop(end);
    }
    effects.play(plain);
    positions={};
  }
  const sound=root.querySelector('#sound');
  const music=createScore(),victory=createVictory();
  let arena=false;
  function syncMusic(){
    music.sync(arena?'jarnjatten':'askjagaren',root.dataset.mode==='run' &&
      !document.hidden && !requestPause && sound.getAttribute('aria-pressed')==='true');
  }
  function unlockAudio(){
    effects.unlock();
    if(sound.getAttribute('aria-pressed')==='true'){music.unlock();victory.unlock()}
    syncMusic();
  }
  function toggleSound(){
    const muted=sound.getAttribute('aria-pressed')==='true';
    sound.setAttribute('aria-pressed',String(!muted));
    effects.mute(muted);
    if(spatialBus)spatialBus.gain.setTargetAtTime(muted?0:.55,ctx.currentTime,.008);
    if(!muted){effects.unlock();victory.unlock()}else victory.stop();
    syncMusic();
  }
  sound.onclick=toggleSound;
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)toggleSound();
    else unlockAudio();
  });
  root.addEventListener('pointerdown',unlockAudio);
  const progress=readProgress();
  const el=id=>root.querySelector('#'+id);
  const routes=el('routes'),again=el('again'),next=el('next'),result=el('result');
  const track=el('track'),timer=track.querySelector('b'),gears=track.querySelectorAll('em');
  let splitTick=0,landingSpeed=0;
  let level=progress.unlocked,ticks=0,split=null,splits=[],verdict,wonAt=0,previous,current;
  const routesByLevel=[
    [
      ['Stationen','Strömmen är borta! Rädda tåget.'],
      ['Över taken','Dubbelhoppa genom fartportarna!'],
      ['Stormbron','Se upp för rörliga tak!'],
      ['Tunneln','Hoppa över elen!'],
      ['Kraftverket','Sista spurten!']
    ],[
      ['Startsträckan','Rusa över taken!'],
      ['Hissarna','Hoppa när taket stiger!'],
      ['Presshallen','Se upp för pressarna!'],
      ['Luftspåret','Ta fart med ett dubbelhopp!'],
      ['Slutspurten','Full fart mot porten!']
    ],[
      ['Ställverket','Hoppa över elen!'],
      ['Skottlinjen','Slå tillbaka skotten!'],
      ['Elbron','Håll koll på blixtarna!'],
      ['Relästationen','Parera för att ladda rusningen!'],
      ['Blixtfältet','Sista biten genom stormen!']
    ],[
      ['Gjuteriet','Hitta Järnjätten!'],
      ['Belägringen','Se upp för vakterna!'],
      ['Smältugnen','Håll dig på taken!'],
      ['Förtruppen','Slå dig fram till loket!'],
      ['Järnjätten','Slå till när skölden öppnas!']
    ]
  ];
  const districts=[
    ['Kajen','Kranarna','Torrdockan','Piren','Fyren'],
    ['Isflaken','Glaciären','Frostbron','Snöpasset','Polarnatten'],
    ['Schaktet','Smedjan','Lavafloden','Djupet','Eldporten'],
    ['Ballongkajen','Vindarna','Flygtornen','Molnhavet','Solspiran'],
    ['Yttermuren','Vakttornet','Åskbron','Kärnan','Tronsalen']
  ];
  const missions=[
    ['Tänd fyren!','Flyg förbi kranarna!','Slå tillbaka skotten!','Befria hamnen!'],
    ['Följ norrskenet!','Hoppa mellan isflaken!','Parera i snöstormen!','Bryt isen!'],
    ['Följ glöden ner!','Rusa under pressarna!','Ta dig över lavan!','Släck ugnen!'],
    ['Upp bland molnen!','Dubbelhoppa genom portarna!','Skydda luftskeppen!','Ta tillbaka himlen!'],
    ['Öppna stormporten!','Nå det högsta tornet!','Slå dig genom blixtarna!','Rädda världen!']
  ];
  function segment(level,section){
    const chapter=chapterIndex(level),slot=(level-1)%4;
    if(!chapter)return routesByLevel[slot][section-1];
    const name=slot===3 && section===5?stages[level-1]:districts[chapter-1][section-1];
    const hints=[missions[chapter-1][slot],'Ta fart med ett dubbelhopp!',
      slot>=2?'Slå tillbaka skotten!':'Se upp för rörliga tak!',
      slot>=2?'Parera för att ladda rusningen!':'Hitta fartportarna!',
      slot===3?'Slå när skölden öppnas!':'Sista spurten!'];
    return [name,hints[section-1]];
  }
  function caption(title,hint){
    const intro=el('intro'),tip=document.createElement('span');
    intro.textContent=title;
    tip.textContent=hint;
    intro.append(tip);
  }
  let section=1,captionUntil=0;
  const elapsed=()=>Math.round(ticks/simulationHz);
  const stageName=()=> number(level)+'  /  '+stages[level-1].toUpperCase();
  const map=createMap(root,begin,()=>show('title'));
  function openMap(){
    if(root.dataset.mode==='run')return;
    show('map');map.show(progress,level);
  }
  routes.onclick=openMap;
  again.onclick=()=>begin(level);
  next.onclick=()=>level===stages.length?openMap():begin(level+1);
  function paintTime(){
    const shown=clock(elapsed());
    if(timer.textContent!==shown)timer.textContent=shown;
    const boss=inArena(frame) && frame.level>4 && frame.foes.find(f=>f.kind==='boss');
    el('boss-name').textContent=boss?stages[frame.level-1].toUpperCase()+'   /   FAS '+boss.phase:'';
    for(let i=0;i<3;i++)gears[i].classList.toggle('found',!!(frame.collected&(1<<i)));
    track.classList.toggle('assisted',!!frame.assisted);
    if(frame.section>section){
      section=frame.section;
      const [name,hint]=segment(level,section);
      caption(section+' / 5   '+name.toUpperCase(),hint);
      captionUntil=ticks+simulationHz*1.65;
    }
    el('intro').classList.toggle('active',!frame.challenges?.active && ticks<captionUntil && (split==null || ticks-splitTick>=simulationHz*1.65));
    el('split').classList.toggle('active',!frame.challenges?.active && split!=null && ticks-splitTick<simulationHz*1.65 && el('split').textContent!=='');
  }
  let echo,ghost,vistaPlayed=false;
  function begin(n){
    if(n>progress.unlocked||n<1)return;
    section=1;captionUntil=simulationHz*2.15;
    level=n;ticks=0;split=null;splits=[];flag=0;requestPause=false;arena=false;
    vistaPlayed=false;
    frame=sim.invokeMethod('StartLevel',level);
    feedback=createFeedback(reduced);
    feedback.update(frame,0);
    previous=null;current={...frame,...feedback.view()};
    events=['checkpoint'];
    const best=progress.best[level-1];
    echo=createEcho(level,best,frame);ghost=null;
    track.querySelector('span').textContent=best?'★ '+clock(best):number(level);
    el('split').textContent='';
    caption(stageName(),segment(level,1)[1]);
    paintTime();show('run');
  }
  function show(mode) {
    if(mode===root.dataset.mode)return;
    root.dataset.mode=mode;
    if(mode!=='won')victory.stop();
    if(mode!=='map')map.hide();
    if(mode==='lost'||mode==='won')music.reset();
    syncMusic();
    const run=mode==='run';
    (run?go:air).removeAttribute('data-action');
    (run?air:go).dataset.action='jump';
    result.hidden=mode!=='won';again.hidden=mode!=='pause'&&mode!=='lost';
    next.hidden=mode!=='won';routes.hidden=run||mode==='map'||(mode==='won'&&level===stages.length);
    root.classList.toggle('champion',mode==='won'&&level===stages.length);
    if(run||mode==='map')return;
    let [chapter,title,mission,action]=panels[mode];
    if(mode==='title'){
      chapter=chapters[chapterIndex(level)].toUpperCase();
      const pb=progress.best[level-1];
      mission=stageName()+(pb?'   ★ '+clock(pb):'');
    }else{
      chapter=stageName();
      if(mode==='pause')mission='Dubbelhoppa upp. Stanna vid hjärtat och härma knapparna.';
      if(mode==='lost' && frame.checkpoint)action='FORTSÄTT';
      if(mode==='won'){
        next.textContent=level===stages.length?'KARTA':level%4===0?'NYTT KAPITEL ▶':'NÄSTA ▶';
        const {previous:old,saved,score,oldPoints,assisted,best}=verdict;
        const {timeBest,scoreBest}=verdict;
        const double=timeBest&&scoreBest;
        const finale=level===stages.length;
        const milestone=double?'DUBBELREKORD!':timeBest?'TIDSREKORD!':scoreBest?'POÄNGREKORD!':null;
        if(sound.getAttribute('aria-pressed')==='true'&&!document.hidden)
          victory.play(level%4===0?2:milestone?1:0,double);
        title=milestone??(verdict.firstWin?'FÖRSTA SEGERN!':'BANAN KLAR!');
        const gains=[timeBest?clock(old-elapsed())+' snabbare':'',
          scoreBest?'+'+(score.total-oldPoints)+' åskpoäng':''].filter(Boolean);
        mission=gains.join(' · ')||(!old?(verdict.firstWin?'Din första tid på banan!':assisted?'Första träningstiden!':'Första tiden utan hjälp!'):
          old===elapsed()?'Lika med rekordet!':clock(elapsed()-old)+' från rekordet');
        if(finale){
          title='DU RÄDDADE VÄRLDEN!';
          chapter=progress.gears.every(mask=>mask===7)?'★   ALLA 72 KUGGHJUL   ★':'ÅSKSTÅL   ★   24 / 24';
          mission=(milestone??'Alla sex kapitel klara!')+'  '+mission;
        }else if(level%4===0){
          mission=['Tåget är räddat!','Fyren lyser!','Isen spricker!','Gruvan är fri!','Himlen är klar!'][chapterIndex(level)]+'  '+mission;
        }
        result.firstElementChild.classList.toggle('pb',timeBest);
        el('power').classList.toggle('pb',scoreBest);
        if(assisted)chapter='✚ TRÄNING MED HJÄLP · '+chapter;
        if(!saved)mission='Sparat tillfälligt under spelet.';
        const values=result.querySelectorAll('b');
        values[0].textContent=clock(elapsed());
        values[1].textContent=clock(best);
        values[2].textContent=[1,2,4].map(bit=>frame.collected&bit?'✹':'○').join('');
        values[3].textContent=Math.round(100*frame.vitality)+' %';
        result.dataset.rank=score.medal;
        el('award').textContent=awardText(score);
        el('personal').textContent='BÄST '+Math.max(score.total,oldPoints);
        action='SLÅ REKORDET';
      }
    }
    el('chapter').textContent=chapter;
    el('heading').textContent=title;
    el('mission').textContent=mission;
    go.querySelector('span').textContent=action;
  }
  function suspend(){
    victory.stop();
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
    map:{keys:['KeyV'],buttons:[3]},
    restart:{keys:['KeyR'],buttons:[8]},
    pause:{keys:['Escape','KeyP'],buttons:[9]}
  }});
  show('title');

  createLoop({
    hz:simulationHz,
    update(){
      const {held,pressed:edges}=input.sample();
      const mode=root.dataset.mode;
      const tick=feedback.step(edges,requestPause);
      const pressed=tick.actions;
      const jump=pressed.has('jump');
      if(pressed.size)effects.unlock();
      if(mode==='map'){
        if(pressed.has('pause')||pressed.has('dash')||pressed.has('map'))show('title');
        else if(jump)map.confirm();
        else if(pressed.has('left')||pressed.has('right'))map.move(pressed.has('left')?-1:1);
        return;
      }
      if(mode!=='run'&&pressed.has('map')){openMap();return}
      if(mode==='title'||mode==='won'){
        if(jump)begin(level);
        else if(mode==='won'&&(pressed.has('right')||pressed.has('attack')))next.click();
        return;
      }
      if((mode==='lost'||mode==='pause')&&pressed.has('restart')){begin(level);return}
      if(mode==='lost'&&!jump)return;
      if(mode==='lost'&&!frame.checkpoint){begin(level);return}
      const pause=requestPause || pressed.has('pause') || (mode==='pause'&&jump);
      requestPause=false;
      frame=step(tick.dt,Number(held.has('right'))-Number(held.has('left')),jump&&mode!=='pause',
        pressed.has('dash'),pressed.has('attack'),pause,held.has('jump'));
      if(frame.events.includes('land'))landingSpeed=current?.p.vy??0;
      feedback.update(frame,tick.dt);
      previous=current;
      current={...frame,...feedback.view()};
      if(!reduced.matches && frame.events.length)rumble(frame.events);
      if((mode==='run'||mode==='pause')&&frame.mode!=='pause')ticks++;
      if(frame.mode!=='pause'){
        ghost=echo.update(ticks,frame);
        if(ghost?.passed)events.push('passEcho');
      }
      if(frame.events.includes('checkpoint')){
        splitTick=ticks;split=elapsed();
        const index=frame.checkpoint-1;
        splits[index]=split;
        const target=!frame.assisted&&progress.splits[level-1]?.[index];
        el('split').textContent=frame.checkpoint+' / '+frame.checkpoints.length+'   '+clock(split);
        el('split').style.background='';
        if(target){
          const delta=split-target;
          el('split').textContent=delta===0?'LIKA!':(delta<0?'FÖRE  −':'EFTER  +')+clock(Math.abs(delta));
          el('split').style.background=delta>0?'#ffcd37':'#53fff3';
        }
      }
      if(frame.mode==='won'){
        wonAt=performance.now();
        verdict=finish(progress,level,elapsed(),frame.collected,splits,frame);
        echo.save(verdict);
        verdict.timeBest=verdict.previous!=null&&verdict.record;
        verdict.scoreBest=verdict.oldPoints>0&&verdict.pointRecord;
        if(verdict.timeBest||verdict.scoreBest)events.push('record');
      }
      paintTime();
      if(frame.events.includes('checkpoint'))flag=frame.time+1.4;
      const nextArena=inArena(frame);
      const changed=arena!==nextArena;
      arena=nextArena;
      show(frame.mode);
      if(changed && mode===frame.mode)syncMusic();
      for(const [key,dx] of [['warn',frame.warningDx],['shot',frame.shotDx]]){
        if(dx!=null && (positions[key]==null || Math.abs(dx)<Math.abs(positions[key])))positions[key]=dx;
      }
      if(!vistaPlayed && frame.mode==='run' && frame.vistas?.length===4 && frame.p.x>=vistaPeak(frame,3)){
        vistaPlayed=true;
        events.push('vista'+Math.ceil(frame.level/4));
      }
      events.push(...frame.events);
    },
    render(alpha){
      const title=['title','map'].includes(root.dataset.mode);
      if(title)return; // The full-bleed title illustration is a CSS layer.
      const view=current?interpolate(previous,current,alpha):frame;
      const state={...view,ghost,revisit:hasCompleted(progress,level),mode:root.dataset.mode,events,celebration:frame.mode==='won'?(performance.now()-wonAt)/1000:0};
      if(state.mode==='won' && verdict){
        state.personalBest=verdict.timeBest||verdict.scoreBest;
      }
      if(stage)stage.paint(state,target=>hud(target,frame,flag,ghost));
      else{
        c.save();draw(c,state);c.restore();
        hud(c,frame,flag,ghost);
      }
      if(events.length)playCues(mix.select(events,landingSpeed));
      events=[];
    }
  }).start();
}
