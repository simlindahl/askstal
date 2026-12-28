import {expression,compression,gait,bootPose,combatCaption,captionX,hidesWarning,shieldOffset,recoilAt,enemyPose} from './feedback.mjs';
import {drawChallenges,drawChallengePrompt} from './challenges.mjs';
import {decorateBoss} from './boss-art.mjs';
// Åskstål • simulation coordinates are in logical pixels, 960 × 540.
// Nothing here advances the simulation. Even wind and rain stop when the player pauses.
const ink='#080316', steel='#412055', blue='#bb95e2', gold='#ffc22f', sun='#fff195',
      ice='#5ffff1', white='#f4ffff', red='#ff175f', darkRed='#921b3d';
const {sin,cos,PI}=Math, tau=2*PI;
const mod=(a,b)=>a-b*Math.floor(a/b);
const noise=n=>mod(Math.sin(27.29*n+89.2)*43759,1);
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const scenes=new WeakMap();
const rain=Array.from({length:86},(_,i)=>({
  x:noise(370+i)*1030, y:noise(861+i)*565, length:13+(i%7)*3
}));

function box(c,color,x,y,w,h){
  c.fillStyle=color;c.fillRect(x,y,w,h);
}
function dot(c,color,x,y,r,border=0){
  c.beginPath();c.arc(x,y,r,0,tau);
  c.fillStyle=color;c.fill();
  if(border){c.strokeStyle=ink;c.lineWidth=border;c.stroke();}
}
function path(c,p){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
}
function poly(c,color,p,border=0){
  path(c,p);c.closePath();c.fillStyle=color;c.fill();
  if(border){c.strokeStyle=ink;c.lineWidth=border;c.stroke();}
}
function line(c,color,w,...p){
  path(c,p);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function glow(c,x,y,r,color){
  c.tile('halo',x-r,y-r,2*r,2*r,color);
}
// The route runs from dawn, through a wind tunnel and a live power line,
// to the storm front at the engine. Keep all scenery behind the play plane.
const weather = [
  null,
  {wash:'#ff57501c',rim:'#ffbb60',speed:150,rain:24},
  {wash:'#055aa32d',rim:'#42eaff',speed:355,rain:55},
  {wash:'#14115548',rim:'#b693ff',speed:196,rain:70},
  {wash:'#34001c48',rim:'#ff296f',speed:225,rain:86}
];
function skyline(c,t,v,sweep,level){
  if(level===1){
    const x=645-sweep*.035;
    for(const [offset,w] of [[-60,72],[45,20],[72,7]])
      poly(c,'#ffb35a24',[x+offset,130,x+offset+w,130,x+offset+w-180,445,x+offset-260,445]);
    glow(c,x,143,208,'#ff7848a1');
    c.tile('halo',x-343,123,686,42,'#ffb748bd');
    c.save();c.globalAlpha*=.52;
    dot(c,'#ffae54',x,143,54);
    for(let i=0;i<5;i++){
      const r=53-i*6;
      box(c,'#6e255e',x-r,146+i*10,r*2,1+i);
    }
    c.restore();
  }else if(level===2){
    // Express line neon, kept above the playable area.
    for(let x=352-mod(v*.56,765);x<1020;x+=765){
      line(c,ink,6,x,205,x,134);
      poly(c,'#100d37eb',[x-54,133,x+60,133,x+51,175,x-62,175],3);
      glow(c,x,154,90,'#1affff97');
      for(let j=-1;j<=1;j++){
        const a=x+j*27;
        line(c,'#058fc1',11,a-7,144,a+7,155,a-7,166);
        line(c,ice,6,a-7,144,a+7,155,a-7,166);
      }
    }
    // Pairs of long vapour trails on the express line.
    for(let j=0;j<7;j++){
      const x=mod(v*(-.6-j*.05)+noise(j+12)*1220,1220)-226,y=112+noise(j)*192;
      line(c,'#62edff66',1.7,x,y,x+154,y-11);
      line(c,'#c7ffff80',1,x+51,y-7,x+207,y-18);
    }
  }else if(level===3){
    for(let x=360-mod(v*.29,690);x<1150;x+=690){
      for(const d of [-1,1]){
        const a=x+d*49;
        poly(c,'#190e41ef',[a-17,260,a-3,124,a+3,124,a+17,260],2);
        for(let i=0;i<4;i++)line(c,'#936cff',3,a-10,149+i*9,a+10,149+i*9);
        dot(c,ice,a,121,5);glow(c,a,121,21,'#00edffad');
      }
      c.tile('halo',x-115,76,230,92,'#9774ff99');
      const y=123+sin(Math.floor(t*8))*9;
      line(c,'#d748ff88',7,x-49,121,x-13,y-12,x-18,y+4,x+17,y,x+49,121);
      line(c,'#afffff',1.5,x-49,121,x-13,y-12,x-18,y+4,x+17,y,x+49,121);
    }
  }else{
    glow(c,740,154,245,'#ff06434a');
    for(let i=0;i<13;i++){
      const x=mod(noise(i)*1000-v*.38,1000),y=mod(354*noise(i+90)-t*79,354)+64;
      line(c,'#ff726dce',1.6,x,y,x+8,y+5);
    }
  }
}
// Fixed world coordinates keep the scenery stable when the simulation streams
// neighbouring wagons in or out. Crossfade at boundaries, even in reverse.
const district=(motif,rim,wash,rain)=>({motif,rim,wash,rain});
const districts=[
  null,
  [
    district('dawn','#ffbb60','#ff57501c',24),
    district('wind','#67f4ff','#1161a544',40),
    district('bridge','#ffa2ed','#6c125448',60),
    district('tunnel','#ff5757','#130523ad',0),
    district('plant','#bc92ff','#18257278',46)
  ],
  [
    district('express','#42eaff','#055aa32d',55),
    district('lift','#46ffd6','#00789042',42),
    district('press','#ffad62','#19052ca6',0),
    district('wind','#a2feff','#3272e32d',23),
    district('sprint','#ff64c7','#620d6957',65)
  ],
  [
    district('coil','#b693ff','#14115548',57),
    district('search','#ff89de','#350a5a59',46),
    district('arcBridge','#9decff','#170b6f52',69),
    district('plant','#8af1ff','#17246569',52),
    district('storm','#e1b5ff','#1a024d63',79)
  ],
  [
    district('forge','#ffa037','#5a0e2151',22),
    district('siege','#ff3775','#35021b63',56),
    district('furnace','#ff9356','#2a0315ad',0),
    district('guard','#ff598b','#1f013a70',0),
    district('arena','#ff296f','#34001c48',86)
  ]
];

// Backlit machinery stays above or behind the silhouette of moving hazards.
function machinery(c,t,v,motif,rim){
  for(let x=184-mod(v*.23,554);x<1070;x+=554){
    if(motif==='lift'){
      const y=197+sin(t*1.25)*69;
      for(const d of [-1,1]){
        const a=x+d*49;
        line(c,'#140933',10,a,0,a,420);
        line(c,'#2d7faa',2,a+3,0,a+3,420);
      }
      poly(c,'#18103e',[x-54,y-36,x+54,y-36,x+54,y+31,x-54,y+31],4);
      for(let j=-1;j<2;j++)
        box(c,'#278a9d',x+j*26-9,y-23,18,29);
      line(c,rim,3,x-37,y+18,x+37,y+18);
      c.tile('halo',x-133,y-35,266,72,'#38ffcf76');
    }else if(motif==='press'){
      c.save();c.translate(x,165);c.rotate(-t*.52);
      dot(c,'#18132a',0,0,50,4);
      for(let i=0;i<12;i++){
        box(c,'#452943',-8,-60,16,15);
        c.rotate(tau/12);
      }
      dot(c,'#804545',0,0,37,3);
      dot(c,'#180b29',0,0,32);
      for(let j=0;j<3;j++){
        line(c,'#824559',10,0,0,0,-33);
        c.rotate(tau/3);
      }
      dot(c,rim,0,0,10,3);c.restore();
      glow(c,x,165,73,'#ff93435d');
    }else{
      const swing=sin(t*.72)*90;
      const beam=motif==='search'?swing-102:swing+125;
      poly(c,rim+'38',[x-6,176,x+6,176,x+beam+66,0,x+beam-66,0]);
      poly(c,'#16092cef',[x-41,409,x-19,180,x+19,180,x+41,409]);
      box(c,'#130929',x-37,168,74,27);
      for(let j=0;j<3;j++)line(c,rim,2,x-22,176+j*6,x+22,176+j*6);
      c.tile('halo',x-104,132,208,92,rim+'90');
    }
  }
}

function foundry(c,v,hot){
  for(let x=160-mod(v*.32,489);x<1050;x+=489){
    const y=hot?100:153;
    poly(c,'#1b092b',[x-85,440,x-62,251,x-41,222,x-30,y,x+30,y,x+41,222,x+62,251,x+85,440],3);
    for(let i=0;i<3;i++)box(c,'#64303e',x-37,y+12+i*25,74,9);
    line(c,'#ff803d',8,x-35,y,x+35,y);
    line(c,'#fff291',2,x-35,y-2,x+35,y-2);
    glow(c,x,y,119,'#ff4404b0');
    if(hot){
      for(let j=-1;j<2;j++){
        const a=x+j*27;
        box(c,'#ff5112',a-8,238,16,101);
        box(c,'#ffbf6a',a-6,243,7,92);
      }
      c.tile('halo',x-115,189,230,190,'#ff6c2672');
    }
  }
}

function drawDistrict(c,theme,t,v,x){
  const {motif,rim}=theme;
  box(c,theme.wash,0,0,960,540);
  if(motif==='express'||motif==='sprint'){
    if(motif==='sprint'){
      // Chequered finish pennants are deliberately distinct from race flags.
      for(let a=50-mod(v*.26,493);a<1040;a+=493){
        box(c,'#1f0a3f',a-3,93,106,38);
        for(let i=0;i<6;i++)box(c,'#f1bcffe0',a+i*16,96+(i%2)*16,16,16);
      }
    }
    skyline(c,t,v,x,2);
  }else if(motif==='coil'||motif==='storm'){
    skyline(c,t,v,x,3);
    if(motif==='storm'){
      const y=107+sin(t*.9)*11;
      line(c,'#943dff69',10,0,y,302,129,349,112,593,147,655,99,960,127);
      line(c,'#bcacff',2,0,y,302,129,349,112,593,147,655,99,960,127);
    }
  }else if(motif==='forge'||motif==='furnace'){
    foundry(c,v,motif==='furnace');
    skyline(c,t,v,x,4);
  }else if(motif==='arena'){
    skyline(c,t,v,x,4);
    for(const d of [-1,1]){
      const a=480+d*316;
      poly(c,'#270726bc',[a-18,0,a+18,0,a+37,149,a,181,a-37,149]);
      for(let i=0;i<3;i++)line(c,'#ff235c98',5,a-21,113+i*12,a,123+i*12,a+21,113+i*12);
    }
  }else if(motif==='lift'||motif==='search'||motif==='siege'){
    machinery(c,t,v,motif,rim);
    if(motif==='siege')skyline(c,t,v,x,4);
  }else if(motif==='dawn'){
    skyline(c,t,v,3100*sin(x/3100),1);
  }else if(motif==='wind'){
    // Roof-mounted aerials and wind turbines.
    for(let a=175-mod(v*.22,525);a<1060;a+=525){
      poly(c,'#100935c9',[a-86,410,a-75,280,a+74,280,a+89,410]);
      line(c,'#4996d9',3,a-74,281,a+73,281);
      line(c,'#190e3f',7,a,279,a,185);
      line(c,'#6cc7f0',2,a+3,271,a+3,186);
      c.save();c.translate(a,185);c.rotate(t*1.35);
      for(let j=0;j<3;j++){
        poly(c,'#312456',[0,0,-12,-29,-3,-77,4,-33],2);
        line(c,'#9bcaef',2,-12,-29,-3,-76);
        c.rotate(tau/3);
      }
      dot(c,'#78fcff',0,0,6,3);c.restore();
      glow(c,a,185,125,'#00e4ff8a');
      c.tile('halo',a-141,176,282,18,'#8effffea');
    }
  }else if(motif==='bridge'||motif==='arcBridge'){
    // The suspension bridge cables sag towards the middle of each span.
    for(let a=-mod(v*.3,640);a<1020;a+=640){
      const cable=[a,100];
      for(let j=1;j<=8;j++){
        const y=100+8*j*(8-j);
        cable.push(a+j*80,y);
        if(j<8)line(c,'#321034bc',3,a+j*80,y,a+j*80,355);
      }
      line(c,'#140523',8,...cable);
      line(c,'#ff73b7',2,...cable);
      poly(c,'#280f3c',[a-26,430,a-8,90,a+8,90,a+26,430],4);
      line(c,'#cb3c9c',3,a+7,113,a+19,360);
      dot(c,'#ff9585',a,90,5);glow(c,a,90,116,'#ff126dcc');
      c.tile('halo',a-145,76,290,28,'#ffbdcadd');
    }
    if(motif==='arcBridge')skyline(c,t,v,x,3);
  }else if(motif==='tunnel'||motif==='press'||motif==='guard'){
    // The guard detail switches from amber work lights to a red alert.
    const alert=motif==='guard';
    box(c,'#0e061e',0,0,960,112);
    box(c,'#100626',0,327,960,155);
    for(let a=-mod(v*.45,400);a<1020;a+=400){
      poly(c,'#120820',[a-78,111,a+78,111,a+26,167,a+26,295,a+64,329,a-64,329,a-26,295,a-26,167]);
      line(c,'#563254',6,a-59,112,a-14,168,a-14,293,a-50,328);
      line(c,'#662337',12,a+86,110,a+315,110);
      line(c,alert?'#ff3a8a':'#ff814d',4,a+96,110,a+305,110);
      poly(c,alert?'#ff0f4e3a':'#ff863125',[a+98,110,a+302,110,a+380,425,a+15,425]);
      c.tile('halo',a+14,12,372,265,alert?'#ff085aaa':'#ff532f85');
      c.tile('halo',a-30,83,460,55,alert?'#ff0f4ef0':'#ffb358e0');
      line(c,'#fff5b4',2,a+100,110,a+300,110);
      for(let j=0;j<3;j++)line(c,'#dc4357',5,a-11,183+j*20,a+11,173+j*20);
    }
    line(c,'#e34950',3,0,331,960,331);
    if(motif==='press')machinery(c,t,v,motif,rim);
    if(alert)skyline(c,t,v,x,4);
  }else{
    // Alternators frame the arcing cables above the plant.
    for(let a=360-mod(v*.29,690);a<1150;a+=690){
      glow(c,a,154,179,'#528affb0');
      dot(c,'#22215cec',a,158,63,5);
      dot(c,'#575acf',a,158,51,3);
      dot(c,'#191445',a,158,44);
      c.save();c.translate(a,158);c.rotate(-t*.45);
      for(let j=0;j<10;j++){
        line(c,'#71d9ff',5,0,-55,0,-68);
        c.rotate(tau/10);
      }
      c.restore();
      c.tile('halo',a-160,108,320,92,'#714dffbf');
      glow(c,a,154,53,'#49faff9f');
      poly(c,'#b6f2ff',[a+11,131,a-21,163,a-3,163,a-10,187,a+22,154,a+4,154],2);
    }
    skyline(c,t,v,x,3);
  }
}
function districtBlend(c,t,v,x,starts,themes){
  let n=0;
  while(n+1<starts.length && x>=starts[n+1])n++;
  const edge=n+1<starts.length && starts[n+1]-x<700?n+1:n;
  if(!edge || x-starts[edge]>=700){
    drawDistrict(c,themes[n],t,v,x);
    return themes[n];
  }
  const u=(x-starts[edge]+700)/1400;
  c.save();
  const alpha=c.globalAlpha;
  c.globalAlpha=alpha*(1-u);drawDistrict(c,themes[edge-1],t,v,x);
  c.globalAlpha=alpha*u;drawDistrict(c,themes[edge],t,v,x);
  c.restore();
  return themes[n];
}
// Each line has its own skyline, rolling stock and weather. Four colours per
// line correspond to the approach, fast route, defence and final confrontation.
const lines=[
  null,null,
  {sky:'#69dcf5',wash:'#05364e85',rim:['#46ffeb','#ffb96c','#68dfff','#ff8a9b'],body:'#02323d',rain:44},
  {sky:'#a6eafa',wash:'#00629187',rim:['#cdffff','#60ffee','#c1abff','#90dbff'],body:'#173567',rain:0},
  {sky:'#f28f64',wash:'#460b16ad',rim:['#ff965e','#ffcc57','#ff6153','#ffbd5a'],body:'#39131c',rain:0},
  {sky:'#e2bcff',wash:'#657cee87',rim:['#ffdd99','#66fff5','#ff9df9','#b9acff'],body:'#33265d',rain:0},
  {sky:'#ac79e7',wash:'#170624a8',rim:['#d375ff','#ff697c','#91caff','#ff347a'],body:'#21092d',rain:64}
];
// Only generate landmarks intersecting the camera. Integer world indices keep
// the same silhouette and detail when revisiting a section or reversing.
function spans(c,offset,width,paint){
  const first=Math.floor((offset-width/2)/width);
  for(let i=first;i*width-offset<960+width/2;i++){
    c.save();c.translate(i*width-offset,0);paint(i);c.restore();
  }
}
function harbour(c,t,v,stage,rim){
  box(c,'#062943',0,278,960,270);
  for(let k=0;k<34;k++){
    const x=mod(noise(k)*1130-v*.34,1130)-115,y=282+noise(k+36)*151;
    line(c,k%3?'#3ae7ee68':'#ffb26694',k%3+1,x,y,x+12+75*noise(k+42),y);
  }
  spans(c,v*.18,526,i=>{
    if(mod(i+stage,3)===0){
      poly(c,'#13334d',[-34,283,-14,105,14,105,34,283],3);
      for(let j=0;j<3;j++)poly(c,'#b65567',[-14-4*j,118+49*j,16+4*j,118+49*j,19+4*j,142+49*j,-17-4*j,142+49*j]);
      box(c,ink,-26,100,52,10);
      poly(c,ink,[-24,83,0,63,24,83]);
      const d=cos(t*.65+i)*284;
      poly(c,'#fff6b644',[0,86,d,66,d,144,0,98]);
      dot(c,sun,0,92,9);glow(c,0,92,70,'#ffc156bc');
    }else{
      // Dockside gantry with a suspended shipping container.
      const y=188+15*sin(t*.71+i);
      line(c,'#082336',14,-91,273,-42,66,34,275);
      line(c,'#bf6245',5,-84,271,-42,76,23,274);
      line(c,ink,5,-100,130,-42,64,157,130);
      line(c,ink,16,-135,133,178,133);
      line(c,'#ffa857',4,-135,127,178,127);
      box(c,'#275665',-32,134,41,26);box(c,rim,-23,136,26,10);
      for(const x of [70,134])line(c,ink,2,x,135,x,y);
      box(c,ink,56,y,92,38);box(c,'#a95032',59,y+3,86,30);
      for(let x=65;x<145;x+=12)line(c,'#653139',3,x,y+6,x,y+30);
      dot(c,red,-42,64,4);glow(c,-42,64,21,'#ff3159ab');
    }
    poly(c,'#06182c',[-183,253,202,253,165,286,-155,286]);
    line(c,rim,2,-174,257,186,257);
  });
}
function glacier(c,t,v,stage,rim){
  // Long faceted northern lights behind the mountain ridges.
  for(let k=0;k<2;k++){
    const band=[];
    for(let i=0;i<14;i++){
      const x=i*80,y=98+31*sin(i*.64+t*.28+k)+k*40;
      band.push(x,y);
    }
    const p=band.slice();
    for(let i=26;i>=0;i-=2)p.push(band[i],band[i+1]-80-19*sin(i));
    poly(c,k?'#7bfff029':'#3ef5bf38',p);line(c,'#5fffd7a6',2,...band);
  }
  spans(c,v*.12,332,i=>{
    const y=74+105*noise(i+stage*11);
    poly(c,'#18436b',[-222,360,-95,y+87,-70,y+92,0,y,91,y+98,250,360]);
    poly(c,'#297b9d',[0,y,29,y+97,-49,y+134,8,y+143,-81,348,-226,360]);
    poly(c,'#acf3ff',[-70,y+92,0,y,74,y+78,23,y+51,38,y+82,-8,y+41,-49,y+120,-37,y+59]);
  });
  spans(c,v*.29,237,i=>{
    const y=194+noise(i)*113;
    poly(c,'#0c244e',[-158,410,-82,y+32,7,y,21,y+46,88,y+12,149,416],3);
    poly(c,'#2c508e',[-82,y+32,7,y,-41,y+131,-37,y+92,-104,y+172]);
    line(c,rim,2,-82,y+32,7,y,21,y+46,88,y+12);
  });
}
function magma(c,t,v,stage,rim){
  box(c,'#1e0719',0,0,960,62);
  spans(c,v*.16,290,i=>{
    const y=115+noise(i+stage)*83;
    if(mod(i,3)!==1){
      box(c,'#ff471d',-58,y-56,43,437);
      box(c,'#ff953c',-49,y-54,9,443);
      for(let j=0;j<5;j++){
        const py=y+mod(t*179+j*70,350);
        line(c,'#ffdf6e',3,-26,py,-26,py+27);
      }
      c.tile('halo',-160,y-76,248,435,'#ff421288');
    }
    poly(c,'#1e0719',[-151,43,151,43,123,y-20,61,y+55,29,y-19,-34,y+19,-81,y-43,-109,y+8]);
    line(c,'#bd392d',3,123,y-20,61,y+55,29,y-19,-34,y+19,-81,y-43);
  });
  box(c,'#9b251b',0,357,960,150);
  spans(c,v*.34,258,i=>{
    const y=218+70*noise(i+stage*3);
    poly(c,'#260718',[-142,385,-94,y,1,y-31,49,y+9,93,y-23,152,385]);
    line(c,rim,3,-97,y,1,y-31,49,y+9,93,y-23,107,y+17);
    line(c,'#d64628',3,1,y-30,-26,y+1,2,y+25,-12,y+65);
    line(c,'#ff9348',3,-110,387,114,387);
  });
}
function skyCity(c,t,v,stage,rim){
  const sunX=540+164*sin(v*.000093+stage);
  glow(c,sunX,131,186,'#ffe8ad91');dot(c,'#ffeabb',sunX,131,48);
  spans(c,v*.1,322,i=>{
    const y=189+noise(i+stage)*105;
    for(let j=0;j<4;j++)dot(c,'#8972c4',j*86-125,y+noise(j)*28,60+20*noise(i+j));
    box(c,'#8972c4',-164,y+12,330,166);
  });
  spans(c,v*.27,436,i=>{
    const y=178+36*sin(t*.48+i)+noise(i+stage)*49;
    c.translate(0,y);
    for(let j=-1;j<2;j++){
      const h=j===0?102:37+noise(i+j)*37,x=j*41;
      poly(c,'#322858',[x-20,4,x-10,-h+16,x,-h-15,x+11,-h+16,x+18,5],2);
      line(c,'#e1ac79',3,x-11,-h+18,x,-h-15,x+10,-h+18);
      line(c,'#76eadd',3,x+3,-h+14,x+3,-4);
    }
    poly(c,'#261443',[-124,-11,124,-11,97,12,56,22,17,76,-21,49,-73,25,-105,19],3);
    line(c,rim,4,-117,-8,118,-8);
    line(c,'#7965aa',4,-53,7,-24,24,13,51,60,8);
    for(let j of [-71,71]){
      poly(c,'#7effff54',[j-11,19,j+11,19,j+3,76,j-8,43]);
      glow(c,j,20,34,'#50fbffb0');line(c,ice,3,j-14,18,j+12,18);
    }
  });
  // A second bank of violet clouds catches the light below the floating city.
  spans(c,v*.34,311,i=>{
    const y=344+35*noise(i);
    box(c,'#382366',-160,y,320,192);
    for(let j=0;j<4;j++){
      const a=j*76-114,cy=y-22*noise(i*4+j),r=48+24*noise(i+j);
      dot(c,'#5d449b',a,cy-5,r);
      dot(c,'#382366',a,cy,r);
    }
  });
}
function citadel(c,t,v,stage,rim){
  const x=522+132*cos(v*.00018);
  glow(c,x,128,172,rim+'d1');
  dot(c,rim,x,128,65);dot(c,'#170520',x-3,124,62);
  c.tile('halo',x-167,177,334,28,'#ff666dcc');
  spans(c,v*.19,392,i=>{
    const y=80+noise(i+stage)*69;
    for(const d of [-1,1]){
      const x=d*56;
      poly(c,'#110722',[x-43,398,x-18,y+28,x,y-20,x+19,y+28,x+39,398],4);
      line(c,'#7b316d',3,x-19,y+30,x,y-20,x+19,y+30,x+34,353);
      line(c,rim,4,x,y+12,x,y+77);
    }
    poly(c,'#230d38',[-68,179,-34,164,0,107,34,164,68,179,73,400,-72,400]);
    poly(c,'#881149',[-24,177,24,177,24,257,0,236,-24,257]);
    poly(c,rim,[4,180,-14,210,-2,207,-6,226,14,197,4,201]);
    glow(c,0,196,63,'#ff024459');
  });
}
const vistas=[null,null,harbour,glacier,magma,skyCity,citadel];
function landscape(c,t,v,sweep,stage,starts,world){
  const theme=lines[world],rim=theme.rim[stage-1];
  c.tile('sky',-129*(1-cos(sweep/3800)),-89,1220,686,theme.sky);
  box(c,theme.wash,0,0,960,540);
  vistas[world](c,t,v,stage,rim);
  // Crossfade the district's industrial silhouettes over the distant landscape.
  const motifs=[['express','lift','express','lift','sprint'],['lift','wind','coil','bridge','sprint'],
    ['search','coil','arcBridge','search','storm'],['forge','siege','guard','furnace','arena']];
  const themes=motifs[stage-1].map(motif=>({rim,motif,wash:'#00000000',rain:theme.rain}));
  if(starts?.length===5){
    c.save();c.globalAlpha=.48;
    districtBlend(c,t,v,sweep+310,starts,themes);
    c.restore();
  }

  box(c,ink,0,486,960,54);
  for(let i=-mod(v*1.1,216);i<960;i+=216)c.tile('rail',i,496,217,44,rim);
  if(world===3 || world===4){
    for(let i=0;i<41;i++){
      const flake=rain[i],snow=world===3;
      const x=mod(flake.x-v*.29,1024)-32,y=mod(flake.y+t*(snow?96:-141),548);
      line(c,snow?'#e7ffffb8':'#ff8b38bc',snow?2:1.6,x,y,x+(snow?2:-4),y+(snow?1:7));
    }
  }
  return {rim,rain:theme.rain};
}

function storm(c,t,v,scene,sweep,level,starts){
  const long=starts?.length===5;
  // The skyline pans with the player. The viaduct pillars pass at train speed.
  const pan=long?129*(1-cos(sweep/3800)):Math.min(sweep*.08,259);
  // Grade the skyline during its existing atlas draw, before the emitters.
  c.tile('sky',-pan,-89,1220,686,'#b3a5d6');
  let palette=weather[level];
  if(long)palette=districtBlend(c,t,v,sweep+310,starts,districts[level]);
  else{
    box(c,palette.wash,0,0,960,540);
    skyline(c,t,v,sweep,level);
  }
  const a=mod(t,5.4),seed=Math.floor(t/5.4);
  if(level!==1 && palette.rain && a<2.1){
    const x=365+noise(seed)*450;
    c.save();c.globalAlpha=(1-a/2.1)**2;
    glow(c,x,122,205,'#e48cff99');
    if(scene.seed!==seed){
      scene.seed=seed;
      scene.bolts=Array.from({length:3},(_,branch)=>{
        const points=[x,113];
        for(let j=1;j<=32;j++){
          const n=noise(seed*100+branch*32+j);
          points.push(x+[9,-10,4][branch]*j+Math.round(n*21)-10,
            113+[-4,5,4][branch]*j+Math.round(noise(j+seed)*15)-7);
        }
        return points;
      });
    }
    for(const [branch,bolt] of scene.bolts.entries()){
      for(const [w,color] of [[17,'#a834ff37'],[7,'#ec71ff91'],[2,white]])
      {
        const width=branch===2?w*.55:w;
        line(c,color,width,...bolt);
      }
    }
    c.restore();
  }
  if(level!==1 && palette.rain && a<1.6 && !reduced?.matches)glow(c,365+noise(seed)*450,170,345,'#b177ff'+Math.round(75*(1-a/1.6)**2).toString(16).padStart(2,'0'));
  // Fast foreground streaks and a rain-slick track.
  for(let i=0;i<17;i++){
    const x=mod(noise(404+i)*1150-v*(.7+noise(i)*.45),1150)-160;
    const y=276+noise(i+2)*185;
    line(c,i%3?'#ead7ff69':'#5ffcff90',i%2?.8:1.6,x,y,x+30+noise(i)*100,y-1);
  }
  for(let x=352-mod(v*.56,765);x<1020;x+=765){
    poly(c,'#100728bd',[x-20,500,x-4,188,x+4,188,x+24,500]);
    for(let i=0;i<5;i++){
      const y=248+48*i;
      line(c,'#a644c296',2,x-6-i*2,y,x+7+i*2,y+22,x-9-i*2,y+46);
    }
    line(c,ink,4,x-26,206,x+28,206);
    line(c,ink,2,x-760,206,x-380,257,x,206);
    glow(c,x,187,17,palette.rim+'a0');dot(c,palette.rim,x,187,3);
  }
  box(c,ink,0,486,960,54);
  for(let i=-mod(v*1.1,216);i<960;i+=216)c.tile('rail',i,496,217,44,'#c598ca');
  line(c,'#c983ff',2,0,511,960,511);
  line(c,ink,4,0,525,960,525);
  return palette;
}
function hazardStripe(c,x,y,w,h){
  box(c,gold,x,y,w,h);
  for(let a=0;a<w-12;a+=21)poly(c,ink,[x+a,y+h,x+a+7,y,x+a+16,y,x+a+9,y+h]);
}
function support(c,x,y,side,width,t){
  c.save();c.translate(x,y);c.scale(side,1);
  glow(c,width/2,0,34,'#28ffc575');
  poly(c,steel,[-3,0,width,0,width,10,0,30],3);
  line(c,blue,3,2,23,width-3,8);
  box(c,ink,0,0,width,10);
  box(c,ice,0,0,width,4);
  for(let i=3;i<width-3;i+=7)line(c,gold,2,i,8,i+3,5);
  const a=reduced?.matches?0:2*sin(t*5);
  line(c,ink,6,5,-12+a,width/2,-6+a,width-5,-12+a);
  line(c,ice,3,5,-12+a,width/2,-6+a,width-5,-12+a);
  c.restore();
}
const carTextures={760:0,645:1,750:2,540:3,1030:4};
// Four 60px offsets per route, one row per chapter. Tuned against both paths.
// The foreground simulation stays untouched. Picture and sound share one cue.
const chapterTones=[null,'#fe70db','#62fff3','#b7edff','#ff9042','#ffdc91','#dd8aff'];
const offsets=[
  10,0,-10,0,-10,8,1,-9,0,-3,-8,-10,10,8,-9,-8,
  6,10,0,0,-10,-9,-6,-8,-6,0,6,-10,-8,0,0,0,
  -10,-9,0,-7,-8,3,-9,0,-8,-7,-10,-6,-9,-10,-9,-10,
  -8,-10,-10,0,0,-10,0,0,-8,-10,-10,-8,-9,-10,0,0,
  -10,6,2,-10,-8,0,-9,-9,-6,6,-6,-9,-10,6,-9,0,
  -10,0,-10,-10,-8,0,6,1,-9,6,-4,-10,-9,-10,-8,-10,
];
export function vistaPeak(s,beat){
  return s.vistas[beat]-240+60*(offsets[(s.level-1)*4+beat]??0);
}

function spectacle(c,chapter,stage,t,k,tone){
  const night='#120a29', strength=stage/4;
  const scale=.54+.46*strength;
  c.scale(scale,scale);
  c.globalAlpha*=.55+.45*strength;
  const open=.16+strength*k;
  glow(c,0,0,135,tone+'52');
  if(chapter===1){
    for(const d of [-1,1]){
      const end=70*open;
      for(let j=0;j<5;j++){
        const x=d*(28+j*34),y=end*(1-j/5);
        line(c,night,5,x,y,x+d*16,y-22,x+d*34,y-end/5);
      }
      line(c,night,15,d*198,0,d*28,end);
      line(c,tone,3,d*198,-7,d*28,end-7);
    }
    const bolt=[18,-104,-19,-54,5,-58,-17,-3,7,-10,-4,52];
    line(c,'#ce64ff68',13,...bolt);line(c,white,3,...bolt);
  }else if(chapter===2){
    poly(c,night,[-120,-91,100,-91,128,-73,-134,-73],4);
    for(let i=-6;i<=6;i++){
      const x=i*15,y=-34+103*open+sin(i*7+t*3)*9;
      const drift=sin(i+t)*7;
      poly(c,i%2?'#158faac9':'#61efeec0',[x-9,-74,x+8,-74,x+17+drift,y,x-9+drift,y]);
      const a=mod(t*125+i*47,y+64)-72;
      line(c,'#dbffffb5',2,x,a,x+2,a+13);
      dot(c,'#adffffc0',x+drift,y,8+4*sin(i+t));
    }
  }else if(chapter===3){
    for(let i=-3;i<=3;i++){
      const x=i*43,y=52-(97+44*cos(i*4))*open;
      poly(c,'#487abd',[x-36,91,x+13,y,x+30,91],4);
      poly(c,'#d7ffff',[x-35,90,x+13,y,x-2,63]);
      line(c,ice,2,x+10,y+23,x-3,y+49,x+7,y+44);
    }
  }else if(chapter===4){
    for(let i=-3;i<=3;i++){
      const x=i*40,y=66-(144-Math.abs(i)*23+12*sin(t*4+i))*open;
      poly(c,'#fe4a23',[x-20,98,x-8,y+28,x+5,y,x+10,y+48,x+22,98],3);
      poly(c,'#ffcb49',[x-9,94,x+4,y+29,x+3,94]);
      line(c,'#fff694',3,x+4,y+14,x+12,y+4,x+21,y+21);
    }
  }else if(chapter===5){
    for(let i=0;i<stage+1;i++){
      const x=115*k-i*55,y=-70+i*36;
      line(c,'#ffcf9985',3,x-128,y+7,x-46,y+7);
      poly(c,night,[x-76,y-23,x-41,y-8,x+36,y,x-22,y+17,x-41,y+8,x-65,y+13],3);
      line(c,tone,3,x-37,y+9,x-23,y+12,x+20,y);
      dot(c,ice,x-8,y-1,3);
    }
  }else{
    dot(c,night,0,0,92,4);
    for(let i=0;i<12;i++){
      const a=i*tau/12+t*.15;
      line(c,tone,4,73*cos(a),73*sin(a),85*cos(a),85*sin(a));
    }
    const h=46*open;
    poly(c,red,[-86,0,-36,-h,36,-h,86,0,36,h,-36,h],4);
    dot(c,night,0,0,Math.min(31,h));
    dot(c,white,9,-h*.32,4);
  }
  for(let i=0;i<stage*4;i++){
    const a=mod(t*.82+noise(i),1),x=(noise(i+55)-.5)*300;
    const y=chapter===2?78-36*sin(a*PI):88-a*166;
    line(c,tone+'be',2,x,y,x+3,y-6);
  }
}

// A distant relay comes to life in four beats. Distance drives the reveal
// so reversing, pausing and checkpoint retries do not retrigger a flash.
function relay(c,s,chapter,stage,t,slow){
  const tone=chapterTones[chapter];
  for(let beat=0;beat<(s.vistas?.length??0);beat++){
    const dx=vistaPeak(s,beat)-s.p.x;
    if(Math.abs(dx)>1800)continue;
    const wake=slow?1:Math.max(0,Math.min(1,1-dx/280));
    c.save();
    c.globalAlpha*=Math.min(1,(1800-Math.abs(dx))/500)*(beat===2?.52:.83);
    const center=708+dx*.44;
    // Leave the foreground collectible legible as the scenery passes behind it.
    for(const g of s.gears??[]){
      if(!g.taken){
        const distance=Math.hypot(g.x-s.camera-center,g.y-180);
        c.globalAlpha*=Math.min(1,.32+Math.max(0,distance-82)/160);
      }
    }
    c.translate(center,180);
    const night='#150e32',light=slow?0:t;
    if(beat===3){
      spectacle(c,chapter,stage,light,wake,tone);
    }else if(beat===2){
      // A quiet crossing under a crescent and a flock of gliders.
      glow(c,0,0,142,tone+'50');
      dot(c,tone,0,0,49);
      dot(c,night,-12,-8,44);
      for(let j=0;j<stage+2;j++){
        const x=-75-j*33,y=38-j*14+sin(light+j)*6;
        // On a return visit the lead glider wears a familiar scarf.
        // Fade back to the original silhouette near warnings and pickups.
        const leader=j===0 && s.revisit;
        if(leader){
          const worldX=s.camera+center+x;
          let weight=1;
          for(const f of s.foes)weight=Math.min(weight,(Math.abs(f.x-worldX)-130)/80);
          for(const g of s.gears??[])if(!g.taken)weight=Math.min(weight,(Math.abs(g.x-worldX)-105)/80);
          if(weight>0){
            c.save();
            c.globalAlpha*=weight;
            c.translate(x,y);
            poly(c,red,[-3,0,-18,6,-36,2,-30,8,-39,10,-16,12,4,4],2);
            poly(c,tone,[-17,-14,5,-4,11,-8,20,-4,0,5,-7,-1],2);
            poly(c,ice,[-17,-14,-2,-6,0,2]);
            dot(c,night,11,-4,1.5);
            c.restore();
            if(weight===1)continue;
          }
          c.save();
          c.globalAlpha*=1-Math.max(0,weight);
        }
        line(c,night,5,x-14,y-6,x,y,x+12,y-8);
        line(c,tone,2,x-14,y-8,x,y-2,x+12,y-10);
        if(leader)c.restore();
      }
    }else{
      const power=beat===0?.34:.7;
      for(const d of [-1,1]){
        const x=d*108;
        poly(c,night,[x-28,280,x-11,-38,x,-74,x+11,-38,x+28,280],3);
        line(c,tone,3,x,-51,x,121);
      }
      line(c,night,25,-110,0,110,0);
      dot(c,night,0,0,78,5);
      const n=chapter+4;
      for(let j=0;j<n;j++){
        const a=tau*j/n+light*.19+stage*.4,x=cos(a),y=sin(a);
        line(c,j/n<power?tone:'#553b73',10,x*49,y*49,x*68-y*9,y*68+x*9);
      }
      glow(c,0,0,130*power,tone+'86');
      dot(c,tone,0,0,16+power*20*wake,4);
      if(stage===4){
        poly(c,night,[-26,0,0,-15,26,0,0,15]);
        dot(c,red,0,0,8);
      }else if(stage===2){
        for(const x of [-10,4])line(c,night,6,x-4,-10,x+6,0,x-4,10);
      }else if(stage===1){
        dot(c,night,0,0,12);
        dot(c,ice,0,0,6);
      }else poly(c,night,[4,-16,-11,3,0,3,-4,17,12,-4,2,-4]);
      if(beat===1){
        for(let j=0;j<12;j++){
          const x=(j%2?1:-1)*(123+(j*13)%56),y=mod(light*86+j*57,260);
          line(c,tone+'80',2+j%3,x,y,x-5,y+32);
        }
      }
    }
    c.restore();
  }
}

function car(c,x,y,w,t,i,camera,gap,rim,chapter,sway){
  const left=camera-x-16, right=camera-x+960+16;
  c.save();c.translate(x,y);
  const axle=480-y, base=axle+8;
  for(const a of [64,115,w-115,w-64]){
    if(a+32<left || a-32>right)continue;
    c.save();c.translate(a,axle);c.rotate(t*14);
    c.tile('wheel',-34,-34);c.restore();
  }

  if(gap>0){
    line(c,ink,10,w-5,base-13,w+gap*.28,base-12,w+gap*.54,base-7+sway,w+gap,base-13);
    line(c,blue,1.4,w,base-16,w+gap*.28,base-15,w+gap*.54,base-10+sway,w+gap,base-16);
  }
  c.tile('car'+i,0,0,w,base);
  if(chapter>1){
    const body=lines[chapter].body;
    box(c,body+'ce',0,8,w,base-11);
    for(let a=18;a<w-56;a+=85){
      if(a+80<left||a>right)continue;
      const bottom=base-10;
      if(chapter===2){
        // Corrugated cargo walls.
        for(let j=0;j<4;j++)line(c,'#14617a',5,a+19*j,17,a+19*j,bottom);
        line(c,'#ff9943',3,a-3,17,a-3,bottom);
      }else if(chapter===3){
        poly(c,'#7fcaff',[a,6,a+66,6,a+51,19,a+41,13,a+32,31,a+26,16,a+13,42],2);
      }else if(chapter===4){
        poly(c,ink,[a,16,a+63,16,a+54,bottom,a,bottom],2);
        for(let j=0;j<5;j++)line(c,j%2?'#ff6027':'#ffc35f',5,a+9+j*10,20,a+7+j*10,bottom-4);
      }else if(chapter===5){
        poly(c,'#7864ad',[a,18,a+69,18,a+37,40,a+17,40],3);
        line(c,rim,3,a+12,23,a+52,23,a+28,31);
      }else{
        poly(c,'#521855',[a,17,a+70,17,a+35,bottom],3);
        line(c,rim,3,a+17,21,a+35,32,a+53,21);
      }
    }
    line(c,rim,3,1,1,w-1,1);
    line(c,white,1,1,0,w-1,0);
  }
  c.tile('halo',0,-22,w,44,rim+'61');
  // Shade the lip below the wet roof in the existing undercarriage batch.
  box(c,'#0803164a',1,8,w-2,6);
  // A separate dark undercarriage, violet rim and rain spray.
  box(c,ink,8,base-3,w-16,6);
  line(c,rim,1,12,base-3,w-13,base-3);
  for(const x of [68,w-66]){
    if(x<left || x-110>right)continue;
    for(let k=0;k<13;k++){
      const u=mod(t*2.7+noise(k+8),1), px=x-110*u, py=axle+30-4*u*(1-u)*(4+noise(k)*18);
      line(c,k%3?'#ffc9ffbc':'#ffffff',1+k%2,px,py,px-2-14*u,py-5*u);
    }
  }
  for(let j=0;j<6;j++){
    const a=mod(j*w/6-t*145,w), neon=j%2?'#ff39b6':'#30faff';
    if(a+42<left || a-16>right)continue;
    const width=Math.min(w-a,42);
    box(c,neon,a,0,width,3);
    box(c,white,a,0,width*.6,1);
    box(c,neon,a,4,width*.36,1);
    glow(c,a,1,16,neon+'99');
  }
  for(const a of [64,w-64]){
    if(a<left || a-104>right)continue;
    for(let k=0;k<7;k++){
      const r=mod(t*3+k*.382,1), px=a-90*r, py=axle+28-(20+k*7)*r*(1-r);
      line(c,k%2?'#ff6432':sun,1.5,px,py,px-13,py-2);
    }
  }
  c.restore();
}
function robot(c,p,t,motion={},channels,blendValue){
  const {mode,landing=0,hurt=0,parry=0}=motion;
  const won=mode==='won',lost=mode==='lost',done=won||lost;
  c.save();c.translate(p.x,p.y);c.scale(p.face,1);
  const air=!p.grounded&&!done, rush=p.dash>0&&!done;
  const blend=(key,pose,value,duration)=>channels?blendValue(channels[key]??={},pose,value,t,duration):value;
  const run=air||done?0:motion.run??0;
  const victory=won?motion.victory:0;
  const spring=sin(PI*victory);
  const celebration=won&&motion.record?victory:0;
  const joy=done?0:motion.joy??0;
  const takeOff=air?motion.takeOff:0;
  const stride=mod(motion.distance??0,124);
  const walk=gait(stride,run),idle=sin(t*3);
  const slash=p.swing>0&&!done, swing=slash?1-p.swing/.30:0;
  const combo=p.combo || 1, thrust=combo===3, pull=sin(PI*swing);
  const recoil=done?0:hurt, crouch=lost?10:landing*7+takeOff*4;
  const liftOff=air?Math.max(-1,Math.min(1,-p.vy/620)):0;
  const shadow=motion.echo?'#492879':'#a83c0b', amber=motion.echo?'#674ebc':'#ed8109', cyan='#00efff';
  const gold=motion.echo?'#a580ff':'#ffbc0d', ink='#10071d', sun='#fff3ac', steel='#37334f';
  const pink=motion.echo?'#72fffa':'#ff174d', berry=motion.echo?'#3875a5':'#920430', trim=motion.echo?'#c5ffff':'#fc86c9';
  const pen=(w,...xy)=>line(c,ink,w,...xy);
  const flash=(...xy)=>line(c,white,1.3,...xy);
  const plate=(color,...xy)=>poly(c,color,xy,2.1);
  function gauntlet(x,y,angle){
    c.save();c.translate(x,y);c.rotate(angle);
    plate(gold,-7,-4,-1,-7,4,-6,7,-2,6,3,2,6,-5,4);
    poly(c,shadow,[3,-5,6,-2,5,3,0,5,-4,3,2,1]);
    pen(1.3,-4,-1,1,-2,3,0,2,4);
    pen(1.3,-2,0,-1,3);
    flash(-5,-4,-1,-5);
    c.restore();
  }
  if(!done && p.safe>0 && !reduced?.matches && sin(t*21)<0)c.globalAlpha*=.68;
  if(!air){c.fillStyle='#061425ad';c.beginPath();c.ellipse(0,0,24,4,0,0,tau);c.fill();}
  if(won && spring>0){
    for(let j=0;j<9;j++){
      const a=PI*(1.08+.105*j),r=48+34*victory;
      line(c,j%2?gold:white,2.4,r*cos(a),-27+r*sin(a),(r+16*spring)*cos(a),-27+(r+16*spring)*sin(a));
    }
    c.translate(0,-spring*(motion.chapter?36:28));
  }
  if(!air && p.braking && !reduced?.matches){
    for(let i=0;i<6;i++){
      const u=mod(t*4+i*.31,1),x=11-u*50*Math.sign(p.vx)*p.face;
      line(c,i%2?gold:ice,1.7,x,-2,x-6*Math.sign(p.vx)*p.face,-2-14*u);
    }
  }
  if(rush){
    for(let i=0;i<6;i++)poly(c,'#66ffefa0',[-9,-9-i*6,-147+33*sin(t*49+i),-10-i*6,-12,-14-i*6]);
  }

  // Knee and ankle move separately, keeping the planted boot on the roof.
  for(const d of [-1,1]){
    // The boot travels backwards exactly as far as the hip advances in stance.
    const phase=mod(stride+(d<0?62:0),124);
    const recovery=Math.max(0,(phase-38)/86);
    const swingX=-19*cos(PI*recovery);
    const footX=phase<38?19-phase:swingX;
    const footY=-8*sin(PI*recovery)**2*(1+.65*cos(PI*recovery));
    const rest=d*(9+crouch*.42);
    const targetX=rush?d*10-8:air?d*(19-7*takeOff):rest+(footX-rest)*run;
    const targetY=rush?-4:air?(d>0?-7-4*liftOff:2+3*liftOff)+4*takeOff:footY*run-(d<0?spring*10:0);
    const {x,y}=channels?bootPose(channels['foot'+d]??={},p,t,motion.roof,phase,targetX,targetY):{x:targetX,y:targetY};
    // Two 13 px segments. Blend back to the authored poses at rest and in the air.
    const hip=-18+crouch, dy=y-6-hip, length=Math.hypot(x,dy);
    const arc=Math.sqrt(Math.max(0,169-length*length/4))/Math.max(length,1);
    // A little of the authored bend keeps the knee below the jacket on recovery.
    const weight=rush?0:.72*run*(1-crouch/10);
    const knee=(x*.52+5+crouch*.45-y*.25)*(1-weight)+(x*.5+dy*arc)*weight;
    const bend=(y*.55-12+crouch*.4)*(1-weight)+(hip+dy*.5-x*arc)*weight;
    line(c,ink,8,0,-18+crouch,knee,bend,x,y-6);
    line(c,'#61507d',2.2,0,-18+crouch,knee,bend,x,y-6);
    dot(c,steel,knee,bend,3,1.5);
    c.save();c.translate(x,y-5);
    c.rotate(rush?-.9:air?(d>0?-.48:-.95):y*.05);
    plate(d>0?gold:amber,-7,-7,2,-9,5,-5,9,-4,11,-1,11,4,-7,4);
    poly(c,shadow,[-6,-5,-3,-5,-4,0,8,2,-6,2]);
    pen(1.2,-6,-3,0,-5,3,-4,4,0);
    flash(-5,-6,2,-8,4,-5);
    poly(c,ink,[-7,1,7,0,11,-1,11,5,-7,5]);
    line(c,trim,1,-5,1,6,0);
    for(let i=0;i<3;i++)line(c,steel,1,5-i*4,2,6-i*4,4);
    if(air && p.airJump && liftOff>0){
      const flame=10+(21+5*sin(t*53))*liftOff;
      glow(c,0,9,16,'#00deffb0');
      poly(c,cyan,[-6,5,-4,flame,5,5]);
      poly(c,white,[-3,5,-2,flame*.7,3,5]);
    }
    c.restore();
  }
  const lean=blend("lean",rush?2:air?1:0,lost?.22:won?-.16:rush?.39:air?-.08*liftOff:(motion.lean??0),.05)
    +pull*(thrust?.18:.08)-recoil*.35;
  const bounce=air||done?0:(1.65+1.6*(motion.breath??0))*idle*(1-run)+walk.bounce;
  // Rotate from the pelvis: the scarf, shoulders and head follow the hips.
  c.translate(rush?6:-recoil*4,-16+crouch+bounce+(rush?5:0));
  c.rotate(lean+walk.twist);
  c.scale(walk.width,1/walk.width);
  c.scale(1+landing*.07,1-landing*.08+.055*liftOff-.10*takeOff);
  c.translate(0,16);
  // The split tails lag behind the knot. The gust travels from collar to tip.
  const flutter=mode==='title'?t*6:(motion.flutter??t*6);
  const lift=air?liftOff*11:rush?-5:lost?19:3-6*run;
  const gust=reduced?.matches?0:sin(t*3.3)*sin(t*1.1)*4+spring*(motion.chapter?13:8)+motion.scarf-8*run;
  c.save();c.translate(-8,-33);c.rotate(-lean*.8);
  c.scale(.86+.14*run+(rush?.19:0),1);
  const wave=sin(flutter)*3,fold=sin(flutter-1.1)*4+lift*.5;
  const tip=blend('tip',rush?2:air?1:0,sin(flutter-2.2)*5+lift+gust,.13);
  plate(berry,0,-2,-18,wave-2,-38,fold-7,-50,tip-6,-64,tip-2,-55,tip-1,-58,tip+3,-41,fold-1,-33,fold+4,-13,wave+4,0,4);
  plate(pink,0,-3,-18,wave-6,-35,fold-3,-54,tip-10,-65,tip-14,-83,tip-14,-74,tip-10,-78,tip-8,-67,tip-6,-75,tip-3,-57,tip-4,-46,tip,-29,fold+4,-15,wave+3,0,4);
  poly(c,berry,[-62,tip-11,-52,tip-9,-35,fold-2,-22,wave,-42,fold-2]);
  line(c,trim,1,-65,tip-13,-55,tip-10,-43,fold-5);
  plate(pink,0,0,-15,wave-2,-31,fold+1,-53,tip,-64,tip+5,-73,tip+5,-67,tip+9,-78,tip+11,-55,tip+10,-61,tip+15,-43,tip+7,-25,fold+7,-16,wave+6,0,4);
  poly(c,berry,[-9,wave+2,-30,fold+6,-51,tip+7,-40,tip+4,-32,fold+4]);
  pen(1,-37,fold+3,-53,tip+3,-58,tip+5);
  for(let i=0;i<4;i++)pen(.7,-44-i*2,tip+4,-46-i*2,tip+6);
  c.restore();

  // Black undersuit, riveted breastplate, belt and armoured fist.
  plate(steel,-10,-32,10,-32,10,-14,2,-11,-10,-14);
  plate(gold,-10,-30,11,-31,9,-20,1,-17,-10,-20);
  poly(c,amber,[-9,-26,6,-23,8,-20,1,-18,-9,-21]);
  pen(1.2,-2,-24,-1,-20,4,-20);
  dot(c,ink,7,-22,1);
  plate(amber,-9,-22,-2,-21,-4,-14,-12,-15);
  line(c,sun,1.3,-9,-20,-4,-19);
  box(c,ink,-1,-16,9,3);
  const arm=slash?-5*pull:walk.arm;
  const hand=slash?arm:walk.hand;
  const wristX=-25+hand,wristY=won?-24-20*spring-9*celebration:slash?-25+pull*3:-18-hand*.35;
  pen(8,-9,-26,-20+arm,-25,wristX,wristY);
  line(c,'#766087',2,-10,-27,-20+arm,-26,wristX,wristY-1);
  dot(c,amber,-12,-26,5,2);
  line(c,sun,1.2,-15,-28,-12,-29);
  gauntlet(wristX,wristY,arm*.03);
  plate(pink,-16,-38,-2,-34,14,-35,11,-29,2,-26,-9,-30);
  poly(c,berry,[-12,-35,2,-30,11,-33,2,-28]);
  pen(1,-4,-31,2,-29,6,-30);

  c.save();
  c.translate(0,-34-.3*walk.bounce);
  c.rotate(lost?.32:won?-.18:-.1*(motion.curious??0)-lean*.5+.035*sin(t*3));
  c.translate(0,34);
  // Swept shell, rear antenna and beveled black visor.
  plate(amber,-17,-45,-25,-57,-22,-60,-12,-49);
  line(c,sun,1.5,-23,-57,-22,-58);
  plate(gold,-16,-46,-11,-56,-16,-62,0,-59,13,-55,23,-50,18,-42,15,-32,4,-31,-11,-35);
  poly(c,amber,[-15,-46,-10,-55,-2,-48,-2,-37,10,-32,-9,-36]);
  poly(c,shadow,[-13,-46,-5,-39,3,-33,-10,-36]);
  poly(c,ink,[-13,-60,2,-56,12,-52,3,-54]);
  flash(-11,-60,0,-58,12,-54,20,-50);
  line(c,'#fffdd1',1.8,-14,-60,0,-57,12,-54);
  line(c,ice,1.4,21,-49,17,-42);
  pen(1,-7,-54,-4,-50,-6,-51);
  pen(.8,2,-53,5,-52);
  for(let i=0;i<3;i++)pen(.8,-9+i*2,-47,-10+i*2,-45);
  poly(c,'#040715',[-5,-46,21,-49,17,-43,14,-33,5,-33,-3,-37],1.6);
  line(c,sun,1.2,-4,-47,21,-50);
  line(c,trim,.9,16,-40,14,-33,7,-32);
  dot(c,amber,-13,-43,7,2.4);dot(c,sun,-13,-43,5.3);
  dot(c,ink,-13,-43,4.7);dot(c,cyan,-13,-43,3.3);
  dot(c,'#058aa7',-12,-42,2.1);
  if(won||joy>.28){
    for(const x of [1,11])line(c,cyan,2,x,-39,x+2,-42,x+4,-39);
  }else if(lost||recoil>.55||mod(t,3.8)>3.71){
    for(const x of [1,11])line(c,lost?red:cyan,2,x,-40,x+3,-39);
  }else{
    if(motion.surprise>.48&&!slash&&!rush&&air){
      for(const x of [3,12])dot(c,cyan,x,-40,3.1);
    }else{
    c.translate(0,-40);c.scale(1,1-.26*(motion.focus??0));c.translate(0,40);
    const gaze=air||slash||rush?0:(1-run)*1.6*sin(t*1.7);
    c.translate(gaze,air?liftOff*-1.1:0);
    poly(c,cyan,[1,-44,5,-40,4,-37,1,-37,0,-39]);
    poly(c,cyan,[11,-40,15,-44,14,-38,12,-37]);
    flash(2,-42,3,-40);
    }
  }
  c.restore();
  if(slash || won){
    // Downstroke, rising cut, then a short piston thrust.
    const side=combo===2?-1:1;
    const cut=side*(-.48+.65*(1-(1-swing)**4));
    const angle=won?-.25-.78*victory-.35*celebration-.25*spring:thrust?-.04:air?cut:Math.min(.15,cut);
    c.save();c.translate(6,-26);c.rotate(angle-lean-.03*(motion.kick||0));
    const extension=thrust?.73+.27*pull:1;
    c.scale((rush?.84:1-run*.09)*extension,side);
    if(!won && !thrust){
      c.save();c.globalAlpha*=.25+.75*pull;
      if(air)c.scale(1,-.82);
      else if(side<0)c.scale(1,.50);
      // The leading point stays sharp. The thin return stroke evaporates toward the hilt.
      poly(c,'#05fdfa40',[27,-27,61,-22,87,-18,99,-12,105,-5,103,0,93,-10,66,-18]);
      for(const [color,width] of [['#00edff58',9],[cyan,4],[white,1.4]]){
        c.beginPath();c.moveTo(32,-27);c.quadraticCurveTo(95,-23,103,-2);
        c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
      poly(c,ice,[13,-27,48,-27,57,-25]);
      line(c,cyan,1,64,-25,84,-20,95,-15);
      c.restore();
    }else if(!won){
      for(const d of [-1,1])poly(c,ice,[23,d*16,94,d*10,54,d*15]);
      glow(c,91,0,22,'#43fbff99');
    }
    c.tile('halo',23,-29,108,58,'#00ffefd0');
    const edge=parry>0?gold:cyan;
    pen(8,4,0,26,0);
    line(c,steel,3,7,-1,23,-1);
    plate(gold,9,-5,16,-5,18,4,10,5);
    flash(10,-4,15,-4);
    gauntlet(23,0,0);
    plate('#107ca5',26,-2,30,-2,31,-7,35,-7,36,7,32,8,30,3,26,3);
    line(c,ice,1.6,33,-5,34,5);
    poly(c,'#00deff55',[35,-6,95,-6,111,0,96,7,35,6]);
    poly(c,edge,[35,-3,94,-4,106,0,94,4,35,3]);
    poly(c,white,[36,-1,94,-2,101,0,94,2,36,1]);
    c.restore();
  }else{
    const handX=lost?14:rush?-13:16-hand+6*joy, handY=lost?-20:rush?-14:-23+hand*.45-11*joy;
    pen(8,7,-28,handX,handY);
    line(c,steel,3,7,-28,handX,handY);
    gauntlet(handX,handY,-.4);
    line(c,cyan,1.6,handX-3,handY-2,handX+1,handY-3);
  }
  c.restore();
}

function enemy(c,f,t,recoil,pose){
  const pitch='#09051c',rim='#ff91e7',hot='#ff0f58',lilac='#ac88ee';
  const boss=f.kind==='boss', charge=f.state==='windup', attack=f.state==='attack';
  const color=charge?gold:attack?white:hot,dy=boss?-55:0;
  c.save();c.translate(f.x,f.y);c.scale(f.face,1);
  if(charge || attack){
    const w=f.reach;
    box(c,attack?'#ff3e5466':'#ffc22f45',0,dy-29,w,57);
    line(c,color,3,0,dy+24,w,dy+24,w-10,dy+15);
    if(charge){
      const alertY=dy-(boss?102:64);
      poly(c,pitch,[0,alertY-22,13,alertY-4,0,alertY+12,-13,alertY-4],2);
      box(c,pitch,-26,dy-(boss?96:57),52,11);
      box(c,gold,-24,dy-(boss?94:55),48*(1-f.timer/f.windup),7);
      line(c,gold,5,0,alertY-2,0,alertY-13);dot(c,gold,0,alertY+5,2.7);
    }else{
      poly(c,red,[16,dy-17,w-20,dy-22,w,dy,w-20,dy+20,16,dy+11],3);
      line(c,white,5,21,dy,w-12,dy);
      line(c,rim,1,16,dy-22,w-29,dy-27);
      line(c,gold,2,w-36,dy+12,w-5,dy+6);
    }
  }
  // Keep the warning and attack range fixed in world space.
  if(recoil){
    c.translate((boss?3:f.tactic==='guard'?6:8)*recoil,0);
    c.rotate((boss?.05:.16)*recoil);
  }
  const wind=charge?Math.max(0,1-f.timer/f.windup):0;
  const strike=attack?sin(PI*f.timer/.24):0;
  if(boss){
    const walking=['patrol','chase','return'].includes(f.state);
    const beat=t*(f.state==='chase'?10+f.phase*2:8);
    const bob=walking?-Math.abs(sin(beat))*5:wind*10;
    const core=[0,hot,gold,ice][f.phase]||hot;
    // The flywheel changes colour for every boss phase.
    for(const d of [-1,1]){
      const x=d*29;
      line(c,pitch,8,x,-72,x+d*9,-37,d*17,-28);
      line(c,lilac,2,x,-70,x+d*9,-39,d*17,-28);
    }
    for(const d of [-1,1]){
      line(c,ink,21,d*17,-45,d*29,-13);
      dot(c,steel,d*23,-28,9,3);
      c.save();
      if(walking)c.translate(d*14*sin(beat),-11*Math.max(0,d*cos(beat)));
      poly(c,steel,[d*26-14,-21,d*26+10,-21,d*26+19,-2,d*26-15,-2],4);
      poly(c,pitch,[d*26-14,-12,d*26+9,-15,d*26+17,-4,d*26-14,-4]);
      for(let j=0;j<3;j++)line(c,hot,2,d*26-9+j*7,-6,d*26-6+j*7,-10);
      dot(c,lilac,d*26-7,-15,2);
      line(c,blue,2,d*26-10,-18,d*26+6,-18);
      c.restore();
    }
    c.translate(strike*9-wind*6,bob);
    poly(c,'#282043',[-41,-85,-19,-106,20,-108,39,-85,32,-35,0,-23,-35,-33],5);
    poly(c,'#754887',[-38,-86,-19,-105,18,-106,36,-87,4,-97]);
    line(c,rim,2,-33,-92,-17,-104,17,-105,27,-95);
    for(let i=0;i<5;i++)line(c,pitch,1.3,-17+4*i,-96,-12+4*i,-102);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      // Saw-tooth shoulder plates echo the shape of the smaller sentries.
      poly(c,'#402755',[16,-94,44,-125,39,-99,52,-105,37,-75],4);
      poly(c,pitch,[21,-93,41,-119,34,-93,47,-100,33,-80]);
      line(c,rim,2,19,-95,42,-122);
      line(c,hot,3,33,-95,38,-110);
      c.restore();
    }
    poly(c,pitch,[-22,-90,36,-88,28,-62,0,-55,-22,-67],3);
    poly(c,color,[-17,-83,9,-75,31,-82,26,-72,9,-68,-10,-75]);
    line(c,white,1.6,-7,-79,9,-73,25,-78);
    // Linger at full extension without altering the attack window or reach.
    const fist=reduced?.matches?strike:1-(1-Math.max(0,strike))**2;
    for(let d of [-1,1]){
      const x=d*40;
      c.save();c.translate(x+(d>0?fist*18-wind*8:0),walking?d*sin(beat)*4:-wind*6);
      c.scale(d,1);
      if(pose.salute && (!pose.single||d>0)){
        c.translate(0,-77);c.rotate(-pose.salute);c.translate(0,77);
      }
      poly(c,'#5b234c',[-16,-85,9,-90,23,-75,19,-40,1,-29,-17,-37,-20,-62],4);
      poly(c,'#bd2460',[-16,-85,9,-88,19,-75,-2,-68,-18,-73]);
      line(c,rim,2,-13,-84,9,-87,19,-76);
      for(let i=0;i<4;i++)line(c,pitch,1,-11+i*5,-75,-7+i*5,-81);
      poly(c,pitch,[-17,-67,-1,-63,20,-70,18,-39,1,-31,-14,-38]);
      for(let i=0;i<3;i++)line(c,hot,2,12,-58+i*5,18,-60+i*5);
      dot(c,'#574d86',0,-48,13,3);dot(c,pitch,0,-48,10);
      dot(c,color,0,-48,6+wind*2);dot(c,white,1,-50,2.5);
      line(c,lilac,2,-9,-53,-6,-57,0,-59);
      c.restore();
    }
    c.tile('halo',-69,-67,146,40,core+'65');
    dot(c,ink,4,-47,19);
    dot(c,core,4,-47,14);
    glow(c,4,-47,26+wind*12,core+'88');
    for(let i=0;i<6;i++){
      const a=i*PI/3+t*f.phase;
      line(c,core,2,4+16*cos(a),-47+16*sin(a),4+16*cos(a+.4),-47+16*sin(a+.4));
    }
    dot(c,pitch,4,-47,11);
    dot(c,core,4,-47,8+sin(t*12));
    poly(c,white,[4,-54,9,-47,4,-40,-1,-47]);
    line(c,core,1.5,-13,-32,4,-25,19,-32);
    const bars=f.maxHp??6, cell=60/bars;
    for(let i=0;i<bars;i++)box(c,i<f.hp?red:steel,-29+cell*i,-133,cell-2,4);
    if(pose.chapter>1)decorateBoss(c,f,t,pose.chapter);
    // Keep damage visible over every chapter's armour, including the ice plates.
    if(f.hp<=f.maxHp/2){
      for(const d of [-1,1]){
        if(d>0 && f.hp>f.maxHp/3)continue;
        line(c,ink,5,d*34,-89,d*26,-80,d*31,-74,d*24,-65);
        line(c,gold,2,d*34,-89,d*26,-80,d*31,-74,d*24,-65);
      }
    }
  }else{
    // Two articulated wings, exposed cable and a faceted diamond shell.
    // Motion is tied to the simulation clock so pauses also stop the flap.
    const sway=sin(t*7+(f.id??0))*2;
    line(c,pitch,2,-26,-10,-26,5+sway,-22,11+sway,-15,13,-8,8);
    line(c,pitch,1.4,-22,-5,-22,5+sway,-17,9,-9,6);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.translate(11,-3);
      c.rotate(charge?-.18-.62*wind:attack?.48*strike:pose.flap);
      line(c,pitch,7,0,2,10,-4,15,-5);
      line(c,hot,2.5,4,0,11,-4);
      dot(c,'#49345f',11,-4,4,1.5);
      line(c,lilac,1,9,-6,12,-7);
      poly(c,pitch,[10,-9,5,-18,19,-16,32,-9,43,1,31,-2,32,5,24,0,23,9,16,3,13,7],2);
      poly(c,'#513872',[7,-17,19,-15,31,-9,40,-1,22,-9,14,-9]);
      poly(c,hot,[13,-11,25,-8,39,-1,28,-3,19,-6,15,-5]);
      line(c,rim,1.1,7,-17,19,-15,31,-9,41,0);
      line(c,pitch,1.5,21,-10,20,-5);
      line(c,lilac,1,14,-3,17,1,19,-2);
      c.restore();
    }
    poly(c,pitch,[-19,-2,-9,-12,0,-26,20,0,1,24],2.7);
    poly(c,'#463562',[-16,-2,-1,-23,-4,-7]);
    poly(c,'#926ab6',[0,-23,18,-1,5,-8]);
    poly(c,'#442047',[17,2,3,20,8,7]);
    poly(c,'#392b50',[-16,1,-3,10,0,20]);
    line(c,rim,1.7,-15,-5,0,-25,18,-2);
    line(c,white,1,1,-22,4,-10);
    line(c,hot,1.5,-14,2,-3,16,1,22,14,6);
    for(let i=0;i<3;i++)line(c,pitch,1,-8+i*2,-8-i*3,-5+i*2,-8-i*3);
    if(f.gunner){
      poly(c,pitch,[3,6,26,6,26,15,12,15,5,13],2);
      line(c,charge?gold:ice,3,14,9,24,9);
      line(c,lilac,2,26,6,26,15);
    }
    const lens=pose.lens;
    dot(c,'#7c0032',lens,0,10,2);
    dot(c,color,lens,0,8+wind);
    dot(c,'#95113c',lens,0,6);
    glow(c,lens,0,20+wind*8,charge?'#ffa72ac0':'#ff0057bb');
    dot(c,white,lens,0,4+wind+2*pose.alert);
    line(c,rim,1,lens+5,0,17,-2);
  }
  if(f.state==='defend'&&!f.shield)line(c,ice,4,boss?62:32,dy-19,boss?70:38,dy,boss?62:32,dy+19);
  c.restore();
}
function trap(c,h,t,chapter){
  const {x,y,w,h:height}=h,l=x-w/2,b=y+height/2;
  const color=h.warning?gold:h.active?'#ff1659':'#675285';
  if(h.kind==='press'){
    box(c,ink,x-14,-32,28,y+32);box(c,blue,x-7,-32,7,y+32);
    box(c,ink,l,y-height/2,w,height);box(c,steel,l+4,y-height/2+4,w-8,height-19);
    poly(c,'#251636',[l+4,b-height+5,l+w-4,b-height+5,l+w-4,b-15,l+4,b-15]);
    line(c,'#ff99ed',2,l+3,b-15,l+3,b-height+4,l+w-6,b-height+4);
    for(const d of [-1,1]){
      const rim=x+(w/2-12)*d;
      line(c,color,4,rim,b-height+15,rim,b-28);
      dot(c,blue,rim,b-20,2.5,1.5);
      for(let j=0;j<4;j++)line(c,steel,2,rim-d*7,y-14+j*6,rim-d*12,y-11+j*6);
    }
    hazardStripe(c,l,b-12,w,12);
    for(let j=0;j<2;j++)line(c,color,6,x-17,y-18+j*13,x,y-10+j*13,x+17,y-18+j*13);
    if(h.warning)box(c,'#ffad3550',l,b,w,420-b);
  }else{
    box(c,ink,l,b-11,w,12);box(c,color,l+4,b-8,w-8,6);
    for(const d of [-1,1]){
      const pin=x+d*(w/2-6);
      poly(c,ink,[pin-5,b-3,pin-4,b-15,pin+2,b-19,pin+5,b-3]);
      line(c,color,2,pin,b-14,pin,b-7);
    }
    if(h.active || h.warning){
      box(c,h.active?'#ff33684d':'#ffce4444',l,b-height,w,height);
      if(h.active){
        if(chapter===4){
          glow(c,x,y,47,'#ff4902be');
          poly(c,'#ff401d',[l,b-10,l+5,y-12,x-5,y+5,x+1,b-height,x+10,y-4,l+w-3,y-17,l+w,b-10],2);
          poly(c,sun,[x-9,b-11,x,y-6,x+5,y+15,x+11,y+4,x+12,b-11]);
          return;
        }
        glow(c,x,y,32,'#ff126a88');
        line(c,'#ff8ade',1.8,x-13,y-19,x-8,y-10,x,y-6);
        for(let i=0;i<2;i++)line(c,i?white:red,i?3:7,x,b-10,x-14*sin(t*55),y+9,x+11*cos(t*34),y-6,x,b-height);
      }else line(c,gold,4,l,b-height,l+w,b-height);
    }
  }
}

