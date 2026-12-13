// Natural-history fish illustration: per-species silhouettes, fins, markings, eyes and a travelling body wave.
// The same routine draws underwater wildlife, the journal plates and the large discovery card.

import { hash01 } from './rng.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function mixHex(a, b, t) {
  const A = a.replace('#', ''), B = b.replace('#', '');
  const ar = parseInt(A.slice(0, 2), 16), ag = parseInt(A.slice(2, 4), 16), ab = parseInt(A.slice(4, 6), 16);
  const br = parseInt(B.slice(0, 2), 16), bg = parseInt(B.slice(2, 4), 16), bb = parseInt(B.slice(4, 6), 16);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

const ART = {
  herring: { maxH: 0.105, headPow: 0.60, bodyPow: 1.0, tailPinch: 0.64, tail: 'fork', tailSize: 0.125, wave: 0.045, dorsal: [{ a: 0.20, b: 0.46, h: 0.040 }], anal: { a: 0.68, b: 0.84, h: 0.030 }, pectoral: 0.20, lateral: true, markings: [] },
  char: { maxH: 0.150, headPow: 0.66, bodyPow: 0.92, tailPinch: 0.50, tail: 'fork', tailSize: 0.150, wave: 0.050, dorsal: [{ a: 0.20, b: 0.42, h: 0.060 }], anal: { a: 0.70, b: 0.84, h: 0.040 }, pectoral: 0.22, adipose: true, spots: { count: 24, seed: 11, color: 'rgba(236,214,170,0.75)', size: 0.011, upper: true }, lateral: true },
  pollock: { maxH: 0.135, headPow: 0.64, bodyPow: 0.94, tailPinch: 0.52, tail: 'fork', tailSize: 0.145, wave: 0.050, dorsal: [{ a: 0.14, b: 0.28, h: 0.055 }, { a: 0.34, b: 0.60, h: 0.060 }], anal: { a: 0.66, b: 0.84, h: 0.045 }, pectoral: 0.20, lateral: true, lateralColor: 'rgba(38,52,46,0.55)', spots: { count: 10, seed: 23, color: 'rgba(48,38,30,0.35)', size: 0.010, upper: true } },
  wrasse: { maxH: 0.205, headPow: 0.74, bodyPow: 0.86, tailPinch: 0.60, tail: 'round', tailSize: 0.150, wave: 0.042, dorsal: [{ a: 0.16, b: 0.66, h: 0.055 }], anal: { a: 0.64, b: 0.86, h: 0.042 }, pectoral: 0.24, lips: true, bands: { count: 4, seed: 31, color: 'rgba(74,30,24,0.30)', width: 0.028 }, lateral: false },
  cod: { maxH: 0.165, headPow: 0.80, bodyPow: 0.94, tailPinch: 0.52, tail: 'square', tailSize: 0.140, wave: 0.046, dorsal: [{ a: 0.13, b: 0.27, h: 0.045 }, { a: 0.34, b: 0.47, h: 0.050 }, { a: 0.54, b: 0.69, h: 0.048 }], anal: { a: 0.68, b: 0.82, h: 0.038 }, pectoral: 0.24, barbel: true, lateral: true, lateralColor: 'rgba(226,236,236,0.60)', spots: { count: 16, seed: 43, color: 'rgba(48,58,60,0.30)', size: 0.012, upper: false } },
  eel: { maxH: 0.058, headPow: 0.50, bodyPow: 0.72, tailPinch: 0.20, tail: 'ribbon', tailSize: 0.045, wave: 0.090, waveFreq: 4.2, dorsal: [{ a: 0.08, b: 0.92, h: 0.022 }], anal: { a: 0.16, b: 0.90, h: 0.020 }, pectoral: 0.18, lateral: false },
  salmon: { maxH: 0.110, headPow: 0.58, bodyPow: 1.05, tailPinch: 0.62, tail: 'fork', tailSize: 0.195, wave: 0.078, waveFreq: 5.6, dorsal: [{ a: 0.24, b: 0.46, h: 0.052 }], anal: { a: 0.72, b: 0.86, h: 0.036 }, pectoral: 0.20, adipose: true, spots: { count: 22, seed: 53, color: 'rgba(40,54,62,0.48)', size: 0.012, upper: true }, lateral: true },
  trout: { maxH: 0.150, headPow: 0.68, bodyPow: 0.90, tailPinch: 0.50, tail: 'fork', tailSize: 0.145, wave: 0.048, dorsal: [{ a: 0.20, b: 0.42, h: 0.058 }], anal: { a: 0.70, b: 0.84, h: 0.040 }, pectoral: 0.22, adipose: true, scales: true, spots: { count: 20, seed: 61, color: 'rgba(38,46,72,0.42)', size: 0.009, upper: true }, lateral: true },
  halibut: { maxH: 0.268, headPow: 0.90, bodyPow: 1.10, tailPinch: 0.40, tail: 'fan', tailSize: 0.175, wave: 0.055, dorsal: [{ a: 0.06, b: 0.84, h: 0.030 }], anal: { a: 0.08, b: 0.82, h: 0.028 }, pectoral: 0.18, flat: true, mottle: true, lateral: true, lateralColor: 'rgba(224,230,226,0.35)' },
  ling: { maxH: 0.130, headPow: 0.56, bodyPow: 0.82, tailPinch: 0.35, tail: 'round', tailSize: 0.130, wave: 0.062, waveFreq: 4.6, dorsal: [{ a: 0.13, b: 0.74, h: 0.034 }], anal: { a: 0.58, b: 0.84, h: 0.030 }, pectoral: 0.20, barbel: true, lateral: true, lateralColor: 'rgba(226,234,234,0.45)', spots: { count: 22, seed: 71, color: 'rgba(28,38,40,0.36)', size: 0.013, upper: false } },
  skate: { special: 'skate', maxH: 0.300, tailSize: 0.200, wave: 0.045, mottle: true },
  perch: { maxH: 0.195, headPow: 0.72, bodyPow: 0.88, tailPinch: 0.54, tail: 'fork', tailSize: 0.135, wave: 0.046, dorsal: [{ a: 0.16, b: 0.38, h: 0.070, spiny: true }, { a: 0.43, b: 0.62, h: 0.055 }], anal: { a: 0.66, b: 0.82, h: 0.048 }, pectoral: 0.22, bands: { count: 5, seed: 83, color: 'rgba(48,56,28,0.40)', width: 0.026 }, finTint: '#8E6A3E', lateral: false },
};

