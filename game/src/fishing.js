// The fishing loop: aim, charge, cast, sink, nibble, strike, fight, land.
import { W, SURFACE, HOOK_POINT, ROD_BASE, HOOKED_SCALE, depthToY, yToDepth, clamp } from './layout.js';
import { gear } from './tackle.js';
import { priceOf, RARITY } from './species.js';
import { removeFish } from './fishes.js';
import { rodPose } from './angler.js';
import { sfx } from './audio.js';
import { spawnStrike, spawnMiss, spawnBreak } from './effects.js';
import { spawnCelebration } from './celebration.js';

export function toast(game, text, tone = 'info') { game.toasts.push({ text, tone, age: 0 }); if (game.toasts.length > 3) game.toasts.shift(); }

export function castReach(game) { return gear(game, 'rod').cast; }

export function startCharge(game) { game.phase = 'charge'; game.power = 0; game.powerDir = 1; }

export function releaseCast(game) {
  const tip = rodPose(game).tip; const reach = castReach(game);
  const landX = clamp(ROD_BASE.x + 70 + game.power * reach, 330, W - 14);
  const err = Math.abs(landX - game.aim.x);
  game.castQuality = err < 26 ? 'perfect' : err < 70 ? 'good' : 'wide';
  const maxDepth = gear(game, 'lure').depth;
  game.lure = { x: tip.x, y: tip.y, sx: tip.x, sy: tip.y, tx: landX, t: 0, targetY: Math.min(game.aim.y, depthToY(maxDepth)), inWater: false };
  game.phase = 'flight'; sfx.cast();
}

function enterWater(game) {
  const l = game.lure; l.inWater = true; l.y = SURFACE + 2;
  game.splashes.push({ x: l.x, age: 0, life: 0.9, size: 0.7 }); sfx.plop();
  game.phase = 'wait'; game.wait = { stage: 'sink', suitor: null, timer: 0, nibbles: 0, twitch: 0, boost: game.castQuality === 'perfect' ? 1.3 : game.castQuality === 'good' ? 1.1 : 0.9 };
  if (game.castQuality === 'perfect') toast(game, 'Perfect cast: fish notice the lure sooner', 'good');
}

export function updateFishing(game, dt, input) {
  if (game.phase === 'aim') {
    game.aim.x = clamp(input.aimX, 340, W - 20); game.aim.y = clamp(input.aimY, SURFACE + 24, 700);
    if (input.pressed) startCharge(game);
  } else if (game.phase === 'charge') {
    game.aim.x = clamp(input.aimX, 340, W - 20); game.aim.y = clamp(input.aimY, SURFACE + 24, 700);
    game.power += game.powerDir * dt * 0.85;
    if (game.power > 1) { game.power = 1; game.powerDir = -1; } if (game.power < 0) { game.power = 0; game.powerDir = 1; }
    if (input.released || !input.down) releaseCast(game);
  } else if (game.phase === 'flight') {
    const l = game.lure; l.t += dt / 0.85; const u = clamp(l.t, 0, 1);
    l.x = l.sx + (l.tx - l.sx) * u; l.y = l.sy + (SURFACE - l.sy) * u - Math.sin(u * Math.PI) * 120;
    if (u >= 1) enterWater(game);
  } else if (game.phase === 'wait') updateWait(game, dt, input);
  else if (game.phase === 'fight') updateFight(game, dt, input);
}

