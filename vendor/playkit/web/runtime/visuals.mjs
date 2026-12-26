// PixiJS 8 is supplied by the host. One external clock owns rendering and animation.
export async function createStage(canvas, {width, height, background = 0}) {
  const app = new PIXI.Application();
  await app.init({canvas, width, height, background, preference:'webgl', antialias:true, autoStart:false});
  const layers = [];
  return {
    // Add back-to-front. Zero fixes a layer to the screen, one follows the world.
    layer(parallaxX = 1, parallaxY = parallaxX) {
      const node = app.stage.addChild(new PIXI.Container());
      layers.push({node, parallaxX, parallaxY});
      return node;
    },
    render(x = 0, y = 0) {
      for (const {node, parallaxX, parallaxY} of layers) {
        node.position.set(-x * parallaxX, -y * parallaxY);
      }
      app.render();
    },
    destroy() {
      layers.length = 0;
      app.destroy({removeView:false}, {children:true});
    }
  };
}

// A numeric animation track sampled from absolute simulation time in seconds.
export function keyframes(frames, {loop = false} = {}) {
  if (!frames.length || frames[0][0] !== 0 || frames.some(([t,v], i) =>
      !Number.isFinite(t) || !Number.isFinite(v) || (i > 0 && t <= frames[i-1][0]))) {
    throw new RangeError('Keyframes must start at zero and increase in time');
  }
  const [duration, end] = frames.at(-1);
  return seconds => {
    const t = loop && duration ? Math.max(0, seconds) % duration : Math.max(0, seconds);
    for (let i=1; i<frames.length; i++) {
      const [b, to] = frames[i];
      if (t <= b) {
        const [a, from] = frames[i-1];
        return from + (to - from) * (t-a)/(b-a);
      }
    }
    return end;
  };
}

// Reuse display objects. The caller chooses their appearance and emission velocities.
export function createParticles(layer, count, makeNode) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('Expected positive particle count');
  const pool = Array.from({length:count}, (_,i) => {
    const node = layer.addChild(makeNode(i));
    node.visible = false;
    return {node};
  });
  let next = 0;
  return {
    emit(time, x, y, {vx=0, vy=0, gravity=0, life=1} = {}) {
      const item = pool[next];
      next = (next + 1) % count;
      Object.assign(item, {time,x,y,vx,vy,gravity,life});
      item.node.visible = true;
    },
    update(time) {
      for (const item of pool) {
        const {node, x, y, vx, vy, gravity, life} = item;
        if (!node.visible) continue;
        const t = time - item.time;
        if (t < 0 || t >= life) { node.visible = false; continue; }
        node.position.set(x + vx*t, y + vy*t + gravity*t*t/2);
        node.alpha = 1 - t/life;
      }
    }
  };
}

// A short, damped camera impulse. Sample it on simulation time so pauses freeze it.
export function cameraImpulse(elapsed, amplitude, duration = .18) {
  if (elapsed < 0 || elapsed >= duration || !amplitude) return {x:0, y:0};
  const remaining = 1 - elapsed/duration;
  const force = amplitude * remaining * remaining;
  return {x:force*Math.cos(elapsed*113), y:force*.6*Math.sin(elapsed*145)};
}