function colorsFor(sp, haze, silhouette) {
  const sea = '#143642';
  const back = mixHex(sp.back, sea, 0.10 + haze * 0.55);
  const body = mixHex(sp.body, sea, 0.10 + haze * 0.55);
  const belly = mixHex(sp.belly, sea, 0.06 + haze * 0.50);
  if (silhouette) {
    const dark = mixHex('#0B1F28', sea, 0.15);
    return { back: dark, body: dark, belly: dark, fin: dark, eye: dark, silhouette: true };
  }
  return { back, body, belly, fin: mixHex(sp.back, '#07181F', 0.20), eye: '#0A1114', silhouette: false };
}

function xAt(u, L) { return L * 0.5 - u * L; }

function traceBody(ctx, L, half, waveAt, steps) {
  ctx.beginPath();
  ctx.moveTo(xAt(0, L), waveAt(0));
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    ctx.lineTo(xAt(u, L), waveAt(u) - half(u));
  }
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    ctx.lineTo(xAt(u, L), waveAt(u) + half(u));
  }
  ctx.closePath();
}

function drawTail(ctx, cfg, L, tx, ty, tilt, c) {
  const s = cfg.tailSize * L;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(tilt);
  const g = ctx.createLinearGradient(0, -s, 0, s);
  g.addColorStop(0, c.back);
  g.addColorStop(1, c.fin);
  ctx.fillStyle = c.silhouette ? c.fin : g;
  ctx.beginPath();
  if (cfg.tail === 'fork') {
    ctx.moveTo(0, -s * 0.22);
    ctx.lineTo(-s * 1.16, -s);
    ctx.lineTo(-s * 0.80, 0);
    ctx.lineTo(-s * 1.16, s);
    ctx.lineTo(0, s * 0.22);
  } else if (cfg.tail === 'round') {
    ctx.moveTo(0, -s * 0.34);
    ctx.quadraticCurveTo(-s * 1.45, -s * 1.05, -s * 1.36, 0);
    ctx.quadraticCurveTo(-s * 1.45, s * 1.05, 0, s * 0.34);
  } else if (cfg.tail === 'fan') {
    ctx.moveTo(0, -s * 0.30);
    ctx.quadraticCurveTo(-s * 1.10, -s * 1.18, -s * 0.92, 0);
    ctx.quadraticCurveTo(-s * 1.10, s * 1.18, 0, s * 0.30);
  } else if (cfg.tail === 'ribbon') {
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(-s * 1.7, -s * 0.2);
    ctx.lineTo(-s * 1.7, s * 0.2);
    ctx.lineTo(0, s * 0.5);
  } else {
    ctx.moveTo(0, -s * 0.45);
    ctx.lineTo(-s * 0.72, -s * 0.82);
    ctx.lineTo(-s * 0.72, s * 0.82);
    ctx.lineTo(0, s * 0.45);
  }
  ctx.closePath();
  ctx.fill();
  if (!c.silhouette) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 0.8;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.08, i * s * 0.16);
      ctx.lineTo(-s * 1.02, i * s * 0.36);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDorsal(ctx, L, a, b, h, top, c, spiny, detail) {
  const steps = spiny ? 10 : 7;
  ctx.beginPath();
  ctx.moveTo(xAt(a, L), top(a));
  for (let i = 0; i <= steps; i++) {
    const u = a + (b - a) * (i / steps);
    const arc = spiny ? (i % 2 ? 0.34 : 1) : Math.sin((Math.PI * i) / steps);
    ctx.lineTo(xAt(u, L), top(u) - h * L * arc);
  }
  for (let i = steps; i >= 0; i--) {
    const u = a + (b - a) * (i / steps);
    ctx.lineTo(xAt(u, L), top(u));
  }
  ctx.closePath();
  ctx.fillStyle = c.fin;
  ctx.fill();
  if (detail && spiny) {
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = 0.8;
    for (let i = 1; i < steps; i += 2) {
      const u = a + (b - a) * (i / steps);
      ctx.beginPath();
      ctx.moveTo(xAt(u, L), top(u));
      ctx.lineTo(xAt(u, L), top(u) - h * L);
      ctx.stroke();
    }
  }
}

