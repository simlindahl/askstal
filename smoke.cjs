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
  const musicPlaying = () => page.waitForFunction(() => {
    const track = document.querySelector('#music');
    return track.loop && !track.paused && track.currentTime > .05 && track.volume > 0;
  }, null, {timeout:10000});
  const jump = () => options.hasTouch ? control('jump').tap() : key('Space');
  const pause = () => options.hasTouch ? control('pause').tap() : key('Escape');
  try {
    await page.goto(url);
    await mode('title');
    await shot('title');
    await jump();
    await mode('run');
    await musicPlaying();
    const toggle = () => options.hasTouch ? page.locator('#sound').tap() : key('m');
    await toggle();
    assert.ok(await page.locator('#music').evaluate(track => track.paused));
    await toggle();
    await musicPlaying();
    const box = await page.locator('main canvas').first().boundingBox();
    assert.ok(box && box.width > 0 && box.height > 0, 'Visible game canvas');
    if (options.hasTouch) {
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
    assert.ok(await page.locator('#music').evaluate(track => track.paused));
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
    assert.deepEqual(errors, []);
    console.log(name+' passed: title, gameplay, pause/resume and offline restart');
  } catch (e) {
    await shot('failed').catch(()=>{});
    if (errors.length) console.error(errors);
    throw e;
  } finally { await page.close(); }
}

(async () => {
  if (output) await fs.mkdir(output, {recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined});
  try {
    for (const profile of profiles) await test(browser, profile);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
