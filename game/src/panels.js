// Full panels: the catch card, the journal (day ledger + bestiary), the tackle shop and the end-of-day ledger.
import { W, H } from './layout.js';
import { glass, text, title, button, roundRect, bar, INK, MUTED } from './ui-kit.js';
import { SPECIES, RARITY, priceOf } from './species.js';
import { TACKLE, TRACKS, nextGrade } from './tackle.js';
import { drawFishShape } from './fishes.js';
import { clock, dayWorth } from './hud.js';

function scrim(ctx) { ctx.fillStyle = 'rgba(8,20,28,0.42)'; ctx.fillRect(0, 0, W, H); }

export function drawCatchCard(ctx, game) {
  const c = game.card; const sp = c.fish.sp; scrim(ctx);
  const x = W / 2 - 300, y = 120, w = 600, h = 470; glass(ctx, x, y, w, h, 32, 0.95);
  const rar = RARITY[sp.rarity];
  text(ctx, c.isNew ? 'NEW SPECIES · ADDED TO JOURNAL' : c.isBest ? 'PERSONAL BEST' : 'LANDED', x + w / 2, y + 44, 12, 800, c.isNew ? '#2b7a66' : MUTED, 'center');
  title(ctx, sp.name, x + w / 2, y + 88, 38, INK, 'center');
  roundRect(ctx, x + w / 2 - 50, y + 102, 100, 24, 12); ctx.fillStyle = rar.ink; ctx.fill();
  text(ctx, rar.label.toUpperCase(), x + w / 2, y + 119, 11, 800, '#fff', 'center');
  // illustration plate
  const px = x + 40, py = y + 142, pw = w - 80, ph = 160;
  const g = ctx.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, '#d9e8ee'); g.addColorStop(1, '#b7cfd8');
  roundRect(ctx, px, py, pw, ph, 22); ctx.fillStyle = g; ctx.fill();
  const len = Math.min(pw * 0.78, c.fish.len * 3.2);
  drawFishShape(ctx, sp, len, px + pw / 2, py + ph / 2 + 4, 1, game.t * 2, {});
  const stats = [['Weight', c.fish.kg.toFixed(2) + ' kg'], ['Depth', c.rec.depth + ' m'], ['Landed', clock(c.rec.hour)], ['Harbour price', '$' + c.value]];
  stats.forEach(([k, v], i) => { const sx = x + 40 + i * 134; text(ctx, k.toUpperCase(), sx, y + 336, 10, 800, MUTED); text(ctx, v, sx, y + 362, 20, 700, i === 3 ? '#2b7a66' : INK); });
  text(ctx, '“' + sp.note + '”', x + w / 2, y + 400, 13, 500, MUTED, 'center');
  button(ctx, game, 'card-ok', 'Keep fishing  (Space)', x + w / 2 - 110, y + 418, 220, 38);
  text(ctx, 'Catch #' + game.dayLog.length + ' today  ·  day worth $' + dayWorth(game), x + w / 2, y + h + 26, 13, 700, '#ffffff', 'center');
}

export function drawJournal(ctx, game) {
  scrim(ctx); const x = 70, y = 96, w = W - 140, h = 560; glass(ctx, x, y, w, h, 32, 0.95);
  title(ctx, 'Angler’s Journal', x + 36, y + 52, 32);
  const found = SPECIES.filter((s) => game.journal[s.id]).length;
  text(ctx, found + ' of ' + SPECIES.length + ' species recorded  ·  Day ' + game.day, x + 36, y + 78, 13, 600, MUTED);
  button(ctx, game, 'close', 'Close  (J)', x + w - 150, y + 26, 120, 36);
  // Left: today's ledger
  const lx = x + 36, ly = y + 104, lw = 380;
  roundRect(ctx, lx, ly, lw, h - 136, 22); ctx.fillStyle = 'rgba(28,25,23,0.045)'; ctx.fill();
  text(ctx, "TODAY'S CATCH" + (game.dayLog.length > 9 ? '  ·  LATEST 9 OF ' + game.dayLog.length : ''), lx + 20, ly + 30, 11, 800, MUTED);
  const rows = game.dayLog.slice(-9);
  rows.forEach((r, i) => {
    const ry = ly + 58 + i * 34; const sp = SPECIES.find((s) => s.id === r.id);
    drawFishShape(ctx, sp, 26, lx + 34, ry - 4, 1, 0, {});
    text(ctx, r.name, lx + 58, ry, 14, 600); text(ctx, r.kg.toFixed(2) + ' kg · ' + clock(r.hour), lx + 210, ry, 12, 500, MUTED);
    text(ctx, '$' + r.value, lx + lw - 20, ry, 14, 700, INK, 'right');
  });
  if (!rows.length) text(ctx, 'Nothing landed yet today.', lx + 20, ly + 64, 13, 500, MUTED);
  ctx.fillStyle = 'rgba(28,25,23,0.12)'; ctx.fillRect(lx + 20, ly + h - 196, lw - 40, 1);
  text(ctx, 'The day was worth', lx + 20, ly + h - 166, 13, 600, MUTED);
  text(ctx, '$' + dayWorth(game), lx + lw - 20, ly + h - 162, 26, 800, '#2b7a66', 'right');
  // Right: bestiary grid
  const gx = lx + lw + 26, gy = ly, cols = 4, cw = (w - lw - 98) / cols, ch = 104;
  SPECIES.forEach((sp, i) => {
    const cx = gx + (i % cols) * cw, cy = gy + Math.floor(i / cols) * (ch + 10); const e = game.journal[sp.id];
    roundRect(ctx, cx, cy, cw - 10, ch, 18); ctx.fillStyle = e ? 'rgba(255,255,255,0.95)' : 'rgba(28,25,23,0.06)'; ctx.fill();
    if (e) { ctx.strokeStyle = 'rgba(28,25,23,0.08)'; ctx.stroke(); }
    drawFishShape(ctx, sp, Math.min(cw * 0.55, 70), cx + (cw - 10) / 2, cy + 36, 1, 0, { silhouette: !e, alpha: e ? 1 : 0.5 });
    text(ctx, e ? sp.name : '? ? ?', cx + 14, cy + 74, 13, 700, e ? INK : MUTED);
    text(ctx, e ? '×' + e.count + ' · best ' + e.best.toFixed(1) + ' kg' : RARITY[sp.rarity].label + ' · ' + sp.depth[0] + '–' + sp.depth[1] + ' m', cx + 14, cy + 92, 11, 600, e ? RARITY[sp.rarity].ink : MUTED);
  });
}

