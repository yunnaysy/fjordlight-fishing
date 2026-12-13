// Boot, the fixed-step loop, and routing of input between the water and the open panel.
import { W, H } from './layout.js';
import { createGame, advanceClock, startNextDay } from './state.js';
import { createInput } from './input.js';
import { updateFishes } from './fishes.js';
import { updateFishing, toast } from './fishing.js';
import { buyUpgrade, TRACKS } from './tackle.js';
import { renderFrame } from './render.js';
import { stageShot } from './scenes.js';
import { unlockAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const game = createGame(seed);
const input = createInput(canvas);
game.input = input;
window.__fjord = { game, ready: false };

const OVERLAY_KEYS = { KeyJ: 'journal', KeyT: 'shop', KeyL: 'ledger' };

function clickedButton() {
  if (!input.click) return null;
  const b = game.buttons.find((b) => b.enabled && input.click.x >= b.x && input.click.x <= b.x + b.w && input.click.y >= b.y && input.click.y <= b.y + b.h);
  return b ? b.id : null;
}

function handlePanels() {
  const hit = clickedButton();
  for (const code of input.typed) {
    if (code === 'KeyM') toast(game, toggleMute() ? 'Sound off' : 'Sound on');
    if (game.overlay === 'title' || game.overlay === 'card') continue;
    if (OVERLAY_KEYS[code] && game.phase !== 'fight') { game.overlay = game.overlay === OVERLAY_KEYS[code] ? null : OVERLAY_KEYS[code]; input.pressed = false; }
    if (code === 'Escape' && game.overlay !== 'ledger') game.overlay = null;
    if (code === 'KeyR') input.reelHome = true;
    if (game.overlay === 'shop' && /^Digit[1-4]$/.test(code)) purchase(TRACKS[Number(code.slice(5)) - 1]);
    if (game.overlay === 'ledger' && code === 'Enter') closeLedger();
  }
  if (game.overlay === 'title' && (hit === 'start' || input.pressed)) { game.overlay = null; unlockAudio(); input.pressed = false; input.down = false; return true; }
  if (game.overlay === 'card' && (hit === 'card-ok' || input.pressed)) { game.overlay = null; game.card = null; input.pressed = false; input.down = false; return true; }
  if (hit === 'close') game.overlay = null;
  if (hit && hit.startsWith('buy-')) purchase(hit.slice(4));
  if (hit === 'sleep') closeLedger();
  if (game.overlay) { input.pressed = false; return true; }
  return false;
}

function purchase(track) { const r = buyUpgrade(game, track); toast(game, r.text, r.ok ? 'good' : 'bad'); r.ok ? sfx.coin() : sfx.deny(); }
function closeLedger() { if (game.hour >= 21) startNextDay(game); else game.overlay = null; }

function update(dt) {
  game.t += dt;
  for (const t of game.toasts) t.age += dt;
  game.toasts = game.toasts.filter((t) => t.age < 3.2);
  for (const s of game.splashes) s.age += dt;
  game.splashes = game.splashes.filter((s) => s.age < s.life);
  const paused = handlePanels();
  updateFishes(game, dt);
  if (paused) return;
  advanceClock(game, dt);
  updateFishing(game, dt, input);
  if (game.hour >= 21 && game.phase !== 'fight') { game.overlay = 'ledger'; game.phase = 'aim'; game.lure = null; }
}

if (shot) {
  stageShot(game, shot);
  renderFrame(ctx, game);
  window.__fjord.ready = true;
} else {
  let last = performance.now(), acc = 0; const STEP = 1 / 60;
  const frame = (now) => {
    acc += Math.min(0.25, (now - last) / 1000); last = now;
    while (acc >= STEP) { update(STEP); input.endFrame(); acc -= STEP; }
    renderFrame(ctx, game);
    requestAnimationFrame(frame);
  };
  window.__fjord.ready = true;
  requestAnimationFrame(frame);
}
