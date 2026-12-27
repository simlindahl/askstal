// Åskstål • simulation coordinates are in logical pixels, 960 × 540.
// Nothing here advances the simulation. Even wind and rain stop when the player pauses.
const ink='#0b1626', steel='#344961', blue='#86aecc', gold='#ffc22f', sun='#fff195',
      ice='#5ffff1', white='#f4ffff', red='#ff384f', darkRed='#921b3d';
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
  bands(c,[[0,'#100e30'],[.28,'#44278a'],[.48,'#9952bf'],[.61,'#ff92bc'],[.76,'#602470'],[1,'#151337']]);
  glow(c,637,228,275,'#ff68fd68');
  // Ink washes with a stepped rim and dry brush hatching.
  for(let layer=0;layer<4;layer++){
    const color=['#522991','#301763','#201449','#0f0b2d'][layer];
    const g=c.createLinearGradient(0,0,0,216-layer*40);
    g.addColorStop(0,'#0e0a2b');g.addColorStop(1,color);
    for(let x=0;x<960;x+=3){
      const k=x+layer*151;
      const y=Math.round((185-layer*41+26*sin(k*.012)+12*sin(k*.038)+4*sin(k*.16)+noise(k)*9)/3)*3;
      box(c,g,x,0,3,y);
      box(c,color+'a0',x-24,y+3,28,2);
      if(noise(k)>.48)line(c,'#dca2ff24',1,x,y-4,x+21,y-20);
    }
  }
  for(let i=0;i<320;i++){
    const x=noise(i)*990,y=noise(i+120)*264;
    line(c,'#b7acff20',1,x,y,x-9,y+19);
  }
}
function horizon(c){
  // Separate slow-moving skyline, seamless every 960 px.
  for(let i=0;i<48;i++){
    const x=i*20,y=220+Math.floor(noise(i)*65);
    const color=i%3?'#46226794':'#56298294';
    box(c,color,x,y,20,325-y);
    box(c,color,x+5,y-12,9,12);
    if(i%3===0)box(c,color,x+12,y-39,2,27);
    for(let j=0;j<12;j++)if(noise(i*12+j)>.5)
      box(c,j%3?'#cc88e4':'#ffc6a5',x+4+j%2*8,y+6+Math.floor(j/2)*8,4,2);
  }
}
function city(c){
  for(let i=0;i<8;i++){
    const x=i*180+30,y=254+Math.floor(noise(i+9)*64);
    if(i%3===1){
      // An overhead gantry and crane break up the smokestacks.
      const iron='#362055';
      line(c,iron,6,x,y,x+12,y-121,x+28,y);
      line(c,iron,3,x-26,y-80,x+12,y-121,x+126,y-80);
      box(c,iron,x-29,y-81,165,8);box(c,iron,x-25,y-92,21,24);
      line(c,iron,2,x+91,y-79,x+91,y-27,x+106,y-27,x+106,y-79);
      box(c,iron,x+81,y-27,36,15);box(c,'#dd70ae',x+84,y-25,30,2);
      dot(c,'#ff699f',x+12,y-121,2);
    }else for(let j=0;j<2+i%2;j++){
      const a=x+j*23,b=y-37-Math.floor(noise(i*3+j)*86);
      const wind=1.1+noise(i*8+j);
      for(let n=0;n<28+noise(j+i)*23;n++){
        const r=4+noise(n+i)*n*.54;
        const drift=sin(n*.27+i+j)*4+noise(n+j)*5;
        box(c,'#cf9aff12',Math.floor(a+6+n*wind-r+drift),Math.floor(b-n*1.6+drift),r*2,r*1.5);
      }
      box(c,'#201643',a,b,13,y-b);
      box(c,'#654082',a+2,b,3,y-b);
      for(let h=b;h<y;h+=22)box(c,'#130e33',a-2,h,17,4);
      box(c,'#fc477f',a,b+5,13,3);
      glow(c,a+6,b+6,15,'#ff33768a');
    }
    const w=98+Math.floor(43*noise(i+80));
    box(c,'#251544',x-18,y,w,396-y);
    box(c,'#150e33',x-10,y-7,65,8);
    box(c,'#a45298',x-18,y,w,2);
    for(let j=0;j<10;j++)box(c,'#ffb353',x-9+j*9,y+8,5,7);
    glow(c,x+35,y+11,54,'#ff6d4533');
  }
  const fog=c.createLinearGradient(0,242,0,395);
  fog.addColorStop(0,'#8e5ad000');fog.addColorStop(1,'#763badaf');
  box(c,fog,0,242,1440,154);
  // Railway arches and the lower harbour.
  for(let x=0;x<1440;x+=120){
    box(c,'#22183f',x,321,120,14);
    box(c,'#171032',x,311,120,2);
    for(let i=0;i<120;i+=15)box(c,'#171032',x+i,312,2,10);
    c.beginPath();c.moveTo(x,333);c.lineTo(x,410);c.lineTo(x+10,410);
    c.bezierCurveTo(x+10,316,x+110,316,x+110,410);
    c.lineTo(x+120,410);c.lineTo(x+120,333);c.fillStyle='#22183f';c.fill();
    box(c,'#ff76da',x+3,318,12,3);glow(c,x+9,319,17,'#ff27cd99');
    for(let i=0;i<6;i++)line(c,'#48246a',1,x+20*i,334,x+20*i+8,323);
  }
  box(c,'#241643',0,394,1440,146);
  for(let i=0;i<1300;i++){
    const x=Math.floor(noise(i)*1440),y=394+Math.floor(noise(i+277)*80);
    box(c,['#42dfff77','#fe58ce80','#9254c76a','#120a2c'][Math.floor(x/54)%4],x,y,3+noise(i+55)*38,2);
  }
}

