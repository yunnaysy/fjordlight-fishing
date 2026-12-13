// Shared drawing kit: the Fjordlight palette, frosted-glass surfaces, type and hit-tested buttons.
// The palette is deliberately cold and editorial: pure white, deep charcoal, fjord slate and brass.
import { FONT_UI, FONT_TITLE } from './layout.js';

export const INK = '#1C1917';
export const SLATE = '#102F3B';
export const BRASS = '#B99A64';
export const WHITE = '#FFFFFF';
export const MUTED = '#5C6B72';
export const MUTED_LIGHT = 'rgba(244,249,251,0.62)';
export const HAIRLINE = 'rgba(16,47,59,0.14)';
export const HAIRLINE_LIGHT = 'rgba(255,255,255,0.18)';
export const DANGER = '#C4423A';
export const SEA = '#2C5C6B';

/** One hex colour as an rgba() string with the given opacity. */
export function rgba(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
}

export function roundRect(ctx, x, y, w, h, r) {
  const k = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

/** A dark instrument panel: deep slate frosted glass with a fine cold hairline. */
export function glassDark(ctx, x, y, w, h, r = 18, alpha = 0.88) {
  ctx.save();
  ctx.shadowColor = 'rgba(3,14,20,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, r);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(24,61,73,' + Math.min(1, alpha + 0.05) + ')');
  g.addColorStop(0.55, 'rgba(16,47,59,' + alpha + ')');
  g.addColorStop(1, 'rgba(10,33,42,' + Math.min(1, alpha + 0.04) + ')');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.max(0, r - 0.5));
  ctx.strokeStyle = HAIRLINE_LIGHT;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, r - 1));
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, y, 0, y + Math.min(30, h * 0.6));
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, Math.min(30, h * 0.6));
  ctx.restore();
}

/** An editorial frosted card: near-white with a thin slate hairline (never cream). */
export function glassLight(ctx, x, y, w, h, r = 22, alpha = 0.96) {
  ctx.save();
  ctx.shadowColor = 'rgba(5,18,25,0.30)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, x, y, w, h, r);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(255,255,255,' + alpha + ')');
  g.addColorStop(1, 'rgba(241,247,249,' + Math.min(1, alpha + 0.02) + ')');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.max(0, r - 0.5));
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, r - 1));
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, y, 0, y + Math.min(34, h * 0.5));
  sheen.addColorStop(0, 'rgba(255,255,255,0.9)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, Math.min(34, h * 0.5));
  ctx.restore();
}

/** Kept for callers that just want a frosted card. */
export const glass = glassLight;

export function text(ctx, str, x, y, size = 14, weight = 500, color = INK, align = 'left', family = FONT_UI) {
  ctx.font = weight + ' ' + size + 'px ' + family;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

export const title = (ctx, str, x, y, size = 28, color = INK, align = 'left') =>
  text(ctx, str, x, y, size, 500, color, align, FONT_TITLE);

/** A small uppercase field label. */
export const label = (ctx, str, x, y, size = 10, color = MUTED, align = 'left') =>
  text(ctx, str.toUpperCase(), x, y, size, 700, color, align);

/** Small tracked capitals drawn one glyph at a time, for instrument headers. */
export function tracked(ctx, str, x, y, size = 10, color = MUTED_LIGHT, spacing = 1.8, align = 'left') {
  const chars = str.toUpperCase().split('');
  ctx.save();
  ctx.font = '700 ' + size + 'px ' + FONT_UI;
  let total = 0;
  for (const ch of chars) total += ctx.measureText(ch).width + spacing;
  total -= spacing;
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (const ch of chars) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
  ctx.restore();
  return total;
}

export function pill(ctx, x, y, w, h, fill = INK) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A pill button that registers its hit box for this frame's click test. */
export function button(ctx, game, id, labelText, x, y, w, h = 40, enabled = true, tone = 'dark') {
  const input = game.input;
  const hover = input && input.mx >= x && input.mx <= x + w && input.my >= y && input.my <= y + h;
  const fill = !enabled ? 'rgba(16,47,59,0.22)' : tone === 'brass' ? (hover ? '#C7AA76' : BRASS) : hover ? '#1B4654' : SLATE;
  pill(ctx, x, y, w, h, fill);
  if (enabled) {
    ctx.save();
    roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, h / 2);
    ctx.strokeStyle = tone === 'brass' ? 'rgba(255,255,255,0.28)' : HAIRLINE_LIGHT;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  text(ctx, labelText, x + w / 2, y + h / 2 + 5, 13, 700, enabled ? (tone === 'brass' ? INK : WHITE) : 'rgba(16,47,59,0.5)', 'center');
  game.buttons.push({ id, x, y, w, h, enabled });
}

export function bar(ctx, x, y, w, h, t, fill, back = 'rgba(16,47,59,0.12)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  if (t > 0) {
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, t)), h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

/** A 1px editorial rule. */
export function divider(ctx, x, y, w, color = HAIRLINE) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 1);
}

/** A small drawn rarity emblem: a diamond with a faceted centre. */
export function rarityEmblem(ctx, x, y, size, color, filled = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.82, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.82, 0);
  ctx.closePath();
  ctx.fillStyle = filled ? color : 'rgba(255,255,255,0)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (filled) {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.52);
    ctx.lineTo(size * 0.34, 0);
    ctx.lineTo(0, size * 0.52);
    ctx.lineTo(-size * 0.34, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fill();
  }
  ctx.restore();
}
