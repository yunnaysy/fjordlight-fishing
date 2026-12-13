// Boot, the fixed-step loop, and routing of pointer, touch and keyboard input through the controls.
import { createGame, advanceClock, startNextDay } from './state.js';
import { createInput } from './input.js';
import { updateFishes } from './fishes.js';
import { updateBoat } from './angler.js';
import { updateFishing, toast } from './fishing.js';
import { updateEffects } from './effects.js';
import { updateCelebration } from './celebration.js';
import { updateShake } from './screen-shake.js';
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
const input = createInput(canvas, () => game.buttons);
game.input = input;
window.__fjord = { game, ready: false };

const OVERLAY_KEYS = { KeyJ: 'journal', KeyT: 'shop', KeyL: 'ledger' };
const NAV_BUTTONS = { 'nav-journal': 'journal', 'nav-tackle': 'shop', 'nav-ledger': 'ledger' };

function clickedButton() {
  if (!input.click) return null;
  const b = game.buttons.find((b) => b.enabled && input.click.x >= b.x && input.click.x <= b.x + b.w && input.click.y >= b.y && input.click.y <= b.y + b.h);
  return b ? b.id : null;
}
function clearInput() { input.pressed = false; input.down = false; input.click = null; }
function closePanel() { game.overlay = null; clearInput(); }
function openPanel(name) {
  if (name === 'paused' || name === 'help') { game.overlay = game.overlay === name ? null : name; }
  else game.overlay = game.overlay === name ? null : name;
  clearInput();
}
function togglePanel(name) { openPanel(name); }

function handlePanels() {
  const hit = clickedButton();
  for (const code of input.typed) {
    if (code === 'KeyM') toast(game, toggleMute() ? 'Sound off' : 'Sound on');
    if (code === 'Escape') {
      if (game.overlay === 'paused' || game.overlay === 'help' || game.overlay === 'journal' || game.overlay === 'shop' || game.overlay === 'ledger') closePanel();
      else if (!game.overlay) openPanel('paused');
      continue;
    }
    if ((code === 'KeyH' || code === 'Slash') && game.overlay !== 'card' && game.overlay !== 'title') { togglePanel('help'); continue; }
    if (game.overlay === 'title' || game.overlay === 'card') continue;
    if (OVERLAY_KEYS[code] && game.phase !== 'fight') togglePanel(OVERLAY_KEYS[code]);
    if (code === 'KeyR') input.reelHome = true;
    if (game.overlay === 'shop' && /^Digit[1-4]$/.test(code)) purchase(TRACKS[Number(code.slice(5)) - 1]);
    if (game.overlay === 'ledger' && code === 'Enter') closeLedger();
  }
  if (game.overlay === 'title') {
    if (hit === 'start' || input.pressed) { closePanel(); unlockAudio(); }
    return true;
  }
  if (game.overlay === 'card') {
    if (hit === 'card-ok' || input.pressed) { closePanel(); game.card = null; }
    return true;
  }
  if (NAV_BUTTONS[hit]) { togglePanel(NAV_BUTTONS[hit]); return true; }
  if (hit === 'nav-sound') { toast(game, toggleMute() ? 'Sound off' : 'Sound on'); return true; }
  if (hit === 'help') { togglePanel('help'); return true; }
  if (hit === 'pause') { togglePanel('paused'); return true; }
  if (hit === 'resume') { closePanel(); return true; }
  if (hit === 'end-day' && game.phase === 'aim' && game.hour >= 18) {
    game.hour = 21; openPanel('ledger'); return true;
  }
  if (hit === 'close') { closePanel(); return true; }
  if (hit && hit.startsWith('buy-')) { purchase(hit.slice(4)); return true; }
  if (hit === 'sleep') { closeLedger(); return true; }
  if (game.overlay) { input.pressed = false; return true; }
  return false;
}

function purchase(track) { const r = buyUpgrade(game, track); toast(game, r.text, r.ok ? 'good' : 'bad'); r.ok ? sfx.coin() : sfx.deny(); }
function closeLedger() { if (game.hour >= 21) startNextDay(game); else closePanel(); }

function update(dt) {
  game.t += dt;
  const paused = handlePanels();
  if (game.overlay === 'paused') return;

  for (const t of game.toasts) t.age += dt;
  game.toasts = game.toasts.filter((t) => t.age < 3.2);
  for (const s of game.splashes) s.age += dt;
  game.splashes = game.splashes.filter((s) => s.age < s.life);
  if (game.card) game.card.age = Math.min(2.5, (game.card.age || 0) + dt);
  if (game.overlay === 'breach' && game.t >= game.breachUntil) game.overlay = 'card';
  updateShake(game, dt);
  updateEffects(game, dt);
  updateCelebration(game, dt);
  updateBoat(game, dt);

  updateFishes(game, dt);
  if (paused) return;
  advanceClock(game, dt);
  updateFishing(game, dt, input);
  if (game.hour >= 21 && game.phase !== 'fight' && !game.overlay) {
    game.overlay = 'ledger'; game.phase = 'aim'; game.lure = null;
  }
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
