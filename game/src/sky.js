// Sky, sun, clouds and the fjord's mountain ridges, lit by the hour and the weather.
import { W, HORIZON, lerp, clamp } from './layout.js';
import { makeRng } from './rng.js';

// Sky colours across the day: [hour, zenith, horizon, sun glow]
const SKY_KEYS = [
  [0, '#0a1222', '#1b2a44', '#2a3a5c'],
  [5, '#1a2742', '#58667f', '#9b8aa0'],
  [6.5, '#3b5d86', '#d9a98c', '#f3c08a'],
  [9, '#4f86b8', '#bfdbea', '#fff1d6'],
  [14, '#3f7fb7', '#cfe6f1', '#ffffff'],
  [17.5, '#3e6fa3', '#e8c9a4', '#ffd8a0'],
  [19.3, '#2c3f69', '#e08e6d', '#ffb27a'],
  [20.6, '#152039', '#4e4f6e', '#8a6c7c'],
  [24, '#0a1222', '#1b2a44', '#2a3a5c'],
];

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')';
}
export function mixRgb(a, b, t) { const A = hex(a), B = hex(b); return A.map((v, i) => Math.round(lerp(v, B[i], t))); }
const rgb = (c) => 'rgb(' + c.join(',') + ')';

export function skyColors(hour, weather) {
  let i = 0; while (i < SKY_KEYS.length - 2 && hour >= SKY_KEYS[i + 1][0]) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const t = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  let zen = mixRgb(a[1], b[1], t), hor = mixRgb(a[2], b[2], t), glow = mixRgb(a[3], b[3], t);
  const grey = weather === 'overcast' || weather === 'drizzle' ? 0.55 : weather === 'fog' ? 0.7 : 0;
  if (grey) {
    const g = (c) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map((v) => Math.round(lerp(v, m * 0.98 + 8, grey))); };
    zen = g(zen); hor = g(hor); glow = g(glow);
  }
  return { zenith: rgb(zen), horizon: rgb(hor), glow: rgb(glow), zenRgb: zen, horRgb: hor };
}

/** Daylight 0 (night) .. 1 (noon). */
export function daylight(hour) {
  return clamp(Math.sin(((hour - 5.2) / 15.6) * Math.PI), 0, 1);
}

function ridge(seed, baseY, amp, rough, step) {
  const r = makeRng(seed); const pts = [];
  let y = baseY, v = 0;
  for (let x = -20; x <= W + 20; x += step) {
    v = v * 0.82 + (r() - 0.5) * rough;
    y = clamp(y + v, baseY - amp, baseY + amp * 0.3);
    pts.push([x, y]);
  }
  return pts;
}

const RIDGES = [
  { pts: ridge(11, 150, 95, 26, 16), far: 0.78, snow: 150 },
  { pts: ridge(29, 205, 70, 22, 14), far: 0.55, snow: 170 },
  { pts: ridge(53, 248, 40, 14, 12), far: 0.28, snow: 0 },
];
// The near headland on the left, behind the boat.
const HEADLAND = (() => { const r = makeRng(77); const p = []; for (let x = -10; x <= 420; x += 10) { const t = x / 420; p.push([x, 190 + t * t * 92 + (r() - 0.5) * 8]); } return p; })();

function drawRidge(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], HORIZON + 2);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(pts[pts.length - 1][0], HORIZON + 2); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}

function drawSnow(ctx, pts, line, color) {
  ctx.beginPath(); let open = false;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (y < line) {
      if (!open) { ctx.moveTo(x, y); open = true; }
      ctx.lineTo(x, y);
    } else if (open) {
      for (let j = i - 1; j >= 0 && pts[j][1] < line; j--) ctx.lineTo(pts[j][0], Math.min(line, pts[j][1] + (line - pts[j][1]) * 0.45 + 4));
      ctx.closePath(); open = false;
    }
  }
  ctx.fillStyle = color; ctx.fill();
}

export function sunPosition(hour) {
  const t = (hour - 5.5) / 15;
  return { x: lerp(1180, 120, t), y: HORIZON - Math.sin(clamp(t, 0, 1) * Math.PI) * 230 + 20, up: t > -0.02 && t < 1.02 };
}