function updateWait(game, dt, input) {
  const l = game.lure, w = game.wait; const lure = gear(game, 'lure');
  w.twitch = Math.max(0, w.twitch - dt);
  if (input.keys.KeyW || input.keys.ArrowUp) l.targetY = Math.max(SURFACE + 14, l.targetY - 60 * dt);
  if (input.keys.KeyS || input.keys.ArrowDown) l.targetY = Math.min(depthToY(lure.depth), l.targetY + 60 * dt);
  l.y += (l.targetY - l.y) * Math.min(1, dt * 1.2); l.y += Math.sin(game.t * 3) * 0.15;
  if (Math.abs(l.y - l.targetY) < 6 && w.stage === 'sink') w.stage = 'drift';
  if (input.reelHome) { game.phase = 'aim'; game.lure = null; if (w.suitor) w.suitor.mood = 'roam'; return; }

  if (!w.suitor) {
    if (input.pressed && w.twitch <= 0) { w.twitch = 0.35; l.y -= 10; w.boost = Math.min(1.8, w.boost + 0.15); }
    const radius = 150 * lure.pull * w.boost;
    for (const f of game.fishes) {
      if (f.mood !== 'roam' || f.cool > 0) continue;
      const d = Math.hypot(f.x - l.x, (f.y - l.y) * 1.5);
      if (d < radius && game.rng.chance(dt * 0.55 * w.boost)) { f.mood = 'curious'; w.suitor = f; w.timer = 0; w.nibbles = 0; w.stage = 'approach'; break; }
    }
    w.boost = Math.max(0.8, w.boost - dt * 0.03);
  } else {
    const f = w.suitor; w.timer += dt;
    const d = Math.hypot(f.x + (f.vx > 0 ? f.len * 0.5 : -f.len * 0.5) - l.x, f.y - l.y);
    if (w.stage === 'approach' && d < 22) { w.stage = 'nibble'; w.timer = 0; w.nextNibble = 0.4 + game.rng() * 0.6; w.needed = game.rng.int(1, 3); }
    else if (w.stage === 'approach' && w.timer > 7) { spook(game, 'It lost interest'); return; }
    if (w.stage === 'nibble') {
      if (input.pressed) { spook(game, 'Too early: the fish spooked', true); return; }
      if (w.timer > w.nextNibble) { w.nibbles++; w.timer = 0; w.nextNibble = 0.45 + game.rng() * 0.7; l.y += 5; sfx.nibble(); if (w.nibbles >= w.needed) { w.stage = 'bite'; w.timer = 0; sfx.bite(); game.splashes.push({ x: l.x, age: 0, life: 0.6, size: 0.4 }); } }
    } else if (w.stage === 'bite') {
      l.y += 18 * dt;
      if (input.pressed) { hook(game, f); return; }
      if (w.timer > 0.85) { spook(game, 'Missed the strike', true); return; }
    }
  }
}

function spook(game, msg, missed = false) {
  const f = game.wait.suitor; if (f) { f.mood = 'flee'; f.cool = 2.5; f.vx = (f.x > game.lure.x ? 1 : -1) * 60; }
  game.wait.suitor = null; game.wait.stage = 'drift';
  if (missed) spawnMiss(game, game.lure.x, game.lure.y); else sfx.escape();
  toast(game, msg, 'warn');
}

export function hook(game, fish) {
  fish.mood = 'hooked';
  game.fight = { fish, sp: fish.sp, kg: fish.kg, x: fish.x, y: fish.y, mouthX: fish.x, mouthY: fish.y, tension: 0.35, stamina: 1, run: 0, runDir: 1, runTimer: 0.8, snapT: 0, slackT: 0, click: 0, heading: -1, phase: 0, time: 0, thrash: 0.2, splashClock: 0.3, hookKick: 1 };
  game.phase = 'fight'; game.lure = null; game.wait = null;
  game.boat.vy += 3.2;
  spawnStrike(game, fish.x, fish.y);
  toast(game, 'Hooked! Hold to reel, ease off when the line burns', 'good');
}

