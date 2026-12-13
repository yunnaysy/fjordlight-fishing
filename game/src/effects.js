// Four short-lived event effects: STRIKE, MISS, LINE SNAP / ESCAPED and their shared particles.
// All motion is a pure function of each particle's seeded launch and its age, plus game.t.
import { W, H, clamp } from './layout.js';
import { hash01 } from './rng.js';
import { addShake } from './screen-shake.js';
import { sfx } from './audio.js';
import { glassDark, text } from './ui-kit.js';

const TAU = Math.PI * 2;
const quiet = (game) => game.staging === true;

function particles(game, count, x, y, spread, speed, life, tone) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * TAU + game.rng() * 0.45;
    const v = speed * (0.45 + game.rng() * 0.9);
    out.push({
      x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v * spread,
      age: 0, life: life * (0.7 + game.rng() * 0.6),
      r: 1.1 + game.rng() * 2.6, tone,
    });
  }
  return out;
}

function bubbles(game, count, x, y) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: x + (game.rng() - 0.5) * 70, y: y + game.rng() * 16,
      vx: (game.rng() - 0.5) * 16, vy: -(18 + game.rng() * 46),
      age: 0, life: 0.6 + game.rng() * 0.7, r: 1 + game.rng() * 3.4, tone: 'bubble',
    });
  }
  return out;
}

function ring(delay, life, size, color) { return { delay, life, size, color }; }

function callout(str, life, color, y) { return { str, life, color, y }; }

/** STRIKE / HOOKED: radial splash, expanding rings, a brief bright flash and a HOOKED! callout. */
export function spawnStrike(game, x, y, silent = false) {
  const count = 15 + game.rng.int(0, 10);
  game.effects.push({
    kind: 'strike', x, y, age: 0, life: 0.95,
    parts: particles(game, count, x, y, 0.62, 165, 0.62, 'splash'),
    rings: [ring(0, 0.55, 48, 'rgba(236,252,255,0.9)'), ring(0.07, 0.6, 68, 'rgba(185,232,240,0.7)'), ring(0.14, 0.65, 88, 'rgba(255,255,255,0.5)')],
    flash: 0.3, callout: callout('HOOKED!', 0.7, '#FFFFFF', y - 145),
  });
  if (!silent && !quiet(game)) { addShake(game, 3, 0.12); sfx.strikeImpact(); }
}

/** MISS: a small amber flash, a few droplets and rising bubbles, a MISSED! callout, and no shake. */
export function spawnMiss(game, x, y, silent = false) {
  const count = 5 + game.rng.int(0, 3);
  game.effects.push({
    kind: 'miss', x, y, age: 0, life: 0.85,
    parts: particles(game, count, x, y, 0.5, 95, 0.5, 'amber').concat(bubbles(game, 4, x, y)),
    rings: [], flash: 0.34, callout: callout('MISSED!', 0.65, '#F0C078', y - 40),
  });
  if (!silent && !quiet(game)) sfx.miss();
}

/** LINE SNAP / ESCAPED: broken line segments fall away, the fish bolts, bubbles burst and the world darkens. */
export function spawnBreak(game, kind, line, silent = false) {
  const x = line.x2, y = line.y2;
  const count = 25 + game.rng.int(0, 10);
  const parts = particles(game, count, x, y, 0.85, 190, 0.8, 'splash').concat(bubbles(game, 12, x, y));
  game.effects.push({
    kind: 'break', why: kind, x, y, age: 0, life: 1.5,
    line: { x1: line.x1, y1: line.y1, x2: line.x2, y2: line.y2, seed: game.rng() * 100 },
    parts,
    rings: [ring(0, 0.7, 145, 'rgba(236,252,255,0.7)')],
    flash: 0.18, vignette: 0.5,
    callout: callout(kind === 'snap' ? 'LINE SNAP!' : 'ESCAPED!', 1.3, kind === 'snap' ? '#FF9C88' : '#F0C078', y - 52),
  });
  if (!silent && !quiet(game)) { addShake(game, 6, 0.18); kind === 'snap' ? sfx.lineSnap() : sfx.escaped(); }
}