/** Draws everything above the waterline that the water reflects. */
export function drawSkyAndRidges(ctx, game) {
  const { hour, weather, t } = game;
  const c = skyColors(hour, weather);
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, c.zenith); g.addColorStop(1, c.horizon);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 4);
  const light = daylight(hour);

  // Stars at night
  if (light < 0.25 && weather !== 'fog' && weather !== 'overcast') {
    const r = makeRng(5); ctx.fillStyle = 'rgba(235,240,255,' + (0.8 * (1 - light * 4)) + ')';
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * 200, s = r() * 1.4 + 0.3; ctx.fillRect(x, y, s, s); }
  }

  // Sun or moon
  const sun = sunPosition(hour);
  const showSun = sun.up && weather !== 'fog';
  if (showSun) {
    const dim = weather === 'overcast' || weather === 'drizzle' ? 0.35 : 1;
    const halo = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, 220);
    halo.addColorStop(0, c.glow.replace('rgb', 'rgba').replace(')', ',' + 0.55 * dim + ')'));
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(sun.x - 220, sun.y - 220, 440, 440);
    ctx.fillStyle = 'rgba(255,250,236,' + 0.95 * dim + ')';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 17, 0, Math.PI * 2); ctx.fill();
  } else if (!sun.up) {
    const mx = lerp(1050, 260, ((hour + 24 - 20.5) % 24) / 9);
    ctx.fillStyle = 'rgba(232,236,246,0.9)'; ctx.beginPath(); ctx.arc(mx, 92, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.zenith; ctx.beginPath(); ctx.arc(mx + 5, 88, 11, 0, Math.PI * 2); ctx.fill();
  }

  drawClouds(ctx, game, c, light);

  // Ridges: far ones melt into the sky colour
  const ink = light > 0.1 ? '#233746' : '#0d1726';
  for (const rg of RIDGES) {
    const col = mix(ink, '#' + c.horRgb.map((v) => v.toString(16).padStart(2, '0')).join(''), rg.far);
    drawRidge(ctx, rg.pts, col);
    if (rg.snow) drawSnow(ctx, rg.pts, rg.snow, 'rgba(' + Math.round(lerp(150, 246, light)) + ',' + Math.round(lerp(160, 248, light)) + ',' + Math.round(lerp(185, 252, light)) + ',' + (0.55 + rg.far * 0.3) + ')');
  }
  drawRidge(ctx, HEADLAND, light > 0.1 ? '#1b2b33' : '#0a121c');
  drawPines(ctx, light);

  if (weather === 'fog') {
    const fg = ctx.createLinearGradient(0, 120, 0, HORIZON);
    fg.addColorStop(0, 'rgba(214,222,228,0)'); fg.addColorStop(1, 'rgba(214,222,228,0.85)');
    ctx.fillStyle = fg; ctx.fillRect(0, 120, W, HORIZON - 116);
  }
}

function drawPines(ctx, light) {
  const r = makeRng(91); ctx.fillStyle = light > 0.1 ? '#14232a' : '#071019';
  for (let i = 0; i < 26; i++) {
    const x = 10 + i * 15 + r() * 8; const base = 200 + (x / 420) * (x / 420) * 92 + 6; const h = 16 + r() * 22;
    ctx.beginPath(); ctx.moveTo(x, base - h); ctx.lineTo(x - h * 0.28, base); ctx.lineTo(x + h * 0.28, base); ctx.closePath(); ctx.fill();
  }
}

function drawClouds(ctx, game, c, light) {
  const n = game.weather === 'clear' ? 4 : game.weather === 'breezy' ? 6 : 10;
  const r = makeRng(400 + game.day);
  const tone = game.weather === 'overcast' || game.weather === 'drizzle' ? 0.55 : 0.9;
  for (let i = 0; i < n; i++) {
    const speed = 4 + r() * 6;
    const x = ((r() * (W + 400) + game.t * speed) % (W + 400)) - 200;
    const y = 40 + r() * 140; const w = 120 + r() * 220;
    ctx.fillStyle = 'rgba(' + Math.round(lerp(70, 250, light * tone)) + ',' + Math.round(lerp(80, 250, light * tone)) + ',' + Math.round(lerp(100, 252, light * tone)) + ',' + (0.35 + r() * 0.3) + ')';
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(x + k * w / 5, y + Math.sin(k * 1.7) * 6, w / 4, 12 + (k % 2) * 6, 0, 0, Math.PI * 2); ctx.fill(); }
  }
}
