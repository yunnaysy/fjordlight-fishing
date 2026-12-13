// The heads-up display: clock and weather, the day's tally, cast meter, tension gauge, toasts.
import { W, H, SURFACE, depthToY, clamp } from './layout.js';
import { glass, text, title, bar, roundRect, INK, MUTED } from './ui-kit.js';
import { gear } from './tackle.js';
import { castReach } from './fishing.js';
import { ROD_BASE } from './layout.js';

export const WEATHER_LABEL = { clear: 'Clear skies', breezy: 'Fresh breeze', overcast: 'Overcast', fog: 'Fog on the water', drizzle: 'Light drizzle' };
export const clock = (hour) => { const h = Math.floor(hour) % 24, m = Math.floor((hour % 1) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
export const dayWorth = (game) => game.dayLog.reduce((s, c) => s + c.value, 0);

export function drawHud(ctx, game) {
  // Left: wordmark, day and conditions
  glass(ctx, 20, 18, 352, 62, 31, 0.82);
  title(ctx, 'Fjordlight', 44, 57, 25);
  ctx.fillStyle = 'rgba(28,25,23,0.15)'; ctx.fillRect(170, 32, 1, 34);
  text(ctx, 'Day ' + game.day + '  ·  ' + clock(game.hour), 186, 45, 15, 700);
  text(ctx, WEATHER_LABEL[game.weather], 186, 65, 13, 500, MUTED);
  // Right: catch count, day's worth, purse
  const x = W - 452; glass(ctx, x, 18, 432, 62, 31, 0.82);
  const cols = [['Catch', String(game.dayLog.length)], ["Today's haul", '$' + dayWorth(game)], ['Purse', '$' + game.money]];
  cols.forEach(([k, v], i) => { const cx = x + 28 + i * 140; text(ctx, k.toUpperCase(), cx, 42, 10, 700, MUTED); text(ctx, v, cx, 67, 21, 700); });
  // Key hints
  glass(ctx, 20, H - 50, 410, 34, 17, 0.7);
  text(ctx, 'J Journal   ·   T Tackle shop   ·   L Day ledger   ·   M Sound', 40, H - 28, 12, 600, INK);

  if (!game.overlay && (game.phase === 'aim' || game.phase === 'charge')) drawAim(ctx, game);
  if (!game.overlay && game.phase === 'wait') drawWaitHint(ctx, game);
  if (game.phase === 'fight') drawFightGauge(ctx, game);
  drawToasts(ctx, game);
}

function drawAim(ctx, game) {
  const a = game.aim; const reach = ROD_BASE.x + 70 + castReach(game); const inReach = a.x <= reach;
  const maxY = depthToY(gear(game, 'lure').depth); const y = Math.min(a.y, maxY);
  ctx.save(); ctx.strokeStyle = inReach ? 'rgba(255,255,255,0.9)' : 'rgba(255,150,130,0.9)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(a.x, SURFACE); ctx.lineTo(a.x, y); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(a.x, y, 13, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(a.x, y, 2.5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(a.x, SURFACE, 22, 5, 0, 0, 7); ctx.stroke(); ctx.restore();
  text(ctx, Math.round((y - SURFACE) / 6) + ' m', a.x + 18, y + 4, 12, 700, '#ffffff');
  // Reach marker on the surface
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(Math.min(reach, W - 4), SURFACE - 8, 2, 16);
  const bx = W / 2 - 190, by = H - 74; glass(ctx, bx, by, 380, 56, 28, 0.86);
  const ideal = clamp((a.x - ROD_BASE.x - 70) / castReach(game), 0, 1);
  bar(ctx, bx + 24, by + 34, 332, 10, game.phase === 'charge' ? game.power : 0, INK);
  ctx.fillStyle = '#2b7a66'; roundRect(ctx, bx + 24 + ideal * 332 - 9, by + 31, 18, 16, 5); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
  text(ctx, game.phase === 'charge' ? 'Release to cast — stop in the green' : 'Aim with the mouse · hold mouse or Space to charge', bx + 24, by + 24, 12, 600, INK);
}

function drawWaitHint(ctx, game) {
  const w = game.wait; const bx = W / 2 - 190, by = H - 74; glass(ctx, bx, by, 380, 56, 28, 0.86);
  const msg = { sink: 'The lure is sinking…', drift: 'Click to twitch the lure · W/S depth · R reel in', approach: 'Something is circling the lure…', nibble: 'Nibbling… wait for it', bite: 'BITE! Click or Space to strike' }[w.stage];
  text(ctx, msg, bx + 190, by + 25, 14, 700, w.stage === 'bite' ? '#b4382c' : INK, 'center');
  text(ctx, 'Lure depth ' + Math.round((game.lure.y - SURFACE) / 6) + ' m  ·  ' + gear(game, 'lure').name, bx + 190, by + 44, 12, 500, MUTED, 'center');
}

/** Tension gauge with its safe band, fish stamina and the run direction to steer against. */
function drawFightGauge(ctx, game) {
  const f = game.fight; const bx = W / 2 - 230, by = H - 104; glass(ctx, bx, by, 460, 86, 28, 0.9);
  text(ctx, 'LINE TENSION', bx + 26, by + 26, 10, 800, MUTED);
  const gx = bx + 26, gy = by + 34, gw = 408, gh = 16;
  roundRect(ctx, gx, gy, gw, gh, 8); ctx.fillStyle = 'rgba(28,25,23,0.08)'; ctx.fill();
  ctx.fillStyle = 'rgba(43,122,102,0.25)'; ctx.fillRect(gx + gw * 0.3, gy, gw * 0.5, gh);
  ctx.fillStyle = 'rgba(180,56,44,0.22)'; ctx.fillRect(gx + gw * 0.86, gy, gw * 0.14 - 8, gh);
  const t = clamp(f.tension, 0, 1); const col = t > 0.86 ? '#b4382c' : t < 0.2 ? '#b98b2e' : INK;
  roundRect(ctx, gx, gy, Math.max(16, gw * t), gh, 8); ctx.fillStyle = col; ctx.fill();
  text(ctx, Math.round(t * 100) + '%', gx + gw, by + 26, 12, 800, col, 'right');
  text(ctx, 'FISH STAMINA', bx + 26, by + 70, 10, 800, MUTED);
  bar(ctx, bx + 118, by + 62, 120, 9, f.stamina, '#2c5c9e');
  const dist = Math.round(Math.hypot(f.x - 300, f.y - SURFACE) / 6);
  if (f.run > 0) text(ctx, (f.runDir > 0 ? 'Running right ▶  hold A' : '◀ Running left  hold D'), bx + 434, by + 71, 12, 800, '#b4382c', 'right');
  else text(ctx, 'Hold to reel', bx + 434, by + 71, 12, 700, MUTED, 'right');
  // Fish tag over the fish
  const tagW = 196; const tx = clamp(f.x - tagW / 2, 330, W - tagW - 10), ty = clamp(f.y - f.fish.len * 0.9 - 52, SURFACE + 8, H - 160);
  glass(ctx, tx, ty, tagW, 34, 17, 0.88);
  text(ctx, 'Hooked · ~' + (Math.round(f.kg * 2) / 2) + ' kg · ' + dist + ' m out', tx + tagW / 2, ty + 22, 12, 700, INK, 'center');
}

function drawToasts(ctx, game) {
  game.toasts.forEach((t, i) => {
    const a = clamp(Math.min(t.age * 4, (3.2 - t.age) * 2), 0, 1); if (a <= 0) return;
    ctx.globalAlpha = a; const w = Math.max(240, t.text.length * 7.4 + 40), x = W / 2 - w / 2, y = 96 + i * 46;
    glass(ctx, x, y, w, 36, 18, 0.9);
    text(ctx, t.text, W / 2, y + 23, 13, 700, t.tone === 'bad' ? '#b4382c' : t.tone === 'good' ? '#2b7a66' : INK, 'center');
    ctx.globalAlpha = 1;
  });
}
