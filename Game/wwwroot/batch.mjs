import * as animation from './runtime/animation.mjs';
import {draw} from './scene.mjs';

// Atlas-only textures. Dynamic shapes share the Pixi vector batch.
export async function createStage(canvas,atlas,frames,batch=true){
 const app=new PIXI.Application();
 await app.init({canvas,preference:'webgl',width:960,height:540,antialias:true,autoStart:false,sharedTicker:false,background:0x100e30});
 const source=PIXI.Texture.from(atlas).source;
 const textures=Object.fromEntries(Object.entries(frames).map(([id,f])=>[id,new PIXI.Texture({source,frame:new PIXI.Rectangle(...f)})]));
 const sprites=[],graphics=[],stack=[];
 let ns,ng,shape,m,alpha;
 const colors=new Map();
 const style=hex=>{
   let base=colors.get(hex);
   if(!base){
     const h=hex.slice(1);
     base={color:parseInt(h.slice(0,6),16),alpha:h.length===8?parseInt(h.slice(6),16)/255:1};
     if(colors.size<512)colors.set(hex,base);
   }
   return {color:base.color,alpha:alpha*base.alpha};
 };
 function pen(){
   if(!shape){
     shape=graphics[ng]??=new PIXI.Graphics();ng++;
     shape.clear();shape.context.batchMode=batch?'batch':'no-batch';app.stage.addChild(shape);
   }
   shape.context.setTransform(m);return shape
 }
 const c={
  save(){stack.push([m.clone(),alpha])},restore(){[m,alpha]=stack.pop()},
  translate(x,y){m.append(new PIXI.Matrix(1,0,0,1,x,y))},
  rotate(a){m.append(new PIXI.Matrix().rotate(a))},
  scale(x,y){m.append(new PIXI.Matrix(x,0,0,y,0,0))},
  transform(...args){m.append(new PIXI.Matrix(...args))},
  get globalAlpha(){return alpha},set globalAlpha(x){alpha=x},
  fillRect(x,y,w,h){if(w&&h)pen().rect(x,y,w,h).fill(style(c.fillStyle))},
  beginPath(){pen().beginPath()},
  closePath(){shape.closePath()},
  moveTo(x,y){shape.moveTo(x,y)},lineTo(x,y){shape.lineTo(x,y)},
  arc(x,y,r){shape.circle(x,y,r)},ellipse(x,y,w,h){shape.ellipse(x,y,w,h)},
  quadraticCurveTo(...args){shape.quadraticCurveTo(...args)},
  fill(){shape.fill(style(c.fillStyle))},
  stroke(){shape.stroke({...style(c.strokeStyle),width:c.lineWidth,join:'round',cap:'round'})},
  fillText(label,x,y){c.tile(label,x-150,y-22,300,32,c.fillStyle==='#fff'?'#ffffff':c.fillStyle)},
  tile(key,x,y,w,h,color='#ffffff'){
    const texture=textures[key],sprite=sprites[ns]??=new PIXI.Sprite(texture);ns++;shape=null;
    sprite.texture=texture;
    const a=style(color);sprite.alpha=a.alpha;sprite.tint=a.color;
    sprite.setFromMatrix(m.clone().append(new PIXI.Matrix((w??texture.width)/texture.width,0,0,(h??texture.height)/texture.height,x,y)));
    app.stage.addChild(sprite)
  }
 };
 return {app,paint(state,hud){
   ns=ng=0;shape=null;alpha=1;m=new PIXI.Matrix();app.stage.removeChildren();
   const dx=(app.screen.width-960)/2,dy=(app.screen.height-540)/2;
   c.translate(dx,dy);
   if(dx||dy)c.tile('sky',-dx,-dy,app.screen.width,app.screen.height,'#64548a');
   draw(c,state,animation);hud?.(c);app.render();return {sprites:ns,groups:ng}
 }}
}
