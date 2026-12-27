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
export function hud(c,s,flag) {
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


