// On-screen controls: a persistent navigation dock, compact Help / Pause and a contextual primary action.
// Every target is at least 44 x 44 logical px and registers a hit box for the pointer hit test.
import { W, H } from './layout.js';
import {
  glassDark, roundRect, text, WHITE, BRASS, INK, SLATE, HAIRLINE_LIGHT, rgba,
} from './ui-kit.js';
import { isMuted } from './audio.js';

const DOCK = { x: 22, y: H - 48, w: 436, h: 44 };
const PRIMARY = { x: W - 174, y: H - 56, w: 150, h: 52 };
const STEER_L = { x: W - 290, y: H - 50, w: 50, h: 46 };
const STEER_R = { x: W - 232, y: H - 50, w: 50, h: 46 };
const HELP = { x: W - 68, y: 104, w: 44, h: 44 };
const PAUSE = { x: W - 120, y: 104, w: 44, h: 44 };
const END_DAY = { x: W - 174, y: 596, w: 150, h: 44 };

function hitbox(game, id, r) { game.buttons.push({ id, x: r.x, y: r.y, w: r.w, h: r.h, enabled: true }); }
const over = (game, r) => game.input && game.input.mx >= r.x && game.input.mx <= r.x + r.w && game.input.my >= r.y && game.input.my <= r.y + r.h;

function icon(ctx, kind, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'journal') {
    ctx.beginPath();
    ctx.moveTo(-9, -7); ctx.quadraticCurveTo(-4, -9, 0, -6); ctx.quadraticCurveTo(4, -9, 9, -7);
    ctx.lineTo(9, 8); ctx.quadraticCurveTo(4, 6, 0, 9); ctx.quadraticCurveTo(-4, 6, -9, 8);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 9); ctx.stroke();
  } else if (kind === 'tackle') {
    ctx.beginPath(); ctx.moveTo(-8, 9); ctx.quadraticCurveTo(0, -2, 8, -9); ctx.stroke();
    ctx.beginPath(); ctx.arc(3, 5, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(3, 5, 1.2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'ledger') {
    ctx.beginPath(); ctx.rect(-7, -9, 14, 18); ctx.stroke();
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-4, -4 + i * 5); ctx.lineTo(4, -4 + i * 5); ctx.stroke(); }
  } else if (kind === 'sound') {
    ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-4, -3); ctx.lineTo(0, -7); ctx.lineTo(0, 7); ctx.lineTo(-4, 3); ctx.lineTo(-8, 3); ctx.closePath(); ctx.fill();
    if (isMuted()) {
      ctx.beginPath(); ctx.moveTo(3, -4); ctx.lineTo(9, 4); ctx.moveTo(9, -4); ctx.lineTo(3, 4); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(1, 0, 5, -0.8, 0.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(1, 0, 8, -0.7, 0.7); ctx.stroke();
    }
  } else if (kind === 'pause') {
    ctx.fillRect(-5, -7, 3.4, 14); ctx.fillRect(2, -7, 3.4, 14);
  } else if (kind === 'play') {
    ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(7, 0); ctx.lineTo(-4, 7); ctx.closePath(); ctx.fill();
  } else if (kind === 'help') {
    text(ctx, '?', 0, 6, 15, 800, color, 'center');
  } else if (kind === 'left') {
    ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(-5, 0); ctx.lineTo(2, 6); ctx.stroke();
  } else if (kind === 'right') {
    ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(5, 0); ctx.lineTo(-2, 6); ctx.stroke();
  }
  ctx.restore();
}

function dockButton(ctx, game, id, r, labelText, keyText, kind) {
  const hover = over(game, r);
  glassDark(ctx, r.x, r.y, r.w, r.h, 12, hover ? 0.98 : 0.90);
  icon(ctx, kind, r.x + 18, r.y + r.h / 2, hover ? BRASS : WHITE);
  text(ctx, labelText, r.x + 34, r.y + 27, 10.5, 700, WHITE);
  text(ctx, keyText, r.x + r.w - 10, r.y + 15, 8, 700, hover ? BRASS : 'rgba(244,249,251,0.55)', 'right');
  hitbox(game, id, r);
}

function smallButton(ctx, game, id, r, kind, active = false) {
  const hover = over(game, r);
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = active ? 'rgba(185,154,100,0.92)' : hover ? 'rgba(30,73,86,0.98)' : 'rgba(16,47,59,0.94)';
  ctx.fill();
  ctx.strokeStyle = HAIRLINE_LIGHT; ctx.lineWidth = 1; ctx.stroke();
  icon(ctx, kind, r.x + r.w / 2, r.y + r.h / 2 + 1, active ? INK : WHITE);
  hitbox(game, id, r);
}