export function updateEffects(game, dt) {
  for (const e of game.effects) {
    e.age += dt;
    for (const p of e.parts) p.age += dt;
  }
  game.effects = game.effects.filter((e) => e.age < e.life && !(e.callout && e.age > e.callout.life));
}

function drawCallout(ctx, e, t) {
  const c = e.callout;
  const k = clamp(e.age / c.life, 0, 1);
  const a = Math.min(1, k * 6) * (1 - k * k);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const w = Math.max(150, c.str.length * 11 + 48);
  const y = c.y + e.age * -34;
  glassDark(ctx, e.x - w / 2, y - 24, w, 40, 20, 0.93);
  text(ctx, c.str, e.x, y + 3, 18, 800, c.color, 'center');
  ctx.restore();
}

function drawPart(ctx, p, t) {
  const k = clamp(p.age / p.life, 0, 1);
  if (k >= 1) return;
  const x = p.x + p.vx * p.age + Math.sin(t * 6 + p.x) * 1.2;
  const y = p.y + p.vy * p.age + 90 * p.age * p.age;
  const a = 1 - k;
  if (p.tone === 'bubble') {
    ctx.strokeStyle = 'rgba(226,250,253,' + (a * 0.72) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, p.r * (0.7 + k * 0.7), 0, TAU); ctx.stroke();
  } else {
    ctx.fillStyle = p.tone === 'amber'
      ? 'rgba(240,192,120,' + a + ')'
      : 'rgba(236,252,255,' + (a * 0.9) + ')';
    ctx.beginPath(); ctx.arc(x, y, p.r * (1 - k * 0.5), 0, TAU); ctx.fill();
  }
}

function drawRings(ctx, e) {
  for (const r of e.rings) {
    const age = e.age - r.delay;
    if (age <= 0 || age > r.life) continue;
    const k = age / r.life;
    ctx.strokeStyle = r.color.replace(/[\d.]+\)$/, (1 - k).toFixed(2) + ')');
    ctx.lineWidth = 1.4 + (1 - k) * 2;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, 6 + r.size * k, 2 + r.size * k * 0.34, 0, 0, TAU);
    ctx.stroke();
  }
}

function drawBreak(ctx, e, t) {
  const l = e.line;
  const k = clamp(e.age / 1.1, 0, 1);
  const fall = k * k * 130;
  const vib = Math.max(0, 1 - e.age * 4) * Math.sin(t * 90 + l.seed) * 5;
  const mx = (l.x1 + l.x2) / 2, my = (l.y1 + l.y2) / 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(246,250,252,' + (1 - k) * 0.92 + ')';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(l.x1, l.y1);
  ctx.quadraticCurveTo(mx + vib, my - 12 + fall * 0.5, mx - 16 + vib, my + fall);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(l.x2, l.y2);
  ctx.quadraticCurveTo(mx + 18 + vib, my + 10 + fall * 0.6, mx + 14 + vib, my + 34 + fall);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(9,24,31,' + (1 - k) * 0.55 + ')';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + 44, Math.min(H - 20, e.y + 110 * k)); ctx.stroke();
  ctx.restore();

  const a = (1 - clamp(e.age / 1.2, 0, 1)) * 0.42;
  const vig = ctx.createRadialGradient(640, H * 0.46, H * 0.2, 640, H * 0.46, W * 0.62);
  vig.addColorStop(0, 'rgba(4,12,18,0)');
  vig.addColorStop(1, 'rgba(4,12,18,' + a.toFixed(3) + ')');
  ctx.fillStyle = vig; ctx.fillRect(-20, -20, W + 40, H + 40);
}

export function drawEffects(ctx, game) {
  const t = game.t;
  for (const e of game.effects) {
    if (e.flash > 0 && e.age < 0.3) {
      const a = (1 - e.age / 0.3) * 0.5;
      const g = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, 80);
      g.addColorStop(0, e.kind === 'miss' ? 'rgba(255,190,110,' + a + ')' : 'rgba(255,255,255,' + a + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(e.x - 80, e.y - 80, 160, 160);
    }
    if (e.rings.length) drawRings(ctx, e);
    for (const p of e.parts) drawPart(ctx, p, t);
    if (e.kind === 'break') drawBreak(ctx, e, t);
    if (e.callout) drawCallout(ctx, e, t);
  }
}
