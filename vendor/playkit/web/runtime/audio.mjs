// Adapted from simlindahl/skippys-varld src/wwwroot/scene.js.
// The caller owns the AudioContext and resumes it from a user gesture.
// Games provide their own audio files. Offsets and lengths are seconds.
export function createClips(context, destination = context.destination) {
  const clips = new Map(), voices = new Set();
  return {
    async load(name, url) {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to load audio: '+response.status);
      clips.set(name, await context.decodeAudioData(await response.arrayBuffer()));
    },
    play(name, {volume=1, rate=1, offset=0, length, loop=false} = {}) {
      const buffer = clips.get(name);
      if (!buffer || context.state !== 'running' || globalThis.document?.hidden) return;
      const voice = context.createBufferSource(), gain = context.createGain();
      voice.buffer = buffer;
      voice.playbackRate.value = rate;
      gain.gain.value = volume;
      voice.loop = loop;
      if (loop) {
        voice.loopStart = offset;
        voice.loopEnd = Math.min(buffer.duration, offset+(length ?? buffer.duration));
      }
      voice.connect(gain).connect(destination);
      voice.onended = () => {
        voices.delete(voice);
        voice.disconnect();
        gain.disconnect();
      };
      if (loop) voice.start(0, offset);
      else voice.start(0, offset, length ?? buffer.duration-offset);
      voices.add(voice);
      return voice;
    },
    stop() {
      for (const voice of voices) voice.stop();
      voices.clear();
    }
  };
}
