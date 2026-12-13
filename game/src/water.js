// The fjord surface: mirrored ridges with ripples, sun glitter, and the cutaway into the deep.
import { W, H, HORIZON, SURFACE, PX_PER_M } from './layout.js';
import { daylight, sunPosition, skyColors } from './sky.js';
import { makeRng } from './rng.js';

let reflectCanvas = null;
function reflectBuffer() {
  if (!reflectCanvas) { reflectCanvas = document.createElement('canvas'); reflectCanvas.width = W; reflectCanvas.height = HORIZON; }
  return reflectCanvas;
}

/** Copy the drawn sky and ridges so the water can mirror them. */
export function captureAbove(mainCanvas, scale) {
  const buf = reflectBuffer(); const b = buf.getContext('2d');
  b.clearRect(0, 0, W, HORIZON);
  b.drawImage(mainCanvas, 0, 0, W * scale, HORIZON * scale, 0, 0, W, HORIZON);
}

export function surfaceWave(x, t, wind) {
  return Math.sin(x * 0.021 + t * 1.6) * (1.6 + wind * 2.4) + Math.sin(x * 0.053 - t * 2.3) * (0.8 + wind);
}

export function drawWaterPlane(ctx, game) {
  const { t, wind } = game; const band = SURFACE - HORIZON; const buf = reflectBuffer();
  for (let r = 0; r < band; r++) {
    const depthT = r / band;
    const sy = Math.max(0, HORIZON - 1 - r / 0.24);
    const off = Math.sin(r * 0.9 + t * 2.4) * (0.6 + depthT * 5) * (0.5 + wind);
    ctx.drawImage(buf, 0, sy, W, 1, off, HORIZON + r, W, 1);
  }
  const c = skyColors(game.hour, game.weather);
  const g = ctx.createLinearGradient(0, HORIZON, 0, SURFACE);
  g.addColorStop(0, 'rgba(' + c.horRgb.join(',') + ',0.25)');
  g.addColorStop(1, 'rgba(22,58,78,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, band);
  // Ripple lines
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
  const r = makeRng(3);
  for (let i = 0; i < 40; i++) {
    const y = HORIZON + 4 + Math.pow(r(), 1.6) * (band - 6); const x = ((r() * W + t * (6 + wind * 18)) % (W + 80)) - 40;
    const len = 12 + (y - HORIZON) * 0.9 * r();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  // Sun glitter path
  const sun = sunPosition(game.hour); const light = daylight(game.hour);
  if (sun.up && game.weather !== 'fog' && light > 0.05) {
    const amt = game.weather === 'overcast' || game.weather === 'drizzle' ? 0.2 : 0.8;
    for (let i = 0; i < 70; i++) {
      const y = HORIZON + 2 + Math.pow(r(), 0.9) * band; const spread = 10 + (y - HORIZON) * 1.6;
      const x = sun.x + (r() - 0.5) * spread * 2; const tw = 0.5 + 0.5 * Math.sin(t * 6 + i * 2.3);
      ctx.fillStyle = 'rgba(255,248,226,' + (amt * tw * 0.8) + ')';
      ctx.fillRect(x, y, 3 + r() * 7, 1.2);
    }
  }
}

/** The underwater cutaway: depth gradient, light shafts, seabed and kelp. */
export function drawDeep(ctx, game) {
  const light = daylight(game.hour); const { t } = game;
  const g = ctx.createLinearGradient(0, SURFACE, 0, H);
  const dim = game.weather === 'overcast' || game.weather === 'drizzle' || game.weather === 'fog' ? 0.75 : 1;
  const k = (0.25 + 0.75 * light) * dim;
  g.addColorStop(0, 'rgb(' + Math.round(34 + 40 * k) + ',' + Math.round(86 + 60 * k) + ',' + Math.round(108 + 50 * k) + ')');
  g.addColorStop(0.45, 'rgb(' + Math.round(16 + 18 * k) + ',' + Math.round(52 + 34 * k) + ',' + Math.round(72 + 30 * k) + ')');
  g.addColorStop(1, 'rgb(6,' + Math.round(20 + 10 * k) + ',' + Math.round(32 + 10 * k) + ')');
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE, W, H - SURFACE);

  // Light shafts
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = 160 + i * 175 + Math.sin(t * 0.3 + i) * 30; const a = (0.035 + 0.02 * Math.sin(t * 0.7 + i * 1.3)) * k;
    const sg = ctx.createLinearGradient(0, SURFACE, 0, SURFACE + 300);
    sg.addColorStop(0, 'rgba(200,236,240,' + a + ')'); sg.addColorStop(1, 'rgba(200,236,240,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(x, SURFACE); ctx.lineTo(x + 50, SURFACE); ctx.lineTo(x - 40, SURFACE + 300); ctx.lineTo(x - 130, SURFACE + 300); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Drifting motes
  const r = makeRng(8);
  for (let i = 0; i < 60; i++) {
    const x = (r() * W + t * (4 + r() * 6)) % W; const y = SURFACE + 10 + ((r() * (H - SURFACE) + t * 3 * r()) % (H - SURFACE - 10));
    ctx.fillStyle = 'rgba(210,236,240,' + (0.08 + 0.12 * r()) + ')'; ctx.fillRect(x, y, 1.6, 1.6);
  }

  // Depth ruler
  ctx.font = '600 11px ' + '"Inter", Arial, sans-serif'; ctx.textAlign = 'left';
  for (let m = 10; m <= 60; m += 10) {
    const y = SURFACE + m * PX_PER_M;
    if (y > H - 6) break;
    ctx.fillStyle = 'rgba(214,234,240,0.35)'; ctx.fillRect(14, y, 10, 1);
    ctx.fillText(m + ' m', 28, y + 4);
  }
}

const SEABED = (() => { const r = makeRng(61); const p = []; let y = 690; for (let x = -10; x <= W + 10; x += 20) { y = Math.max(664, Math.min(712, y + (r() - 0.5) * 16)); p.push([x, y]); } return p; })();
const KELP = (() => { const r = makeRng(62); return Array.from({ length: 22 }, () => ({ x: 340 + r() * 920, h: 50 + r() * 150, ph: r() * 6, w: 3 + r() * 3 })); })();

export function drawSeabed(ctx, game) {
  const { t } = game;
  for (const k of KELP) {
    const base = 700; ctx.strokeStyle = 'rgba(38,78,60,0.85)'; ctx.lineWidth = k.w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(k.x, base);
    for (let s = 1; s <= 8; s++) { const yy = base - (k.h * s) / 8; const sway = Math.sin(t * 0.9 + k.ph + s * 0.5) * s * 2.2; ctx.lineTo(k.x + sway, yy); }
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, H);
  for (const [x, y] of SEABED) ctx.lineTo(x, y);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = '#0b1a1f'; ctx.fill();
  ctx.fillStyle = 'rgba(90,120,120,0.25)';
  for (let i = 0; i < SEABED.length; i += 3) ctx.fillRect(SEABED[i][0], SEABED[i][1] + 3, 9, 3);
}

/** The near waterline seen in section: a moving wave edge with a bright meniscus. */
export function drawWaterline(ctx, game) {
  const { t, wind } = game;
  ctx.beginPath(); ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 8) ctx.lineTo(x, SURFACE + surfaceWave(x, t, wind));
  ctx.strokeStyle = 'rgba(236,248,252,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  const g = ctx.createLinearGradient(0, SURFACE, 0, SURFACE + 22);
  g.addColorStop(0, 'rgba(220,244,250,0.18)'); g.addColorStop(1, 'rgba(220,244,250,0)');
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE, W, 22);
}

const RAIN = (() => { const r = makeRng(70); return Array.from({ length: 160 }, () => ({ x: r() * W, y: r() * H, s: 500 + r() * 300 })); })();
export function drawWeatherFront(ctx, game) {
  if (game.weather === 'drizzle') {
    ctx.strokeStyle = 'rgba(220,230,238,0.35)'; ctx.lineWidth = 1;
    for (const d of RAIN) {
      const y = (d.y + game.t * d.s) % (SURFACE + 40); const x = (d.x + game.t * 60) % W;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 12); ctx.stroke();
    }
  }
  if (game.weather === 'fog') {
    const g = ctx.createLinearGradient(0, HORIZON - 40, 0, SURFACE + 30);
    g.addColorStop(0, 'rgba(220,228,232,0)'); g.addColorStop(0.5, 'rgba(220,228,232,0.45)'); g.addColorStop(1, 'rgba(220,228,232,0)');
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON - 40, W, SURFACE - HORIZON + 70);
  }
  const light = daylight(game.hour);
  if (light < 0.3) { ctx.fillStyle = 'rgba(8,14,30,' + (0.3 - light) * 1.1 + ')'; ctx.fillRect(0, 0, W, H); }
}
