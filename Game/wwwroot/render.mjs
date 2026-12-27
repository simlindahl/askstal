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
  bands(c,[[0,'#100e30'],[.29,'#412277'],[.52,'#9651c6'],[.64,'#ff87be'],[.75,'#602470'],[1,'#151337']]);
  glow(c,640,255,262,'#fc46ff48');
  // Break the cloud edges into small stepped brush strokes.
  for(let layer=0;layer<4;layer++){
    const color=['#7038a1','#462583','#291855','#141133'][layer];
    for(let x=0;x<960;x+=4){
      const k=x+layer*151;
      const y=Math.round((205-layer*46+24*sin(k*.016)+12*sin(k*.041)+6*sin(k*.16)+noise(k)*8)/3)*3;
      box(c,color,x,0,4,y);
      box(c,color+'88',x-24,y+6,28,2);
    }
  }
  for(let i=0;i<320;i++){
    const x=noise(i)*990,y=noise(i+120)*264;
    line(c,'#b7acff20',1,x,y,x-9,y+19);
  }
}
function city(c){
  for(let i=0;i<48;i++){
    const x=i*30,y=254+Math.floor(noise(i)*70);
    box(c,'#46236b',x,y,31,540-y);
    box(c,'#46236b',x+5,y-12,9,13);
    for(let j=0;j<8;j++)if(noise(i*8+j)>.45)
      box(c,j%3?'#ae54ae':'#ffb291',x+4+j%2*12,y+6+Math.floor(j/2)*10,6,4);
  }
  for(let i=0;i<8;i++){
    const x=i*180+30,y=266+Math.floor(noise(i+9)*61);
    for(let j=0;j<3;j++){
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
    box(c,'#251544',x-18,y,110,540-y);
    box(c,'#150e33',x-10,y-7,65,8);
    for(let j=0;j<10;j++)box(c,'#ffb353',x-9+j*9,y+8,5,7);
    glow(c,x+35,y+11,54,'#ff6d4533');
  }
  // Railway arches and the lower harbour.
  for(let x=0;x<1440;x+=120){
    box(c,'#22183f',x,321,120,14);
    box(c,'#171032',x,311,120,2);
    for(let i=0;i<120;i+=15)box(c,'#171032',x+i,312,2,10);
    c.beginPath();c.moveTo(x,333);c.lineTo(x,410);c.lineTo(x+10,410);
    c.bezierCurveTo(x+10,316,x+110,316,x+110,410);
    c.lineTo(x+120,410);c.lineTo(x+120,333);c.fillStyle='#22183f';c.fill();
    box(c,'#ff76da',x+3,318,12,3);glow(c,x+9,319,17,'#ff27cd99');
  }
  box(c,'#241643',0,394,1440,146);
  for(let i=0;i<900;i++){
    const x=Math.floor(noise(i)*1440),y=394+Math.floor(noise(i+277)*80);
    box(c,['#42dfff77','#fe58ce80','#9254c76a','#120a2c'][Math.floor(x/54)%4],x,y,3+noise(i+55)*38,2);
  }
}
function tower(c){
  dot(c,'#17112f',72,300,63);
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
function cache(c,w,paint){
  const sheet=c.canvas.ownerDocument?.createElement('canvas');
  if(!sheet)return null;
  sheet.width=w;sheet.height=540;
  paint(sheet.getContext('2d'));return sheet;
}
function storm(c,t,v,scene){
  if(scene.sky)c.drawImage(scene.sky,0,0);else sky(c);
  const a=mod(t,5.4),seed=Math.floor(t/5.4);
  if(a<2.1){
    const x=365+noise(seed)*450;
    c.save();c.globalAlpha=(1-a/2.1)**2;
    glow(c,x,122,205,'#e48cff99');
    for(let branch=0;branch<3;branch++){
      const points=[x,113];
      for(let j=1;j<=32;j++){
        const n=noise(seed*100+branch*32+j);
        points.push(x+[9,-10,4][branch]*j+Math.round(n*21)-10,
          113+[-4,5,4][branch]*j+Math.round(noise(j+seed)*15)-7);
      }
      for(const [w,color] of [[17,'#a834ff37'],[7,'#ec71ff91'],[2,white]])
        line(c,color,branch===2?w*.55:w,...points);
    }
    c.restore();
  }
  const offset=Math.floor(mod(v*.11,1440));
  for(let i=-offset;i<960;i+=1440){
    if(scene.city)c.drawImage(scene.city,i,0);
    else{c.save();c.translate(i,0);city(c);c.restore();}
  }
  c.save();c.globalAlpha=.72;
  for(let x=46-Math.floor(mod(v*.36,640));x<960;x+=640){
    if(x < -144)continue;
    if(scene.tower)c.drawImage(scene.tower,x,0);
    else{c.save();c.translate(x,0);tower(c);c.restore();}
  }
  c.restore();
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
  const axle=480-y, base=axle+8, violet='#373053', shadow='#100c23';
  for(const a of [64,115,w-115,w-64]){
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
    const width=Math.min(w-a,42);
    box(c,neon,a,0,width,3);
    box(c,white,a,0,width*.6,1);
    box(c,neon,a,4,width*.36,1);
    glow(c,a,1,16,neon+'99');
  }
  for(const a of [64,w-64]){
    for(let k=0;k<7;k++){
      const r=mod(t*3+k*.382,1), px=a-90*r, py=axle+28-(20+k*7)*r*(1-r);
      line(c,k%2?'#ff6432':sun,1.5,px,py,px-13,py-2);
    }
  }
  c.restore();
}
function robot(c,p,t){
  c.save();c.translate(p.x,p.y);c.scale(p.face,1);
  const air=!p.grounded,rush=p.dash>0, run=!air && Math.abs(p.vx)>6,step=sin(t*22);
  const shadow='#ad510f', amber='#ed8a12', cyan='#00ddff';
  if(p.safe>0 && sin(t*31)<0)c.globalAlpha=.6;
  if(!air){c.fillStyle='#061425ad';c.beginPath();c.ellipse(0,0,24,4,0,0,tau);c.fill();}
  if(rush){
    for(let i=0;i<6;i++)poly(c,'#66ffefa0',[-9,-9-i*6,-147+33*sin(t*49+i),-10-i*6,-12,-14-i*6]);
  }

  // Knee and ankle move separately, keeping the planted boot on the roof.
  for(const d of [-1,1]){
    const x=air?d*16:run?step*d*15:d*9;
    const y=air?(d>0?-10:-4):run?-Math.max(0,cos(t*22)*d)*12:0;
    const knee=x*.65+4, bend=y*.55-12;
    line(c,ink,8,0,-18,knee,bend,x,y-6);
    dot(c,steel,knee,bend,3,1.5);
    c.save();c.translate(x,y-5);
    c.rotate(air?(d>0?-.58:-.95):y*.05);
    poly(c,d>0?gold:amber,[-6,-6,3,-7,4,-3,10,0,10,4,-7,4],2);
    line(c,ink,2,-6,4,10,4);line(c,sun,1.5,4,-2,8,0);
    if(air && p.vy<0)poly(c,ice,[-5,5,-4,17+sin(t*51)*4,4,5]);
    c.restore();
  }
  const lean=rush?.36:run?.14:air?-.05:0;
  c.translate(rush?10:run?3:0,rush?8:run?-Math.abs(step)*3:sin(t*4)*1.3);
  c.rotate(lean);
  // Two loose scarf ends trail the collar, with a delayed wave at the tip.
  const wave=sin(t*14)*4,tip=sin(t*14-1.6)*6;
  const lift=run || rush || air ? -6 : 1;
  for(const d of [-1,1]){
    c.save();c.translate(-8,-33);c.rotate(d*.10);
    const y=tip+lift+d*3;
    poly(c,d<0?'#ff1749':'#b40441',[0,-3,-16,wave-6,-30,wave-4,-44,y-6,-62,y-5,-51,y,-57,y+4,-41,y+1,-30,wave+4,-14,wave+2,0,4],1.7);
    line(c,'#710e39',1.5,-11,wave,-27,wave+1,-41,y-3);
    c.restore();
  }
  poly(c,amber,[-12,-31,10,-32,12,-16,5,-11,-10,-14],3);
  poly(c,gold,[-6,-29,10,-30,9,-18,0,-16]);
  box(c,ink,-1,-25,11,7);box(c,ice,2,-23,6,3);
  const arm=run?-step*6:0;
  line(c,ink,9,-9,-26,-20+arm,-23,-24+arm,-17);
  dot(c,gold,-13,-25,6,2);dot(c,steel,-24+arm,-17,5,2);
  line(c,amber,3,-27+arm,-19,-22+arm,-21);
  poly(c,'#fa123e',[-16,-37,13,-35,12,-29,0,-28,-14,-32],2);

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
    line(c,cyan,4,x+1,-43,x,-37);
    line(c,white,1.5,x+1,-43,x,-39);
  }
  if(p.swing>0){
    const s=(.3-p.swing)/.3,angle=-.95+1.12*(1-(1-s)**3);
    c.save();c.translate(6,-26);c.rotate(angle-lean);
    c.scale(rush?.81:run?.92:1,1);
    // Blade tip stays within the 112px melee reach.
    poly(c,'#0adcf863',[22,-5,9,-36,53,-30,90,-18,105,0,80,5]);
    for(const [color,width] of [[cyan,6],[white,2]]){
      c.beginPath();c.moveTo(20,-36);c.quadraticCurveTo(89,-31,102,0);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    line(c,ice,1,7,-42,45,-39,63,-34);
    poly(c,cyan,[10,-6,82,-8,104,-4,88,5,9,5],2);box(c,white,22,-4,65,4);
    box(c,ink,16,-11,7,22);box(c,ice,18,-8,3,16);
    dot(c,gold,10,0,7,2);c.restore();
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
    // Hinged wings fold back as the drone winds up.
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.translate(11,-3);
      c.rotate(charge?-.54:attack?.2:sin(t*10)*.22);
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
    dot(c,'#8e123a',3,0,10,2);dot(c,color,3,0,7);dot(c,white,3,0,4);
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
export function draw(ctx,state){
  const c=ctx,s=state,t=s.time,p=s.p;
  let scene=scenes.get(c);
  if(!scene){
    scene={tower:cache(c,144,tower),sky:cache(c,960,sky),city:cache(c,1440,city),last:0,fx:[]};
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
