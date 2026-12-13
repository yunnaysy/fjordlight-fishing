// Fish population: spawning by time and weather, shoaling, curiosity, and the drawing of each species.
import { W, H, SURFACE, depthToY, clamp } from './layout.js';
import { SPECIES, presenceWeight, lengthFor } from './species.js';
import { weightedPick } from './rng.js';

const POPULATION = 30;
let nextId = 1;

export function spawnFish(game, x) {
  const { rng } = game;
  const sp = weightedPick(rng, SPECIES.map((s) => ({ item: s, weight: presenceWeight(s, game.hour, game.weather) })));
  const kg = +(sp.kg[0] + Math.pow(rng(), 1.8) * (sp.kg[1] - sp.kg[0])).toFixed(2);
  const depth = rng.range(sp.depth[0], sp.depth[1]);
  const dir = rng.chance(0.5) ? 1 : -1;
  const f = { id: nextId++, sp, kg, len: lengthFor(sp, kg), x: x ?? rng.range(340, W - 20), y: depthToY(depth), vx: dir * rng.range(14, 30), vy: 0, phase: rng() * 6, school: null, mood: 'roam', cool: 0 };
  return f;
}

export function populate(game) {
  game.fishes = [];
  for (let i = 0; i < POPULATION; i++) {
    const f = spawnFish(game);
    game.fishes.push(f);
    if (f.sp.school) for (let k = 0; k < 3; k++) {
      const m = { ...spawnFish(game), sp: f.sp };
      m.kg = +(f.kg * game.rng.range(0.8, 1.2)).toFixed(2); m.len = lengthFor(f.sp, m.kg);
      m.x = f.x + game.rng.range(-40, 40); m.y = clamp(f.y + game.rng.range(-20, 20), depthToY(f.sp.depth[0]), depthToY(f.sp.depth[1])); m.vx = f.vx; m.school = f.id; f.school = f.id;
      game.fishes.push(m); i++;
    }
  }
}

/** Steering: shoal cohesion, wander, depth bands, and the pull of the lure for a curious fish. */
export function updateFishes(game, dt) {
  const { rng } = game; const fishes = game.fishes;
  for (const f of fishes) {
    if (f.mood === 'hooked') continue;
    f.phase += dt * (3 + Math.abs(f.vx) * 0.08);
    f.cool = Math.max(0, f.cool - dt);
    const top = depthToY(f.sp.depth[0]), bottom = Math.min(depthToY(f.sp.depth[1]), H - 40);
    if (f.mood === 'curious' && game.lure && game.lure.inWater) {
      const tx = game.lure.x + (f.x < game.lure.x ? -f.len * 0.55 : f.len * 0.55); const ty = game.lure.y + 2;
      const dx = tx - f.x, dy = ty - f.y; const d = Math.hypot(dx, dy) || 1;
      const sp = Math.min(46, d * 1.4);
      f.vx += ((dx / d) * sp - f.vx) * dt * 2.2; f.vy += ((dy / d) * sp - f.vy) * dt * 2.2;
    } else if (f.mood === 'flee') {
      f.vx += Math.sign(f.vx || 1) * 120 * dt; f.vy += -20 * dt; if (f.cool <= 0) f.mood = 'roam';
    } else {
      if (rng.chance(dt * 0.25)) f.vx = -f.vx * rng.range(0.7, 1.1);
      f.vx = clamp(f.vx + (rng() - 0.5) * 12 * dt, -38, 38);
      if (Math.abs(f.vx) < 8) f.vx = Math.sign(f.vx || 1) * 10;
      f.vy += (rng() - 0.5) * 30 * dt;
      if (f.y < top) f.vy += 30 * dt; if (f.y > bottom) f.vy -= 30 * dt;
      f.vy *= 1 - dt * 1.5;
      if (f.school) {
        let cx = 0, cy = 0, vx = 0, n = 0;
        for (const o of fishes) if (o !== f && o.school === f.school && o.mood !== 'hooked') { cx += o.x; cy += o.y; vx += o.vx; n++; if (Math.hypot(o.x - f.x, o.y - f.y) < 16) { f.vy += (f.y - o.y) * dt * 3; } }
        if (n) { f.vx += ((vx / n) - f.vx) * dt * 1.2 + ((cx / n) - f.x) * dt * 0.25; f.vy += ((cy / n) - f.y) * dt * 0.3; }
      }
    }
    f.x += f.vx * dt; f.y += f.vy * dt;
    f.y = clamp(f.y, SURFACE + 14, H - 40);
    if (f.x < 330 && f.vx < 0 && f.mood !== 'curious') f.vx = Math.abs(f.vx);
    if (f.x > W - 10 && f.vx > 0) f.vx = -Math.abs(f.vx);
  }
}

