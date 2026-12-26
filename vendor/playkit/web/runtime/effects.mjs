// Short, non-musical effects. The game supplies its own event names and timbres.
export function createEffects(bank, Context = globalThis.AudioContext) {
  let ctx, output, noise, muted = false;
  function unlock() {
    if (!Context || muted) return;
    if (!ctx) {
      ctx = new Context({latencyHint:'interactive'});
      output = ctx.createGain();
      output.gain.value = .55;
      output.connect(ctx.destination);
      noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(()=>{});
  }
  function play(events) {
    if (!ctx || muted || ctx.state !== 'running') return;
    for (const event of new Set(events)) {
      if (!Object.hasOwn(bank,event)) continue;
      for (const [type,from,to,duration,volume] of bank[event]) {
        const start = ctx.currentTime, end = start+duration;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(volume,start+.005);
        gain.gain.exponentialRampToValueAtTime(.0001,end);
        gain.connect(output);
        let source, sweep;
        if (type === 'noise') {
          source = ctx.createBufferSource();
          source.buffer = noise;
          source.loop = true;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          source.connect(filter).connect(gain);
          sweep = filter.frequency;
        } else {
          source = ctx.createOscillator();
          source.type = type;
          source.connect(gain);
          sweep = source.frequency;
        }
        sweep.setValueAtTime(from,start);
        sweep.exponentialRampToValueAtTime(to,end);
        source.start(start);
        source.stop(end);
      }
    }
  }
  return {
    unlock, play,
    mute(value) {
      muted = value;
      if (output) output.gain.setTargetAtTime(value ? 0 : .55,ctx.currentTime,.008);
    }
  };
}