function boost(c,x,y,t){
  // Sparse ascent trail links the aerial shortcut to its take-off point.
  for(let j=0;j<4;j++){
    const dx=x-72-j*42, dy=y+24+j*j*10;
    line(c,ink,7,dx-6,dy+5,dx,dy-3,dx+6,dy+3);
    line(c,ice,3,dx-6,dy+5,dx,dy-3,dx+6,dy+3);
  }
  glow(c,x,y,66,'#00fff399');
  poly(c,'#041332',[x-34,y-23,x+22,y-23,x+40,y,x+22,y+23,x-34,y+23,x-23,y],3);
  for(const d of [-1,1]){
    line(c,ice,2,x-34,y+d*23,x+22,y+d*23,x+40,y);
    const a=x-7+d*10;
    line(c,d<0?ice:white,7,a,y-12,a+12,y,a,y+12);
  }
  const pulse=mod(t*1.6,1);
  c.save();c.globalAlpha=1-pulse;
  line(c,ice,4,x+36+pulse*24,y-12,x+46+pulse*24,y,x+36+pulse*24,y+12);
  c.restore();
}
function markers(c,s,t){
  for(const b of s.boosts??[]){
    if(b.x>s.camera-100 && b.x<s.camera+1180)boost(c,b.x,b.y,t);
  }
  const flags=s.checkpoints?.length?s.checkpoints:[s.checkpointX];
  for(let i=0;i<flags.length;i++){
    const x=flags[i];
    if(x<s.camera-20 || x>s.camera+1050)continue;
    const reached=s.checkpoint>i, color=reached?ice:gold;
    const roof=s.platforms.find(([l,,w])=>x>=l && x<=l+w);
    const y=roof?roof[1]:420;
    line(c,ink,7,x,y,x,y-110);
    poly(c,color,[x,y-110,x-71,y-105+5*sin(t*9),x-52,y-89,x-76,y-71,x,y-79],3);
    if(reached)line(c,ink,6,x-41,y-94,x-32,y-86,x-15,y-103);
  }
  if(s.exit<s.camera-75 || s.exit>s.camera+1035)return;
  const a=s.exit,signal=s.foes.some(f=>f.kind==='boss')?red:ice;
  const locked=signal===red;
  box(c,ink,a-48,252,95,166);box(c,steel,a-39,263,78,155);
  box(c,locked?ink:'#00dbff32',a-33,287,66,131);
  if(!locked){
    glow(c,a,350,68,'#44fff84a');
    for(let i=0;i<5;i++)box(c,i%2?ice:white,a-28+13*i,405,8,7);
    line(c,ice,2,a-33,418,a-33,287,a+33,287,a+33,418);
  }
  if(locked){
    line(c,signal,6,a-11,337,a-11,327,a-6,322,a+6,322,a+11,327,a+11,337);
    box(c,signal,a-19,335,38,27);
    dot(c,ink,a,346,5);
    box(c,ink,a-2,346,4,10);
  }else{
    for(let i=0;i<3;i++)line(c,signal,6,a-19+15*i,331,a-6+15*i,344,a-19+15*i,357);
  }
  box(c,signal,a-28,270,56,7);
}
const cog=[];
for(let i=0;i<8;i++){
  for(const [phase,radius] of [[-.25,11],[-.18,16],[.18,16],[.25,11]]){
    const a=tau*(i+phase)/8;
    cog.push(radius*cos(a),radius*sin(a));
  }
}
function gear(c,x,y,t){
  c.save();
  c.translate(x,y+3*sin(t*4+x));
  glow(c,0,0,40,'#ffb20a8a');
  c.rotate(t*1.35);
  poly(c,gold,cog,2.4);
  dot(c,sun,0,0,10);
  dot(c,ink,0,0,7);
  dot(c,'#ee8111',0,0,4);
  dot(c,white,-2,-2,2);
  c.restore();
  const sparkle=Math.max(0,cos(t*3+x))**6;
  if(sparkle>.05){
    line(c,white,2,x+10,y-11-7*sparkle,x+10,y-11+7*sparkle);
    line(c,white,2,x+10-5*sparkle,y-11,x+10+5*sparkle,y-11);
  }
}

