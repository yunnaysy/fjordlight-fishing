// Three tiers of heads-up display: instrument panels, the cast/wait prompts, and the fight console.
import { W, H, SURFACE, ROD_BASE, depthToY, clamp } from './layout.js';
import {
  glassDark, text, tracked, label, roundRect, bar, pill,
  INK, SLATE, BRASS, WHITE, MUTED_LIGHT, HAIRLINE_LIGHT, DANGER, rgba,
} from './ui-kit.js';
import { gear } from './tackle.js';
import { castReach } from './fishing.js';
import { drawWeatherIcon } from './weather-icons.js';
import { hudDisplay } from './celebration.js';

export const WEATHER_LABEL = {
  clear: 'Clear skies', breezy: 'Fresh breeze', overcast: 'Overcast',
  fog: 'Fog on the water', drizzle: 'Light drizzle',
};
const WEATHER_SHORT = { clear: 'CLEAR', breezy: 'BREEZE', overcast: 'OVERCAST', fog: 'FOG', drizzle: 'DRIZZLE' };

export const clock = (hour) => {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
};
export const dayWorth = (game) => game.dayLog.reduce((s, c) => s + c.value, 0);

function statColumn(ctx, x, y, w, caption, value, color = WHITE, accent = false) {
  label(ctx, caption, x, y, 9, MUTED_LIGHT);
  text(ctx, value, x, y + 27, accent ? 24 : 23, 700, color);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(x, y + 33, w, 1);
}

function drawTopHud(ctx, game) {
  glassDark(ctx, 22, 20, 470, 76, 16, 0.90);
  tracked(ctx, 'FJORDLIGHT', 44, 43, 13, WHITE, 2.6);
  text(ctx, 'A DAY ON THE LINE', 44, 62, 8.5, 600, MUTED_LIGHT);
  ctx.fillStyle = HAIRLINE_LIGHT;
  ctx.fillRect(174, 34, 1, 46);

  label(ctx, 'DAY ' + game.day, 196, 40, 10, MUTED_LIGHT);
  text(ctx, clock(game.hour), 196, 74, 30, 600, WHITE);
  ctx.fillStyle = HAIRLINE_LIGHT;
  ctx.fillRect(312, 34, 1, 46);

  drawWeatherIcon(ctx, game.weather, 348, 57, 34, { t: game.t });
  label(ctx, WEATHER_SHORT[game.weather] || 'CLEAR', 374, 50, 9, WHITE);
  label(ctx, 'WIND ' + Math.round((game.wind || 0) * 100) + '%', 374, 64, 8, MUTED_LIGHT);

  const x = W - 522;
  glassDark(ctx, x, 20, 500, 76, 16, 0.90);
  const d = hudDisplay(game);
  if (d.pulse > 0) {
    ctx.save();
    roundRect(ctx, x, 20, 500, 76, 16); ctx.clip();
    const gg = ctx.createLinearGradient(x, 0, x + 500, 0);
    gg.addColorStop(0, rgba(BRASS, 0));
    gg.addColorStop(0.5, rgba(BRASS, d.pulse * 0.50));
    gg.addColorStop(1, rgba(BRASS, 0));
    ctx.fillStyle = gg; ctx.fillRect(x, 20, 500, 76);
    ctx.restore();
  }
  statColumn(ctx, x + 26, 38, 142, 'CATCH', String(d.catch));
  ctx.fillStyle = HAIRLINE_LIGHT;
  ctx.fillRect(x + 174, 30, 1, 54);
  statColumn(ctx, x + 198, 38, 142, "TODAY'S HAUL", '$' + d.haul);
  ctx.fillStyle = HAIRLINE_LIGHT;
  ctx.fillRect(x + 346, 30, 1, 54);
  statColumn(ctx, x + 370, 38, 104, 'PURSE', '$' + d.purse, BRASS, true);
}

/** Redraw the three rolled counters above the catch-card scrim so their brass pulse stays visible. */
export function drawCounterGlow(ctx, game) {
  const d = hudDisplay(game);
  if (d.pulse <= 0.02) return;
  const x = W - 522;
  ctx.save();
  const gg = ctx.createLinearGradient(x, 0, x + 500, 0);
  gg.addColorStop(0, rgba(BRASS, 0));
  gg.addColorStop(0.5, rgba(BRASS, d.pulse * 0.48));
  gg.addColorStop(1, rgba(BRASS, 0));
  ctx.fillStyle = gg;
  ctx.fillRect(x, 20, 500, 76);
  statColumn(ctx, x + 26, 38, 142, 'CATCH', String(d.catch));
  statColumn(ctx, x + 198, 38, 142, "TODAY'S HAUL", '$' + d.haul);
  statColumn(ctx, x + 370, 38, 104, 'PURSE', '$' + d.purse, BRASS, true);
  ctx.restore();
}

