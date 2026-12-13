// Event-driven screen shake: a short, deterministic offset driven only by game.t and a seeded phase.
// Amplitude is in logical pixels; duration is in seconds, so a frame never depends on Math.random.
import { hash01 } from './rng.js';

export function addShake(game, amp = 3, duration = 0.12) {
  const s = game.shake;
  s.amp = Math.max(s.amp, amp);
  s.duration = Math.max(s.duration, duration);
  s.time = s.duration;
  s.seed = (s.seed || 0) + 1;
}

export function updateShake(game, dt) {
  const s = game.shake;
  if (!s || s.time <= 0) return;
  s.time = Math.max(0, s.time - dt);
  if (s.time === 0) s.amp = 0;
}

export function shakeOffset(game) {
  const s = game.shake;
  if (!s || s.time <= 0 || s.amp <= 0) return { x: 0, y: 0 };
  const k = s.time / (s.duration || 1);
  const a = s.amp * k;
  const p = s.seed * 17 + 5;
  return {
    x: Math.sin(game.t * 61 + hash01(p) * 6.28) * a + Math.sin(game.t * 97 + p) * a * 0.4,
    y: Math.cos(game.t * 73 + hash01(p + 3) * 6.28) * a + Math.sin(game.t * 111 + p) * a * 0.35,
  };
}