// Letter strokes are shared between the Pixi vector batch and Canvas.
const lettering={
  K:[[0,0,0,14],[8,0,0,7,8,14]], L:[[0,0,0,14,8,14]],
  A:[[0,14,3,0,6,0,9,14],[2,9,7,9]], N:[[0,14,0,0,8,14,8,0]],
  G:[[8,3,7,0,2,0,0,3,0,12,2,14,8,13,8,8,5,8]],
  Z:[[0,0,9,0,0,14,9,14]], P:[[0,14,0,0,7,0,9,3,7,7,0,7]],
  B:[[0,14,0,0,6,0,8,2,8,5,5,7,8,9,8,12,6,14,0,14],[0,7,5,7]],
  O:[[0,3,2,0,6,0,8,3,8,11,6,14,2,14,0,11,0,3]],
  M:[[0,14,0,0,4,8,8,0,8,14]], '!':[[4,0,4,9],[4,13,4,14]]
};
function caption(c,label,t,camera){
  const u=(t-label.born)/.44;
  if(u>=1 || u<0)return;
  const {word,x,y,color}=label,w=word.length*13/2;
  c.save();
  c.globalAlpha=Math.min(1,(1-u)*5);
  c.translate(captionX(x,camera),Math.max(147,y-87-u*21));
  const size=1.18+Math.max(0,1-u*5)*.24;
  c.scale(size,size);
  c.rotate(-.11);
  c.transform(1,0,-.17,1,0,0);
  poly(c,ink,[-w-9,-9,-w+1,-9,-w-3,-20,-7,-13,1,-22,5,-12,w+14,-17,w+5,-1,w+12,9,w-9,11,w-11,19,4,12,-14,22,-9,12,-w-15,15,-w-3,3]);
  c.translate(-w,-7);
  for(const letter of word){
    for(const stroke of lettering[letter])line(c,color,3.8,...stroke);
    c.translate(13,0);
  }
  c.restore();
}
function chapterSeal(c,echo,t,chapter){
  const u=(t-echo.t-.25)/.95;
  if(u>0&&u<1){
    c.save();
    c.translate(echo.x,echo.y-140);
    c.globalAlpha=Math.sin(Math.PI*u);
    const color=chapterTones[chapter];
    glow(c,0,0,78,color+'aa');
    for(let j=0;j<12;j++){
      const a=j*PI/6,r=31+66*u;
      line(c,color,3,r*cos(a),r*sin(a),(r+11)*cos(a),(r+11)*sin(a));
    }
    c.scale(1.45,1.45);

    if(chapter===6){poly(c,color,[-24,0,0,-12,24,0,0,12]);dot(c,ink,0,0,7);}
    else if(chapter===1)poly(c,color,[4,-22,-14,3,-2,3,-6,22,15,-4,3,-4]);
    else if(chapter===3)poly(c,color,[0,-26,14,0,0,26,-14,0]);
    else if(chapter===4)poly(c,color,[-15,18,0,-25,15,18,0,8]);
    else if(chapter===5)poly(c,color,[-29,-15,0,-4,29,-15,0,17]);
    else for(let j=-1;j<2;j++)line(c,color,4,-14,j*9,0,j*9-5,14,j*9);
    c.restore();
  }
}

