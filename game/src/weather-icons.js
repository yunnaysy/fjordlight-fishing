// Small canvas-drawn weather glyphs (sun, cloud, fog, rain, wind) for the instrument HUD.
// Pure geometry only: no emoji, no image files, no randomness.

function strokeCloud(ctx, x, y, w, color, lineWidth) {
  const h = w * 0.52;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x - w * 0.22, y, h * 0.28, Math.PI * 0.95, Math.PI * 1.95);
  ctx.arc(x, y - h * 0.16, h * 0.34, Math.PI * 1.05, Math.PI * 1.92);
  ctx.arc(x + w * 0.24, y, h * 0.26, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(x + w * 0.24, y + h * 0.22);
  ctx.lineTo(x - w * 0.22, y + h * 0.22);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawSun(ctx, x, y, r, color, accent, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1, r * 0.10);
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.18;
    const inner = r * 1.42;
    const outer = r * (i % 2 ? 1.78 : 1.98);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.7, color);
  g.addColorStop(1, accent);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw the glyph for `weather` centred at (x, y), about `size` pixels wide. */
export function drawWeatherIcon(ctx, weather, x, y, size = 34, opts = {}) {
  const color = opts.color || 'rgba(255,255,255,0.94)';
  const accent = opts.accent || '#B99A64';
  const t = opts.t || 0;
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (weather === 'clear') {
    drawSun(ctx, 0, 0, s * 0.30, color, accent, t);
  } else if (weather === 'breezy') {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, s * 0.055);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const yy = -s * 0.26 + i * s * 0.18;
      const len = s * (0.72 - i * 0.10);
      const drift = Math.sin(t * 1.4 + i * 1.3) * s * 0.04;
      ctx.beginPath();
      ctx.moveTo(-len / 2 + drift, yy);
      ctx.bezierCurveTo(-len * 0.12, yy - s * 0.12, len * 0.22, yy + s * 0.12, len / 2 + drift, yy);
      ctx.stroke();
    }
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, -s * 0.32);
    ctx.quadraticCurveTo(s * 0.24, -s * 0.42, s * 0.30, -s * 0.20);
    ctx.stroke();
  } else if (weather === 'overcast') {
    strokeCloud(ctx, 0, s * 0.03, s * 0.92, color, Math.max(1.2, s * 0.05));
    strokeCloud(ctx, s * 0.14, -s * 0.17, s * 0.56, 'rgba(255,255,255,0.45)', Math.max(1, s * 0.04));
  } else if (weather === 'fog') {
    strokeCloud(ctx, 0, -s * 0.18, s * 0.74, color, Math.max(1.1, s * 0.045));
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const yy = s * 0.12 + i * s * 0.16;
      const w = s * (0.58 - i * 0.08);
      const drift = Math.sin(t * 0.9 + i) * s * 0.05;
      ctx.lineWidth = Math.max(1, s * 0.045 - i * 0.4);
      ctx.globalAlpha = 0.85 - i * 0.18;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + drift, yy);
      ctx.lineTo(w / 2 + drift, yy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (weather === 'drizzle') {
    strokeCloud(ctx, 0, -s * 0.14, s * 0.86, color, Math.max(1.1, s * 0.05));
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1, s * 0.035);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const xx = -s * 0.28 + i * s * 0.18;
      const phase = (t * 1.6 + i * 0.7) % 1;
      const yy = s * 0.12 + phase * s * 0.24;
      ctx.globalAlpha = 0.9 - phase * 0.5;
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      ctx.lineTo(xx - s * 0.035, yy + s * 0.10);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
