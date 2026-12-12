// Render into reusable stereo buffers. A volley costs one source node, even
// when it combines a pitched transient, filtered noise and stereo reflections.
const cache = new WeakMap();
const lengths = {
  shot: 0.14,
  hit: 0.16,
  break: 0.44,
  loss: 0.33,
  heavy: 0.49,
  blast: 2.38,
  shatter: 1.82,
  reward: 0.46,
};
function render(ctx, name) {
  const rate = Math.min(24000, ctx.sampleRate);
  const buf = ctx.createBuffer(2, Math.ceil(rate * lengths[name]), rate);
  const left = buf.getChannelData(0),
    right = buf.getChannelData(1);
  let seed = 243;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function layer(at, duration, gain, pan, start, end, noise = false) {
    const offset = Math.round(at * rate),
      count = Math.min(Math.round(duration * rate), left.length - offset);
    let phase = 0,
      low = 0,
      dc = 0,
      sweep = start - end;
    const decay = Math.exp(-8 / count);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const frequency = end + sweep;
      sweep *= decay;
      let sample;
      if (noise) {
        low += (random() * 2 - 1 - low) * Math.min(1, (6.28 * frequency) / rate);
        dc += (low - dc) * 0.006;
        sample = (low - dc) * Math.min(7, Math.sqrt(rate / frequency) * 0.55);
      } else {
        phase += (Math.PI * 2 * frequency) / rate;
        sample = Math.sin(phase) + 0.16 * Math.sin(phase * 2.005);
      }
      const envelope = Math.min(i / (rate * 0.0015), 1) * (1 - t) ** 3;
      const v = sample * gain * envelope;
      left[offset + i] += v * Math.sqrt(0.5 - pan * 0.48);
      right[offset + i] += v * Math.sqrt(0.5 + pan * 0.48);
    }
  }
  if (name === 'blast' || name === 'shatter') {
    const ice = name === 'shatter';
    // Main charge aligns with the collapse of the hull or ice crown.
    const peak = ice ? 0.27 : 0.54;
    for (const [at, pan, level] of [
      [0, -0.36, 0.83],
      [0.11, 0.59, 0.43],
      [peak, 0, 1.0],
      [peak + 0.132, 0.39, 0.62],
    ]) {
      layer(at, 0.091, level * 0.84, pan, 11400, 1200, true);
      layer(at, 0.84, level * 0.72, pan, 176, 41);
      layer(at, 0.95, level * 0.65, pan, 2200, 140, true);
      layer(at + 0.036, ice ? 0.81 : 1.5, level * 0.68, -pan, 350, 72, true);
    }
    for (let i = 0; i < 36; i++) {
      const pan = random() * 2 - 1,
        at = peak + 0.04 + random() * (ice ? 0.88 : 1.28);
      const pitch = ice ? [1175, 1568, 1975, 2349, 3136][i % 5] : 370 + random() * 1680;
      layer(at, 0.058, 0.135, pan, 9900, 780, true);
      layer(at, ice ? 0.42 : 0.149, ice ? 0.102 : 0.036, pan, pitch * 1.025, pitch);
    }
  } else if (name === 'shot' || name === 'hit') {
    const hit = name === 'hit';
    layer(0, 0.046, 0.067, 0, 4900, 730, true);
    layer(0, 0.13, 0.17, 0, hit ? 525 : 283, hit ? 130 : 76);
    layer(0.016, 0.094, 0.06, 0.19, 1360, 410, true);
  } else if (name === 'reward') {
    for (const [i, f] of [659, 988, 1318].entries()) {
      layer(i * 0.064, 0.31, 0.217, i * 0.33 - 0.33, f * 0.99, f);
      layer(i * 0.064, 0.115, 0.037, 0, f * 2.01, f * 2);
    }
  } else {
    const heavy = name === 'heavy';
    layer(0, heavy ? 0.46 : 0.32, heavy ? 0.47 : 0.35, 0, name === 'loss' ? 285 : 142, heavy ? 47 : 73);
    layer(0, 0.256, 0.22, 0, 5800, 270, true);
    for (let i = 1; i <= 5; i++) layer(i * 0.037, 0.131, 0.084, random() - 0.5, 3280, 310, true);
  }
  for (let i = 0; i < left.length; i++) {
    left[i] = 0.91 * Math.tanh(left[i]);
    right[i] = 0.91 * Math.tanh(right[i]);
  }
  return buf;
}
// Cache the longest sound at audio unlock, away from the defeat frame.
export function prepareEffect(ctx, name) {
  if (!ctx.createBuffer) return;
  if (!cache.has(ctx)) cache.set(ctx, new Map());
  const buffers = cache.get(ctx);
  if (!buffers.has(name)) buffers.set(name, render(ctx, name));
  return buffers.get(name);
}
export function playEffect(ctx, output, name, voices) {
  if (!ctx || ctx.state !== 'running' || !output || !Object.hasOwn(lengths, name)) return;
  const buffer = prepareEffect(ctx, name);
  if (!buffer) return;
  const voice = ctx.createBufferSource();
  voice.buffer = buffer;
  voice.connect(output);
  voices.add(voice);
  voice.onended = () => {
    voices.delete(voice);
    voice.disconnect();
  };
  voice.start();
}