function burst(c,fx,t,slow){
  const u=(t-fx.born)/fx.life;
  const {kind,x,y}=fx,boss=kind==='bossKill',debris=boss||kind==='kill';
  const splash=kind==='land'||kind==='jump';
  const size=kind==='block'?.46:slow?.5:kind==='parry'?.72:boss?1.55:kind==='gear'?.54:kind==='land'?fx.force:1;
  c.save();
  c.translate(x,y);
  c.scale(size,size);
  c.globalAlpha=1-u;
  if(!splash){
    glow(c,0,0,65,fx.color+'77');
    if(u<.5){
      const rays=[];
      for(let j=0;j<20;j++){
        const a=j*PI/10,r=j%2?7:(22+noise(j)*29)*(1-u);
        rays.push(cos(a)*r,sin(a)*r);
      }
      poly(c,fx.color,rays,1);
      dot(c,white,0,0,9*(1-u));
    }
    c.beginPath();c.arc(0,0,8+u*66,0,tau);
    c.strokeStyle=fx.color;c.lineWidth=3*(1-u);c.stroke();
  }
  for(let i=0;i<(slow?5:boss?32:14);i++){
    const a=i*2.4,r=(26+noise(i)*74)*(debris?Math.sqrt(u):u);
    const px=splash?(i%2?1:-1)*r*.8:r*(cos(a)+(slow?0:fx.bias));
    const py=splash?-4*u*(1-u)*(6+noise(i+9)*19):r*sin(a)+(debris?148*u*u-60*u:32*u*u);
    if(debris && i%3===0){
      c.save();c.translate(px,py);c.rotate(i+u*9);
      poly(c,i%2?steel:darkRed,[-7,-4,6,-3,4,4,-4,5],2);
      dot(c,blue,0,0,2);c.restore();
    }else line(c,i%3?fx.color:white,splash?1.5:2,px,py,px+cos(a)*(splash?3:12),py+sin(a)*(splash?3:12));
  }
  if(boss && u<.55){
    glow(c,0,0,38,'#ff7600de');
    dot(c,sun,0,0,13*(1-u/.55));
    dot(c,white,0,0,8*(1-u/.55));
  }
  c.restore();
}
function feedback(c,s,scene,slow,pruneEffects){
  const {p,time:t,events=[]}=s;
  if(t<scene.last || scene.level!==s.level || events.includes('fall') || scene.mode==='title'&&s.mode!=='title'){
    scene.level=s.level;scene.enemies=new Map();scene.expression={};scene.channels={};
    scene.hitId=scene.hitTime=scene.caption=scene.jumped=undefined;
    scene.impactForce=1;
    scene.speedY=scene.scarf=scene.arenaLight=0;scene.touchdown=null;
    scene.echo=null;scene.fx=[];scene.trail=[];scene.parry=-1;scene.shake=-1;
  }
  const dt=Math.max(0,Math.min(.1,t-scene.last));
  const strength=Math.min(1.35,.55+Math.max(0,scene.speedY??0)/1100);
  if(events.includes('land')){
    scene.impactForce=strength;
    scene.touchdown={x:p.x,time:t};
  }
  if(events.includes('jump')||events.includes('doubleJump'))scene.jumped=t;
  scene.speedY=p.vy;
  const scarfTarget=p.braking?-8:Math.max(-8,Math.min(8,-p.vy/95));
  scene.scarf=(scene.scarf??0)+(scarfTarget-(scene.scarf??0))*(1-Math.exp(-dt*7));
  scene.mode=s.mode;
  scene.last=t;
  scene.trail??=[];
  if(slow)scene.trail.length=0;
  else pruneEffects(scene.trail,t);
  if(!slow && p.dash>0 && t-(scene.trail.at(-1)?.born??-1)>.022)
    scene.trail.push({p,born:t,life:.11});
  if(scene.echo && t-scene.echo.t>=1.2)scene.echo=null;
  if(!slow && events.includes('bossKill') && s.impact)scene.echo={...s.impact,t};
  for(const kind of events){
    const debris=kind==='kill'||kind==='bossKill';
    if(kind==='hit' && (events.includes('kill')||events.includes('bossKill')))continue;
    if(kind==='block'){
      const blocker=s.foes.find(f=>f.id===s.blockedId);
      if(blocker && !slow){
        const [dx,dy]=shieldOffset(blocker.tactic);
        scene.fx.push({kind,x:blocker.x+dx*blocker.face,y:blocker.y+dy,born:t,bias:0,life:.2,color:'#ff8b38'});
      }
      continue;
    }
    if(!debris && !['hit','hurt','jump','parry','checkpoint','dash','land','gear'].includes(kind))continue;
    const contact=debris || kind==='hit';
    const pickup=kind==='gear' && s.gears?.find(g=>g.taken && Math.abs(g.x-p.x)<60 && Math.abs(g.y-p.y+27)<60);
    const x=pickup?pickup.x:contact && s.impact?s.impact.x:p.x+(kind==='parry'?p.face*54:0);
    const y=pickup?pickup.y:contact && s.impact?s.impact.y:p.y-(['jump','land'].includes(kind)?0:28);
    if(kind==='parry')scene.parry=t;
    const target=kind==='hit' && s.impact && s.foes.find(f=>Math.abs(f.x-x)<12&&Math.abs(f.y-(f.kind==='boss'?55:0)-y)<16);
    if(target && !slow){scene.hitFace=s.hitFace??p.face;scene.hitId=target.id;scene.hitTime=t;}
    if(!slow && (contact || kind==='parry')){
      const word=combatCaption(scene.caption,kind,t);
      if(word)scene.caption={x,y,born:t,word,
        color:debris?gold:kind==='parry'?ice:white};
    }
    if(kind==='bossKill' || kind==='hurt'){
      scene.shake=t;
      scene.strength=kind==='bossKill'?2:1;
    }
    const bias=(kind==='hit'||(kind==='kill'&&events.includes('hit')))?.8*p.face:0;
    scene.fx.push({x,y,kind,born:t,force:strength,bias,life:kind==='kill'?.50:debris?.66:.29,
      color:target?.kind==='boss'?ice:kind==='hurt'?red:contact||kind==='gear'?gold:kind==='land'?'#9aeaff':ice});
  }
  pruneEffects(scene.fx,t);
  const age=t-scene.shake;
  if(!slow && age>=0 && age<.17){
    const d=scene.strength*sin(PI*age/.17)**2;
    c.translate(480+d*cos(age*58),270+d*sin(age*65));
    c.scale(1+d/260,1+d/260);c.translate(-480,-270);
  }
  return {...expression(scene.expression,s,dt,slow),record:s.personalBest,chapter:s.level%4===0,frameDt:dt,mode:s.mode,run:s.run,distance:s.distance,lean:s.lean,flutter:s.flutter,landing:Math.min(1.2,compression(p.landing||0)*(scene.impactForce??1)),
    victory:slow?1:Math.min(1,(s.celebration??1)/.85),scarf:scene.scarf,
    takeOff:slow?0:Math.max(0,1-(t-(scene.jumped??-1))/.09),
    kick:slow?0:recoilAt(t-(scene.hitTime??-1)),
    hurt:(p.hurt||0)/.16,parry:Math.max(0,1-(t-(scene.parry??-1))/.2)};
}
function tactics(c,f,pose){
  const k=f.tactic;
  if(!k || k==='drone'||k==='gunner')return;
  c.save();c.translate(f.x,f.y);c.scale(f.face,1);
  if(k==='bomb'){
    if(f.fuse>=0){
      const size=1-f.fuse/.9;
      box(c,'#ff154a26',-111,-90,222,180);
      line(c,red,2,-111,0,-111,90,111,90,111,0);
      box(c,ink,-28,-42,56,9);box(c,gold,-26,-40,52*size,5);
    }
    c.translate(pose.tremor,0);
    dot(c,ink,0,0,20,2);dot(c,red,0,0,16);
    line(c,white,4,-7,-7,7,7);line(c,white,4,-7,7,7,-7);
  }else if(k==='reflector'){
    for(const d of [-1,1])line(c,'#eeadff',4,d*10,-19,d*23,-4,d*13,14);
    line(c,'#eeadff',3,7,-23,-7,-23,-3,-28);
  }else{
    if(k==='crab'){
      for(const d of [-1,1]){
        line(c,ink,9,d*10,8,d*27,18,d*32,34);
        line(c,gold,4,d*10,8,d*27,18,d*32,34);
      }
      poly(c,gold,[19,3,26,-18,45,-23,34,-8,48,-3,31,9],3);
    }
    if(k==='charger'){
      for(const x of [-36,-24])line(c,gold,4,x,-9,x+9,0,x,9);
      if(f.state==='windup')line(c,gold,3,40,25,205,25,195,17);
    }
    if(pose.open){
      const y=k==='boss'?-55:k==='crab'?10:0,w=k==='boss'?32:k==='crab'?42:25;
      for(const d of [-1,1]){
        for(const [color,width] of [[ink,6],[ice,3]])
          line(c,color,width,d*w,y+12,d*w,y+21,d*(w-10),y+21);
      }
    }
    if(f.shield){
      const [x,y]=shieldOffset(k);
      poly(c,'#44132dea',[x-9,y-27,x+9,y-20,x+13,y+11,x,y+27,x-10,y+13],3);
      line(c,red,4,x-8,y-25,x+9,y-19,x+12,y+10,x,y+26);
      line(c,white,3,x-5,y-7,x+6,y+6);line(c,white,3,x-5,y+6,x+6,y-7);
    }else if(k==='guard'){
      dot(c,'#42fbd8',0,0,11,2);dot(c,white,0,0,6);
    }
  }
  c.restore();
}

