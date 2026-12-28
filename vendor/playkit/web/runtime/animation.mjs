// One mutable state object per numeric channel. Time and duration use the
// caller's clock. A new pose blends from the last displayed sample, even
// when the preceding blend was interrupted. Targets may move every frame.
export function blendValue(state, pose, target, time, duration) {
  if (state.time === undefined || time < state.time) {
    state.pose = pose;
    state.time = time;
    state.start = time - duration;
    state.from = state.value = target;
    return target;
  }
  if (state.pose !== pose) {
    state.from = state.value;
    state.start = state.time;
    state.pose = pose;
  }
  state.time = time;
  const u = duration > 0 ? Math.min(1, (time - state.start) / duration) : 1;
  state.value = state.from + (target - state.from) * u * u * (3 - 2 * u);
  return state.value;
}

// Remove expired {born, life} entries in place. Preserve drawing order.
// A future birth is retained. The caller decides when to draw it.
export function pruneEffects(effects, time) {
  let write = 0;
  for (let read = 0; read < effects.length; read++) {
    const effect = effects[read];
    if (time - effect.born < effect.life) effects[write++] = effect;
  }
  effects.length = write;
}
