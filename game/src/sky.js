// Sky, sun, moon, clouds, layered fjord ridges and shoreline lights, keyed to the hour and the weather.
import { W, HORIZON, lerp, clamp } from './layout.js';
import { makeRng, hash01 } from './rng.js';

const SKY_KEYS = [
  [0.0, '#081120', '#14243A', '#263B5A'],
  [4.8, '#12213A', '#3B4C68', '#6D6A86'],
  [6.2, '#2C446B', '#C87A63', '#F0A06F'],
  [8.6, '#336A9C', '#9FC8DD', '#EAF3F8'],
  [12.0, '#2E6EA8', '#BFDCEA', '#FFFFFF'],
  [15.8, '#32649A', '#C7DDE8', '#FFFFFF'],
  [18.2, '#355C8C', '#E0A57C', '#FFC37E'],
  [19.5, '#273B62', '#D77B5C', '#F09A62'],
  [20.9, '#141F38', '#3D4563', '#7D6276'],
  [24.0, '#081120', '#14243A', '#263B5A'],
];

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgbCss = (c) => 'rgb(' + c.join(',') + ')';

export function mixRgb(a, b, t) {
  const A = typeof a === 'string' ? hex(a) : a;
  const B = typeof b === 'string' ? hex(b) : b;
  return A.map((v, i) => Math.round(lerp(v, B[i], t)));
}
export function mix(a, b, t) { return rgbCss(mixRgb(a, b, t)); }

export function skyColors(hour, weather) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && hour >= SKY_KEYS[i + 1][0]) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const t = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  let zen = mixRgb(a[1], b[1], t);
  let hor = mixRgb(a[2], b[2], t);
  let glow = mixRgb(a[3], b[3], t);
  const grey = weather === 'overcast' || weather === 'drizzle' ? 0.56 : weather === 'fog' ? 0.74 : 0;
  if (grey) {
    const g = (c) => {
      const m = (c[0] + c[1] + c[2]) / 3;
      const cool = m * 0.96;
      return c.map((v) => Math.round(lerp(v, cool, grey)));
    };
    zen = g(zen); hor = g(hor); glow = g(glow);
  }
  return { zenith: rgbCss(zen), horizon: rgbCss(hor), glow: rgbCss(glow), zenRgb: zen, horRgb: hor, glowRgb: glow };
}

export function daylight(hour) {
  return clamp(Math.sin(((hour - 5.2) / 15.6) * Math.PI), 0, 1);
}

/** -1 at full night, 0 around dusk/dawn, +1 in full day. */
export function lightBias(hour) {
  return clamp((daylight(hour) - 0.16) / 0.84, -1, 1);
}

function ridge(seed, baseY, amp, rough, step) {
  const r = makeRng(seed);
  const pts = [];
  let y = baseY, v = 0;
  for (let x = -20; x <= W + 20; x += step) {
    v = v * 0.82 + (r() - 0.5) * rough;
    y = clamp(y + v, baseY - amp, baseY + amp * 0.3);
    pts.push([x, y]);
  }
  return pts;
}

const RIDGES = [
  { pts: ridge(11, 150, 98, 26, 16), far: 0.80, snow: 148, sun: 0.0 },
  { pts: ridge(29, 205, 72, 22, 14), far: 0.56, snow: 172, sun: 0.0 },
  { pts: ridge(53, 250, 42, 14, 12), far: 0.28, snow: 0, sun: 0.0 },
];

const HEADLAND = (() => {
  const r = makeRng(77);
  const p = [];
  for (let x = -10; x <= 440; x += 10) {
    const t = x / 440;
    p.push([x, 188 + t * t * 96 + (r() - 0.5) * 8]);
  }
  return p;
})();

function headlandY(x) {
  const t = clamp(x / 440, 0, 1);
  return 188 + t * t * 96;
}

function traceRidge(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], HORIZON + 4);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(pts[pts.length - 1][0], HORIZON + 4);
  ctx.closePath();
}

function drawSnow(ctx, pts, line, light) {
  ctx.beginPath();
  let open = false;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (y < line) {
      if (!open) { ctx.moveTo(x, y); open = true; }
      ctx.lineTo(x, y);
    } else if (open) {
      for (let j = i - 1; j >= 0 && pts[j][1] < line; j--) {
        ctx.lineTo(pts[j][0], Math.min(line, pts[j][1] + (line - pts[j][1]) * 0.45 + 4));
      }
      ctx.closePath();
      open = false;
    }
  }
  ctx.fillStyle = 'rgba(' + Math.round(lerp(168, 250, light)) + ',' + Math.round(lerp(180, 252, light)) + ',' + Math.round(lerp(200, 255, light)) + ',' + (0.46 + light * 0.36) + ')';
  ctx.fill();
}