function danger(c,z,t){
  const {x,y,w,active,kind}=z;
  if(kind==='wind'){
    c.save();c.translate(x,y-156);c.scale(z.direction,1);
    for(let i=0;i<6;i++){
      const a=i*132-402+(active?mod(t*360,132):0);
      line(c,active?ice:gold,3,a-42,0,a,0,a-10,-9);
      line(c,active?ice:gold,3,a-10,9,a,0);
    }
    c.restore();return;
  }
  c.save();c.translate(x-w/2,y);
  const tone=kind==='ice'?ice:kind==='lava'?'#ff8616':'#de50ff';
  box(c,active?tone+'7a':'#ffb32d38',0,-72,w,72);
  line(c,active?tone:gold,4,0,-30,0,-3,w,-3,w,-30);
  if(!active){
    for(let i=10;i<w-10;i+=22)line(c,gold,4,i,-8,i+10,-20);
    poly(c,gold,[w/2,-68,w/2+17,-36,w/2-17,-36],2);
    line(c,ink,4,w/2,-58,w/2,-48);dot(c,ink,w/2,-42,2);
  }else{
    for(let i=12;i<w;i+=25){
      const h=51+16*sin(t*12+i);
      if(kind==='tentacle'){
        line(c,ink,16,i,-4,i-4,-28,i+4,-h);
        line(c,tone,10,i,-4,i-4,-28,i+4,-h);
        dot(c,white,i,-36,3);
      }else{
        poly(c,tone,[i-11,0,i-8,-h*.5,i+5,-h,i+10,-6],2);
        line(c,white,2,i-4,-h*.45,i+4,-h+6);
      }
    }
  }
  c.restore();
}

