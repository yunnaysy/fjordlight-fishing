// Procedural Web Audio: every sound is synthesised, no sample files.
let ctx = null;
let master = null;
let muted = false;
let noiseBuf = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < d.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; d[i] = seed / 0x3fffffff - 1; }
  return ctx;
}

export function unlockAudio() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); }
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.55; return muted; }
export const isMuted = () => muted;

function noise(dur, filterType, freq, gain, q = 0.8) {
  const c = ensure(); if (!c || muted) return;
  const src = c.createBufferSource(); src.buffer = noiseBuf;
  const f = c.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); const t = c.currentTime;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + dur + 0.05);
  return f;
}

function tone(freq, dur, type = 'sine', gain = 0.2, when = 0, slideTo = null) {
  const c = ensure(); if (!c || muted) return;
  const o = c.createOscillator(); const g = c.createGain(); const t = c.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  cast() { const f = noise(0.35, 'bandpass', 1800, 0.12, 0.6); if (f) f.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.35); },
  splash(size = 1) { noise(0.5 + size * 0.3, 'lowpass', 900 + size * 300, 0.35 * size); tone(180, 0.18, 'sine', 0.12, 0, 70); },
  plop() { tone(420, 0.12, 'sine', 0.16, 0, 160); },
  nibble() { tone(640, 0.05, 'triangle', 0.08); },
  bite() { tone(300, 0.09, 'square', 0.08); tone(900, 0.2, 'sine', 0.12, 0.05, 600); noise(0.25, 'lowpass', 1200, 0.2); },
  reelClick(tension) { tone(1400 + tension * 900, 0.025, 'square', 0.035); },
  strain(tension) { tone(90 + tension * 140, 0.12, 'sawtooth', 0.02 + tension * 0.03); },
  snap() { noise(0.25, 'highpass', 3000, 0.35); tone(1200, 0.3, 'triangle', 0.12, 0, 200); },
  escape() { tone(330, 0.25, 'sine', 0.1, 0, 180); },
  chime(rare = false) {
    const notes = rare ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [587.33, 739.99, 880];
    notes.forEach((n, i) => tone(n, 0.9, 'sine', 0.11, i * 0.09));
  },
  coin() { tone(1318.5, 0.12, 'triangle', 0.08); tone(1760, 0.2, 'triangle', 0.07, 0.07); },
  deny() { tone(220, 0.15, 'square', 0.05); },

  strikeImpact() {
    tone(105, 0.18, 'triangle', 0.32, 0, 80);
    tone(720, 0.07, 'sine', 0.16);
    tone(240, 0.22, 'triangle', 0.16, 0.01, 180);
    noise(0.08, 'highpass', 2600, 0.12);
  },
  miss() {
    tone(520, 0.10, 'sine', 0.13, 0, 380);
    tone(360, 0.16, 'sine', 0.11, 0.09, 240);
  },
  lineSnap() {
    tone(1600, 0.12, 'sawtooth', 0.10, 0, 500);
    noise(0.12, 'highpass', 3200, 0.30);
    tone(90, 0.28, 'sine', 0.22, 0.04, 50);
    const f = noise(0.45, 'lowpass', 1400, 0.14);
    if (f) f.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.45);
  },
  escaped() {
    tone(1200, 0.16, 'sine', 0.08, 0, 300);
    tone(80, 0.3, 'sine', 0.14, 0.04, 50);
    const f = noise(0.5, 'lowpass', 900, 0.12);
    if (f) f.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.5);
  },
  happyCatch() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => tone(n, 0.55, 'sine', 0.10, i * 0.075));
    tone(2093, 0.5, 'triangle', 0.05, 0.35);
  },
};
