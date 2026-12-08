// Derby Kilat — sound. One job: tiny WebAudio synth (kick, whistle, crowd cheer), no files.
let audioCtx = null;
let muted = false;

function ensureAudio() {
  if (muted) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    muted = true;
    return null;
  }
}

export function unlockAudio() {
  ensureAudio();
}

function tone(freq, dur, type, gain) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, gain) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.value = gain;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
}

export function playKick() {
  tone(150, 0.09, 'sine', 0.25);
}

export function playPass() {
  tone(420, 0.06, 'triangle', 0.12);
}

export function playWhistle(long) {
  tone(2200, long ? 0.7 : 0.25, 'square', 0.08);
  setTimeout(() => tone(2200, long ? 0.7 : 0.25, 'square', 0.08), long ? 800 : 300);
}

export function playCheer() {
  noiseBurst(1.4, 0.3);
  tone(523, 0.5, 'triangle', 0.1);
  tone(659, 0.5, 'triangle', 0.1);
  tone(784, 0.7, 'triangle', 0.12);
}
