// A new day on the fjord: the whole mutable game state, and the clock and weather that move it.
import { makeRng } from './rng.js';
import { populate } from './fishes.js';

export function createGame(seed = 1) {
  const game = {
    rng: makeRng(seed), seed, t: 0, hour: 6.4, day: 1, weather: 'clear', wind: 0.3, weatherClock: 2.5,
    money: 30, lifetime: 0, bestValue: 0, tackle: { rod: 0, line: 0, reel: 0, lure: 0 },
    phase: 'aim', overlay: 'title', aim: { x: 700, y: 470 }, power: 0, powerDir: 1, castQuality: 'good',
    lure: null, wait: null, fight: null, card: null, dayLog: [], journal: {}, toasts: [], splashes: [], fishes: [], buttons: [], input: null,
    boat: { y: 0, vy: 0, tilt: 0, vtilt: 0 },
    effects: [], shake: { amp: 0, time: 0, duration: 0, seed: 0 }, celebration: null, staging: false,
  };
  populate(game);
  return game;
}

const WEATHERS = ['clear', 'clear', 'breezy', 'overcast', 'fog', 'drizzle'];

export function advanceClock(game, dt) {
  game.hour += dt * (2 / 60); // two game minutes per second
  game.weatherClock -= dt * (2 / 60);
  if (game.weatherClock <= 0) {
    game.weatherClock = game.rng.range(2, 3.5);
    game.weather = game.rng.pick(WEATHERS);
    game.wind = game.weather === 'breezy' ? 0.9 : game.weather === 'drizzle' ? 0.6 : game.rng.range(0.1, 0.4);
  }
}

export function startNextDay(game) {
  game.day += 1; game.hour = 5.6; game.dayLog = []; game.weather = game.rng.pick(WEATHERS); game.weatherClock = 2.5;
  game.phase = 'aim'; game.lure = null; game.fight = null; game.wait = null; game.overlay = null; populate(game);
}
