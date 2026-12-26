// Åskstål • simulation coordinates are in logical pixels, 960 × 540.
// Nothing here advances the simulation. Even wind and rain stop when the player pauses.
const ink='#0b1626', steel='#344961', blue='#86aecc', gold='#ffc22f', sun='#fff195',
      ice='#5ffff1', white='#f4ffff', red='#ff384f', darkRed='#921b3d';
const {sin,cos,PI}=Math, tau=2*PI;
const mod=(a,b)=>a-b*Math.floor(a/b);
const noise=n=>mod(Math.sin(27.29*n+89.2)*43759,1);
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const scenes=new WeakMap();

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
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  box(c,g,x-r,y-r,2*r,2*r);
}
function bands(c,stops,h=540){
  const gradient=c.createLinearGradient(0,0,0,h);
  for(const [offset,color] of stops)gradient.addColorStop(offset,color);
  box(c,gradient,0,0,960,h);
}
function sky(c){
  bands(c,[[0,'#0b172b'],[.26,'#31496b'],[.43,'#a6687b'],[.59,'#ff9b61'],[.7,'#ffda82'],[1,'#755169']]);
  glow(c,620,340,330,'#ffbd5ce0');
  // Sculpted underside of a passing storm front.
  for(let row=0;row<3;row++){
    const color=['#555479','#253b60','#142541'][row];
    const y=188-row*45;
    box(c,color,0,0,960,y-36);
    for(let i=0;i<14;i++){
      const n=i+row*22, x=i*84-30;
      const top=y-88*noise(n)+20*sin(i);
      const points=[x-90,top-85,x+100,top-85,x+124,top-6,x+70,top+9,x+92,top+11,x+30,top+26,x-49,top+23,x-3,top+12,x-145,top+14,x-75,top-12];
      poly(c,color,points);
      if(noise(n+11)>.42)poly(c,'#e1c5ff19',[x-27,top+24,x+29,top+26,x+90,top+11,x+12,top+14]);
    }
  }
  for(let i=0;i<32;i++){
    const x=noise(i)*1030,y=183+noise(43+i)*115;
    poly(c,i%2?'#fb958135':'#562a6033',[x,y,x+12,y+4,x-120*noise(i+9),y+9]);
  }
  for(let i=0;i<9;i++){
    const x=i*120;
    poly(c,'#c87362',[x-105,390,x+noise(i)*95,308+noise(i+9)*44,x+174,390]);
  }
}
function city(c){
  // Seamless 1440px skyline, cached separately from the sky.
  for(let i=0;i<36;i++){
    const x=i*40,y=287+noise(i)*91;
    const wall=i%3?'#744461':'#945363';
    box(c,wall,x,y,40,540-y);box(c,'#d08273',x,y,4,126);
    box(c,wall,x+6,y-8,20,10);box(c,wall,x+10,y-28,2,24);
    for(let j=0;j<6;j++)if(noise(i*6+j)>.35)box(c,'#ffc075',x+8,y+7+j*8,19,2);
  }
  for(let i=0;i<11;i++){
    const x=i*131,y=317+noise(i+7)*75;
    box(c,'#493859',x,y,132,540-y);
    for(let j=0;j<3;j++){
      const px=x+12+j*34, h=18+noise(8*i+j)*75;
      box(c,'#493859',px,y-h,11,h+1);box(c,'#ec826a',px,y-h+5,11,4);
      box(c,'#493859',px-2,y-h-3,15,4);
    }
    for(let j=0;j<5;j++)box(c,'#ffa956',x+10+j*19,y+8,13,3);
  }
  box(c,'#2c3049',0,377,1440,163);
  for(let i=0;i<34;i++){
    const x=i*43;
    box(c,'#46506a',x,384,39,2);
    box(c,'#1c243d',x,393,29,13);
    if(i%4===0)box(c,'#915063',x,394,24,2);
  }
}
function cache(c,w,paint){
  const sheet=c.canvas.ownerDocument?.createElement('canvas');
  if(!sheet)return null;
  sheet.width=w;sheet.height=540;
  paint(sheet.getContext('2d'));return sheet;
}
function storm(c,t,v,scene){
  if(scene.sky)c.drawImage(scene.sky,0,0);else sky(c);
  const a=mod(t,5.4),seed=Math.floor(t/5.4);
  if(a<1.6){
    const x=510+noise(seed)*310;
    const alpha=(1-a/1.6)**2;
    c.save();c.globalAlpha=alpha;
    glow(c,x,188,171,'#8bdfff9c');
    const bolt=[x,93,x-18,161,x-4,153,x-60,216,x-21,207,x-87,300,x-63,292,x-100,370];
    line(c,'#adceff55',12,...bolt);line(c,'#c8fcff',4,...bolt);
    line(c,white,1.8,x-36,224,x+9,249,x+11,268,x+92,299);
    line(c,'#c8fcff',1.8,x-65,268,x-129,292,x-138,324,x-170,337);
    c.restore();
  }
  const offset=Math.floor(mod(v*.11,1440));
  for(let i=-offset;i<960;i+=1440){
    if(scene.city)c.drawImage(scene.city,i,0);
    else{c.save();c.translate(i,0);city(c);c.restore();}
  }
  // Railway pylons and suspended power cables.
  for(let x=-mod(v*.36,530)-40;x<1010;x+=530){
    const iron='#263048';
    for(let y=0;y<2;y++){
      c.beginPath();c.moveTo(x,226+y*18);c.quadraticCurveTo(x+265,316+y*24,x+530,226+y*18);
      c.strokeStyle=iron;c.lineWidth=2;c.stroke();
    }
    line(c,iron,6,x-27,437,x,193,x+27,437);
    line(c,iron,5,x-36,232,x+36,232,x,209,x-36,232);
    for(let j=0;j<5;j++){
      const k=6+j*4, y=244+j*33;
      line(c,iron,3,x-k,y,x+k+4,y+33,x-k-4,y+33,x+k,y);
    }
    dot(c,red,x,192,3);glow(c,x,192,14,'#ff5744af');
  }
  box(c,'#101c30',0,471,960,69);
  for(let i=0;i<18;i++){
    const x=i*57-mod(v*1.1,57);
    poly(c,steel,[x,493,x+26,493,x+6,528,x-22,528]);
  }
  box(c,blue,0,501,960,4);box(c,'#49647b',0,505,960,11);
}
function hazardStripe(c,x,y,w,h){
  box(c,gold,x,y,w,h);
  for(let a=0;a<w-12;a+=21)poly(c,ink,[x+a,y+h,x+a+7,y,x+a+16,y,x+a+9,y+h]);
}
function car(c,x,y,w,t,i){
  c.save();c.translate(x,y);
  const axle=480-y;
  for(const a of [66,118,w-118,w-66]){
    dot(c,'#172436',a,axle,31,5);dot(c,'#526780',a,axle,21,4);
    for(let k=0;k<4;k++){
      const r=t*14+k*PI/2;
      line(c,ink,4,a,axle,a+19*cos(r),axle+19*sin(r));
    }
    dot(c,blue,a,axle,7,3);
  }
  const base=axle-13;
  poly(c,'#192941',[0,0,w,0,w-10,base-8,w-36,base,34,base,9,base-10],5);
  for(let a=18;a<w-82;a+=102){
    poly(c,'#3b5270',[a,12,a+94,12,a+85,base-9,a+8,base-9],2);
    box(c,'#182a42',a+12,19,65,base-33);
    if(base>56){
      for(let j=0;j<4;j++)box(c,'#61809a',a+15,23+j*7,55,2);
      box(c,ice,a+19,base-22,17,3);
    }
    dot(c,blue,a+6,18,2);
  }
  const roof=c.createLinearGradient(0,0,0,19);
  roof.addColorStop(0,'#cfe8e8');roof.addColorStop(.26,'#81a6b8');roof.addColorStop(.28,'#395476');roof.addColorStop(1,'#283551');
  box(c,roof,0,0,w,16);
  for(let a=14;a<w-4;a+=42)box(c,ink,a,5,3,11);
  for(const a of [0,w-80]){
    hazardStripe(c,a,1,80,11);
    box(c,red,a+28,19,24,5);glow(c,a+38,21,18,'#ff464565');
  }
  poly(c,ink,[w*.5-43,0,w*.5+43,0,w*.5+33,30,w*.5-33,30]);
  box(c,gold,w*.5-32,3,64,3);
  c.fillStyle='#cee2ef';c.font='bold 14px monospace';c.textAlign='center';
  c.fillText('AX–0'+(i+1),w*.5,22);
  for(let k=0;k<6;k++){
    const r=mod(t*3+k*.382,1);
    line(c,k%2?gold:sun,2,75-100*r,axle+23-35*r*(1-r),60-100*r,axle+22-35*r*(1-r));
  }
  c.restore();
}
function robot(c,p,t){
  c.save();c.translate(p.x,p.y);c.scale(p.face,1);
  const air=!p.grounded,rush=p.dash>0, run=!air && Math.abs(p.vx)>6,step=sin(t*22);
  if(p.safe>0 && sin(t*31)<0)c.globalAlpha=.6;
  if(!air){c.fillStyle='#061425ad';c.beginPath();c.ellipse(0,0,24,4,0,0,tau);c.fill();}
  if(rush){
    for(let i=0;i<6;i++)poly(c,'#66ffefa0',[-9,-9-i*6,-147+33*sin(t*49+i),-10-i*6,-12,-14-i*6]);
  }
  for(const d of [-1,1]){
    const x=air?d*10:run?step*d*14:d*8;
    const y=air?d*5-9:run?-Math.max(0,cos(t*22)*d)*12:0;
    line(c,ink,10,0,-18,x,y-6);
    box(c,ink,x-7,y-10,17,10);box(c,d>0?gold:'#d48727',x-5,y-8,13,5);
    if(air && p.vy<0)poly(c,ice,[x-4,y,x-5,y+15+sin(t*51)*5,x+6,y]);
  }
  c.translate(rush?10:run?3:0,rush?8:run?-Math.abs(step)*3:sin(t*4)*1.3);
  c.rotate(rush?.36:run?.14:air?-.05:0);
  const tip=sin(t*17)*5;
  poly(c,red,[-3,-33,-28,-41,-54,-40+tip,-63,-45+tip,-56,-34+tip,-41,-32+tip,-57,-28+tip,-31,-29,-18,-34,-6,-26],2);
  poly(c,gold,[-12,-31,10,-32,12,-16,5,-11,-10,-14],3);
  box(c,ink,-1,-25,11,7);box(c,ice,2,-23,6,3);
  dot(c,ink,-11,-23,9);dot(c,gold,-11,-23,6);
  line(c,ink,8,-11,-22,-18,-15);dot(c,steel,-18,-15,6,2);
  box(c,darkRed,-13,-35,26,6);box(c,red,-13,-35,25,4);
  line(c,ink,3,-10,-51,-15,-62);dot(c,ice,-15,-62,3,1.5);
  poly(c,gold,[-19,-39,-18,-52,-12,-57,8,-57,17,-52,20,-42,15,-34,-11,-33],3);
  line(c,sun,3,-15,-50,-11,-54,7,-54);
  poly(c,ink,[-7,-49,19,-49,20,-42,15,-37,-4,-37,-9,-41]);
  dot(c,steel,-15,-42,5,2);dot(c,'#9bbed4',-15,-42,2);
  for(const a of [1,12]){
    box(c,ice,a,-46,4,7);box(c,white,a,-46,3,3);
  }
  if(p.swing>0){
    const s=(.3-p.swing)/.3,angle=-.95+1.12*(1-(1-s)**3);
    c.save();c.translate(6,-26);c.rotate(angle);
    c.beginPath();c.arc(0,0,102,-1.13,.05);c.arc(0,0,55,.05,-1.13,true);c.fillStyle='#51ffff68';c.fill();
    c.beginPath();c.arc(0,0,103,-1.1,0);c.lineWidth=5;c.strokeStyle=white;c.stroke();
    poly(c,ice,[10,-6,82,-8,104,-4,88,5,9,5],2);box(c,white,22,-4,65,4);
    box(c,ink,16,-14,8,28);box(c,gold,17,-10,5,20);
    dot(c,gold,10,0,8,3);c.restore();
  }else{
    line(c,ink,8,7,-28,16,-21);dot(c,steel,15,-20,7,3);box(c,ice,12,-22,7,3);
  }
  c.restore();
}
function enemy(c,f,t){
  const boss=f.kind==='boss', charge=f.state==='windup', attack=f.state==='attack';
  const color=charge?gold:attack?white:red,dy=boss?-55:0;
  c.save();c.translate(f.x,f.y);c.scale(f.face,1);
  if(charge || attack){
    const w=f.reach;
    box(c,attack?'#ff3e5466':'#ffc22f45',0,dy-29,w,57);
    line(c,color,3,0,dy+24,w,dy+24,w-10,dy+15);
    if(charge){
      box(c,ink,-18,dy-(boss?85:55),36,7);
      box(c,gold,-18,dy-(boss?85:55),36*(1-f.timer/f.windup),7);
      const y=dy-(boss?93:64);line(c,gold,6,0,y,0,y-13);dot(c,gold,0,y+7,3);
    }else{
      poly(c,red,[16,dy-17,w-20,dy-22,w,dy,w-20,dy+20,16,dy+11],3);
      line(c,white,5,21,dy,w-12,dy);
    }
  }
  if(boss){
    const bob=sin(t*8)*3+(charge?7:0);
    for(const d of [-1,1]){
      line(c,ink,21,d*17,-45,d*29,-13);
      poly(c,steel,[d*26-14,-21,d*26+10,-21,d*26+19,-2,d*26-15,-2],4);
      box(c,red,d*26-10,-9,24,3);
    }
    c.translate(0,bob);
    poly(c,'#5d344d',[-41,-85,-19,-106,20,-108,39,-85,32,-35,0,-23,-35,-33],5);
    poly(c,ink,[-23,-84,39,-84,31,-61,-20,-65]);
    line(c,color,6,-13,-76,11,-69,31,-77);
    for(let d of [-1,1]){
      const x=d*39;
      poly(c,darkRed,[x-18,-83,x+11,-86,x+22,-58,x+13,-36,x-16,-36],4);
      line(c,'#f87273',3,x-16,-79,x+7,-81,x+13,-69);
      dot(c,steel,x,-48,13,4);dot(c,color,x,-48,6);
      poly(c,steel,[d*19,-95,d*43,-127,d*34,-86],4);
    }
    dot(c,ink,4,-47,19);
    dot(c,[0,red,gold,ice][f.phase],4,-47,14);
    dot(c,white,4,-47,7+2*sin(t*12));
    for(let i=0;i<6;i++)box(c,i<f.hp?red:steel,-29+10*i,-133,8,4);
  }else{
    for(const d of [-1,1]){
      const x=d*24;
      poly(c,steel,[d*8,-8,x+d*9,-19,x+d*6,7,d*11,14],3);
      line(c,'#ffb285',2,x-6,-10,x+6,-13);
      poly(c,red,[x-4,9,x+5,9,x,23+5*sin(t*39)]);
      line(c,'#ff5454b0',3,x-16*cos(46*t),-22,x+16*cos(46*t),-22);
    }
    poly(c,'#79284a',[-20,-12,-10,-20,13,-17,22,-8,14,13,2,21,-14,11],3);
    dot(c,ink,4,-1,15);dot(c,color,5,0,10);dot(c,white,6,1,5);
    poly(c,ink,[-13,-11,19,-15,16,-8,0,-4]);
    glow(c,5,0,32,'#ff2a5966');
  }
  if(f.state==='defend')line(c,ice,4,boss?62:32,dy-19,boss?70:38,dy,boss?62:32,dy+19);
  c.restore();
}
function trap(c,h,t){
  const {x,y,w,h:height}=h,l=x-w/2,b=y+height/2;
  const color=h.warning?gold:h.active?red:steel;
  if(h.kind==='press'){
    box(c,ink,x-14,-32,28,y+32);box(c,blue,x-7,-32,7,y+32);
    box(c,ink,l,y-height/2,w,height);box(c,steel,l+4,y-height/2+4,w-8,height-19);
    hazardStripe(c,l,b-12,w,12);
    for(let j=0;j<2;j++)line(c,color,6,x-17,y-18+j*13,x,y-10+j*13,x+17,y-18+j*13);
    if(h.warning)box(c,'#ffad3550',l,b,w,420-b);
  }else{
    box(c,ink,l,b-11,w,12);box(c,color,l+4,b-8,w-8,6);
    if(h.active || h.warning){
      box(c,h.active?'#ff33684d':'#ffce4444',l,b-height,w,height);
      if(h.active){
        for(let i=0;i<2;i++)line(c,i?white:red,i?3:7,x,b-10,x-14*sin(t*55),y+9,x+11*cos(t*34),y-6,x,b-height);
      }else line(c,gold,4,l,b-height,l+w,b-height);
    }
  }
}
function markers(c,s,t){
  const x=s.checkpointX,color=s.checkpoint?ice:gold;
  line(c,ink,7,x,420,x,310);
  poly(c,color,[x,310,x-71,315+5*sin(t*9),x-52,331,x-76,349,x,341],3);
  line(c,ink,4,x-38,326,x-31,332,x-18,319);
  const a=s.exit,signal=s.foes.some(f=>f.kind==='boss')?red:ice;
  box(c,ink,a-48,252,95,166);box(c,steel,a-39,263,78,155);
  box(c,ink,a-33,287,66,131);
  for(let i=0;i<3;i++)line(c,signal,6,a-19+15*i,331,a-6+15*i,344,a-19+15*i,357);
  box(c,signal,a-28,270,56,7);
}
export function draw(ctx,state){
  const c=ctx,s=state,t=s.time,p=s.p;
  let scene=scenes.get(c);
  if(!scene){
    scene={sky:cache(c,960,sky),city:cache(c,1440,city),last:0,fx:[]};
    scenes.set(c,scene);
  }
  if(t<scene.last)scene.fx=[];
  scene.last=t;
  const slow=reduced?.matches;
  const v=s.camera+(slow?0:t*310);
  c.save();
  c.lineJoin='round';c.lineCap='round';
  storm(c,slow?0:t,v,scene);
  c.translate(-s.camera,0);
  s.platforms.forEach(([x,y,w],i)=>{
    if(x<s.camera+1100 && x+w>s.camera-100)car(c,x,y,w,t,i);
  });
  markers(c,s,t);
  for(const h of s.hazards)trap(c,h,t);
  for(const f of s.foes){
    if(f.x<s.camera+1140 && f.x>s.camera-180)enemy(c,f,t);
  }
  for(const b of s.shots){
    glow(c,b.x,b.y,35,'#ff3159ac');
    line(c,red,13,b.x,b.y,b.x-Math.sign(b.vx)*19,b.y);dot(c,sun,b.x,b.y,6);
  }
  robot(c,p,t);
  for(const e of s.events??[]){
    if(['hit','hurt','jump','parry','checkpoint','dash'].includes(e)){
      const attack=e==='hit'||e==='parry',x=p.x+(attack?p.face*66:0),y=p.y-(attack?28:0);
      scene.fx.push({x,y,born:t,color:e==='hurt'?red:attack?gold:ice});
    }
  }
  scene.fx=scene.fx.filter(f=>t-f.born<.32);
  for(const f of scene.fx){
    const u=(t-f.born)/.32;
    c.globalAlpha=1-u;
    for(let i=0;i<13;i++){
      const a=i*2.39,r=(35+noise(i)*63)*u;
      line(c,f.color,3,f.x+r*cos(a),f.y+r*sin(a)+u*u*37,f.x+(r+12)*cos(a),f.y+(r+12)*sin(a)+u*u*37);
    }
  }
  c.restore();
  if(!slow){
    c.save();
    c.beginPath();
    for(let i=0;i<86;i++){
      const x=mod(noise(370+i)*1030-t*755,1030)-52, y=mod(noise(861+i)*565+t*435,565)-18;
      c.moveTo(x,y);c.lineTo(x+13+(i%7)*3,y-10);
    }
    c.strokeStyle='#bcdeff48';c.lineWidth=1;c.stroke();c.restore();
  }
}