function express(c){
  for(let i=0;i<5;i++){
    const x=64+72*i;
    box(c,'#1c1540',x,7,70,19);
    box(c,'#752d86',x,7,70,2);
    box(c,'#b63290',x,21,70,2);
    for(let j=0;j<7;j++)box(c,'#da9698',x+4+j*9,13,6,4);
  }
  poly(c,'#1c1540',[26,26,38,12,64,7,67,26]);
  line(c,'#a673b5',3,35,18,47,14,59,14);
  poly(c,'#ffcd923b',[32,21,1,16,1,25]);
  glow(c,33,21,21,'#ffd7a2c8');box(c,'#ffe9b7',31,20,7,2);
  line(c,'#df4ba2',2,422,21,455,21);
}
function tower(c){
  dot(c,'#17112f',72,300,63);
  for(const rx of [25,47,62]){
    c.beginPath();c.ellipse(72,300,rx,63,0,PI,tau);c.strokeStyle='#5e3678';c.lineWidth=2;c.stroke();
  }
  box(c,'#17112f',64,228,16,12);box(c,'#25153d',71,207,3,23);
  glow(c,72,206,14,'#ff398fc9');dot(c,'#ffc1ec',72,206,2);
  box(c,'#16112c',8,290,128,180);
  for(let j=0;j<9;j++){
    const x=12+j*14;
    box(c,'#342457',x,289,11,166);
    for(let y=301;y<437;y+=13)if(noise(x+y)>.32)
      box(c,y<342?'#4cdef4':'#ffac55',x,y,9,9);
    box(c,'#16112c',x,273,2,16);
  }
  for(const y of [286,345,422]){
    box(c,'#16112c',3,y-4,138,12);
    box(c,'#fd4eb5',6,y,132,3);
    box(c,'#ffe8ff',27,y,23,2);
    box(c,'#16112c',8,y-14,128,2);
    glow(c,44,y,44,'#ff27b04d');
  }
  glow(c,74,317,66,'#10faff44');
}
function cache(c,w,paint,h=540){
  const sheet=c.canvas.ownerDocument?.createElement('canvas');
  if(!sheet)return null;
  sheet.width=w;sheet.height=h;
  paint(sheet.getContext('2d'));return sheet;
}
function storm(c,t,v,scene){
  if(scene.sky)c.drawImage(scene.sky,0,0);else sky(c);
  const a=mod(t,5.4),seed=Math.floor(t/5.4);
  if(a<2.1){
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
        if(typeof Path2D==='undefined')return points;
        const bolt=new Path2D();
        bolt.moveTo(x,113);
        for(let i=2;i<points.length;i+=2)bolt.lineTo(points[i],points[i+1]);
        return bolt;
      });
    }
    for(const [branch,bolt] of scene.bolts.entries()){
      for(const [w,color] of [[17,'#a834ff37'],[7,'#ec71ff91'],[2,white]])
      {
        const width=branch===2?w*.55:w;
        if(Array.isArray(bolt))line(c,color,width,...bolt);
        else{c.strokeStyle=color;c.lineWidth=width;c.stroke(bolt);}
      }
    }
    c.restore();
  }
  scene.horizon??=cache(c,960,horizon,330);
  for(let i=-mod(v*.037,960);i<960;i+=960){
    if(scene.horizon)c.drawImage(scene.horizon,i,0);
    else{c.save();c.translate(i,0);horizon(c);c.restore()}
  }
  const offset=mod(v*.11,1440);
  for(let i=-offset;i<960;i+=1440){
    if(scene.city)c.drawImage(scene.city,i,0);
    else{c.save();c.translate(i,0);city(c);c.restore();}
  }
  const trainX=1024-mod(v*.11+t*445,3500);
  if(trainX<960 && trainX>-460){
    scene.express??=cache(c,460,express,28);
    if(scene.express)c.drawImage(scene.express,trainX,294);
    else{c.save();c.translate(trainX,294);express(c);c.restore()}
  }
  c.save();
  for(let x=46-mod(v*.36,640);x<960;x+=640){
    if(x < -144)continue;
    if(scene.tower)c.drawImage(scene.tower,x,0);
    else{c.save();c.translate(x,0);tower(c);c.restore();}
  }
  c.restore();
  // Blue storm light and harbour mist keep the game silhouettes distinct.
  if(!scene.mist){
    const fog=c.createLinearGradient(0,170,0,456);
    fog.addColorStop(0,'#2e164500');
    fog.addColorStop(.55,'#30134a59');
    fog.addColorStop(1,'#17113677');
    scene.mist=fog;
  }
  box(c,scene.mist,0,170,960,301);
  if(a<1.6 && !reduced?.matches)glow(c,365+noise(seed)*450,170,345,'#b177ff'+Math.round(75*(1-a/1.6)**2).toString(16).padStart(2,'0'));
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
function car(c,x,y,w,t,i,camera){
  const left=camera-x-16, right=camera-x+960+16;
  c.save();c.translate(x,y);
  const axle=480-y, base=axle+8, violet='#373053', shadow='#100c23';
  for(const a of [64,115,w-115,w-64]){
    if(a+32<left || a-32>right)continue;
    dot(c,shadow,a,axle,28,5);dot(c,violet,a,axle,22,3);
    for(let k=0;k<4;k++){
      const r=t*14+k*PI/2;
      line(c,shadow,4,a,axle,a+19*cos(r),axle+19*sin(r));
    }
    dot(c,'#f6868e',a,axle,7,3);
  }

  // Cache only the static metalwork. Wheels, wet highlights and sparks use game time.
  function body(g){
    box(g,shadow,0,0,w,base);
    box(g,violet,4,13,w-8,base-17);
    box(g,'#f59823',8,base-7,w-16,3);
    const count=Math.floor((w-64)/132), step=(w-64)/count;
    const light=g.createLinearGradient(0,20,0,base-13);
    light.addColorStop(0,'#e45c25');light.addColorStop(.52,'#fff78c');light.addColorStop(1,'#ff912a');
    for(let j=0;j<count;j++){
      const a=Math.round(32+j*step), glass=Math.floor(step)-48;
      const bottom=base-13, h=bottom-20;
      box(g,shadow,a-4,16,glass+8,h+8);
      box(g,light,a,20,glass,h);
      box(g,'#ffbd50',a,23,glass,2);
      for(let k=0;k<8;k++){
        const size=Math.round(noise(j*8+k)*h*.52);
        box(g,'#9b341766',a+k*glass/8,bottom-size,glass/8,size);
      }
      const frame='#60243b';
      box(g,frame,a+16,20,3,h);box(g,frame,a,26,glass,2);
      if((j+i)%2){
        const radius=Math.min(19,h*.43);
        g.save();
        g.translate(a+glass*.64,bottom);
        for(let tooth=0;tooth<7;tooth++){
          g.rotate(PI/8);
          box(g,frame,-radius-3,-2,6,4);
        }
        g.beginPath();g.arc(0,0,radius,PI,tau);
        g.strokeStyle=frame;g.lineWidth=4;g.stroke();
        line(g,frame,3,0,0,0,-radius);
        g.restore();
      }else{
        const lamp=a+glass-17;
        box(g,frame,lamp,20,2,h*.33);
        poly(g,frame,[lamp,19+h*.33,lamp+7,25+h*.33,lamp-7,25+h*.33]);
        box(g,white,lamp-2,25+h*.33,5,2);
      }
      const vent=a+glass+11;
      box(g,shadow,vent-4,15,32,base-16);
      box(g,'#524870',vent-2,16,28,base-19);
      box(g,shadow,vent,18,24,base-24);
      for(let r=29;r<base-8;r+=5)box(g,'#736797',vent+2,r,19,2);
      box(g,'#ff663f',vent+5,20,14,5);
      box(g,'#ffeb96',vent+6,21,12,3);
    }
    for(const a of [6,w-23]){
      box(g,shadow,a,15,17,base-16);
      box(g,'#786c9a',a+4,18,4,base-24);
      for(let r=20;r<base-6;r+=16)box(g,'#ac98c7',a+1,r,13,3);
    }
    box(g,'#73678e',1,4,w-2,8);
    for(let j=20;j<w-88;j+=124)hazardStripe(g,j,5,78,7);
    for(let j=10;j<w-4;j+=62){
      dot(g,shadow,j,8,3);box(g,'#cebedf',j-1,6,2,2);
    }
    box(g,'#d7c6ff',1,0,w-2,2);
    for(let j=0;j<w/3;j++){
      const a=Math.floor(noise(j)*w), r=Math.floor(noise(j+52)*14);
      box(g,j%3?'#1e163477':'#fff9e6aa',a,r,1+j%4,1);
    }
  }
  const cars=scenes.get(c).cars??=[];
  let sheet=cars[i];
  if(!sheet || sheet.width!==w || sheet.height!==base){
    sheet=c.canvas.ownerDocument?.createElement('canvas');
    if(sheet){
      sheet.width=w;sheet.height=base;
      body(sheet.getContext('2d'));cars[i]=sheet;
    }
  }
  if(sheet)c.drawImage(sheet,0,0);else body(c);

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
function robot(c,p,t,motion={}){
  const {mode,landing=0,hurt=0,parry=0}=motion;
  const won=mode==='won',lost=mode==='lost',done=won||lost;
  c.save();c.translate(p.x,p.y);c.scale(p.face,1);
  const air=!p.grounded&&!done, rush=p.dash>0&&!done;
  const run=air||done?0:motion.run??0;
  const stride=mod(motion.distance??0,124);
  const step=cos(tau*(stride+5)/124),idle=sin(t*3);
  const slash=p.swing>0&&!done, swing=slash?1-p.swing/.30:0;
  const combo=p.combo || 1, thrust=combo===3, pull=sin(PI*swing);
  const recoil=done?0:hurt, crouch=lost?10:landing*7;
  const liftOff=air?Math.max(-1,Math.min(1,-p.vy/620)):0;
  const shadow='#ad510f', amber='#ed8a12', cyan='#00ddff';
  if(!done && p.safe>0 && !reduced?.matches && sin(t*21)<0)c.globalAlpha*=.68;
  if(!air){c.fillStyle='#061425ad';c.beginPath();c.ellipse(0,0,24,4,0,0,tau);c.fill();}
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
    const x=rush?d*10-8:air?d*16:rest+(footX-rest)*run;
    const y=rush?-4:air?(d>0?-11-5*liftOff:-5+3*liftOff):footY*run;
    // Two 13 px segments. Blend back to the authored poses at rest and in the air.
    const hip=-18+crouch, dy=y-6-hip, length=Math.hypot(x,dy);
    const arc=Math.sqrt(Math.max(0,169-length*length/4))/Math.max(length,1);
    // A little of the authored bend keeps the knee below the jacket on recovery.
    const weight=rush?0:.72*run*(1-crouch/10);
    const knee=(x*.52+5+crouch*.45-y*.25)*(1-weight)+(x*.5+dy*arc)*weight;
    const bend=(y*.55-12+crouch*.4)*(1-weight)+(hip+dy*.5-x*arc)*weight;
    line(c,ink,8,0,-18+crouch,knee,bend,x,y-6);
    line(c,blue,2,knee,bend,x,y-6);
    dot(c,steel,knee,bend,3,1.5);
    c.save();c.translate(x,y-5);
    c.rotate(rush?-.9:air?(d>0?-.48:-.95):y*.05);
    poly(c,d>0?gold:amber,[-6,-6,3,-7,4,-3,10,0,10,4,-7,4],2);
    line(c,ink,2,-6,4,10,4);line(c,sun,1.5,4,-2,8,0);
    if(air && p.airJump && liftOff>0){
      const flame=10+(21+5*sin(t*53))*liftOff;
      glow(c,0,9,16,'#00deffb0');
      poly(c,cyan,[-6,5,-4,flame,5,5]);
      poly(c,white,[-3,5,-2,flame*.7,3,5]);
    }
    c.restore();
  }
  const lean=(lost?.22:won?-.16:rush?.39:air?-.08*liftOff:(motion.lean??0))
    +pull*(thrust?.18:.08)-recoil*.35;
  const bounce=air||done?0:idle*(1-run)+run*(2.15*cos(tau*(stride-17)/62)-1.5);
  // Rotate from the pelvis: the scarf, shoulders and head follow the hips.
  c.translate(rush?6:-recoil*4,-16+crouch+bounce+(rush?5:0));
  c.rotate(lean);c.scale(1+landing*.07,1-landing*.08+.055*liftOff);
  c.translate(0,16);
  // Two loose scarf ends trail the collar, with a delayed wave at the tip.
  const flutter=mode==="title"?t*6:(motion.flutter??t*6);
  const wave=sin(flutter)*4,tip=sin(flutter-1.6)*6;
  const lift=air?liftOff*14:rush?-6:lost?18:2-8*run;
  for(const d of [-1,1]){
    c.save();c.translate(-8,-33);c.rotate(d*.10-lean*.8);
    const y=tip+lift+d*3;
    poly(c,d<0?'#ff1749':'#b40441',[0,-3,-16,wave-6,-30,wave-4,-44,y-6,-62,y-5,-51,y,-57,y+4,-41,y+1,-30,wave+4,-14,wave+2,0,4],1.7);
    line(c,'#710e39',1.5,-11,wave,-27,wave+1,-41,y-3);
    c.restore();
  }
  poly(c,amber,[-12,-31,10,-32,12,-16,5,-11,-10,-14],3);
  poly(c,gold,[-6,-29,10,-30,9,-18,0,-16]);
  box(c,ink,-1,-25,11,7);box(c,ice,2,-23,6,3);
  glow(c,5,-22,11+idle*3,'#01fffa78');
  const arm=slash?-5*pull:-step*run*10;
  line(c,ink,9,-9,-26,-20+arm,-23,-24+arm,-17);
  dot(c,gold,-13,-25,6,2);dot(c,steel,-24+arm,-17,5,2);
  line(c,amber,3,-27+arm,-19,-22+arm,-21);
  poly(c,'#fa123e',[-16,-37,13,-35,12,-29,0,-28,-14,-32],2);

  c.save();
  c.translate(0,-34);
  c.rotate(lost?.32:won?-.18:-lean*.5+.035*sin(t*3));
  c.translate(0,34);
  // Swept helmet, inset visor and brass pivot.
  poly(c,ink,[-17,-50,-9,-56,19,-49,17,-34,11,-31,-12,-35],2);
  poly(c,shadow,[-19,-54,-4,-53,-9,-36,-16,-37],2);
  poly(c,amber,[-8,-63,6,-57,16,-51,-7,-53],2);
  line(c,sun,1.5,-6,-62,5,-57,12,-52);
  poly(c,gold,[-25,-60,-5,-56,12,-51,21,-45,-5,-48,-11,-41,-18,-45],2.5);
  poly(c,amber,[-21,-55,-10,-51,-7,-47,-13,-43,-18,-47]);
  line(c,sun,2,-18,-58,-3,-54,13,-49);
  dot(c,ink,-19,-55,1.3);
  dot(c,amber,-12,-43,7,2);dot(c,cyan,-12,-43,4,1.5);dot(c,white,-13,-44,1.5);
  for(const x of [1,11]){
    if(lost||recoil>.55||mod(t,3.8)>3.67)line(c,lost?red:cyan,2,x-1,-40,x+3,-40);
    else{
      line(c,cyan,4,x+1,-43,x,-37);
      line(c,white,1.5,x+1,-43,x,-39);
    }
  }
  c.restore();
  if(slash || won){
    // Downstroke, rising cut, then a short piston thrust.
    const side=combo===2?-1:1;
    const cut=side*(-.48+.65*(1-(1-swing)**4));
    const angle=won?-1.03:thrust?-.04:air?cut:Math.min(.15,cut);
    c.save();c.translate(6,-26);c.rotate(angle-lean);
    const extension=thrust?.73+.27*pull:1;
    c.scale((rush?.84:1-run*.09)*extension,side);
    if(!won && !thrust){
      c.save();c.globalAlpha*=.28+.72*pull;
      if(side<0 && !air)c.scale(1,.50);
      poly(c,'#0adcf863',[22,-5,9,-36,53,-30,90,-18,105,0,80,5]);
      for(const [color,width] of [[cyan,6],[white,2]]){
        c.beginPath();c.moveTo(20,-36);c.quadraticCurveTo(89,-31,102,0);
        c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
      line(c,ice,1,7,-42,45,-39,63,-34);
      c.restore();
    }else if(!won){
      for(const d of [-1,1])poly(c,ice,[23,d*16,94,d*10,54,d*15]);
      glow(c,91,0,22,'#43fbff99');
    }
    const edge=parry>0?gold:cyan;
    poly(c,edge,[10,-6,82,-8,104,-4,88,5,9,5],2);box(c,white,22,-4,65,4);
    box(c,ink,16,-11,7,22);box(c,ice,18,-8,3,16);
    dot(c,gold,10,0,7,2);c.restore();
  }else{
    const handX=lost?14:rush?-13:16-arm, handY=lost?-20:rush?-14:-23+arm*.45;
    line(c,ink,8,7,-28,handX,handY);dot(c,steel,handX,handY,7,3);
    box(c,ice,handX-3,handY-2,7,3);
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
  const wind=charge?Math.max(0,1-f.timer/f.windup):0;
  const strike=attack?sin(PI*f.timer/.24):0;
  if(boss){
    const walking=['patrol','chase','return'].includes(f.state);
    const beat=t*(f.state==='chase'?10+f.phase*2:8);
    const bob=walking?-Math.abs(sin(beat))*5:wind*10;
    const core=[0,red,gold,ice][f.phase];
    for(const d of [-1,1]){
      line(c,ink,21,d*17,-45,d*29,-13);
      dot(c,steel,d*23,-28,9,3);
      c.save();
      if(walking)c.translate(d*14*sin(beat),-11*Math.max(0,d*cos(beat)));
      poly(c,steel,[d*26-14,-21,d*26+10,-21,d*26+19,-2,d*26-15,-2],4);
      box(c,red,d*26-10,-9,24,3);
      line(c,blue,2,d*26-10,-18,d*26+6,-18);
      c.restore();
    }
    c.translate(strike*9-wind*6,bob);
    poly(c,'#5d344d',[-41,-85,-19,-106,20,-108,39,-85,32,-35,0,-23,-35,-33],5);
    poly(c,'#935775',[-37,-86,-19,-104,18,-106,30,-93,-8,-98]);
    line(c,'#db96bf',2,-32,-90,-17,-102,16,-103);
    poly(c,ink,[-23,-84,39,-84,31,-61,-20,-65]);
    line(c,color,6,-13,-76,11,-69,31,-77);
    for(let d of [-1,1]){
      const x=d*39;
      c.save();c.translate(d>0?strike*18-wind*8:0,walking?d*sin(beat)*4:-wind*6);
      poly(c,darkRed,[x-18,-83,x+11,-86,x+22,-58,x+13,-36,x-16,-36],4);
      line(c,'#f87273',3,x-16,-79,x+7,-81,x+13,-69);
      dot(c,steel,x,-48,13,4);dot(c,color,x,-48,6);
      line(c,blue,2,x-8,-51,x-5,-56,x+1,-58);
      c.restore();
      poly(c,steel,[d*19,-95,d*43,-127,d*34,-86],4);
    }
    dot(c,ink,4,-47,19);
    dot(c,core,4,-47,14);
    glow(c,4,-47,26+wind*12,core+'88');
    for(let i=0;i<6;i++){
      const a=i*PI/3+t*f.phase;
      line(c,core,2,4+16*cos(a),-47+16*sin(a),4+16*cos(a+.4),-47+16*sin(a+.4));
    }
    dot(c,white,4,-47,7+2*sin(t*12));
    for(let i=0;i<6;i++)box(c,i<f.hp?red:steel,-29+10*i,-133,8,4);
  }else{
    // Hinged wings fold back as the drone winds up.
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.translate(11,-3);
      c.rotate(charge?-.18-.62*wind:attack?.48*strike:sin(t*10+(f.id??0))*.28);
      line(c,ink,6,0,2,9,-5,13,-4);
      poly(c,'#281438',[6,-5,12,-14,28,-6,37,11,22,1,25,9,12,1],2);
      poly(c,'#755180',[8,-6,12,-13,28,-5,20,-6]);
      line(c,'#fa0057',3,13,-7,25,-2,30,3);
      line(c,'#ffb8de',1,14,-8,25,-3);
      c.restore();
    }
    poly(c,'#341841',[-19,-2,-10,-14,-15,-24,1,-17,18,-22,11,-13,20,0,2,21],2.5);
    poly(c,'#856999',[-12,-21,0,-15,14,-20,4,-11,-4,-11]);
    poly(c,ink,[-16,-1,0,-14,18,0,2,18]);
    line(c,'#f5266c',1.5,-13,2,2,16,15,2);
    const lens=f.state==='patrol'?sin(t*4+(f.id??0))*3:3;
    dot(c,'#8e123a',lens,0,10,2);dot(c,color,lens,0,7+wind*2);dot(c,white,lens,0,4);
    glow(c,3,0,23,charge?'#ffa72a77':'#ff005777');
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
function burst(c,fx,t,slow){
  const u=(t-fx.born)/fx.life;
  const {kind,x,y}=fx,boss=kind==='bossKill',debris=boss||kind==='kill';
  const splash=kind==='land'||kind==='jump';
  const size=slow ? .5:boss?2.1:1;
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
    const px=splash?(i%2?1:-1)*r*.8:r*cos(a);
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
function feedback(c,s,scene,slow){
  const {p,time:t,events=[]}=s;
  if(t<scene.last || events.includes('fall') || scene.mode==='title'&&s.mode!=='title'){
    scene.fx=[];scene.trail=[];scene.parry=-1;scene.shake=-1;
  }
  scene.mode=s.mode;
  scene.last=t;
  scene.trail??=[];
  scene.trail=scene.trail.filter(f=>t-f.time<.14);
  if(slow)scene.trail=[];
  if(!slow && p.dash>0 && t-(scene.trail.at(-1)?.time??-1)>.022)
    scene.trail.push({p,time:t});
  for(const kind of events){
    const debris=kind==='kill'||kind==='bossKill';
    if(kind==='hit' && (events.includes('kill')||events.includes('bossKill')))continue;
    if(!debris && !['hit','hurt','jump','parry','checkpoint','dash','land'].includes(kind))continue;
    const contact=debris || kind==='hit';
    const x=contact && s.impact?s.impact.x:p.x+(kind==='parry'?p.face*54:0);
    const y=contact && s.impact?s.impact.y:p.y-(['jump','land'].includes(kind)?0:28);
    if(kind==='parry')scene.parry=t;
    if(kind==='bossKill' || kind==='hurt'){
      scene.shake=t;
      scene.strength=kind==='bossKill'?2:1;
    }
    scene.fx.push({x,y,kind,born:t,life:debris ? .66:.29,
      color:kind==='hurt'?red:contact?gold:kind==='land'?'#9aeaff':ice});
  }
  scene.fx=scene.fx.filter(f=>t-f.born<f.life);
  const age=t-scene.shake;
  if(!slow && age>=0 && age<.17){
    const d=scene.strength*sin(PI*age/.17)**2;
    c.translate(480+d*cos(age*58),270+d*sin(age*65));
    c.scale(1+d/260,1+d/260);c.translate(-480,-270);
  }
  return {mode:s.mode,run:s.run,distance:s.distance,lean:s.lean,flutter:s.flutter,landing:(p.landing||0)/.12,
    hurt:(p.hurt||0)/.16,parry:Math.max(0,1-(t-(scene.parry??-1))/.2)};
}
export function draw(ctx,state){
  const c=ctx,s=state,t=s.time,p=s.p;
  let scene=scenes.get(c);
  if(!scene){
    scene={tower:cache(c,144,tower),sky:cache(c,960,sky),city:cache(c,1440,city),last:0,fx:[]};
    scenes.set(c,scene);
  }

  const slow=reduced?.matches;
  const v=s.camera+(slow?0:t*195);
  c.save();
  c.lineJoin='round';c.lineCap='round';
  const motion=feedback(c,s,scene,slow);
  storm(c,slow?0:t,v,scene);
  c.translate(-s.camera,0);
  s.platforms.forEach(([x,y,w],i)=>{
    if(s.assist===i){
      support(c,x,y,-1,s.extension,t);
      support(c,x+w,y,1,s.extension,t);
    }
    if(x<s.camera+1100 && x+w>s.camera-100)car(c,x,y,w,t,i,s.camera);
  });
  markers(c,s,t);
  for(const h of s.hazards)if(h.x+h.w>s.camera && h.x-h.w<s.camera+960)trap(c,h,t);
  for(const f of s.foes){
    if(f.x<s.camera+1140 && f.x>s.camera-180)enemy(c,f,t);
  }
  for(const b of s.shots){
    if(b.x<s.camera-40 || b.x>s.camera+1000)continue;
    glow(c,b.x,b.y,35,'#ff3159ac');
    line(c,red,13,b.x,b.y,b.x-Math.sign(b.vx)*19,b.y);dot(c,sun,b.x,b.y,6);
  }
  for(const ghost of scene.trail){
    if(ghost.time===t)continue;
    c.save();c.globalAlpha=.48*(1-(t-ghost.time)/.14);
    robot(c,ghost.p,ghost.time,motion);c.restore();
  }
  robot(c,p,t,motion);
  for(const fx of scene.fx)burst(c,fx,t,slow);
  c.restore();
  if(!slow){
    c.save();
    c.beginPath();
    for(const drop of rain){
      const x=mod(drop.x-t*565,1030)-52, y=mod(drop.y+t*435,565)-18;
      c.moveTo(x,y);c.lineTo(x+drop.length,y-10);
    }
    c.strokeStyle='#bcdeff48';c.lineWidth=1;c.stroke();c.restore();
  }
}
