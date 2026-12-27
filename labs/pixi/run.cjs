const fs=require('fs'),{chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,220))});
 await p.goto('http://127.0.0.1:8196/');
 await p.addScriptTag({url:'/pixi.min.js'});
 const {url,rects}=await p.evaluate(async()=>{window.states=await(await fetch('frames.json')).json();return (await import('./bake.mjs')).bake(states[0])});
 fs.writeFileSync('atlas.png',Buffer.from(url.split(',')[1],'base64'));fs.writeFileSync('atlas.json',JSON.stringify(rects));
 console.log(await p.evaluate(async variant=>{
 let canvas=()=>Object.assign(document.createElement('canvas'),{width:960,height:540});
 let img=new Image();img.src='/atlas.png';await img.decode();
 let ctx=canvas().getContext('2d'),{draw}=await import('./opt.mjs');
 let {createStage}=await import(variant==='opt'?'./batch.mjs':'./initial.mjs'),stage=await createStage(canvas(),img,await(await fetch('atlas.json')).json(),variant!=='split');
 const {hud}=await import('./hud.mjs');
 let gl=stage.app.renderer.gl,ext=gl.getExtension('WEBGL_debug_renderer_info'),calls=0,uploads=0;
 for(let key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','texImage2D','texSubImage2D']){
   let fn=gl[key].bind(gl);gl[key]=(...args)=>{if(key.startsWith('draw'))calls++;else uploads++;return fn(...args)}
 }
 let buf=new Uint8Array(4);
 window.test=([kind,j,n,save])=>{
 let meta,times=[],count=[],up=[],url;
 for(let i=0;i<n;i++){
 let s=states[j],frame={...s,time:s.time+i/60,camera:s.camera+2*i,run:1,distance:i*5,assist:1,extension:22,events:i===2?['hit']:[]};
 calls=uploads=0;let start=performance.now();
 if(kind==='gpu'){meta=stage.paint(frame,c=>hud(c,frame,0));gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf)}
 else{draw(ctx,frame);hud(ctx,frame,0);ctx.getImageData(0,0,1,1)}
 times.push(performance.now()-start);count.push(calls);up.push(uploads)
 }
 if(save)url=(kind==='gpu'?stage.app.canvas:ctx.canvas).toDataURL();
 return {meta,times,count,up,url}
 };
 return [PIXI.VERSION,gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)]
 },process.argv[3]||"opt"));
 let rows=[];
 for(let r=-1;r<Number(process.argv[2]||0);r++)for(let j of [0,1,2])for(let kind of (r%2?['canvas','gpu']:['gpu','canvas'])){
 let {url,...data}=await p.evaluate(a=>test(a),[kind,j,r<0?4:5,r<0]);
 if(url){fs.writeFileSync(kind+j+'.png',Buffer.from(url.split(',')[1],'base64'));console.log(kind,j,data.meta,data.count)}
 else{rows.push({kind,j,r,...data});fs.writeFileSync((process.argv[3]||'opt')+'.json',JSON.stringify(rows))}
 }
}finally{await browser.close()}
})()
