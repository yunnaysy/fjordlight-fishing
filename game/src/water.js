// Layered fjord optics: a broken reflective surface, volumetric shafts, drifting motes, caustics and a living seabed.
import { W, H, HORIZON, SURFACE, PX_PER_M, clamp } from './layout.js';
import { daylight, sunPosition, skyColors } from './sky.js';
import { makeRng, hash01 } from './rng.js';
import { drawCaustics } from './caustics.js';

let reflectCanvas = null;
function reflectBuffer() {
  if (!reflectCanvas) {
    reflectCanvas = document.createElement('canvas');
    reflectCanvas.width = W;
    reflectCanvas.height = HORIZON;
  }
  return reflectCanvas;
}

export function captureAbove(mainCanvas, scale) {
  const buf = reflectBuffer();
  const b = buf.getContext('2d');
  b.clearRect(0, 0, W, HORIZON);
  b.drawImage(mainCanvas, 0, 0, W * scale, HORIZON * scale, 0, 0, W, HORIZON);
}

export function surfaceWave(x, t, wind) {
  const big = Math.sin(x * 0.016 + t * 1.35) * (1.5 + wind * 2.5);
  const mid = Math.sin(x * 0.043 - t * 2.05) * (0.72 + wind * 1.15);
  const chop = Math.sin(x * 0.112 + t * 3.15) * (0.22 + wind * 0.68);
  return big + mid + chop;
}

function weatherDim(weather) {
  if (weather === 'overcast') return 0.78;
  if (weather === 'drizzle') return 0.72;
  if (weather === 'fog') return 0.70;
  return 1;
}

export function drawWaterPlane(ctx, game) {
  const { t, wind } = game;
  const band = SURFACE - HORIZON;
  const buf = reflectBuffer();
  const c = skyColors(game.hour, game.weather);
  const steps = 54;
  for (let i = 0; i < steps; i++) {
    const r = (i / steps) * band;
    const depthT = r / band;
    const sy = clamp(HORIZON - 1 - Math.pow(depthT, 0.94) * HORIZON * 0.72, 0, HORIZON - 1);
    const off = Math.sin(r * 0.42 + t * 2.25) * (0.5 + depthT * 8) * (0.45 + wind) +
      Math.sin(r * 1.21 - t * 1.4) * (0.2 + depthT * 2.2);
    ctx.drawImage(buf, 0, sy, W, 1.1, off, HORIZON + r, W, band / steps + 1.2);
  }

  const g = ctx.createLinearGradient(0, HORIZON, 0, SURFACE);
  g.addColorStop(0, 'rgba(' + c.horRgb.join(',') + ',0.34)');
  g.addColorStop(0.36, 'rgba(30,82,98,0.22)');
  g.addColorStop(1, 'rgba(13,40,52,0.54)');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, band);

  if (game.weather === 'fog') {
    const fog = ctx.createLinearGradient(0, HORIZON, 0, SURFACE);
    fog.addColorStop(0, 'rgba(206,220,226,0.44)');
    fog.addColorStop(1, 'rgba(206,220,226,0.10)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, HORIZON, W, band);
  }

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 54; i++) {
    const y = HORIZON + 3 + Math.pow(hash01(i * 7 + 2), 1.5) * (band - 7);
    const speed = 5 + hash01(i * 11 + 4) * 18 * (0.4 + wind);
    const x = ((hash01(i * 13 + 1) * (W + 160) + t * speed) % (W + 160)) - 80;
    const len = 7 + (y - HORIZON) * 0.9 * (0.35 + hash01(i * 17 + 3));
    const a = (0.05 + 0.14 * hash01(i * 19 + 5)) * (0.55 + wind * 0.8);
    ctx.strokeStyle = 'rgba(238,251,253,' + a + ')';
    ctx.lineWidth = y > HORIZON + band * 0.5 ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y - Math.sin(i + t) * 0.7);
    ctx.stroke();
  }

  const sun = sunPosition(game.hour);
  const light = daylight(game.hour);
  if (sun.up && game.weather !== 'fog' && light > 0.05) {
    const amt = game.weather === 'overcast' || game.weather === 'drizzle' ? 0.24 : 0.86;
    for (let i = 0; i < 84; i++) {
      const y = HORIZON + 2 + Math.pow(hash01(i * 29 + 7), 0.85) * band;
      const spread = 14 + (y - HORIZON) * 1.7;
      const x = sun.x + (hash01(i * 31 + 11) - 0.5) * spread * 2;
      const tw = 0.42 + 0.58 * Math.sin(t * (3.8 + hash01(i) * 2.4) + i * 2.1);
      ctx.fillStyle = 'rgba(255,249,230,' + (amt * tw * 0.55) + ')';
      ctx.fillRect(x, y, 2 + hash01(i * 37 + 3) * 7, 1.1);
    }
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(' + c.glowRgb.join(',') + ',0.24)';
  ctx.fillRect(0, HORIZON - 1, W, 1.4);
}

