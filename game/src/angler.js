// The skiff and its angler: spring bobbing, a reflected hull, a little wake, the bent rod and a taut, trembling line.
import { SURFACE, ROD_BASE, clamp } from './layout.js';
import { surfaceWave } from './water.js';
import { daylight } from './sky.js';
import { gear } from './tackle.js';
import { drawTackle } from './tackle-art.js';

const ROD_LEN = 190;

function boatState(game) {
  if (!game.boat) game.boat = { y: 0, vy: 0, tilt: 0, vtilt: 0 };
  return game.boat;
}

/** A damped spring: the boat settles against the swell and reacts to a running fish. */
export function updateBoat(game, dt) {
  const b = boatState(game);
  const f = game.fight;
  const wind = game.wind || 0.3;
  const swell = Math.sin(game.t * 1.25) * (1.1 + wind * 1.6) + Math.sin(game.t * 2.05 + 1.4) * (0.45 + wind * 0.7);
  let targetY = swell;
  let targetTilt = Math.sin(game.t * 0.83 + 0.6) * (0.008 + wind * 0.010);
  if (f) {
    const thrash = f.thrash || 0;
    targetY += Math.sin(game.t * 8.5) * thrash * 2.4;
    targetTilt += clamp((f.x - 420) / 1600, -0.02, 0.028) + Math.sin(game.t * 7.2) * thrash * 0.012;
    b.vy += (f.tension > 0.8 ? 9 : 3) * thrash * dt * (f.runDir || 1) * 0.4;
  }
  b.vy += (targetY - b.y) * 17 * dt;
  b.vy *= Math.exp(-4.8 * dt);
  b.y += b.vy * dt;
  b.y = clamp(b.y, -7, 7);
  b.vtilt += (targetTilt - b.tilt) * 15 * dt;
  b.vtilt *= Math.exp(-5.2 * dt);
  b.tilt += b.vtilt * dt;
  b.tilt = clamp(b.tilt, -0.045, 0.045);
}

export function rodPose(game) {
  const b = boatState(game);
  const grade = game.tackle ? game.tackle.rod : 0;
  const len = ROD_LEN + grade * 14;
  let angle = -1.04;
  let bend = 0.08 + grade * 0.01;
  const ph = game.phase;
  if (ph === 'charge') {
    angle = -1.04 - game.power * 0.92;
    bend = 0.10 + game.power * 0.10;
  } else if (ph === 'flight') {
    angle = -0.62;
    bend = 0.045;
  } else if (ph === 'wait') {
    angle = -0.58 - (game.wait && game.wait.twitch > 0 ? 0.28 : 0);
    bend = game.wait && game.wait.stage === 'bite' ? 0.24 : 0.06;
  } else if (ph === 'fight' && game.fight) {
    const f = game.fight;
    angle = -0.92 + clamp((f.x - 600) / 1500, -0.26, 0.26) - (f.runDir || 1) * 0.05;
    bend = 0.14 + clamp(f.tension, 0, 1.12) * 0.72 + (f.thrash || 0) * 0.08;
    bend += Math.sin(game.t * 34) * (f.thrash || 0) * 0.018;
    bend += (f.snapT || 0) * 0.62 + (f.hookKick || 0) * 0.30;
    angle -= (f.hookKick || 0) * 0.10;
  }
  const base = { x: ROD_BASE.x + b.tilt * 74, y: ROD_BASE.y + b.y + b.tilt * 118 };
  const straight = { x: base.x + Math.cos(angle) * len, y: base.y + Math.sin(angle) * len };
  const bendX = bend * 74;
  const bendY = bend * len * 0.58;
  const tip = { x: straight.x + bendX, y: straight.y + bendY };
  const ctrl = {
    x: base.x + Math.cos(angle) * len * 0.58 + bendX * 0.28,
    y: base.y + Math.sin(angle) * len * 0.58 + bendY * 0.18,
  };
  return { base, tip, ctrl, bob: b.y, angle, bend };
}

