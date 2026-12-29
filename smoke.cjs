const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

const url = process.env.GAME_URL || 'http://127.0.0.1:8137/';
const output = process.env.SCREEN_DIR;
const profiles = [
  {name:'desktop', viewport:{width:1280, height:720}, hasTouch:false},
  {name:'touch', viewport:{width:844, height:390}, hasTouch:true}
];

async function test(browser, {name, ...options}) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error') console.error(m.text().slice(0,350));
  });
  const control = key => page.locator('[data-action="'+key+'"]');
  const mode = value => page.waitForSelector('main[data-mode="'+value+'"]');
  const shot = async label => {
    if (output) await page.screenshot({path:path.join(output, name+'-'+label+'.png')});
  };
  const key = value => page.keyboard.press(value);
  // Observe actual Web Audio playback, ignoring the short effects.
  await page.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      const result=start.apply(this,args);
      if(this.loop && this.buffer.duration>30)window.scoreVoice=this;
      return result;
    };
  });
  const musicPlaying = () => page.waitForFunction(() => {
    const voice=window.scoreVoice;
    return voice?.context.state==='running' && voice.context.currentTime>.05 &&
      voice.loopStart===1 && voice.loopEnd>94;
  }, null, {timeout:15000});
  const silent = () => page.waitForFunction(()=>window.scoreVoice.context.state==='suspended');
  const jump = () => options.hasTouch ? control('jump').tap() : key('Space');
  const pause = () => options.hasTouch ? control('pause').tap() : key('Escape');
  try {
    await page.goto(url);
    await mode('title');
    await shot('title');
    await page.locator('#routes').click();
    await mode('map');
    assert.equal(await page.locator('.route-stops button:disabled').count(),3);
    await shot('map');
    await page.locator('#map-back').click();
    await mode('title');
    await jump();
    await mode('run');
    await musicPlaying();
    const toggle = () => options.hasTouch ? page.locator('#sound').tap() : key('m');
    await toggle();
    await silent();
    await toggle();
    await musicPlaying();
    const box = await page.locator('main canvas').first().boundingBox();
    assert.ok(box && box.width > 0 && box.height > 0, 'Visible game canvas');
    if (options.hasTouch) {
      // Keep Tusch hit boxes below the lowest roof, even when the picture is letterboxed.
      for (const [width,height] of [[320,568],[390,844],[768,1024],[360,360],[480,300],[568,320],
        [667,375],[960,540],[1024,600],[1280,800],[1366,768],[1600,900],[options.viewport.width,options.viewport.height]]) {
        await page.setViewportSize({width,height});
        await page.waitForFunction(()=>{const r=document.querySelector('main canvas').getBoundingClientRect();return Math.abs(r.width-innerWidth)<2 && Math.abs(r.height-innerHeight)<2 && Math.abs(r.left)<1 && Math.abs(r.top)<1});
        const ok=await page.evaluate(()=>{
          function landscape(el){
            const r=el.getBoundingClientRect();
            return innerHeight<=innerWidth?r:{left:r.top,right:r.bottom,top:innerWidth-r.right,bottom:innerWidth-r.left,width:r.height,height:r.width};
          }
          const screen=landscape(document.querySelector('main'));
          const keys=Array.from(document.querySelectorAll('nav button'),k=>landscape(k));
          return keys.length===5 && keys.every((k,i)=>{
            const gap=i?k.left-keys[i-1].right:0;
            return k.width>=44 && Math.abs(k.width-keys[0].width)<.05 && Math.abs(k.height-k.width)<.05 &&
              k.left>=0 && k.right<=Math.max(innerWidth,innerHeight)+1 && k.bottom<=Math.min(innerWidth,innerHeight)+1 &&
              k.top>screen.top+screen.height*430/540 &&
              (!i || (i===2?gap>=19.95:Math.abs(gap-20)<.05));
          });
        });
        if([390,768,844].includes(width))await shot('size'+width);
        assert.ok(ok,'Touch layout at '+width+'x'+height);
      }
      // Verify that the hit areas are usable without horizontal or vertical scrolling.
      for (const action of ['left','right','jump','attack','dash','pause']) {
        const b = await control(action).boundingBox();
        assert.ok(b && b.width > 0 && b.height > 0 && b.x >= -1 && b.y >= -1 &&
          b.x+b.width <= options.viewport.width+1 && b.y+b.height <= options.viewport.height+1,
          action+' outside viewport: '+JSON.stringify(b));
      }
      for (const action of ['right','jump','attack','dash','left']) await control(action).tap();
    } else {
      await page.keyboard.down('ArrowRight');
      await jump();
      await key('x');
      await key('Shift');
      await page.keyboard.up('ArrowRight');
      await key('ArrowLeft');
    }
    await shot('run');
    await pause();
    await mode('pause');
    await silent();
    await shot('pause');
    await pause();
    await mode('run');

    await musicPlaying();
    await page.waitForFunction(() => window.playkitOfflineReady === true, null, {timeout:60000});
    const context = page.context();
    await context.setOffline(true);
    const response = await page.reload();
    assert.ok(response?.fromServiceWorker(), 'Offline shell was not served by the worker');
    await mode('title');
    await jump();
    await mode('run');
    await musicPlaying();
    await pause();
    await mode('pause');
    await silent();
    // Decode and switch both arrangements from the offline cache.
    await page.evaluate(async()=>{
      const {createScore}=await import('./score.mjs');
      window.testScore=createScore();
      window.testScore.sync('jarnjatten',true);
    });
    await page.waitForFunction(()=>window.scoreVoice.loopEnd<48 && window.scoreVoice.context.state==='running');
    await page.evaluate(()=>window.testScore.sync('askjagaren',true));
    await musicPlaying();
    assert.deepEqual(errors, []);
    console.log(name+' passed: title, gameplay, pause/resume and offline restart');
  } catch (e) {
    await shot('failed').catch(()=>{});
    if (errors.length) console.error(errors);
    throw e;
  } finally { await page.close(); }
}

(async () => {
  await import("./Tests/feedback.mjs");
  await import("./Tests/records.mjs");
  if (output) await fs.mkdir(output, {recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined});
  try {
    for (const profile of profiles) await test(browser, profile);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