export function removeFish(game, fish) {
  game.fishes = game.fishes.filter((f) => f !== fish);
  game.fishes.push(spawnFish(game, game.rng.chance(0.5) ? W + 30 : 360));
}

/** Side-view fish body, drawn facing +x then mirrored by heading. 'silhouette' fish are shadows in the murk. */
export function drawFishShape(ctx, sp, len, x, y, heading, phase, opts = {}) {
  const { silhouette = false, alpha = 1, angle = 0 } = opts;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(heading < 0 ? -1 : 1, 1); ctx.globalAlpha = alpha;
  const L = len, Hh = sp.eel ? L * 0.11 : sp.flat ? L * 0.34 : L * 0.27;
  const wag = Math.sin(phase) * L * 0.06;
  const body = silhouette ? 'rgba(10,26,34,0.72)' : sp.body;
  if (sp.eel) {
    ctx.strokeStyle = body; ctx.lineCap = 'round'; ctx.lineWidth = Hh;
    ctx.beginPath(); ctx.moveTo(L * 0.5, 0);
    for (let i = 1; i <= 10; i++) { const u = i / 10; ctx.lineTo(L * 0.5 - L * u, Math.sin(phase + u * 5) * L * 0.05 * u); }
    ctx.stroke();
    if (!silhouette) { ctx.strokeStyle = sp.back; ctx.lineWidth = Hh * 0.35; ctx.beginPath(); ctx.moveTo(L * 0.4, -Hh * 0.3); for (let i = 1; i <= 9; i++) { const u = i / 10; ctx.lineTo(L * 0.5 - L * u, Math.sin(phase + u * 5) * L * 0.05 * u - Hh * 0.3); } ctx.stroke(); ctx.fillStyle = '#101418'; ctx.beginPath(); ctx.arc(L * 0.42, -Hh * 0.12, Math.max(1.4, L * 0.016), 0, 7); ctx.fill(); }
    ctx.restore(); return;
  }
  // tail
  ctx.fillStyle = silhouette ? body : sp.back;
  ctx.beginPath(); ctx.moveTo(-L * 0.36, 0); ctx.lineTo(-L * 0.52, -Hh * 0.62 + wag); ctx.lineTo(-L * 0.47, wag * 0.3); ctx.lineTo(-L * 0.52, Hh * 0.62 + wag); ctx.closePath(); ctx.fill();
  // dorsal fin
  ctx.beginPath(); ctx.moveTo(-L * 0.08, -Hh * 0.45); ctx.quadraticCurveTo(L * 0.02, -Hh * 0.95, L * 0.14, -Hh * 0.44); ctx.closePath(); ctx.fill();
  // body
  const grad = silhouette ? body : (() => { const g = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2); g.addColorStop(0, sp.back); g.addColorStop(0.45, sp.body); g.addColorStop(1, sp.belly); return g; })();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.42, -Hh * 0.62, -L * 0.18, -Hh * 0.6, -L * 0.38, 0);
  ctx.bezierCurveTo(-L * 0.18, Hh * 0.6, L * 0.42, Hh * 0.62, L * 0.5, 0);
  ctx.fill();
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L * 0.4, -Hh * 0.05); ctx.quadraticCurveTo(0, Hh * 0.02, -L * 0.32, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(L * 0.3, 0, Hh * 0.32, -1, 1); ctx.stroke();
    ctx.fillStyle = '#f7f9fa'; ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.1, Math.max(1.6, L * 0.035), 0, 7); ctx.fill();
    ctx.fillStyle = '#0f1418'; ctx.beginPath(); ctx.arc(L * 0.385, -Hh * 0.1, Math.max(1, L * 0.02), 0, 7); ctx.fill();
    if (sp.id === 'halibut') { ctx.fillStyle = 'rgba(255,214,140,0.8)'; ctx.beginPath(); ctx.arc(L * 0.26, Hh * 0.1, L * 0.03, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}

export function drawFishes(ctx, game) {
  for (const f of game.fishes) {
    if (f.mood === 'hooked') continue;
    const depthFade = clamp(1 - (f.y - SURFACE) / 520, 0.35, 1);
    drawFishShape(ctx, f.sp, f.len, f.x, f.y, f.vx, f.phase, { silhouette: true, alpha: depthFade, angle: Math.atan2(f.vy, Math.abs(f.vx) + 1) * 0.4 * Math.sign(f.vx || 1) });
  }
}