export function drawBoat(ctx, game) {
  const b = boatState(game);
  const light = daylight(game.hour);
  const hullY = SURFACE + b.y;

  ctx.save();
  ctx.translate(190, hullY + 6);
  ctx.rotate(b.tilt);
  const rg = ctx.createLinearGradient(0, 0, 0, 34);
  rg.addColorStop(0, 'rgba(12,34,44,0.32)');
  rg.addColorStop(1, 'rgba(12,34,44,0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(-150, 2);
  ctx.lineTo(132, -2);
  ctx.quadraticCurveTo(110, 30, 58, 42);
  ctx.lineTo(-126, 38);
  ctx.quadraticCurveTo(-152, 22, -150, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(174,226,232,0.10)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-130 + i * 52, 12 + Math.sin(game.t * 2.2 + i) * 3);
    ctx.lineTo(-100 + i * 52, 30 + Math.sin(game.t * 2.2 + i + 1) * 3);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(190, hullY);
  ctx.rotate(b.tilt);
  ctx.lineCap = 'round';
  for (let side = -1; side <= 1; side += 2) {
    ctx.strokeStyle = 'rgba(224,246,249,0.30)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-148, 12 + side * 5);
    ctx.quadraticCurveTo(-188, 16 + side * 13, -236 + Math.sin(game.t * 1.6) * 4, 25 + side * 24);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const u = (i + 1) / 6;
    const fx = -150 - u * 80 + Math.sin(game.t * 2.1 + i) * 3;
    const fy = 18 + (i % 2 === 0 ? -1 : 1) * (6 + u * 14);
    ctx.fillStyle = 'rgba(235,250,252,' + (0.22 - u * 0.10).toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 4.2 + i * 1.4, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(190, hullY);
  ctx.rotate(b.tilt);
  ctx.fillStyle = light > 0.15 ? '#1E313A' : '#152128';
  ctx.beginPath();
  ctx.moveTo(-150, -22);
  ctx.lineTo(132, -26);
  ctx.quadraticCurveTo(120, 15, 70, 28);
  ctx.lineTo(-118, 26);
  ctx.quadraticCurveTo(-150, 8, -150, -22);
  ctx.closePath();
  ctx.fill();
  const hull = ctx.createLinearGradient(0, -24, 0, 28);
  hull.addColorStop(0, 'rgba(96,140,148,0.24)');
  hull.addColorStop(0.55, 'rgba(40,76,86,0.08)');
  hull.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-150, -22);
  ctx.lineTo(132, -26);
  ctx.quadraticCurveTo(120, 15, 70, 28);
  ctx.lineTo(-118, 26);
  ctx.quadraticCurveTo(-150, 8, -150, -22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#EEF6F8';
  ctx.fillRect(-148, -26, 282, 5.5);
  ctx.fillStyle = '#B99A64';
  ctx.fillRect(-140, 4, 260, 3);
  ctx.fillStyle = light > 0.2 ? '#24353D' : '#17252C';
  ctx.fillRect(-136, 7, 252, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 10px "Inter", Arial, sans-serif';
  ctx.fillText('KESTREL', -58, -9);

  ctx.fillStyle = light > 0.18 ? '#E9F1F3' : '#C5D6DB';
  ctx.fillRect(-126, -84, 78, 58);
  ctx.fillStyle = '#152A33';
  ctx.fillRect(-118, -76, 26, 21);
  ctx.fillRect(-86, -76, 30, 21);
  ctx.fillStyle = 'rgba(150,204,212,0.35)';
  ctx.fillRect(-116, -74, 10, 17);
  ctx.fillStyle = light < 0.28 ? 'rgba(255,214,150,0.95)' : 'rgba(255,255,255,0.30)';
  ctx.fillRect(-116, -74, 22, 17);
  ctx.fillStyle = '#102F3B';
  ctx.fillRect(-132, -90, 90, 7);
  ctx.fillStyle = '#B99A64';
  ctx.fillRect(-132, -84, 90, 1.5);
  if (light < 0.28) {
    const g = ctx.createRadialGradient(-104, -64, 2, -104, -64, 94);
    g.addColorStop(0, 'rgba(255,200,130,0.34)');
    g.addColorStop(1, 'rgba(255,200,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-210, -168, 212, 212);
  }

  ctx.fillStyle = '#102F3B';
  ctx.fillRect(-94, -146, 4, 58);
  ctx.fillStyle = '#B99A64';
  ctx.beginPath();
  ctx.arc(-92, -148, 3.4, 0, Math.PI * 2);
  ctx.fill();
  if (light < 0.3) {
    const g = ctx.createRadialGradient(-92, -148, 1, -92, -148, 46);
    g.addColorStop(0, 'rgba(255,208,142,0.38)');
    g.addColorStop(1, 'rgba(255,208,142,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-138, -194, 92, 92);
  }

  const lean = Math.sin(game.t * 1.1) * 0.02 + (game.fight ? (game.fight.thrash || 0) * Math.sin(game.t * 8) * 0.03 : 0);
  ctx.save();
  ctx.translate(40, -30);
  ctx.rotate(lean);
  ctx.fillStyle = '#1B2B33';
  ctx.fillRect(-7, -2, 10, 24);
  ctx.fillRect(1, -2, 10, 24);
  ctx.fillStyle = '#B99A64';
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(14, 0);
  ctx.lineTo(17, 18);
  ctx.lineTo(-13, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#C68A65';
  ctx.beginPath();
  ctx.arc(2, -10, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#102F3B';
  ctx.beginPath();
  ctx.ellipse(2, -16, 11.5, 4.6, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-9, -17, 22, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(-1, -12, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function rodColor(grade) {
  if (grade === 0) return '#6E5A3F';
  if (grade === 1) return '#8E7148';
  return '#3E5C67';
}

export function drawRod(ctx, game) {
  const { base, tip, ctrl, bend } = rodPose(game);
  const grade = game.tackle ? game.tackle.rod : 0;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(base.x - 22, base.y + 20);
  ctx.lineTo(base.x - 2, base.y + 2);
  ctx.stroke();
  ctx.strokeStyle = '#B99A64';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(base.x - 19 + i * 6, base.y + 17 - i * 5);
    ctx.lineTo(base.x - 15 + i * 6, base.y + 10 - i * 5);
    ctx.stroke();
  }
  ctx.strokeStyle = rodColor(grade);
  ctx.lineWidth = 4.2 - grade * 0.5;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(base.x + 1, base.y - 1);
  ctx.quadraticCurveTo(ctrl.x + 1, ctrl.y - 1, tip.x, tip.y);
  ctx.stroke();

  ctx.strokeStyle = '#C8D6DA';
  ctx.lineWidth = 1.1;
  for (let i = 1; i <= 4; i++) {
    const u = i / 5;
    const x = (1 - u) * (1 - u) * base.x + 2 * (1 - u) * u * ctrl.x + u * u * tip.x;
    const y = (1 - u) * (1 - u) * base.y + 2 * (1 - u) * u * ctrl.y + u * u * tip.y;
    ctx.beginPath();
    ctx.arc(x, y, 2.4 - i * 0.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#0F2129';
  ctx.beginPath();
  ctx.arc(base.x - 6, base.y + 14, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#B99A64';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(base.x - 6, base.y + 14, 5.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#C68A65';
  ctx.beginPath();
  ctx.arc(base.x - 3, base.y + 7, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return { tip, bend };
}

function linePolyline(ctx, x1, y1, cx, cy, x2, y2, wobble, t, phase) {
  const steps = wobble > 0.15 ? 18 : 10;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * cx + u * u * x2;
    const y = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * cy + u * u * y2;
    const off = wobble > 0 ? Math.sin(u * 28 + t * 46 + phase) * wobble * Math.sin(Math.PI * u) : 0;
    if (i === 0) ctx.moveTo(x, y - off); else ctx.lineTo(x, y - off);
  }
  ctx.stroke();
}

export function drawLine(ctx, game, tip) {
  let end = null;
  let tension = 0.2;
  if (game.phase === 'flight' && game.lure) { end = game.lure; tension = 0.62; }
  else if (game.phase === 'wait' && game.lure) { end = game.lure; tension = game.wait.stage === 'bite' ? 0.82 : 0.15; }
  else if (game.phase === 'fight' && game.fight) { end = { x: game.fight.mouthX, y: game.fight.mouthY }; tension = game.fight.tension; }
  if (!end) return;

  const entryX = end.y > SURFACE ? tip.x + (end.x - tip.x) * 0.82 : end.x;
  const entryY = SURFACE + surfaceWave(entryX, game.t, game.wind);
  const hot = game.phase === 'fight' && tension > 0.84;
  const f = game.fight;
  const thrash = f ? f.thrash || 0 : 0;
  const wobble = game.phase === 'fight'
    ? (1.6 + tension * 4.4) * (0.5 + thrash) + (f && f.snapT ? f.snapT * 9 : 0) : 0;
  const sag = (1 - clamp(tension, 0, 1)) * (end.y > SURFACE ? 58 : 24);

  ctx.save();
  ctx.lineCap = 'round';
  const strokeLine = (path, darkW, light, lightW) => {
    ctx.strokeStyle = 'rgba(3,18,25,0.62)'; ctx.lineWidth = darkW; path();
    ctx.strokeStyle = light; ctx.lineWidth = lightW; path();
  };
  if (end.y > SURFACE) {
    strokeLine(
      () => linePolyline(ctx, tip.x, tip.y, (tip.x + entryX) / 2, (tip.y + entryY) / 2 + sag, entryX, entryY, wobble, game.t, 0),
      hot ? 3.8 : 3.1,
      hot ? 'rgba(255,150,130,0.98)' : 'rgba(252,255,255,0.98)',
      hot ? 2.1 : 1.7,
    );
    strokeLine(
      () => linePolyline(ctx, entryX, entryY, (entryX + end.x) / 2 - sag * 0.25, (entryY + end.y) / 2 + sag * 0.35, end.x, end.y, wobble * 0.35, game.t, 1.7),
      hot ? 3 : 2.6,
      hot ? 'rgba(255,190,170,0.92)' : 'rgba(252,255,255,0.98)',
      hot ? 1.6 : 1.6,
    );
  } else {
    strokeLine(
      () => linePolyline(ctx, tip.x, tip.y, (tip.x + end.x) / 2, Math.min(tip.y, end.y) - 30, end.x, end.y, wobble, game.t, 0),
      3, 'rgba(252,255,255,0.96)', 1.6,
    );
  }
  ctx.restore();

  if (end.y > SURFACE) {
    ctx.strokeStyle = 'rgba(244,254,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(entryX, entryY, 8 + Math.sin(game.t * 5) * 2, 2.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawLure(ctx, game) {
  const l = game.lure;
  if (!l || game.phase === 'fight') return;
  const grade = game.tackle ? game.tackle.lure : 0;
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate(Math.sin(game.t * 4.4) * 0.22 - 0.2);
  if (grade === 2) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    g.addColorStop(0, 'rgba(150,255,230,0.26)');
    g.addColorStop(1, 'rgba(150,255,230,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  drawTackle(ctx, 'lure', grade, 0, 0, 0.30);
  ctx.restore();

  if (game.wait && game.wait.stage === 'bite') {
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.font = '800 26px "Inter", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', l.x, l.y - 24);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(185,154,100,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(l.x, l.y, 16 + Math.sin(game.t * 9) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawSplashes(ctx, game) {
  game.splashes.forEach((s, idx) => {
    const k = s.age / s.life;
    const size = s.size || 1;
    const fade = Math.max(0, 1 - k);
    const baseX = s.x;
    const baseY = SURFACE + surfaceWave(baseX, game.t, game.wind);
    ctx.save();
    ctx.strokeStyle = 'rgba(238,252,255,' + fade * 0.72 + ')';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(baseX, baseY, 6 + k * 46 * size, 1.8 + k * 7 * size, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186,232,238,' + fade * 0.34 + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(baseX, baseY, 3 + k * 30 * size, 1 + k * 4 * size, 0, 0, Math.PI * 2);
    ctx.stroke();
    const n = Math.round(6 + size * 5);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.12 + (i / n) * 0.76);
      const spread = 1 + hashLocal(idx * 17 + i, 0.5);
      const d = k * (22 + size * 26) * spread;
      const x = baseX + Math.cos(a) * d;
      const y = baseY + Math.sin(a) * d * 1.4 + k * k * (26 + size * 20);
      const r = Math.max(0.7, (2.2 + size) * (1 - k) * (0.4 + hashLocal(idx * 13 + i, 0.6)));
      ctx.fillStyle = 'rgba(248,255,255,' + fade * 0.78 + ')';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (size > 1) {
      const mist = ctx.createRadialGradient(baseX, baseY - 4, 1, baseX, baseY - 4, 44 * size);
      mist.addColorStop(0, 'rgba(236,252,255,' + fade * 0.22 + ')');
      mist.addColorStop(1, 'rgba(236,252,255,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(baseX - 48 * size, baseY - 52 * size, 96 * size, 96 * size);
    }
    ctx.restore();
  });
}

function hashLocal(n, salt) {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) / 4294967296) * 0.6 + salt * 0.4;
}