/** Tension mini-game: reeling and fish runs push the line toward its limit; steering against a run relieves it. */
function updateFight(game, dt, input) {
  const f = game.fight; const line = gear(game, 'line'), reel = gear(game, 'reel'); const { rng } = game;
  f.time += dt; f.phase += dt * 9;
  f.hookKick = Math.max(0, f.hookKick - dt * 3);
  const reeling = input.down;
  const steer = input.steer || ((input.keys.KeyA || input.keys.ArrowLeft) ? -1 : (input.keys.KeyD || input.keys.ArrowRight) ? 1 : 0);
  f.runTimer -= dt;
  if (f.run > 0) f.run -= dt;
  else if (f.runTimer <= 0) { f.run = rng.range(0.6, 1.5) * (0.4 + f.stamina); f.runDir = rng.chance(0.5) ? -1 : 1; f.runTimer = rng.range(1.4, 3.4) / (f.sp.strength + 0.5); }
  const running = f.run > 0;
  const heft = clamp(f.kg / line.max, 0, 1.6);
  const pull = f.sp.strength * (0.35 + 0.65 * f.stamina) * (0.55 + heft * 0.8);
  let target = 0.1 + (reeling ? 0.36 : 0) + (running ? pull * 0.95 : pull * 0.22);
  if (running && steer === -f.runDir) target -= 0.26;
  if (running && steer === f.runDir) target += 0.12;
  f.tension += (target - f.tension) * Math.min(1, dt * 3) + (rng() - 0.5) * 0.02;
  f.tension = clamp(f.tension, 0, 1.15);

  const dx = HOOK_POINT.x - f.x, dy = HOOK_POINT.y - f.y; const dist = Math.hypot(dx, dy) || 1;
  if (reeling) { const sp = reel.speed * (running ? 0.25 : 1) * (1 - 0.4 * f.stamina); f.x += (dx / dist) * sp * dt; f.y += (dy / dist) * sp * dt; f.click += dt; if (f.click > 0.07) { f.click = 0; sfx.reelClick(f.tension); } }
  if (running) { const sp = (30 + 70 * f.sp.strength) * (0.3 + f.stamina); f.x += f.runDir * sp * dt; f.y += (rng() - 0.35) * sp * 0.5 * dt; f.heading = f.runDir; }
  else f.heading = dx > 0 ? 1 : -1;
  f.x = clamp(f.x, 320, W - 20); f.y = clamp(f.y, SURFACE + 16, 690);
  f.stamina = clamp(f.stamina - dt * (0.03 + f.tension * 0.13) / f.sp.stamina, 0, 1);

  const surfaceRun = clamp(1 - (f.y - SURFACE) / 130, 0, 1);
  const thrashTarget = clamp((running ? 0.62 : 0.20) + f.tension * 0.38 + surfaceRun * 0.22, 0, 1.35);
  f.thrash += (thrashTarget - f.thrash) * Math.min(1, dt * 5);
  f.splashClock -= dt;
  if (f.splashClock <= 0) {
    f.splashClock = 0.42 + rng() * 0.7;
    if (f.y < SURFACE + 118 && (running || f.tension > 0.5)) {
      game.splashes.push({ x: f.x, age: 0, life: 0.75, size: 0.45 + f.thrash * 0.55 });
      if (rng.chance(0.4)) sfx.splash(0.4 + f.thrash * 0.4);
    }
  }

  const L = f.fish.len * HOOKED_SCALE; f.mouthX = f.x + f.heading * L * 0.5; f.mouthY = f.y;

  if (f.tension > 0.97) { f.snapT += dt; if (f.snapT > 0.25 && rng.chance(dt * 6)) sfx.strain(f.tension); } else f.snapT = Math.max(0, f.snapT - dt * 2);
  if (f.tension < 0.13) f.slackT += dt; else f.slackT = 0;
  if (f.snapT > 0.6) return endFight(game, 'snap');
  if (f.slackT > 2.4) return endFight(game, 'slack');
  if (dist < 36) return endFight(game, 'landed');
}

function endFight(game, how) {
  const f = game.fight;
  const tip = rodPose(game).tip;
  game.phase = 'aim'; game.fight = null;
  if (how === 'snap' || how === 'slack') {
    spawnBreak(game, how === 'snap' ? 'snap' : 'escaped', { x1: tip.x, y1: tip.y, x2: f.mouthX, y2: f.mouthY });
    game.boat.vy -= 4;
    toast(game, how === 'snap' ? 'The line snapped! A stronger line holds heavier fish' : 'Too much slack: it shook the hook', how === 'snap' ? 'bad' : 'warn');
    const fish = f.fish; fish.mood = 'flee'; fish.cool = 3; fish.x = f.x; fish.y = f.y;
    fish.vx = (f.runDir || 1) * 95; fish.vy = 34;
    return;
  }
  const sx = HOOK_POINT.x + 10;
  game.splashes.push({ x: sx, age: 0, life: 1.25, size: 1.65 });
  game.splashes.push({ x: sx + 24, age: 0.12, life: 1.0, size: 1.0 });
  game.boat.vy -= 7;
  sfx.splash(1.5);
  landCatch(game, f.fish);
}

/** Record a landed fish in the day's ledger, the purse and the journal, and show its card. */
export function landCatch(game, fish) {
  const value = priceOf(fish.sp, fish.kg);
  const old = {
    catch: game.dayLog.length,
    haul: game.dayLog.reduce((s, r) => s + r.value, 0),
    purse: game.money,
  };
  const entry = game.journal[fish.sp.id];
  const isNew = !entry; const isBest = !!entry && fish.kg > entry.best;
  game.journal[fish.sp.id] = { count: (entry ? entry.count : 0) + 1, best: Math.max(fish.kg, entry ? entry.best : 0), first: entry ? entry.first : game.day };
  const rec = { id: fish.sp.id, name: fish.sp.name, kg: fish.kg, value, hour: game.hour, depth: Math.round(yToDepth(fish.y)) };
  game.dayLog.push(rec); game.money += value; game.lifetime += value;
  game.card = { fish, value, isNew, isBest, rec, age: 0 };
  game.overlay = 'breach';
  game.breachUntil = game.t + 0.55;
  removeFish(game, fish);
  spawnCelebration(game, {
    x: HOOK_POINT.x - 50, y: SURFACE + 12, value,
    from: old,
    to: { catch: game.dayLog.length, haul: game.dayLog.reduce((s, r) => s + r.value, 0), purse: game.money },
  });
  if (RARITY[fish.sp.rarity]) game.bestValue = Math.max(game.bestValue, value);
}