function drawAnal(ctx, L, a, b, h, bot, c) {
  const steps = 6;
  ctx.beginPath();
  ctx.moveTo(xAt(a, L), bot(a));
  for (let i = 0; i <= steps; i++) {
    const u = a + (b - a) * (i / steps);
    ctx.lineTo(xAt(u, L), bot(u) + h * L * Math.sin((Math.PI * i) / steps));
  }
  for (let i = steps; i >= 0; i--) {
    const u = a + (b - a) * (i / steps);
    ctx.lineTo(xAt(u, L), bot(u));
  }
  ctx.closePath();
  ctx.fillStyle = c.fin;
  ctx.fill();
}

function drawPectoral(ctx, L, u, half, waveAt, phase, c) {
  const x = xAt(u, L), y = waveAt(u) + half(u) * 0.35;
  const s = L * 0.080;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.22 + Math.sin(phase) * 0.10);
  const g = ctx.createLinearGradient(0, 0, -s * 1.2, 0);
  g.addColorStop(0, c.body);
  g.addColorStop(1, c.fin);
  ctx.fillStyle = g;
  ctx.globalAlpha *= 0.90;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-s * 0.62, -s * 0.52, -s * 1.32, -s * 0.20);
  ctx.quadraticCurveTo(-s * 0.72, s * 0.44, 0, 0);
  ctx.fill();
  ctx.restore();
}

