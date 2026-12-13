// The skiff, the angler, the rod's bend and the line that runs from its tip to the lure.
import { SURFACE, ROD_BASE, clamp } from './layout.js';
import { surfaceWave } from './water.js';
import { daylight } from './sky.js';

const ROD_LEN = 190;

/** Rod angle and bend for the current phase; the tip is where the line leaves. */
export function rodPose(game) {
  let angle = -1.05, bend = 0.08;
  const ph = game.phase;
  if (ph === 'charge') { angle = -1.05 - game.power * 0.95; bend = 0.12 + game.power * 0.1; }
  else if (ph === 'flight') { angle = -0.62; bend = 0.04; }
  else if (ph === 'wait') { angle = -0.58 - (game.wait && game.wait.twitch > 0 ? 0.3 : 0); bend = game.wait && game.wait.stage === 'bite' ? 0.22 : 0.06; }
  else if (ph === 'fight' && game.fight) { const f = game.fight; angle = -0.95 + clamp((f.x - 600) / 1600, -0.3, 0.3); bend = 0.15 + f.tension * 0.55; }
  const bob = Math.sin(game.t * 1.3) * 2;
  const base = { x: ROD_BASE.x, y: ROD_BASE.y + bob };
  const straight = { x: base.x + Math.cos(angle) * ROD_LEN, y: base.y + Math.sin(angle) * ROD_LEN };
  // Bending pulls the tip down and forward, toward the line.
  const tip = { x: straight.x + bend * 60, y: straight.y + bend * ROD_LEN * 0.55 };
  const ctrl = { x: base.x + Math.cos(angle) * ROD_LEN * 0.6, y: base.y + Math.sin(angle) * ROD_LEN * 0.6 };
  return { base, tip, ctrl, bob };
}