export function drawShop(ctx, game) {
  scrim(ctx); const x = 110, y = 100, w = W - 220, h = 540; glass(ctx, x, y, w, h, 32, 0.95);
  title(ctx, 'Harbour Tackle', x + 36, y + 52, 32);
  text(ctx, 'Purse $' + game.money + '  ·  today’s haul $' + dayWorth(game) + '  ·  keys 1–4 to buy', x + 36, y + 78, 13, 600, MUTED);
  button(ctx, game, 'close', 'Close  (T)', x + w - 150, y + 26, 120, 36);
  TRACKS.forEach((track, i) => {
    const tr = TACKLE[track]; const lvl = game.tackle[track]; const cur = tr.grades[lvl]; const nxt = nextGrade(game, track);
    const cy = y + 108 + i * 104; const cx = x + 36, cw = w - 72;
    roundRect(ctx, cx, cy, cw, 92, 22); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill(); ctx.strokeStyle = 'rgba(28,25,23,0.08)'; ctx.stroke();
    text(ctx, tr.key + '  ' + tr.label.toUpperCase(), cx + 24, cy + 30, 11, 800, MUTED);
    text(ctx, cur.name, cx + 24, cy + 58, 20, 700); text(ctx, tr.stat(cur) + ' · ' + cur.blurb, cx + 24, cy + 78, 12, 500, MUTED);
    for (let g = 0; g < 3; g++) { roundRect(ctx, cx + 330 + g * 30, cy + 40, 24, 10, 5); ctx.fillStyle = g <= lvl ? INK : 'rgba(28,25,23,0.14)'; ctx.fill(); }
    if (nxt) {
      text(ctx, 'NEXT', cx + 460, cy + 30, 11, 800, MUTED); text(ctx, nxt.name, cx + 460, cy + 56, 16, 700); text(ctx, tr.stat(nxt), cx + 460, cy + 76, 12, 600, '#2b7a66');
      button(ctx, game, 'buy-' + track, 'Buy  $' + nxt.price, cx + cw - 170, cy + 26, 146, 40, game.money >= nxt.price);
    } else text(ctx, 'Fully upgraded', cx + cw - 24, cy + 52, 14, 700, '#2b7a66', 'right');
  });
}

export function drawDayLedger(ctx, game) {
  scrim(ctx); const x = W / 2 - 330, y = 110, w = 660, h = 500; glass(ctx, x, y, w, h, 32, 0.95);
  title(ctx, 'Day ' + game.day + ' at the harbour', x + w / 2, y + 56, 32, INK, 'center');
  text(ctx, 'Weighed in at ' + clock(game.hour), x + w / 2, y + 82, 13, 600, MUTED, 'center');
  const bySp = {}; for (const r of game.dayLog) { const b = bySp[r.id] || (bySp[r.id] = { name: r.name, n: 0, kg: 0, v: 0 }); b.n++; b.kg += r.kg; b.v += r.value; }
  const rows = Object.values(bySp).sort((a, b) => b.v - a.v).slice(0, 7);
  rows.forEach((r, i) => { const ry = y + 128 + i * 34; text(ctx, r.name, x + 48, ry, 15, 600); text(ctx, '×' + r.n + '   ' + r.kg.toFixed(1) + ' kg', x + 330, ry, 13, 500, MUTED); text(ctx, '$' + r.v, x + w - 48, ry, 15, 700, INK, 'right'); });
  ctx.fillStyle = 'rgba(28,25,23,0.12)'; ctx.fillRect(x + 48, y + 380, w - 96, 1);
  text(ctx, game.dayLog.length + ' fish  ·  the day was worth', x + 48, y + 414, 15, 600, MUTED);
  text(ctx, '$' + dayWorth(game), x + w - 48, y + 418, 30, 800, '#2b7a66', 'right');
  button(ctx, game, 'sleep', game.hour >= 21 ? 'Sleep until dawn  (Enter)' : 'Back to the water  (L)', x + w / 2 - 130, y + 440, 260, 40);
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8,20,28,0.28)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 290, y = 150, w = 580, h = 360; glass(ctx, x, y, w, h, 34, 0.93);
  title(ctx, 'Fjordlight', x + w / 2, y + 92, 58, INK, 'center');
  text(ctx, 'A DAY ON THE LINE', x + w / 2, y + 124, 12, 800, MUTED, 'center');
  const lines = ['Aim into the deep with the mouse — hold and release to cast', 'Wait for the nibbles, then strike on the bite', 'Hold to reel, ease off before the line snaps, steer with A / D', 'Sell the catch, upgrade your tackle, fill the journal'];
  lines.forEach((l, i) => text(ctx, l, x + w / 2, y + 170 + i * 26, 14, 500, INK, 'center'));
  button(ctx, game, 'start', 'Cast off  (Space)', x + w / 2 - 110, y + 286, 220, 44);
}
