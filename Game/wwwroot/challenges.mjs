// World-space route furniture and a fixed, text-free Simon-style input panel.
// Only operations shared by the Canvas and Pixi atlas adapters are used.
const ink='#100824', white='#fff9dc', cyan='#38f9ef', gold='#ffcf31', red='#ff2358';
const tones=[cyan,red,gold];
function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function poly(c,color,...a){
  c.beginPath();c.moveTo(a[0],a[1]);
  for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
  c.closePath();c.fillStyle=color;c.fill();
}
function disc(c,color,x,y,r){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function cell(c,key,x,y,size,show=true){
  c.save();c.translate(x,y);c.scale(size/48,size/48);
  box(c,ink,-26,-26,52,54);
  box(c,show?tones[key]:'#493858',-22,-22,44,44);
  box(c,show?white:'#897089',-22,-22,44,2);
  if(!show)disc(c,ink,0,0,5);
  else if(key===0){
    for(const a of [-15,0])poly(c,ink,a,-14,a+8,-14,a+18,0,a+8,14,a,14,a+10,0);
  }else if(key===1){
    poly(c,ink,-17,13,-10,5,-15,0,-12,-4,-7,0,10,-16,18,-18,16,-10,0,7,5,12,1,16,-5,11,-12,18);
    poly(c,white,-6,3,11,-14,15,-15,13,-10,-2,6);
  }else poly(c,ink,0,-17,17,0,11,6,5,0,5,15,-5,15,-5,0,-11,6,-17,0);
  c.restore();
}
function heart(c,x,y,color){
  poly(c,color,x,y+11,x-13,y-1,x-13,y-7,x-8,y-11,x-4,y-11,x,y-7,
    x+4,y-11,x+8,y-11,x+13,y-7,x+13,y-1);
}
function arrows(c,x,y,color){
  for(const a of [0,14])poly(c,color,x+a,y-12,x+a+12,y,x+a,y+12,x+a+8,y+12,x+a+20,y,x+a+8,y-12);
}
export function drawChallenges(c,s){
  const q=s.challenges;
  if(!q)return;
  for(const r of q.rails){
    const {x,y,w}=r;
    if(x+w<s.camera-40||x>s.camera+1050)continue;
    c.save();c.translate(x,y);
    // Repeated yellow jump buttons suggest the optional higher path.
    if(s.p.x<x+10){
      // Lead the eye into the existing double-jump symbols.
      for(let i=0;i<5;i++){
        const dx=-285+37*i,dy=111-i*i*1.7;
        if(Math.abs(x-s.p.x-160)<75&&!s.foes.some(f=>Math.abs(f.x-x-dx)<70))
          disc(c,'#ffcc3455',dx,dy,8+i);
        disc(c,ink,dx,dy,4+i*.5);
        disc(c,gold,dx,dy,2+i*.5);
      }
      cell(c,2,-105,68,29);
      cell(c,2,-71,34,29);
    }
    const tone=r.open?'#86ff83':cyan;
    poly(c,ink,-4,-3,w+4,-3,w-12,18,14,18);
    box(c,r.dropped?'#704166':tone,0,0,w,4);
    for(let i=15;i<w-17;i+=31)poly(c,'#534483',i,7,i+16,7,i+9,13,i-7,13);
    // Stop at the heart station to recall the symbols, or keep running.
    box(c,ink,129,-58,22,57);
    box(c,'#725ba0',133,-58,14,57);
    disc(c,ink,140,-63,28);disc(c,tone,140,-63,24);disc(c,ink,140,-63,20);
    heart(c,140,-63,r.open?tone:red);
    if(!r.open){
      box(c,ink,99,-4,82,9);box(c,white,102,-2,76,3);
      if(q.dwell>0)box(c,gold,102,-3,76*q.dwell,6);
      box(c,ink,80,-77,28,28);
      box(c,white,86,-70,5,14);box(c,white,97,-70,5,14);
    }
    const gate=w-152;
    if(!r.open){
      const live=q.live&&!r.dropped, col=live?red:q.warning?gold:cyan;
      box(c,ink,gate-39,-74,78,22);
      for(let j=0;j<4;j++)box(c,Math.floor(q.beat)===j?white:j===0?red:'#635879',gate-33+j*17,-68,14,10);
      if(live){
        box(c,'#ff146f4a',gate-20,-53,40,52);
        poly(c,red,gate+9,-52,gate-16,-21,gate-3,-21,gate-12,0,gate+17,-30,gate+4,-30);
        box(c,red,gate-21,-4,42,8);
      }else if(q.warning){
        box(c,ink,gate-11,-44,22,35);
        box(c,col,gate-3,-40,6,16);box(c,col,gate-3,-20,6,6);
      }
    }
    if(!r.boosted){
      box(c,ink,w-112,-49,48,36);
      arrows(c,w-105,-31,cyan);
    }
    c.restore();
  }
}
export function drawChallengePrompt(c,s){
  const q=s.challenges;
  if(!q?.active||s.mode!=='run')return;
  const n=q.code.length, half=56+n*34;
  c.save();c.translate(480,269);
  const stroke=q.ready?cyan:gold;
  box(c,ink,-half-4,-67,half*2+8,132);
  box(c,stroke,-half,-63,half*2,4);
  box(c,stroke,-half,57,half*2,4);
  if(q.ready){
    arrows(c,-half+8,-3,cyan);
  }else{
    poly(c,gold,-half+4,-4,-half+22,-17,-half+42,-4,-half+22,9);
    disc(c,ink,-half+22,-4,7);
  }
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*68, hit=q.ready&&i<q.progress;
    const show=q.ready?hit||(q.helped&&i===q.progress):q.prompt===i;
    if(q.ready&&i===q.progress)box(c,cyan,x-30,-35,60,61);
    cell(c,q.code[i],x,-5,48,show);
    if(hit)box(c,cyan,x-18,27,36,5);
  }
  heart(c,half-24,-4,red);
  // Left or right dismisses the optional sequence.
  for(const d of [-1,1])poly(c,white,d*19,43,d*8,36,d*8,40,-2,40,-2,46,d*8,46,d*8,50);
  c.restore();
}
