// Ambient life that is not the catch: distant birds over the ridge and bubbles rising from the kelp floor.
import { W, H, SURFACE } from './layout.js';
import { hash01 } from './rng.js';
import { daylight } from './sky.js';

const FLOCKS = [
  { x: 210, y: 122, n: 5, speed: 11, seed: 4 },
  { x: 700, y: 92, n: 4, speed: 7, seed: 17 },
  { x: 1030, y: 150, n: 6, speed: 9, seed: 31 },
];

function bird(ctx, x, y, s, flap, alpha) {
  ctx.strokeStyle = 'rgba(20,36,44,' + alpha + ')';
  ctx.lineWidth = Math.max(1, s * 0.16);
  ctx.lineCap = 'round';
  const lift = Math.sin(flap) * s * 0.46;
  ctx.beginPath();
  ctx.moveTo(x - s, y + lift * 0.20);
  ctx.quadraticCurveTo(x - s * 0.42, y - lift, x, y);
  ctx.quadraticCurveTo(x + s * 0.42, y - lift, x + s, y + lift * 0.20);
  ctx.stroke();
}

/** Distant birds, drawn above the waterline before the reflection is captured. */
export function drawSkyLife(ctx, game) {
  if (game.weather === 'fog' || game.weather === 'drizzle') return;
  const light = daylight(game.hour);
  if (light < 0.18) return;
  const alpha = 0.20 + light * 0.26;
  for (const f of FLOCKS) {
    const span = W + 240;
    const base = ((f.x + game.t * f.speed) % span) - 120;
    for (let i = 0; i < f.n; i++) {
      const spread = (i - (f.n - 1) / 2);
      const x = base + spread * 18 + Math.sin(game.t * 0.4 + f.seed + i) * 10;
      const y = f.y + Math.abs(spread) * 7 + Math.sin(game.t * 0.7 + i * 1.7) * 3;
      const s = 4 + hash01(f.seed + i) * 2.4;
      bird(ctx, x, y, s, game.t * (2.4 + hash01(f.seed + i * 3) * 1.2) + i * 1.1, alpha);
    }
  }
}

const BUBBLES = Array.from({ length: 22 }, (_, i) => ({
  x: 340 + hash01(i * 13 + 5) * 900,
  r: 1.2 + hash01(i * 17 + 2) * 2.8,
  speed: 16 + hash01(i * 19 + 9) * 26,
  phase: hash01(i * 29 + 4) * 100,
  sway: 3 + hash01(i * 31 + 6) * 7,
  start: hash01(i * 37 + 1) * (H - SURFACE),
}));

/** Bubbles drifting up from the seabed, pure functions of game.t. */
export function drawWaterLife(ctx, game) {
  const span = H - SURFACE - 18;
  ctx.save();
  for (let i = 0; i < BUBBLES.length; i++) {
    const b = BUBBLES[i];
    const travel = (game.t * b.speed + b.start) % span;
    const y = H - 16 - travel;
    if (y < SURFACE + 8) continue;
    const x = b.x + Math.sin(game.t * 0.9 + b.phase) * b.sway;
    const fade = Math.min(1, (y - SURFACE) / 90) * (0.35 + 0.45 * Math.sin(game.t * 1.7 + b.phase * 3) * 0.5 + 0.4);
    ctx.globalAlpha = Math.max(0.10, fade * 0.55);
    ctx.strokeStyle = 'rgba(216,244,246,0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, b.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(x - b.r * 0.34, y - b.r * 0.34, Math.max(0.5, b.r * 0.32), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
