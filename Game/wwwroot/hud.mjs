function meter(c,x,y,width,n,total,color) {
  c.save();
  c.translate(x,y);
  c.transform(1,0,-.22,1,0,0);
  c.fillStyle='#0c031a';
  c.fillRect(-6,-5,width+9,24);
  for(let i=0;i<total;i++){
    c.fillStyle=i<n?color:'#4c285c';
    c.fillRect(i*width/total,0,width/total-3,14);
    if(i<n){c.fillStyle='#fff4c9';c.fillRect(i*width/total,0,width/total-4,2);}
  }
  c.restore();
}
export const inArena=s=>s.level%4===0 && s.p.x>=s.exit-870 && s.foes.some(f=>f.kind==='boss');
export function hud(c,s,flag,ghost) {
  c.save();
  meter(c,33,26,168,s.p.hp,s.p.maxHp,'#ffbf13');
  const part=(s.p.charge??s.p.hp)-s.p.hp;
  if(part>0){
    c.fillStyle=s.p.recovering?'#5affee':'#669ab8';
    c.fillRect(31+33.6*s.p.hp,26,30*part,14);
  }
  if(s.p.recovering || s.assisted){
    c.fillStyle=s.help>0?'#abff72':'#60fff7';
    c.fillRect(211,30,17,5);c.fillRect(217,24,5,17);
    if(s.p.recovering){
      for(let j=0;j<4;j++)c.fillRect(42+j*44,18-((s.time*12+j*4)%14),3,3);
    }
  }
  c.fillStyle='#0c031a'; c.fillRect(23,49,177,9);
  c.fillStyle='#53fff4'; c.fillRect(25,51,173*Math.max(0,1-s.p.cool/.8),5);
  const boss=s.foes.find(f=>f.kind==='boss');
  if(inArena(s)){
    c.fillStyle='#0c031a';c.fillRect(348,15,264,32);
    c.textAlign='center';c.font='bold 17px monospace';c.fillStyle='#fff';
    if(s.level===4)c.fillText('JÄRNJÄTTEN   /   FAS '+boss.phase,480,36);
    meter(c,353,49,257,boss.hp,boss.maxHp,'#ff1960');
  }else{
    c.fillStyle='#0c031a';c.fillRect(312,27,336,12);
    c.fillStyle='#56fff2';c.fillRect(315,30,330*Math.min(1,s.p.x/s.exit),6);
    if(ghost){
      const x=315+330*Math.min(1,ghost.x/s.exit);
      c.fillStyle='#100926';c.fillRect(x-11,4,22,18);
      c.fillStyle=ghost.pulse?'#ffcd32':'#dcabff';c.fillRect(x-8,6,16,14);
      c.fillStyle='#160733';c.fillRect(x-5,10,12,6);
      c.fillStyle='#74fff7';c.fillRect(x-2,11,2,4);c.fillRect(x+3,11,2,4);
    }
    const marks=s.checkpoints?.length?s.checkpoints:[s.checkpointX];
    marks.forEach((x,i)=>{
      c.fillStyle=i<s.checkpoint?'#56fff2':'#ffcb33';
      c.fillRect(315+330*x/s.exit,23,5,20);
    });
    c.fillStyle='#ffcb33';
    c.fillRect(643,23,5,20);
    if(flag>s.time || (!boss && s.level%4===0 && s.p.x>=s.exit-870)){
      c.textAlign='center';c.font='900 18px Arial';
      c.fillStyle='#10182b';c.fillRect(350,58,260,34);
      c.fillStyle='#ffbf13';c.fillText(flag>s.time?'KONTROLLPUNKT!':'TILL LOKET  →',480,81);
    }
  }
  c.restore();
}
