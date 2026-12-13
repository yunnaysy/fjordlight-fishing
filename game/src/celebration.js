// The landing celebration: a "+$value" pop-up, shimmer and droplets, and brass-glowing HUD roll-up counters.
// Particle positions are pure hashes of their index and the celebration's age, so a replay is identical.
import { W, H, SURFACE, clamp, lerp } from './layout.js';
import { hash01 } from './rng.js';
import { sfx } from './audio.js';
import { glassDark, text, BRASS, rgba } from './ui-kit.js';

const TAU = Math.PI * 2;
const quiet = (game) => game.staging === true;

export function spawnCelebration(game, { x, y, value, from, to, silent = false }) {
  const parts = [];
  for (let i = 0; i < 30; i++) {
    parts.push({
      seed: i * 13 + 7,
      angle: hash01(i * 13 + 7) * TAU,
      speed: 34 + hash01(i * 17 + 3) * 120,
      rise: 26 + hash01(i * 19 + 5) * 80,
      size: 0.9 + hash01(i * 23 + 9) * 2.4,
      drop: i % 3 === 0,
    });
  }
  game.celebration = { age: 0, life: 1.45, x, y, value, from, to, parts };
  if (!silent && !quiet(game)) sfx.happyCatch();
}

export function updateCelebration(game, dt) {
  const c = game.celebration;
  if (c) c.age += dt;
}

const ease = (t) => t * t * (3 - 2 * t);

/** Values the HUD should display this frame; counters roll from the old catch to the new one. */
export function hudDisplay(game) {
  const worth = game.dayLog.reduce((s, c) => s + c.value, 0);
  const final = { catch: game.dayLog.length, haul: worth, purse: game.money, pulse: 0 };
  const c = game.celebration;
  if (!c || c.age >= c.life) return final;
  const k = ease(clamp(c.age / 0.9, 0, 1));
  const pulse = c.age < 1.4 ? (1 - c.age / 1.4) * (0.62 + 0.38 * Math.sin(game.t * 9)) : 0;
  return {
    catch: Math.round(lerp(c.from.catch, c.to.catch, k)),
    haul: Math.round(lerp(c.from.haul, c.to.haul, k)),
    purse: Math.round(lerp(c.from.purse, c.to.purse, k)),
    pulse: clamp(pulse, 0, 1),
  };
}

export function drawCelebration(ctx, game) {
  const c = game.celebration;
  if (!c || c.age >= c.life) return;
  const t = c.age;
  ctx.save();
  for (const p of c.parts) {
    const life = 0.55 + hash01(p.seed + 1) * 0.7;
    const k = clamp(t / life, 0, 1);
    if (k >= 1) continue;
    const x = c.x + Math.cos(p.angle) * p.speed * t;
    const y = c.y + Math.sin(p.angle) * p.speed * t * 0.5 - p.rise * t + (p.drop ? 140 * t * t : 0);
    const a = (1 - k) * (0.55 + hash01(p.seed + 2) * 0.45);
    const r = p.size * (1 - k * 0.4);
    if (p.drop) {
      ctx.fillStyle = 'rgba(226,250,253,' + (a * 0.8) + ')';
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.7, r * 1.5, 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(BRASS, a * 0.8);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - r * 2.4, y); ctx.lineTo(x + r * 2.4, y);
      ctx.moveTo(x, y - r * 2.4); ctx.lineTo(x, y + r * 2.4);
      ctx.stroke();
    }
  }

  const pop = clamp(t / 0.75, 0, 1);
  const a = Math.min(1, pop * 5) * (1 - clamp((t - 0.9) / 0.5, 0, 1));
  if (a > 0) {
    ctx.globalAlpha = a;
    const label = '+$' + c.value;
    const w = Math.max(118, label.length * 15 + 34);
    const y = c.y - 20 - pop * 74;
    glassDark(ctx, c.x - w / 2, y - 22, w, 38, 19, 0.93);
    text(ctx, label, c.x, y + 3, 19, 800, '#FFFFFF', 'center');
    ctx.strokeStyle = rgba(BRASS, 0.7 * a);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(c.x, SURFACE + 8, 28 + pop * 66, 4 + pop * 8, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}
