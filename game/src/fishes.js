// The fjord's living population: spawning by hour and weather, shoaling, curiosity, scattering from splashes.
import { W, H, SURFACE, depthToY, clamp } from './layout.js';
import { SPECIES, presenceWeight, lengthFor } from './species.js';
import { weightedPick } from './rng.js';
import { drawFishIllustration } from './fish-art.js';

const POPULATION = 28;
let nextId = 1;

export function spawnFish(game, x) {
  const { rng } = game;
  const sp = weightedPick(rng, SPECIES.map((s) => ({ item: s, weight: presenceWeight(s, game.hour, game.weather) })));
  const kg = +(sp.kg[0] + Math.pow(rng(), 1.8) * (sp.kg[1] - sp.kg[0])).toFixed(2);
  const depth = rng.range(sp.depth[0], sp.depth[1]);
  const dir = rng.chance(0.5) ? 1 : -1;
  return {
    id: nextId++, sp, kg, len: lengthFor(sp, kg), x: x ?? rng.range(340, W - 20), y: depthToY(depth),
    vx: dir * rng.range(14, 30), vy: 0, phase: rng() * 6, school: null, mood: 'roam', cool: 0, spook: 0,
  };
}

export function populate(game) {
  game.fishes = [];
  for (let i = 0; i < POPULATION; i++) {
    const f = spawnFish(game);
    game.fishes.push(f);
    if (f.sp.school) {
      const n = 2 + game.rng.int(0, 2);
      for (let k = 0; k < n; k++) {
        const m = { ...spawnFish(game), sp: f.sp, school: f.id };
        m.kg = +(f.kg * game.rng.range(0.78, 1.22)).toFixed(2);
        m.len = lengthFor(f.sp, m.kg);
        m.x = f.x + game.rng.range(-46, 46);
        m.y = clamp(f.y + game.rng.range(-24, 24), depthToY(f.sp.depth[0]), depthToY(f.sp.depth[1]));
        m.vx = f.vx;
        m.phase = game.rng() * 6;
        f.school = f.id;
        game.fishes.push(m);
        i++;
      }
    }
  }
}

function spookNearSplash(game, f) {
  if (f.mood === 'hooked' || f.mood === 'curious') return;
  for (const s of game.splashes) {
    if (s.age > 0.45) continue;
    const reach = 78 + s.size * 34;
    if (Math.abs(f.x - s.x) < reach && f.y < SURFACE + 210) {
      f.mood = 'flee';
      f.cool = Math.max(f.cool, 1.6 + s.size);
      f.vx = (f.x >= s.x ? 1 : -1) * (46 + s.size * 24);
      f.vy = -18 - s.size * 10;
      f.spook = 0.8;
      return;
    }
  }
}

export function updateFishes(game, dt) {
  const { rng } = game;
  const fishes = game.fishes;
  for (const f of fishes) {
    if (f.mood === 'hooked') continue;
    if (f.spook > 0) f.spook = Math.max(0, f.spook - dt);
    if (!f.spook) spookNearSplash(game, f);
    f.phase += dt * (3 + Math.abs(f.vx) * 0.08 + (f.mood === 'flee' ? 6 : 0));
    f.cool = Math.max(0, f.cool - dt);
    const top = depthToY(f.sp.depth[0]);
    const bottom = Math.min(depthToY(f.sp.depth[1]), H - 44);
    if (f.mood === 'curious' && game.lure && game.lure.inWater) {
      const tx = game.lure.x + (f.x < game.lure.x ? -f.len * 0.55 : f.len * 0.55);
      const ty = game.lure.y + 2;
      const dx = tx - f.x, dy = ty - f.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = Math.min(46, d * 1.4);
      f.vx += ((dx / d) * sp - f.vx) * dt * 2.2;
      f.vy += ((dy / d) * sp - f.vy) * dt * 2.2;
    } else if (f.mood === 'flee') {
      f.vx += Math.sign(f.vx || 1) * 110 * dt;
      f.vy += -20 * dt;
      if (f.cool <= 0) f.mood = 'roam';
    } else {
      if (rng.chance(dt * 0.25)) f.vx = -f.vx * rng.range(0.7, 1.1);
      f.vx = clamp(f.vx + (rng() - 0.5) * 12 * dt, -42, 42);
      if (Math.abs(f.vx) < 8) f.vx = Math.sign(f.vx || 1) * 10;
      f.vy += (rng() - 0.5) * 30 * dt;
      if (f.y < top) f.vy += 30 * dt;
      if (f.y > bottom) f.vy -= 30 * dt;
      f.vy *= 1 - dt * 1.5;
      if (f.school) {
        let cx = 0, cy = 0, vx = 0, n = 0;
        for (const o of fishes) {
          if (o === f || o.school !== f.school || o.mood === 'hooked') continue;
          cx += o.x; cy += o.y; vx += o.vx; n++;
          if (Math.hypot(o.x - f.x, o.y - f.y) < 16) f.vy += (f.y - o.y) * dt * 3;
        }
        if (n) {
          f.vx += ((vx / n) - f.vx) * dt * 1.2 + ((cx / n) - f.x) * dt * 0.25;
          f.vy += ((cy / n) - f.y) * dt * 0.3;
        }
      }
    }
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.y = clamp(f.y, SURFACE + 14, H - 44);
    if (f.x < 330 && f.vx < 0 && f.mood !== 'curious') f.vx = Math.abs(f.vx);
    if (f.x > W - 10 && f.vx > 0) f.vx = -Math.abs(f.vx);
  }
}

export function removeFish(game, fish) {
  game.fishes = game.fishes.filter((f) => f !== fish);
  game.fishes.push(spawnFish(game, game.rng.chance(0.5) ? W + 30 : 360));
}

/** A compatibility wrapper around the shared illustration routine. */
export function drawFishShape(ctx, sp, len, x, y, heading, phase, opts = {}) {
  drawFishIllustration(ctx, sp, { ...opts, x, y, len, heading, phase });
}

function weatherHaze(weather) {
  if (weather === 'fog') return 0.16;
  if (weather === 'overcast' || weather === 'drizzle') return 0.10;
  return 0;
}

export function drawFishes(ctx, game) {
  const extra = weatherHaze(game.weather);
  for (const f of game.fishes) {
    if (f.mood === 'hooked') continue;
    const depthT = clamp((f.y - SURFACE) / (H - SURFACE), 0, 1);
    const haze = clamp(depthT * 0.9 + extra, 0, 1);
    const alpha = clamp(1 - depthT * 0.34, 0.45, 1);
    const angle = Math.atan2(f.vy, Math.abs(f.vx) + 1) * 0.35 * Math.sign(f.vx || 1);
    drawFishIllustration(ctx, f.sp, {
      x: f.x, y: f.y, len: f.len, heading: f.vx, phase: f.phase, angle,
      alpha, haze, detail: f.len > 46,
    });
  }
}

export function scatterAround(game, x, radius = 120, strength = 1) {
  for (const f of game.fishes) {
    if (f.mood === 'hooked' || f.mood === 'curious') continue;
    if (Math.abs(f.x - x) < radius && f.y < SURFACE + 240) {
      f.mood = 'flee';
      f.cool = Math.max(f.cool, 1.8 * strength);
      f.vx = (f.x >= x ? 1 : -1) * (44 + 30 * strength);
      f.vy = -12 - 10 * strength;
    }
  }
}