function primaryLabel(game) {
  if (game.phase === 'fight') return 'HOLD REEL';
  if (game.phase === 'wait') return game.wait && game.wait.stage === 'bite' ? 'STRIKE' : 'REEL IN';
  return 'CAST';
}

function primaryButton(ctx, game) {
  const label = primaryLabel(game);
  const pulse = label === 'STRIKE' ? 0.5 + 0.5 * Math.sin(game.t * 11) : 0;
  const hover = over(game, PRIMARY);
  ctx.save();
  if (pulse > 0) {
    ctx.shadowColor = rgba(BRASS, 0.8 * pulse);
    ctx.shadowBlur = 18 + pulse * 16;
  }
  roundRect(ctx, PRIMARY.x, PRIMARY.y, PRIMARY.w, PRIMARY.h, 14);
  const g = ctx.createLinearGradient(0, PRIMARY.y, 0, PRIMARY.y + PRIMARY.h);
  g.addColorStop(0, hover ? '#C7AA76' : BRASS);
  g.addColorStop(1, hover ? BRASS : '#A48759');
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.lineWidth = 1;
  roundRect(ctx, PRIMARY.x + 0.5, PRIMARY.y + 0.5, PRIMARY.w - 1, PRIMARY.h - 1, 13.5); ctx.stroke();
  text(ctx, label, PRIMARY.x + PRIMARY.w / 2, PRIMARY.y + 32, 15, 800, INK, 'center');
  text(ctx, game.phase === 'charge' ? Math.round(game.power * 100) + '%' : 'hold · release', PRIMARY.x + PRIMARY.w / 2, PRIMARY.y + 46, 8.5, 700, 'rgba(28,25,23,0.7)', 'center');
  hitbox(game, 'primary', PRIMARY);
}

function steerButton(ctx, game, id, r, kind, caption) {
  const hover = over(game, r);
  glassDark(ctx, r.x, r.y, r.w, r.h, 12, hover ? 0.98 : 0.90);
  icon(ctx, kind, r.x + 13, r.y + r.h / 2, hover ? BRASS : WHITE);
  text(ctx, caption, r.x + 25, r.y + 28, 9, 700, WHITE);
  hitbox(game, id, r);
}

/** Draw every persistent and contextual control; keep the dock clear of the HUD panels. */
export function drawControls(ctx, game) {
  glassDark(ctx, DOCK.x, DOCK.y, DOCK.w, DOCK.h, 14, 0.88);
  const items = [
    ['nav-journal', 'JOURNAL', 'J', 'journal'],
    ['nav-tackle', 'TACKLE', 'T', 'tackle'],
    ['nav-ledger', 'LEDGER', 'L', 'ledger'],
    ['nav-sound', 'SOUND', 'M', 'sound'],
  ];
  items.forEach(([id, label, key, kind], i) => {
    dockButton(ctx, game, id, { x: DOCK.x + 6 + i * 108, y: DOCK.y, w: 100, h: DOCK.h }, label, key, kind);
  });

  const hideTop = game.overlay && game.overlay !== 'paused';
  if (!hideTop) {
    smallButton(ctx, game, 'help', HELP, 'help');
    smallButton(ctx, game, 'pause', PAUSE, game.overlay === 'paused' ? 'play' : 'pause', game.overlay === 'paused');
  }

  if (!game.overlay && game.phase === 'aim' && game.hour >= 18) {
    const hover = over(game, END_DAY);
    roundRect(ctx, END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 13);
    ctx.fillStyle = hover ? 'rgba(30,73,86,0.96)' : 'rgba(16,47,59,0.92)'; ctx.fill();
    ctx.strokeStyle = HAIRLINE_LIGHT; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, 'END DAY', END_DAY.x + END_DAY.w / 2, END_DAY.y + 28, 12, 800, WHITE, 'center');
    hitbox(game, 'end-day', END_DAY);
  }

  if (!game.overlay) {
    primaryButton(ctx, game);
    if (game.phase === 'fight') {
      steerButton(ctx, game, 'steerL', STEER_L, 'left', 'Steer');
      steerButton(ctx, game, 'steerR', STEER_R, 'right', 'Steer');
    }
  }
}
