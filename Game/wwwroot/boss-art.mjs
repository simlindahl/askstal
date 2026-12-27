// Local armour follows the giant's torso, keeping the attack cue and phase core clear.
const ink='#090521';
const accents=['','','#29fff3','#b7faff','#ff9a27','#f2d5ff','#fff052'];
export function decorateBoss(c,f,t,chapter){
  if(chapter<2 || f.kind!=='boss')return;
  const accent=accents[chapter];
  const metal=['','','#0b586c','#488bce','#a12d15','#7737c2','#ba6510'][chapter];
  const pulse=Math.sin(t*3+f.phase),wind=f.state==='windup'?Math.max(0,1-f.timer/f.windup):0;
  const walking=['patrol','chase','return'].includes(f.state);
  const bob=walking?-Math.abs(Math.sin(t*(f.state==='chase'?10+f.phase*2:8)))*5:wind*10;
  c.save();
  c.translate(f.x,f.y);c.scale(f.face,1);
  c.translate((f.state==='attack'?9*Math.sin(Math.PI*f.timer/.24):0)-wind*6,bob);
  function plate(color,...points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
  }
  function line(color,w,...points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    if(chapter===2){
      // Segmented, articulated grappling arms.
      const x=75+6*pulse;
      line(ink,15,34,-74,60,-99,x,-78,x+5,-45,60,-29);
      line(metal,10,34,-74,60,-99,x,-78,x+5,-45,60,-29);
      line(accent,2,36,-78,60,-102,x+3,-78,x+8,-46);
      for(let j=0;j<4;j++)line(accent,3,x-5+j,-74+j*9,x+5+j,-75+j*9);
      plate(accent,67,-36,58,-20,47,-39,58,-32);
      plate(metal,10,-99,37,-126,39,-92,25,-79);
    }else if(chapter===3){
      for(let j=0;j<3;j++){
        const x=20+j*14, tip=x+12+j*4;
        plate(metal,x-10,-79,tip,-131+j*13,x+13,-65);
        plate(accent,x-6,-85,tip,-131+j*13,x+2,-92);
      }
      plate(accent,14,-72,32,-77,23,-47,19,-64);
    }else if(chapter===4){
      plate(metal,23,-74,30,-115,53,-115,60,-65,46,-52);
      plate(ink,25,-102,28,-116,55,-116,58,-102);
      for(let j=0;j<3;j++)line(accent,4,34,-96+j*10,50,-96+j*10);
      plate('#ff4a14',30,-116,29,-129,37,-123,43,-143+pulse*7,53,-116);
      plate('#fff894',36,-116,43,-129,47,-116);
    }else if(chapter===5){
      for(let j=0;j<3;j++){
        const y=-122+17*j+pulse*6;
        plate(metal,22,-89+j*11,102-j*13,y,78-j*13,y+20,29,-62+j*8);
        line(accent,2,29,-88+j*11,95-j*13,y+4);
      }
    }else{
      plate(metal,18,-84,43,-104,78,-119,61,-89,77,-94,44,-56);
      plate(accent,25,-77,64,-108,49,-83,63,-86,40,-67);
      line('#fffefa',2,45,-67,66,-89,56,-87,79,-111);
      plate(accent,0,-103,0,-128,13,-111,28,-125,22,-99);
    }
    plate(metal,9,-98,32,-93,23,-78,8,-85);
    line(accent,3,10,-89,25,-86);
    c.restore();
  }
  plate(ink,-16,-80,16,-80,7,-66,-7,-66);
  line(accent,2,-9,-76,0,-72,9,-76);
  c.restore();
}