export function draw(ctx,state,{blendValue,pruneEffects}){
  const c=ctx,s=state,t=s.time,p=s.p;
  let scene=scenes.get(c);
  if(!scene){
    scene={last:0,fx:[]};
    scenes.set(c,scene);
  }

  const slow=reduced?.matches;
  const chapter=Math.ceil((s.level??4)/4),level=((s.level??4)-1)%4+1;
  const v=s.camera+(slow?0:t*weather[level].speed);
  c.save();
  c.lineJoin='round';c.lineCap='round';
  if(s.mode==='won' && !slow){
    const scale=1+.22*Math.min(1,s.celebration/.6);
    const x=Math.min(900,p.x-s.camera),y=p.y-40;
    c.translate(x*(1-scale),y*(1-scale));c.scale(scale,scale);
  }
  const motion=feedback(c,s,scene,slow,pruneEffects);
  const palette=chapter>1?landscape(c,slow?0:t,v,s.camera,level,s.sections,chapter):storm(c,slow?0:t,v,scene,s.camera,level,s.sections);
  relay(c,s,chapter,level,t,slow);
  const boss=s.level%4===0 && p.x>=s.exit-870 && s.foes.find(e=>e.kind==='boss');
  const focus=boss?1:0;
  scene.arenaLight=slow?focus:scene.arenaLight+(focus-scene.arenaLight)*Math.min(1,motion.frameDt*5);
  if(scene.arenaLight>.01){
    c.save();c.globalAlpha=scene.arenaLight;
    box(c,'#06021a22',0,0,960,540);
    if(boss)glow(c,boss.x-s.camera,boss.y-65,220,'#70ffff44');
    c.restore();
  }
  c.translate(-s.camera,0);
  if(s.mode==='won' && !slow && s.celebration<1){
    const bolt=[p.x-76,-32,p.x-8,p.y*.4,p.x-46,p.y*.4-8,p.x,p.y-70];
    c.save();
    c.globalAlpha*=Math.sin(Math.PI*s.celebration);
    line(c,'#a339ff88',18,...bolt);
    line(c,'#98ffff',5,...bolt);
    line(c,'#fff',2,...bolt);
    c.restore();
  }
  glow(c,p.x,p.y-40,147,'#06041bcc');
  s.platforms.forEach(([x,y,w],i)=>{
    if(s.assist===i){
      support(c,x,y,-1,s.extension,t);
      support(c,x+w,y,1,s.extension,t);
    }
    const gap=s.platforms[i+1]?s.platforms[i+1][0]-x-w:0;
    if(x>=s.camera+1100 || x+w+gap<=s.camera-100)return;
    const touch=scene.touchdown,age=touch?t-touch.time:1;
    const local=!slow && age>=0 && age<.6 && touch.x>=x && touch.x<=x+w;
    const sway=local?4*sin(age*23)*Math.exp(-age*5):0;
    car(c,x,y,w,t,carTextures[w]??0,s.camera,gap,palette.rim,chapter,sway);
    // Light the takeoff roof only during the assisted attempt.
    if(s.assist===i+1 && gap>0 && p.grounded && p.x>=x && p.x<x+w){
      const at=x+w-105,top=y-sway-4;
      const pulse=slow?0:Math.sin(t*5);
      glow(c,at,top,46+pulse*4,'#56fff49c');
      line(c,ink,8,at-26,top,at+26,top);
      line(c,ice,4,at-26,top,at+26,top);
      c.save();
      c.globalAlpha*=Math.min(1,Math.max(0,(at-p.x-40)/55));
      for(const lift of [11,22]){
        line(c,ink,7,at-10,top-lift,at,top-lift-7,at+10,top-lift);
        line(c,ice,3,at-10,top-lift,at,top-lift-7,at+10,top-lift);
      }
      c.restore();
    }
    if(local && age<.32){
      const u=age/.32,r=12+36*u;
      c.save();c.globalAlpha=(1-u)*Math.min(1,scene.impactForce);
      for(const d of [-1,1]){
        const end=Math.min(r,d<0?touch.x-x:x+w-touch.x);
        if(end>r*.5)line(c,'#85fffddd',2,touch.x+d*r*.5,y+4,touch.x+d*end,y+4);
      }
      glow(c,touch.x,y+24,45,'#57fcff99');
      c.restore();
    }
  });
  // A short contact shadow and reflected blade light stay on the wet roof.
  for(const [x,y,w] of s.platforms){
    const height=y-p.y;
    if(height< -4 || height>125 || p.x<x || p.x>x+w)continue;
    const spread=Math.min(100,p.x-x,x+w-p.x);
    if(spread<3)break;
    c.save();
    c.globalAlpha=Math.max(0,1-Math.max(0,height)/125);
    c.tile('halo',p.x-spread,y-16,2*spread,35,p.swing>0?'#29fffcc7':'#47e8ff68');
    if(!slow && (p.dash>0 || p.swing>0))glow(c,p.x,y+20,45,p.dash>0?'#57fcff99':'#57fcff66');
    const shade=Math.min(39,spread);
    c.tile('halo',p.x-shade,y-4,2*shade,13,'#05011aff');
    c.restore();
    break;
  }
  markers(c,s,slow?0:t);
  drawChallenges(c,s);
  for(const z of s.zones??[])danger(c,z,slow?0:t);
  for(const g of s.gears??[]){
    if(!g.taken && g.x>=s.camera-35 && g.x<=s.camera+995)gear(c,g.x,g.y,slow?0:t);
  }
  for(const h of s.hazards)if(h.x+h.w>s.camera && h.x-h.w<s.camera+960)trap(c,h,t,chapter);
  for(const f of s.foes){
    if(f.x<s.camera+1140 && f.x>s.camera-180){
      const recoil=!slow && f.id===scene.hitId?scene.hitFace*f.face*motion.kick:0;
      const pose=enemyPose(scene.enemies,f,t,slow);
      c.save();
      if(f.kind==='boss'){
        pose.chapter=chapter;
        // Each giant greets the train with its own stance. Never modify a strike.
        const entrance=Math.max(0,1-Math.abs(f.x-s.camera-735)/190);
        if(!slow && (f.state==='patrol'||f.state==='chase'||f.state==='defend')){
          const power=(f.state==='patrol'?entrance:.18*f.phase)*(1-pose.rest);
          pose.salute=power*[0,.46,.32,-.35,.55,-.48,.64][chapter];
          pose.single=chapter===1||chapter===4;
        }
        if(!slow&&f.state==='patrol'&&entrance){
          const accent=chapterTones[chapter];
          for(let j=0;j<chapter+3;j++){
            const a=PI+j*PI/(chapter+2);
            const reach=75+(j%2?12:34)*entrance;
            line(c,accent,5*entrance,f.x+cos(a)*64,f.y-60+sin(a)*64,f.x+cos(a)*reach,f.y-60+sin(a)*reach);
          }
        }
        c.translate(0,pose.rest*4-pose.flare*3);
        if(pose.flare)glow(c,f.x,f.y-49,70+pose.flare*38,'#8ffaff77');
      }
      enemy(c,f,slow?0:t,recoil,pose);
      tactics(c,f,pose);
      if(f.kind==='boss'){
        box(c,ink,f.x-27,f.y-128,54,14);
        for(let i=0;i<3;i++)box(c,i<f.phase?ice:steel,f.x-23+i*18,f.y-125,10,8);
      }
      c.restore();
    }
  }
  for(const b of s.shots){
    if(b.x<s.camera-40 || b.x>s.camera+1000)continue;
    glow(c,b.x,b.y,35,'#ff3159ac');
    line(c,red,13,b.x,b.y,b.x-Math.sign(b.vx)*19,b.y);dot(c,sun,b.x,b.y,6);
  }
  for(const ghost of scene.trail){
    if(ghost.born===t)continue;
    c.save();c.globalAlpha=.48*(1-(t-ghost.born)/ghost.life);
    robot(c,ghost.p,ghost.born,motion);c.restore();
  }
  if(slow||s.mode!=='run')scene.channels={};
  motion.roof=p.grounded?s.platforms.find(([x,y,w])=>p.x>=x&&p.x<=x+w&&Math.abs(p.y-y)<6):null;
  const echo=s.ghost;
  if(echo&&!slow){
    if(echo.body){
      c.save();c.globalAlpha=.52*echo.body;
      glow(c,echo.x,echo.y-38,64,'#a473ff99');
      robot(c,echo,t,{echo:true,mode:'run',distance:echo.x,run:Math.min(1,Math.abs(echo.vx)/390),scarf:0,takeOff:0});
      c.restore();
    }
    if(echo.pulse){
      c.save();c.globalAlpha=echo.pulse;
      for(let j=0;j<3;j++)line(c,ice,3,p.x-35,p.y-22-j*10,p.x-65-j*14,p.y-22-j*10);
      c.restore();
    }
  }
  robot(c,p,t,motion,!slow&&s.mode==='run'?scene.channels:null,blendValue);
  for(const fx of scene.fx)burst(c,fx,t,slow);
  if(scene.echo&&!slow)chapterSeal(c,scene.echo,t,chapter);
  if(scene.caption && !slow && !hidesWarning(scene.caption.x,s.camera,s.foes))caption(c,scene.caption,t,s.camera);
  c.restore();
  if(!slow){
    c.save();
    c.beginPath();
    for(let i=0;i<palette.rain;i++){
      const drop=rain[i];
      const x=mod(drop.x-t*565,1030)-52, y=mod(drop.y+t*435,565)-18;
      c.moveTo(x,y);c.lineTo(x+drop.length,y-10);
    }
    c.strokeStyle='#bcdeff48';c.lineWidth=1;c.stroke();c.restore();
  }
  drawChallengePrompt(c,s);
}
