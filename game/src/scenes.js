// Staged moments for the screenshots (?shot=fight|landed|journal|shop&seed=N): real game state, replayed from a seed.
import { speciesById, lengthFor, priceOf } from './species.js';
import { spawnFish, updateFishes } from './fishes.js';
import { depthToY } from './layout.js';
import { hook, landCatch } from './fishing.js';

function logCatch(game, id, kg, hour, depth) {
  const sp = speciesById[id]; const value = priceOf(sp, kg);
  game.dayLog.push({ id, name: sp.name, kg, value, hour, depth });
  const e = game.journal[id]; game.journal[id] = { count: (e ? e.count : 0) + 1, best: Math.max(kg, e ? e.best : 0), first: 1 };
  game.money += value;
}

function fishOf(game, id, kg, x, y) {
  const f = spawnFish(game, x); f.sp = speciesById[id]; f.kg = kg; f.len = lengthFor(f.sp, kg); f.y = y; f.x = x; game.fishes.push(f); return f;
}

function settle(game, seconds) { for (let i = 0; i < seconds * 30; i++) { game.t += 1 / 30; updateFishes(game, 1 / 30); } }

const DAY_ONE = [['herring', 0.32, 6.9, 5], ['char', 1.84, 7.4, 12], ['perch', 0.61, 8.2, 4], ['pollock', 3.12, 10.5, 21], ['wrasse', 0.94, 12.1, 7], ['char', 2.46, 13.3, 15], ['cod', 6.35, 14.6, 31], ['herring', 0.4, 15.2, 6], ['salmon', 8.1, 16.4, 18]];

export function stageShot(game, name) {
  game.overlay = null; game.t = 40;
  if (name === 'fight') {
    game.hour = 18.45; game.weather = 'clear'; game.wind = 0.35; game.tackle = { rod: 1, line: 1, reel: 1, lure: 1 };
    DAY_ONE.slice(0, 6).forEach((c) => logCatch(game, ...c)); game.money = 268;
    settle(game, 2);
    const f = fishOf(game, 'salmon', 7.4, 790, depthToY(24));
    hook(game, f); Object.assign(game.fight, { tension: 0.78, stamina: 0.58, run: 0.9, runDir: 1, heading: 1, phase: 2.2 });
    game.fight.mouthX = f.x + f.len * 1.7 * 0.5; game.fight.mouthY = f.y; game.toasts = [];
  } else if (name === 'landed') {
    game.hour = 10.2; game.weather = 'fog'; game.wind = 0.2; game.tackle = { rod: 1, line: 2, reel: 1, lure: 2 };
    DAY_ONE.slice(0, 7).forEach((c) => logCatch(game, ...c)); game.money = 344;
    settle(game, 2);
    const f = fishOf(game, 'halibut', 18.6, 330, depthToY(52)); game.hour = 10.2;
    landCatch(game, f); game.card.rec.depth = 52; game.splashes = [];
  } else if (name === 'journal') {
    game.hour = 16.6; game.weather = 'breezy'; game.wind = 0.9;
    DAY_ONE.forEach((c) => logCatch(game, ...c)); logCatch(game, 'halibut', 18.6, 10.2, 52); game.money = 562;
    game.dayLog.sort((a, b) => a.hour - b.hour);
    settle(game, 2); game.overlay = 'journal';
  } else if (name === 'shop') {
    game.hour = 19.7; game.weather = 'clear'; game.wind = 0.2; game.tackle = { rod: 1, line: 1, reel: 0, lure: 1 };
    DAY_ONE.forEach((c) => logCatch(game, ...c)); game.money = 466;
    settle(game, 2); game.overlay = 'shop';
  } else if (name === 'title') {
    settle(game, 2); game.overlay = 'title';
  }
}
