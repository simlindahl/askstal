import {draw} from './opt.mjs';
export function bake(state){
 const surface=document.createElement('canvas'); surface.width=960;surface.height=540;
 const ctx=surface.getContext('2d'),sheets=new Map();
 ctx.drawImage=(img)=>sheets.set(img.width+'x'+img.height,img);
 for(const camera of [0,800,1590,2400,3180])draw(ctx,{...state,camera,time:1.9});
 const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;
 const a=atlas.getContext('2d'),rects={};
 function place(id,x,y,w,h,paint){
 rects[id]=[x,y,w,h];a.save();a.translate(x,y);a.beginPath();a.rect(0,0,w,h);a.clip();paint(a);a.restore()
 }
 for(let [key,x,y,w,h] of [['sky',2,2,960,540],['city',2,546,1440,540],['tower',1446,546,144,540],['horizon',966,2,960,330],['train',966,336,460,28]]){
 let img=sheets.get(w+'x'+h);if(!img)throw Error(key+': '+[...sheets.keys()]);place(key,x,y,w,h,g=>g.drawImage(img,0,0))
 }
 state.platforms.forEach(([,y,w],i)=>place('car'+i,2,1092+125*i,w,488-y,g=>g.drawImage(sheets.get(w+'x'+(488-y)),0,0)));
 place('wheel',1640,1100,68,68,g=>{
  g.translate(34,34);g.lineCap='round';
  function disk(r,color,w){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=color;g.fill();g.strokeStyle='#0b1626';g.lineWidth=w;g.stroke()}
  disk(28,'#100c23',5);disk(22,'#373053',3);
  g.strokeStyle='#100c23';g.lineWidth=4;
  for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,0);g.lineTo(19,0);g.stroke()}
  disk(7,'#f6868e',3)
 });
 place('mist',1600,546,16,301,g=>{let m=g.createLinearGradient(0,0,0,286);m.addColorStop(0,'#2e164500');m.addColorStop(.55,'#30134a59');m.addColorStop(1,'#17113677');g.fillStyle=m;g.fillRect(0,0,16,301)});
 place('halo',1100,1100,512,512,g=>{let m=g.createRadialGradient(256,256,0,256,256,256);m.addColorStop(0,'white');m.addColorStop(1,'#ffffff00');g.fillStyle=m;g.fillRect(0,0,512,512)});
 for(let [i,label] of ['KONTROLLPUNKT!','TILL LOKET  →',1,2,3].entries()){
 let name=i<2?label:'JÄRNJÄTTEN   /   FAS '+label;
 place(name,2+i*309,1740,300,32,g=>{g.font=i<2?'900 18px Arial':'bold 17px monospace';g.fillStyle='white';g.textAlign='center';g.fillText(name,150,22)})
 }
 return {url:atlas.toDataURL(),rects}
}