const MOTES = (() => {
  const r = makeRng(151);
  return Array.from({ length: 78 }, () => ({
    x: r() * W, y: SURFACE + 8 + r() * (H - SURFACE - 20),
    speed: 2 + r() * 8, drift: 2 + r() * 9, size: 0.8 + r() * 1.7, a: 0.05 + r() * 0.12, ph: r() * 6,
  }));
})();

export function drawDeep(ctx, game) {
  const light = daylight(game.hour);
  const { t } = game;
  const dim = weatherDim(game.weather);
  const k = (0.24 + 0.76 * light) * dim;
  const g = ctx.createLinearGradient(0, SURFACE, 0, H);
  g.addColorStop(0, 'rgb(' + Math.round(30 + 44 * k) + ',' + Math.round(84 + 62 * k) + ',' + Math.round(103 + 48 * k) + ')');
  g.addColorStop(0.32, 'rgb(' + Math.round(16 + 22 * k) + ',' + Math.round(52 + 36 * k) + ',' + Math.round(72 + 30 * k) + ')');
  g.addColorStop(0.72, 'rgb(' + Math.round(8 + 10 * k) + ',' + Math.round(29 + 16 * k) + ',' + Math.round(44 + 14 * k) + ')');
  g.addColorStop(1, 'rgb(' + Math.round(4 + 5 * k) + ',' + Math.round(15 + 9 * k) + ',' + Math.round(25 + 8 * k) + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  const c = skyColors(game.hour, game.weather);
  if (light < 0.55) {
    const warm = ctx.createLinearGradient(0, SURFACE, 0, SURFACE + 118);
    warm.addColorStop(0, 'rgba(' + c.horRgb.join(',') + ',0.14)');
    warm.addColorStop(1, 'rgba(' + c.horRgb.join(',') + ',0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, SURFACE, W, 118);
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const shaftA = (0.028 + light * 0.052) * (game.weather === 'fog' ? 0.45 : dim);
  for (let i = 0; i < 8; i++) {
    const sway = Math.sin(t * 0.26 + i * 1.7) * 46;
    const top = 120 + i * 158 + sway;
    const a = shaftA * (0.65 + 0.35 * Math.sin(t * 0.7 + i * 1.3));
    const sg = ctx.createLinearGradient(0, SURFACE, 0, SURFACE + 390);
    sg.addColorStop(0, 'rgba(196,240,242,' + a + ')');
    sg.addColorStop(0.55, 'rgba(170,224,230,' + a * 0.42 + ')');
    sg.addColorStop(1, 'rgba(150,210,220,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(top - 26, SURFACE);
    ctx.lineTo(top + 54, SURFACE);
    ctx.lineTo(top - 68, SURFACE + 400);
    ctx.lineTo(top - 168, SURFACE + 400);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  for (const m of MOTES) {
    const y = SURFACE + 10 + ((m.y - SURFACE + t * m.speed) % (H - SURFACE - 16));
    const x = (m.x + Math.sin(t * 0.5 + m.ph) * m.drift + t * 1.2) % W;
    ctx.fillStyle = 'rgba(214,242,244,' + m.a + ')';
    ctx.fillRect(x, y, m.size, m.size);
  }

  const haze = ctx.createLinearGradient(0, H - 190, 0, H);
  haze.addColorStop(0, 'rgba(20,52,64,0)');
  haze.addColorStop(1, 'rgba(20,52,64,0.42)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, H - 190, W, 190);

  ctx.font = '600 10px "Inter", Arial, sans-serif';
  ctx.textAlign = 'left';
  for (let m = 10; m <= 60; m += 10) {
    const y = SURFACE + m * PX_PER_M;
    if (y > H - 8) break;
    ctx.fillStyle = 'rgba(214,234,240,0.30)';
    ctx.fillRect(14, y, 9, 1);
    ctx.fillStyle = 'rgba(214,234,240,0.44)';
    ctx.fillText(m + ' m', 27, y + 4);
  }
}

const SEABED_FAR = (() => {
  const r = makeRng(161);
  const pts = [];
  let y = 654;
  for (let x = -20; x <= W + 20; x += 18) {
    y = clamp(y + (r() - 0.5) * 12, 640, 676);
    pts.push([x, y]);
  }
  return pts;
})();
const SEABED_NEAR = (() => {
  const r = makeRng(163);
  const pts = [];
  let y = 688;
  for (let x = -20; x <= W + 20; x += 16) {
    y = clamp(y + (r() - 0.5) * 15, 668, 714);
    pts.push([x, y]);
  }
  return pts;
})();

const ROCKS = (() => {
  const r = makeRng(167);
  return Array.from({ length: 11 }, (_, i) => ({
    x: 330 + (i / 10) * 920 + (r() - 0.5) * 34,
    y: 686 + r() * 20,
    w: 10 + r() * 34,
    h: 6 + r() * 17,
    rot: (r() - 0.5) * 0.5,
    tone: r(),
  }));
})();

const KELP = (() => {
  const r = makeRng(171);
  return Array.from({ length: 26 }, () => ({
    x: 330 + r() * 940,
    h: 40 + r() * 168,
    ph: r() * 6,
    w: 2.2 + r() * 3.6,
    lean: (r() - 0.5) * 22,
    tone: r(),
  }));
})();

function traceNearSeabed(ctx) {
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(-20, SEABED_NEAR[0][1]);
  for (const [x, y] of SEABED_NEAR) ctx.lineTo(x, y);
  ctx.lineTo(W + 20, H);
  ctx.closePath();
}

export function drawSeabed(ctx, game) {
  const { t } = game;

  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(-20, SEABED_FAR[0][1]);
  for (const [x, y] of SEABED_FAR) ctx.lineTo(x, y);
  ctx.lineTo(W, H);
  ctx.closePath();
  const far = ctx.createLinearGradient(0, 630, 0, H);
  far.addColorStop(0, '#12313A');
  far.addColorStop(1, '#0C242C');
  ctx.fillStyle = far;
  ctx.fill();

  for (const k of KELP) {
    const base = 706 - (k.tone * 10);
    const sway = Math.sin(t * 0.75 + k.ph) * 0.55;
    ctx.strokeStyle = k.tone > 0.5 ? 'rgba(34,82,66,0.82)' : 'rgba(27,68,58,0.88)';
    ctx.lineCap = 'round';
    ctx.lineWidth = k.w;
    ctx.beginPath();
    ctx.moveTo(k.x, base);
    for (let s = 1; s <= 9; s++) {
      const u = s / 9;
      const y = base - k.h * u;
      const x = k.x + k.lean * u + Math.sin(t * 0.9 + k.ph + u * 3.6) * (2.5 + u * 9) * (0.5 + Math.abs(sway));
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (k.tone > 0.55) {
      ctx.strokeStyle = 'rgba(58,108,84,0.36)';
      ctx.lineWidth = k.w * 0.38;
      ctx.beginPath();
      ctx.moveTo(k.x - 1, base - k.h * 0.55);
      for (let s = 1; s <= 4; s++) {
        const u = 0.55 + (s / 4) * 0.4;
        ctx.lineTo(k.x + k.lean * u + Math.sin(t * 0.9 + k.ph + u * 3.6) * (2.5 + u * 9) * (0.5 + Math.abs(sway)) - 1.5, base - k.h * u);
      }
      ctx.stroke();
    }
  }

  for (const r of ROCKS) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rot);
    const rg = ctx.createLinearGradient(0, -r.h, 0, r.h * 0.4);
    rg.addColorStop(0, r.tone > 0.5 ? '#29434A' : '#1F363D');
    rg.addColorStop(1, '#0B1B21');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-r.w / 2, r.h * 0.25);
    ctx.quadraticCurveTo(-r.w * 0.42, -r.h * 0.95, 0, -r.h);
    ctx.quadraticCurveTo(r.w * 0.46, -r.h * 0.82, r.w / 2, r.h * 0.20);
    ctx.quadraticCurveTo(0, r.h * 0.62, -r.w / 2, r.h * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,196,198,0.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-r.w * 0.30, -r.h * 0.52);
    ctx.quadraticCurveTo(0, -r.h * 0.86, r.w * 0.22, -r.h * 0.44);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(-20, SEABED_NEAR[0][1]);
  for (const [x, y] of SEABED_NEAR) ctx.lineTo(x, y);
  ctx.lineTo(W + 20, H);
  ctx.closePath();
  const near = ctx.createLinearGradient(0, 660, 0, H);
  near.addColorStop(0, '#0E252C');
  near.addColorStop(0.5, '#081A20');
  near.addColorStop(1, '#051015');
  ctx.fillStyle = near;
  ctx.fill();

  ctx.save();
  traceNearSeabed(ctx);
  ctx.clip();
  for (let i = 0; i < 34; i++) {
    const x = hash01(i * 13 + 3) * W;
    const y = 676 + hash01(i * 17 + 5) * 34;
    ctx.fillStyle = 'rgba(104,140,142,' + (0.05 + hash01(i * 19 + 7) * 0.10) + ')';
    ctx.fillRect(x, y, 4 + hash01(i * 23 + 9) * 11, 1.4);
  }
  ctx.restore();

  drawCaustics(ctx, game, 0.30 + daylight(game.hour) * 0.18, { x: 0, y: 640, w: W, h: 80 }, () => traceNearSeabed(ctx));
}

export function drawWaterline(ctx, game) {
  const { t, wind } = game;
  const pts = [];
  for (let x = 0; x <= W; x += 6) pts.push([x, SURFACE + surfaceWave(x, t, wind)]);

  const glow = ctx.createLinearGradient(0, SURFACE - 2, 0, SURFACE + 26);
  glow.addColorStop(0, 'rgba(214,248,252,0.22)');
  glow.addColorStop(1, 'rgba(214,248,252,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, SURFACE - 2, W, 28);

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.strokeStyle = 'rgba(238,252,255,0.72)';
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1] + 1.4);
  for (const [x, y] of pts) ctx.lineTo(x, y + 1.4);
  ctx.strokeStyle = 'rgba(124,190,204,0.32)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = (i / 30) * W + hash01(i * 5 + 1) * 18;
    const y = SURFACE + surfaceWave(x, t, wind) - 1;
    const a = 0.16 + hash01(i * 7 + 3) * 0.34;
    ctx.strokeStyle = 'rgba(255,255,255,' + a + ')';
    ctx.lineWidth = 1 + hash01(i * 11 + 5) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 6 + hash01(i * 13 + 7) * 12, y - 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

const RAIN = (() => {
  const r = makeRng(173);
  return Array.from({ length: 170 }, () => ({ x: r() * W, y: r() * H, s: 460 + r() * 320, slant: 0.4 + r() * 0.5 }));
})();

export function drawWeatherFront(ctx, game) {
  if (game.weather === 'drizzle') {
    ctx.strokeStyle = 'rgba(218,232,238,0.30)';
    ctx.lineWidth = 1;
    for (const d of RAIN) {
      const y = (d.y + game.t * d.s) % (SURFACE + 52);
      const x = (d.x + game.t * 72 + y * d.slant) % W;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2.4, y - 11);
      ctx.stroke();
    }
  }
  if (game.weather === 'fog') {
    const g = ctx.createLinearGradient(0, HORIZON - 44, 0, SURFACE + 40);
    g.addColorStop(0, 'rgba(216,226,232,0)');
    g.addColorStop(0.52, 'rgba(216,226,232,0.34)');
    g.addColorStop(1, 'rgba(216,226,232,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, HORIZON - 44, W, SURFACE - HORIZON + 84);
  }
  const light = daylight(game.hour);
  if (light < 0.34) {
    const night = (0.34 - light) * 1.25;
    ctx.fillStyle = 'rgba(6,14,30,' + Math.min(0.55, night) + ')';
    ctx.fillRect(0, 0, W, H);
    const vig = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.45, W * 0.72);
    vig.addColorStop(0, 'rgba(4,12,22,0)');
    vig.addColorStop(1, 'rgba(4,12,22,' + Math.min(0.42, night * 0.6) + ')');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }
}

/** Soft ripple rings: around the boat hull, the hooked fish and the lure entry point. */
export function drawRippleRings(ctx, game) {
  const t = game.t;
  const ring = (x, y, rx, ry, phase, alpha) => {
    ctx.strokeStyle = 'rgba(226,248,252,' + alpha + ')';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150,208,220,' + (alpha * 0.5) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 1.14, ry * 1.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  };

  const boatY = SURFACE + (game.boat ? game.boat.y : 0);
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.24 + i / 3) % 1;
    ring(192, boatY + 2, 150 + p * 72, 7 + p * 5, p, (1 - p) * 0.16);
  }

  if (game.phase === 'wait' && game.lure && game.lure.inWater) {
    const p = (t * 0.5) % 1;
    ring(game.lure.x, SURFACE + 1, 7 + p * 16, 1.6 + p * 4, p, (1 - p) * 0.30);
  }

  const f = game.fight;
  if (f) {
    const thrash = f.thrash || 0;
    for (let i = 0; i < 3; i++) {
      const p = (t * (0.55 + thrash * 0.8) + i / 3) % 1;
      ring(f.x, SURFACE + 2, 9 + p * (42 + thrash * 46), 2.2 + p * (7 + thrash * 7), p, (1 - p) * (0.22 + thrash * 0.24));
    }
  }
}