export function drawBoat(ctx, game) {
  const bob = Math.sin(game.t * 1.3) * 2; const tilt = Math.sin(game.t * 0.9) * 0.012;
  const light = daylight(game.hour);
  ctx.save(); ctx.translate(190, SURFACE + bob); ctx.rotate(tilt);
  // hull below and above the line
  ctx.fillStyle = light > 0.15 ? '#24323b' : '#141d24';
  ctx.beginPath(); ctx.moveTo(-150, -22); ctx.lineTo(132, -26); ctx.quadraticCurveTo(118, 16, 70, 28); ctx.lineTo(-118, 26); ctx.quadraticCurveTo(-150, 8, -150, -22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f6f7'; ctx.fillRect(-148, -26, 282, 6);
  ctx.fillStyle = '#7d2e2a'; ctx.beginPath(); ctx.moveTo(-140, 4); ctx.lineTo(120, 0); ctx.lineTo(112, 8); ctx.lineTo(-136, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '700 11px "Inter", Arial, sans-serif'; ctx.fillText('KESTREL', -60, -8);
  // wheelhouse
  ctx.fillStyle = '#e9edef'; ctx.fillRect(-122, -82, 74, 56);
  ctx.fillStyle = '#2b3c47'; ctx.fillRect(-114, -74, 24, 20); ctx.fillRect(-84, -74, 28, 20);
  ctx.fillStyle = '#1c2a32'; ctx.fillRect(-128, -88, 86, 8);
  ctx.fillStyle = light < 0.25 ? 'rgba(255,214,150,0.95)' : 'rgba(255,255,255,0.25)'; ctx.fillRect(-112, -72, 20, 16);
  if (light < 0.25) { const g = ctx.createRadialGradient(-100, -64, 2, -100, -64, 90); g.addColorStop(0, 'rgba(255,200,130,0.35)'); g.addColorStop(1, 'rgba(255,200,130,0)'); ctx.fillStyle = g; ctx.fillRect(-200, -160, 200, 200); }
  // mast + lantern
  ctx.fillStyle = '#1c2a32'; ctx.fillRect(-90, -142, 4, 56);
  ctx.fillStyle = '#ffcf7a'; ctx.beginPath(); ctx.arc(-88, -146, 4, 0, 7); ctx.fill();
  // angler
  ctx.fillStyle = '#d8b48f'; ctx.beginPath(); ctx.arc(40, -74, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#1f2f3a'; ctx.beginPath(); ctx.ellipse(40, -80, 12, 5, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(28, -81, 24, 3);
  ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.moveTo(28, -64); ctx.lineTo(54, -64); ctx.lineTo(58, -28); ctx.lineTo(24, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26343d'; ctx.fillRect(28, -30, 10, 6); ctx.fillRect(44, -30, 10, 6);
  ctx.restore();
}

export function drawRod(ctx, game) {
  const { base, tip, ctrl } = rodPose(game);
  ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(base.x - 18, base.y + 16); ctx.lineTo(base.x, base.y); ctx.stroke();
  ctx.strokeStyle = '#3b332c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#b9c2c8'; ctx.beginPath(); ctx.arc(base.x + 6, base.y + 8, 5, 0, 7); ctx.fill();
  // hands
  ctx.fillStyle = '#d8b48f'; ctx.beginPath(); ctx.arc(base.x - 4, base.y + 6, 4, 0, 7); ctx.fill();
  return tip;
}

/** The line: from the rod tip through the surface to the lure or the hooked fish, sagging with slack. */
export function drawLine(ctx, game, tip) {
  let end = null, tension = 0.2;
  if (game.phase === 'flight' && game.lure) { end = game.lure; tension = 0.6; }
  else if (game.phase === 'wait' && game.lure) { end = game.lure; tension = game.wait.stage === 'bite' ? 0.8 : 0.15; }
  else if (game.phase === 'fight' && game.fight) { end = { x: game.fight.mouthX, y: game.fight.mouthY }; tension = game.fight.tension; }
  if (!end) return;
  const entryX = end.y > SURFACE ? tip.x + (end.x - tip.x) * 0.82 : end.x;
  const entryY = SURFACE + surfaceWave(entryX, game.t, game.wind);
  const sag = (1 - clamp(tension, 0, 1)) * 60;
  const hot = game.phase === 'fight' && tension > 0.85;
  ctx.strokeStyle = hot ? 'rgba(255,120,100,0.95)' : 'rgba(246,248,250,0.9)'; ctx.lineWidth = hot ? 1.8 : 1.3;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (end.y > SURFACE) {
    ctx.quadraticCurveTo((tip.x + entryX) / 2, (tip.y + entryY) / 2 + sag, entryX, entryY);
    ctx.stroke();
    ctx.strokeStyle = hot ? 'rgba(255,140,120,0.8)' : 'rgba(230,240,244,0.65)';
    ctx.beginPath(); ctx.moveTo(entryX, entryY); ctx.quadraticCurveTo((entryX + end.x) / 2 - sag * 0.3, (entryY + end.y) / 2 + sag * 0.4, end.x, end.y);
  } else {
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.min(tip.y, end.y) - 30, end.x, end.y);
  }
  ctx.stroke();
  // Surface ring where the line cuts the water
  if (end.y > SURFACE) { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(entryX, entryY, 8 + Math.sin(game.t * 5) * 2, 2.2, 0, 0, 7); ctx.stroke(); }
}

export function drawLure(ctx, game) {
  const l = game.lure; if (!l || game.phase === 'fight') return;
  ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(Math.sin(game.t * 6) * 0.3);
  const grade = game.tackle.lure;
  ctx.fillStyle = grade === 2 ? '#bfe9e0' : grade === 1 ? '#d9d2c4' : '#e3e8eb';
  ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#9aa5ab'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(6, 0); ctx.quadraticCurveTo(11, 5, 7, 7); ctx.stroke();
  if (grade === 2) { ctx.fillStyle = 'rgba(160,255,230,0.25)'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill(); }
  ctx.restore();
  if (game.wait && game.wait.stage === 'bite') {
    ctx.fillStyle = '#ffffff'; ctx.font = '800 26px "Inter", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', l.x, l.y - 22); ctx.textAlign = 'left';
  }
}

export function drawSplashes(ctx, game) {
  for (const s of game.splashes) {
    const k = s.age / s.life;
    ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) * 0.8 + ')'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(s.x, SURFACE, 6 + k * 40 * s.size, 2 + k * 6 * s.size, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(240,250,255,' + (1 - k) * 0.7 + ')';
    for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.15 + i * 0.1); const d = k * 26 * s.size; ctx.fillRect(s.x + Math.cos(a) * d, SURFACE + Math.sin(a) * d * 1.5 + k * k * 30, 2.5, 2.5); }
  }
}