export function sunPosition(hour) {
  const t = (hour - 5.5) / 15;
  return { x: lerp(1180, 120, t), y: HORIZON - Math.sin(clamp(t, 0, 1) * Math.PI) * 238 + 18, up: t > -0.02 && t < 1.02 };
}

function drawStars(ctx, game, light) {
  if (light > 0.30 || game.weather === 'fog' || game.weather === 'overcast' || game.weather === 'drizzle') return;
  const a = (1 - light / 0.30) * 0.85;
  for (let i = 0; i < 110; i++) {
    const x = hash01(i * 17 + 3) * W;
    const y = hash01(i * 23 + 8) * 208;
    const tw = 0.55 + 0.45 * Math.sin(game.t * (0.7 + hash01(i) * 1.4) + i);
    const s = 0.6 + hash01(i * 31 + 2) * 1.5;
    ctx.fillStyle = 'rgba(238,245,255,' + (a * tw * 0.9) + ')';
    ctx.fillRect(x, y, s, s);
  }
}

function drawSunMoon(ctx, game, c, light) {
  const sun = sunPosition(game.hour);
  const showSun = sun.up && game.weather !== 'fog';
  if (showSun) {
    const dim = game.weather === 'overcast' || game.weather === 'drizzle' ? 0.32 : 1;
    const halo = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, 234);
    halo.addColorStop(0, 'rgba(' + c.glowRgb.join(',') + ',' + 0.50 * dim + ')');
    halo.addColorStop(0.42, 'rgba(' + c.glowRgb.join(',') + ',' + 0.14 * dim + ')');
    halo.addColorStop(1, 'rgba(' + c.glowRgb.join(',') + ',0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sun.x - 234, sun.y - 234, 468, 468);
    ctx.fillStyle = 'rgba(255,252,244,' + 0.96 * dim + ')';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 16, 0, Math.PI * 2);
    ctx.fill();
    if (daylight(game.hour) < 0.4) {
      ctx.fillStyle = 'rgba(' + c.horRgb.join(',') + ',0.45)';
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (!sun.up) {
    const mx = lerp(1050, 260, ((game.hour + 24 - 20.5) % 24) / 9);
    const glow = ctx.createRadialGradient(mx, 92, 2, mx, 92, 86);
    glow.addColorStop(0, 'rgba(224,238,248,0.26)');
    glow.addColorStop(1, 'rgba(224,238,248,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 86, 6, 172, 172);
    ctx.fillStyle = 'rgba(234,242,250,0.92)';
    ctx.beginPath();
    ctx.arc(mx, 92, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.zenith;
    ctx.beginPath();
    ctx.arc(mx + 5, 88, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,204,220,0.20)';
    ctx.beginPath();
    ctx.arc(mx - 4, 96, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCloud(ctx, x, y, w, h, color, alpha, warm) {
  ctx.globalAlpha = alpha;
  for (let k = 0; k < 5; k++) {
    const cx = x + (k - 2) * w * 0.20;
    const cy = y + Math.sin(k * 1.7) * h * 0.22;
    const rx = w * (0.20 + (k === 2 ? 0.08 : 0));
    const ry = h * (0.52 + (k % 2) * 0.18);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (warm > 0) {
    ctx.globalAlpha = alpha * warm;
    for (let k = 0; k < 5; k++) {
      const cx = x + (k - 2) * w * 0.20;
      const cy = y + h * 0.30 + Math.sin(k * 1.7) * h * 0.12;
      ctx.fillStyle = 'rgba(240,150,110,0.55)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.18, h * 0.20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawClouds(ctx, game, light) {
  const n = game.weather === 'clear' ? 4 : game.weather === 'breezy' ? 6 : 10;
  const warm = game.hour > 17.4 && game.hour < 20.4 ? 0.45 : game.hour > 4.6 && game.hour < 7.0 ? 0.35 : 0;
  const tone = game.weather === 'overcast' || game.weather === 'drizzle' ? 0.34 : 0.88;
  for (let i = 0; i < n; i++) {
    const speed = 3 + hash01(i * 11 + game.day) * 7;
    const x = ((hash01(i * 7 + game.day * 3) * (W + 440) + game.t * speed) % (W + 440)) - 220;
    const y = 34 + hash01(i * 13 + 4) * 150;
    const w = 120 + hash01(i * 17 + 9) * 230;
    const h = 14 + hash01(i * 19 + 2) * 20;
    const v = Math.round(lerp(52, 248, light * tone));
    const color = 'rgb(' + v + ',' + Math.round(v * 1.01) + ',' + Math.round(v * 1.04) + ')';
    drawCloud(ctx, x, y, w, h, color, 0.30 + hash01(i * 23 + 5) * 0.30, warm);
  }
}

function drawPines(ctx, light) {
  const dark = light > 0.1 ? '#12232A' : '#071019';
  for (let i = 0; i < 28; i++) {
    const x = 8 + i * 15 + hash01(i * 5 + 2) * 8;
    const base = headlandY(x) + 6;
    const h = 15 + hash01(i * 7 + 3) * 24;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(x, base - h);
    ctx.lineTo(x - h * 0.30, base);
    ctx.lineTo(x + h * 0.30, base);
    ctx.closePath();
    ctx.fill();
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.moveTo(x, base - h * 0.82);
      ctx.lineTo(x - h * 0.24, base - h * 0.2);
      ctx.lineTo(x + h * 0.24, base - h * 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawShoreLights(ctx, game, light) {
  const dusk = game.hour > 17.0 || game.hour < 7.0;
  if (!dusk) return;
  const strength = clamp(1 - light * 1.7, 0, 1);
  if (strength <= 0.05) return;
  const spots = 9;
  for (let i = 0; i < spots; i++) {
    const x = 44 + i * 39 + hash01(i * 9 + 3) * 12;
    const y = headlandY(x) + 1 - hash01(i * 13 + 7) * 6;
    const flick = 0.72 + 0.28 * Math.sin(game.t * (1.2 + hash01(i) * 1.4) + i * 2.1);
    const a = strength * flick;
    ctx.fillStyle = 'rgba(244,190,110,' + (a * 0.16) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,146,' + (a * 0.95) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (strength > 0.25) {
    const x = 400, y = headlandY(x) + 2;
    const a = strength * (0.7 + 0.3 * Math.sin(game.t * 1.1));
    const g = ctx.createRadialGradient(x, y, 1, x, y, 52);
    g.addColorStop(0, 'rgba(250,210,150,' + (a * 0.35) + ')');
    g.addColorStop(1, 'rgba(250,210,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 52, y - 52, 104, 104);
    ctx.fillStyle = 'rgba(255,226,168,' + a + ')';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSkyAndRidges(ctx, game) {
  const { hour, weather } = game;
  const c = skyColors(hour, weather);
  const light = daylight(hour);

  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, c.zenith);
  g.addColorStop(0.62, rgbCss(mixRgb(c.zenRgb, c.horRgb, 0.55)));
  g.addColorStop(1, c.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 4);

  drawStars(ctx, game, light);
  drawSunMoon(ctx, game, c, light);
  drawClouds(ctx, game, light);

  const ink = light > 0.10 ? '#223746' : '#0B1725';
  const horizonHex = '#' + c.horRgb.map((v) => v.toString(16).padStart(2, '0')).join('');
  for (const rg of RIDGES) {
    traceRidge(ctx, rg.pts);
    const top = mix(ink, horizonHex, rg.far * 0.9);
    const bottom = mix(ink, horizonHex, rg.far * 0.42);
    const grad = ctx.createLinearGradient(0, 80, 0, HORIZON);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fill();
    if (rg.snow) drawSnow(ctx, rg.pts, rg.snow, light);
  }

  traceRidge(ctx, HEADLAND);
  const headGrad = ctx.createLinearGradient(0, 150, 0, HORIZON);
  headGrad.addColorStop(0, light > 0.1 ? '#182A31' : '#0A121C');
  headGrad.addColorStop(1, light > 0.1 ? '#0F1F27' : '#060D15');
  ctx.fillStyle = headGrad;
  ctx.fill();
  drawPines(ctx, light);
  drawShoreLights(ctx, game, light);

  if (weather === 'fog') {
    const fg = ctx.createLinearGradient(0, 112, 0, HORIZON);
    fg.addColorStop(0, 'rgba(208,220,228,0)');
    fg.addColorStop(0.6, 'rgba(208,220,228,0.50)');
    fg.addColorStop(1, 'rgba(208,220,228,0.88)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 112, W, HORIZON - 108);
  } else if (weather === 'overcast' || weather === 'drizzle') {
    const haze = ctx.createLinearGradient(0, 150, 0, HORIZON);
    haze.addColorStop(0, 'rgba(206,218,224,0)');
    haze.addColorStop(1, 'rgba(206,218,224,0.30)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 150, W, HORIZON - 146);
  }

  const warm = clamp((0.5 - Math.abs(hour - 18.6) / 4) + (hour < 7 ? 0.3 : 0), 0, 1);
  if (warm > 0) {
    const wg = ctx.createLinearGradient(0, HORIZON - 96, 0, HORIZON + 2);
    wg.addColorStop(0, 'rgba(' + c.glowRgb.join(',') + ',0)');
    wg.addColorStop(1, 'rgba(' + c.glowRgb.join(',') + ',' + 0.24 * warm + ')');
    ctx.fillStyle = wg;
    ctx.fillRect(0, HORIZON - 96, W, 98);
  }
}