function drawAim(ctx, game) {
  const a = game.aim;
  const reach = ROD_BASE.x + 70 + castReach(game);
  const inReach = a.x <= reach;
  const maxY = depthToY(gear(game, 'lure').depth);
  const y = Math.min(a.y, maxY);

  ctx.save();
  ctx.strokeStyle = inReach ? 'rgba(255,255,255,0.82)' : 'rgba(255,150,130,0.92)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(a.x, SURFACE);
  ctx.lineTo(a.x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(a.x, y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(a.x, y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.66)';
  ctx.beginPath();
  ctx.ellipse(a.x, SURFACE + 1, 22, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const depthText = Math.round((y - SURFACE) / 6) + ' m';
  pill(ctx, a.x + 16, y - 12, 44, 20, 'rgba(16,47,59,0.88)');
  text(ctx, depthText, a.x + 38, y + 2, 10, 700, WHITE, 'center');
  ctx.fillStyle = 'rgba(185,154,100,0.85)';
  ctx.fillRect(Math.min(reach, W - 4), SURFACE - 7, 2, 14);

  const bx = W / 2 - 220, by = H - 164, bw = 440, bh = 70;
  glassDark(ctx, bx, by, bw, bh, 16, 0.90);
  label(ctx, 'CAST POWER', bx + 20, by + 23, 9, MUTED_LIGHT);
  text(ctx, game.phase === 'charge' ? Math.round(game.power * 100) + '%' : 'READY', bx + bw - 20, by + 23, 14, 700, game.phase === 'charge' ? WHITE : BRASS, 'right');
  const gx = bx + 20, gy = by + 34, gw = bw - 40, gh = 12;
  roundRect(ctx, gx, gy, gw, gh, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  const ideal = clamp((a.x - ROD_BASE.x - 70) / castReach(game), 0, 1);
  roundRect(ctx, gx + gw * ideal - 8, gy - 3, 16, gh + 6, 5);
  ctx.fillStyle = rgba(BRASS, 0.38);
  ctx.fill();
  if (game.phase === 'charge' && game.power > 0) {
    roundRect(ctx, gx, gy, Math.max(gh, gw * game.power), gh, 6);
    ctx.fillStyle = game.power > 0.92 ? DANGER : WHITE;
    ctx.fill();
  }
  ctx.fillStyle = BRASS;
  ctx.fillRect(gx + gw * ideal - 1, gy - 2, 2, gh + 4);
  text(ctx, game.phase === 'charge' ? 'Release inside the brass band for a perfect cast' : 'Aim with the mouse · hold mouse or Space to charge', bx + bw / 2, by + 63, 10.5, 600, MUTED_LIGHT, 'center');
}

function drawWaitHint(ctx, game) {
  const w = game.wait;
  const bx = W / 2 - 220, by = H - 164, bw = 440, bh = 70;
  glassDark(ctx, bx, by, bw, bh, 16, 0.90);
  const msg = {
    sink: 'The lure is sinking …',
    drift: 'Click to twitch · W/S change depth · R reel in',
    approach: 'Something is circling the lure …',
    nibble: 'Nibbling — wait for the bite',
    bite: 'BITE! Click or Space to strike',
  }[w.stage] || '';
  label(ctx, 'LURE IN THE WATER', bx + 20, by + 23, 9, MUTED_LIGHT);
  text(ctx, msg, bx + 20, by + 48, 15, 700, w.stage === 'bite' ? '#FF9C88' : WHITE);
  text(ctx, Math.round((game.lure.y - SURFACE) / 6) + ' m  ·  ' + gear(game, 'lure').name, bx + bw - 20, by + 48, 11, 600, MUTED_LIGHT, 'right');
  const pulse = w.stage === 'bite' ? 0.35 + 0.35 * Math.sin(game.t * 10) : 0.12;
  ctx.fillStyle = 'rgba(255,255,255,' + pulse + ')';
  ctx.fillRect(bx + 20, by + 58, bw - 40, 1);
}

function drawSegments(ctx, x, y, w, h, t, dangerFrom) {
  const count = 32;
  const gap = 2;
  const sw = (w - gap * (count - 1)) / count;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const active = u <= t;
    const danger = u >= dangerFrom;
    const sx = x + i * (sw + gap);
    roundRect(ctx, sx, y, sw, h, 2.4);
    if (danger) {
      ctx.fillStyle = active ? DANGER : 'rgba(196,66,58,0.24)';
    } else {
      ctx.fillStyle = active ? (i / count < 0.16 ? BRASS : WHITE) : 'rgba(255,255,255,0.11)';
    }
    ctx.fill();
  }
}

function drawChevrons(ctx, x, y, dir, color, t) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const phase = Math.sin(t * 5 - i * 0.9) * 2;
    const cx = x + i * 9 * dir + phase * dir;
    ctx.beginPath();
    ctx.moveTo(cx - 3 * dir, y - 4);
    ctx.lineTo(cx + 2 * dir, y);
    ctx.lineTo(cx - 3 * dir, y + 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFightConsole(ctx, game) {
  const f = game.fight;
  const x = W / 2 - 350, y = H - 172, w = 700, h = 92;
  glassDark(ctx, x, y, w, h, 18, 0.92);
  const t = clamp(f.tension, 0, 1);
  const nearSnap = f.tension > 0.86;
  const pulse = nearSnap ? 0.55 + 0.45 * Math.sin(game.t * 14) : 1;

  label(ctx, 'LINE TENSION', x + 24, y + 20, 9, MUTED_LIGHT);
  text(ctx, Math.round(t * 100) + '%', x + w - 24, y + 22, 18, 700, nearSnap ? '#FF9C88' : WHITE, 'right');
  drawSegments(ctx, x + 24, y + 28, w - 48, 16, t, 0.83);

  const needleX = x + 24 + (w - 48) * t;
  ctx.save();
  ctx.globalAlpha = 0.6 + 0.4 * pulse;
  ctx.fillStyle = nearSnap ? '#FF8E7A' : WHITE;
  ctx.fillRect(needleX - 1, y + 24, 2, 24);
  ctx.beginPath();
  ctx.moveTo(needleX - 4, y + 26);
  ctx.lineTo(needleX + 4, y + 26);
  ctx.lineTo(needleX, y + 31);
  ctx.closePath();
  ctx.fill();
  if (nearSnap) {
    ctx.strokeStyle = 'rgba(255,120,100,' + (0.20 * pulse) + ')';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(needleX, y + 36, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  label(ctx, 'FISH STAMINA', x + 24, y + 70, 9, MUTED_LIGHT);
  const sx = x + 140, sy = y + 61, sw = 190, sh = 10;
  roundRect(ctx, sx, sy, sw, sh, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  roundRect(ctx, sx, sy, Math.max(sh, sw * clamp(f.stamina, 0, 1)), sh, 5);
  const sg = ctx.createLinearGradient(sx, 0, sx + sw, 0);
  sg.addColorStop(0, '#4C9AA6');
  sg.addColorStop(1, BRASS);
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + (sw / 5) * i, sy - 2);
    ctx.lineTo(sx + (sw / 5) * i, sy + sh + 2);
    ctx.stroke();
  }

  const running = f.run > 0;
  const dir = f.runDir > 0 ? 1 : -1;
  if (running) {
    const msg = dir > 0 ? 'FISH RUNNING RIGHT · STEER A' : 'FISH RUNNING LEFT · STEER D';
    text(ctx, msg, x + w - 96, y + 70, 11, 700, '#FF9C88', 'right');
    drawChevrons(ctx, x + w - 58, y + 68, dir, '#FF9C88', game.t);
  } else {
    text(ctx, 'HOLD TO REEL · EASE OFF IN THE RED', x + w - 96, y + 70, 10.5, 600, MUTED_LIGHT, 'right');
    drawChevrons(ctx, x + w - 58, y + 68, 1, BRASS, game.t);
  }

  const tagW = 214;
  const tx = clamp(f.x - tagW / 2, 330, W - tagW - 10);
  const ty = clamp(f.y - f.fish.len * 0.9 - 56, SURFACE + 8, H - 230);
  glassDark(ctx, tx, ty, tagW, 34, 17, 0.90);
  const dist = Math.round(Math.hypot(f.x - 300, f.y - SURFACE) / 6);
  text(ctx, 'HOOKED · ' + (Math.round(f.kg * 2) / 2) + ' KG · ' + dist + ' M OUT', tx + tagW / 2, ty + 22, 9.5, 700, WHITE, 'center');
}

function drawToasts(ctx, game) {
  game.toasts.forEach((t, i) => {
    const a = clamp(Math.min(t.age * 4, (3.2 - t.age) * 2), 0, 1);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    const w = Math.max(250, t.text.length * 7.2 + 44);
    const x = W / 2 - w / 2;
    const y = 112 + i * 44;
    glassDark(ctx, x, y, w, 34, 17, 0.92);
    const color = t.tone === 'bad' ? '#FF9C88' : t.tone === 'good' ? '#E4CD9B' : WHITE;
    text(ctx, t.text, W / 2, y + 22, 12, 600, color, 'center');
    ctx.globalAlpha = 1;
  });
}

export function drawHud(ctx, game) {
  drawTopHud(ctx, game);
  if (!game.overlay && (game.phase === 'aim' || game.phase === 'charge')) drawAim(ctx, game);
  if (!game.overlay && game.phase === 'wait') drawWaitHint(ctx, game);
  if (game.phase === 'fight') drawFightConsole(ctx, game);
  drawToasts(ctx, game);
}