function drawEye(ctx, x, y, r, c) {
  ctx.fillStyle = c.silhouette ? c.eye : '#F5FBFD';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.eye;
  ctx.beginPath();
  ctx.arc(x + r * 0.10, y, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  if (!c.silhouette) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(x - r * 0.28, y - r * 0.30, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMarkings(ctx, cfg, sp, L, half, waveAt, c, detail) {
  ctx.save();
  ctx.clip();
  if (cfg.bands) {
    const b = cfg.bands;
    for (let i = 0; i < b.count; i++) {
      const u = 0.30 + i * 0.14;
      const wobble = Math.sin(i * 2.1) * L * 0.006;
      ctx.strokeStyle = mixHex(sp.back, '#000000', 0.28);
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = b.width * L;
      ctx.beginPath();
      ctx.moveTo(xAt(u - 0.012, L) + wobble, waveAt(u) - half(u));
      ctx.quadraticCurveTo(xAt(u + 0.012, L), waveAt(u), xAt(u - 0.012, L) - wobble, waveAt(u) + half(u));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (cfg.spots) {
    const s = cfg.spots;
    for (let i = 0; i < s.count; i++) {
      const u = 0.12 + hash01(s.seed + i * 7) * 0.70;
      let v = hash01(s.seed + i * 7 + 3) * 2 - 1;
      if (s.upper) v = -Math.abs(v);
      const x = xAt(u, L) + (hash01(s.seed + i * 11) - 0.5) * L * 0.02;
      const y = waveAt(u) + v * half(u) * 0.74;
      const r = L * s.size * (0.55 + hash01(s.seed + i * 13) * 0.9);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.5, r, hash01(s.seed + i) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (cfg.mottle) {
    for (let i = 0; i < 18; i++) {
      const u = 0.10 + hash01(151 + i * 5) * 0.72;
      const v = hash01(151 + i * 5 + 2) * 2 - 1;
      const x = xAt(u, L);
      const y = waveAt(u) + v * half(u) * 0.70;
      const r = L * 0.018 * (0.5 + hash01(151 + i) * 1.2);
      ctx.fillStyle = i % 3 ? 'rgba(24,36,38,0.26)' : 'rgba(226,236,232,0.20)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.6, r, hash01(i + 7) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (cfg.scales && detail && L > 58) {
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 6; i++) {
      const u = 0.18 + i * 0.085;
      for (let k = -2; k <= 2; k++) {
        const x = xAt(u, L);
        const y = waveAt(u) + k * half(u) * 0.28;
        ctx.beginPath();
        ctx.arc(x, y, L * 0.022, -0.7, 0.7);
        ctx.stroke();
      }
    }
  }
  if (cfg.lateral) {
    ctx.strokeStyle = cfg.lateralColor || 'rgba(240,248,250,0.36)';
    ctx.lineWidth = Math.max(0.8, L * 0.006);
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const u = 0.10 + (i / 10) * 0.66;
      const x = xAt(u, L);
      const y = waveAt(u) + half(u) * 0.04;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawGeneric(ctx, sp, cfg, L, phase, thrash, detail, c) {
  const waveAmp = cfg.wave * (1 + thrash * 1.5);
  const waveFreq = cfg.waveFreq || 5.0;
  const waveAt = (u) => Math.sin(phase - u * waveFreq) * L * waveAmp * Math.pow(smooth(0.16, 1, u), 1.25);
  const half = (u) => {
    const uu = clamp01(u);
    const base = Math.sin(Math.PI * Math.pow(uu, cfg.headPow));
    return cfg.maxH * L * Math.pow(Math.max(0, base), cfg.bodyPow) * (1 - cfg.tailPinch * smooth(0.70, 1, uu));
  };
  const top = (u) => waveAt(u) - half(u);
  const bot = (u) => waveAt(u) + half(u);
  const tailX = xAt(1, L);
  const tilt = Math.atan2(waveAt(0.96) - waveAt(1), L * 0.04) * 0.8;

  drawTail(ctx, cfg, L, tailX, waveAt(1), tilt, c);
  for (const d of cfg.dorsal) drawDorsal(ctx, L, d.a, d.b, d.h, top, c, !!d.spiny, detail);
  if (cfg.anal) drawAnal(ctx, L, cfg.anal.a, cfg.anal.b, cfg.anal.h, bot, c);
  if (cfg.adipose) {
    const u = 0.76;
    ctx.fillStyle = c.fin;
    ctx.beginPath();
    ctx.ellipse(xAt(u, L), top(u) - L * 0.012, L * 0.034, L * 0.022, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  traceBody(ctx, L, half, waveAt, 26);
  if (c.silhouette) {
    ctx.fillStyle = c.body;
    ctx.fill();
  } else {
    const g = ctx.createLinearGradient(0, -cfg.maxH * L, 0, cfg.maxH * L);
    g.addColorStop(0, c.back);
    g.addColorStop(0.40, c.body);
    g.addColorStop(0.68, mixHex(sp.body, sp.belly, 0.55));
    g.addColorStop(1, c.belly);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(4,16,22,0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  if (!c.silhouette) drawMarkings(ctx, cfg, sp, L, half, waveAt, c, detail);
  if (cfg.pectoral) drawPectoral(ctx, L, cfg.pectoral, half, waveAt, phase, c);

  if (!c.silhouette) {
    const uEye = cfg.flat ? 0.13 : 0.10;
    const eyeR = Math.max(1.6, L * (cfg.flat ? 0.028 : 0.030));
    const ex = xAt(uEye, L);
    const ey = waveAt(uEye) - half(uEye) * (cfg.flat ? 0.54 : 0.26);
    drawEye(ctx, ex, ey, eyeR, c);
    if (cfg.flat) drawEye(ctx, xAt(0.21, L), waveAt(0.21) - half(0.21) * 0.42, eyeR * 0.84, c);

    ctx.strokeStyle = 'rgba(18,28,32,0.55)';
    ctx.lineWidth = Math.max(1, L * 0.009);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(L * 0.5, waveAt(0) - L * 0.008);
    ctx.quadraticCurveTo(L * 0.46, waveAt(0) + L * 0.012, L * 0.5, waveAt(0) + L * 0.02);
    ctx.stroke();

    if (cfg.lips) {
      ctx.fillStyle = mixHex(sp.belly, '#7A2E24', 0.30);
      ctx.beginPath();
      ctx.ellipse(L * 0.478, waveAt(0) + L * 0.010, L * 0.020, L * 0.026, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(24,16,14,0.55)';
      ctx.beginPath();
      ctx.ellipse(L * 0.492, waveAt(0) + L * 0.012, L * 0.006, L * 0.018, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (cfg.barbel) {
      const u = 0.075;
      ctx.strokeStyle = 'rgba(224,234,232,0.72)';
      ctx.lineWidth = Math.max(1, L * 0.007);
      ctx.beginPath();
      ctx.moveTo(xAt(u, L) + L * 0.01, bot(u) - L * 0.005);
      ctx.quadraticCurveTo(xAt(u, L) - L * 0.02, bot(u) + L * 0.04, xAt(u, L) - L * 0.05, bot(u) + L * 0.055);
      ctx.stroke();
    }
  }
}

function drawSkate(ctx, sp, L, phase, thrash, detail, c) {
  const sway = Math.sin(phase) * L * 0.02 * (1 + thrash);
  const nose = L * 0.46;
  const rear = -L * 0.26;
  const wing = L * 0.31;
  ctx.save();
  ctx.translate(0, sway);
  const g = ctx.createLinearGradient(0, -wing, 0, wing);
  g.addColorStop(0, c.back);
  g.addColorStop(0.45, c.body);
  g.addColorStop(1, c.belly);
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(L * 0.30, -wing * 0.72, L * 0.02, -wing, -L * 0.12, -wing * 0.82);
  ctx.bezierCurveTo(rear * 0.8, -wing * 0.36, rear * 0.6, -L * 0.03, rear, 0);
  ctx.bezierCurveTo(rear * 0.6, L * 0.03, rear * 0.8, wing * 0.36, -L * 0.12, wing * 0.82);
  ctx.bezierCurveTo(L * 0.02, wing, L * 0.30, wing * 0.72, nose, 0);
  ctx.closePath();
  ctx.fillStyle = c.silhouette ? c.body : g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(4,16,22,0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (!c.silhouette) {
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 26; i++) {
      const x = -L * 0.22 + hash01(91 + i * 5) * L * 0.62;
      const y = (hash01(91 + i * 5 + 2) * 2 - 1) * wing * 0.78;
      const r = L * 0.020 * (0.5 + hash01(i + 3) * 1.1);
      ctx.fillStyle = i % 4 ? 'rgba(30,52,58,0.24)' : 'rgba(226,236,232,0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.7, r, hash01(i) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(226,238,240,0.12)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(nose * 0.9, 0);
      ctx.lineTo(-L * 0.16, (i - 2.5) * wing * 0.28);
      ctx.stroke();
    }
    ctx.restore();
    drawEye(ctx, nose - L * 0.11, -wing * 0.13, Math.max(1.6, L * 0.024), c);
    drawEye(ctx, nose - L * 0.16, -wing * 0.20, Math.max(1.4, L * 0.020), c);
    ctx.fillStyle = 'rgba(220,236,236,0.40)';
    ctx.beginPath();
    ctx.ellipse(nose - L * 0.05, -wing * 0.05, L * 0.022, L * 0.012, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = c.fin;
  ctx.lineWidth = Math.max(1.5, L * 0.020);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rear, 0);
  ctx.quadraticCurveTo(-L * 0.60, sway + Math.sin(phase - 1.2) * L * 0.06, -L * 0.98, sway * 1.4);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, L * 0.010);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(rear - L * 0.02, -L * 0.010);
  ctx.quadraticCurveTo(-L * 0.60, sway + Math.sin(phase - 1.2) * L * 0.06 - L * 0.008, -L * 0.96, sway * 1.4 - L * 0.006);
  ctx.stroke();
  ctx.restore();
}

/** Draw `sp` at (x, y). `len` is the nose-to-tail length in pixels. */
export function drawFishIllustration(ctx, sp, opts = {}) {
  const {
    x = 0, y = 0, len = 100, heading = 1, phase = 0, angle = 0,
    alpha = 1, silhouette = false, haze = 0, thrash = 0, detail = true,
  } = opts;
  const cfg = ART[sp.id] || ART.herring;
  const c = colorsFor(sp, clamp01(haze), silhouette);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(heading < 0 ? -1 : 1, 1);
  ctx.globalAlpha *= alpha;
  ctx.lineJoin = 'round';
  if (cfg.special === 'skate') drawSkate(ctx, sp, len, phase, thrash, detail, c);
  else drawGeneric(ctx, sp, cfg, len, phase, thrash, detail, c);
  ctx.restore();
}

/** Kept as a friendly alias for older call sites. */
export const drawFishShape = drawFishIllustration;
