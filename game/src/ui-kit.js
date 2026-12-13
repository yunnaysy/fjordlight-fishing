// Drawing helpers for the glass panels, pills and buttons of the HUD and menus.
import { FONT_UI, FONT_TITLE } from './layout.js';
export const INK = '#1c1917';
export const MUTED = '#6b7280';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function glass(ctx, x, y, w, h, r = 24, alpha = 0.86) {
  ctx.save();
  ctx.shadowColor = 'rgba(6,18,28,0.35)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
  roundRect(ctx, x, y, w, h, r); ctx.fillStyle = 'rgba(248,250,251,' + alpha + ')'; ctx.fill();
  ctx.restore();
  ctx.save(); roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1; ctx.stroke();
  // inner top highlight, clipped to the panel's own shape
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, r); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + 28); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, 28); ctx.restore();
}

export function text(ctx, str, x, y, size = 14, weight = 500, color = INK, align = 'left', family = FONT_UI) {
  ctx.font = weight + ' ' + size + 'px ' + family; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x, y); ctx.textAlign = 'left';
}
export const title = (ctx, str, x, y, size = 28, color = INK, align = 'left') => text(ctx, str, x, y, size, 600, color, align, FONT_TITLE);

export function pill(ctx, x, y, w, h, fill = INK) { roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); }

/** A pill button that registers its hit box for mouse clicks this frame. */
export function button(ctx, game, id, label, x, y, w, h = 40, enabled = true) {
  const hover = game.input && game.input.mx >= x && game.input.mx <= x + w && game.input.my >= y && game.input.my <= y + h;
  pill(ctx, x, y, w, h, enabled ? (hover ? '#2d2925' : INK) : 'rgba(28,25,23,0.18)');
  text(ctx, label, x + w / 2, y + h / 2 + 5, 14, 600, enabled ? '#ffffff' : 'rgba(28,25,23,0.5)', 'center');
  game.buttons.push({ id, x, y, w, h, enabled });
}

export function bar(ctx, x, y, w, h, t, fill, back = 'rgba(28,25,23,0.1)') {
  roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = back; ctx.fill();
  if (t > 0) { roundRect(ctx, x, y, Math.max(h, w * Math.min(1, t)), h, h / 2); ctx.fillStyle = fill; ctx.fill(); }
}
