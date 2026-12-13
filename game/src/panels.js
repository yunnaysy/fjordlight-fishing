// Editorial overlays: the discovery card, the naturalist journal, the tackle showroom and the day ledger.
import { W, H } from './layout.js';
import {
  glassLight, glassDark, text, title, label, tracked, button, roundRect, bar,
  divider, pill, rarityEmblem, INK, SLATE, BRASS, WHITE, MUTED, HAIRLINE, rgba,
} from './ui-kit.js';
import { SPECIES, RARITY, priceOf } from './species.js';
import { TACKLE, TRACKS, nextGrade } from './tackle.js';
import { drawFishIllustration } from './fish-art.js';
import { drawTackle } from './tackle-art.js';
import { clock, dayWorth } from './hud.js';
import { hash01 } from './rng.js';

const RARITY_TONE = {
  common: '#8FA3AB',
  uncommon: '#5FA58F',
  rare: '#6FA0D8',
  legendary: '#C7A86A',
};
const RARITY_GLOW = { common: 0.10, uncommon: 0.17, rare: 0.30, legendary: 0.44 };

function scrim(ctx, strength = 0.58) {
  ctx.fillStyle = 'rgba(6,16,22,' + strength + ')';
  ctx.fillRect(0, 0, W, H);
  const vig = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.22, W / 2, H * 0.46, W * 0.72);
  vig.addColorStop(0, 'rgba(4,12,18,0)');
  vig.addColorStop(1, 'rgba(4,12,18,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function revealSplash(ctx, cx, cy, reveal, t) {
  if (reveal >= 1) return;
  const k = reveal;
  const a = 1 - k;
  ctx.save();
  ctx.strokeStyle = 'rgba(236,252,255,' + a * 0.8 + ')';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 34, 20 + k * 150, 5 + k * 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const ang = -Math.PI * (0.12 + (i / 16) * 0.76);
    const d = k * (40 + hash01(i * 7 + 2) * 90);
    const x = cx + Math.cos(ang) * d;
    const y = cy + 30 + Math.sin(ang) * d * 1.5 + k * k * 60;
    ctx.fillStyle = 'rgba(244,255,255,' + a * 0.75 + ')';
    ctx.beginPath();
    ctx.arc(x, y, 1 + (1 - k) * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlate(ctx, x, y, w, h, tone, glow, t) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#1B4654');
  g.addColorStop(0.55, '#12333F');
  g.addColorStop(1, '#0A222C');
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 15);
  ctx.clip();
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = 'rgba(160,214,220,' + (0.05 + i * 0.012) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const yy = y + 20 + i * (h / 6) + Math.sin(t * 0.6 + i) * 5;
    ctx.moveTo(x, yy);
    for (let sx = 0; sx <= w; sx += 32) ctx.lineTo(x + sx, yy + Math.sin(sx * 0.02 + t + i) * 4);
    ctx.stroke();
  }
  const halo = ctx.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, w * 0.46);
  halo.addColorStop(0, rgba(tone, glow));
  halo.addColorStop(0.55, rgba(tone, glow * 0.36));
  halo.addColorStop(1, rgba(tone, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawSparkles(ctx, x, y, w, h, color, t, count) {
  for (let i = 0; i < count; i++) {
    const px = x + hash01(i * 11 + 3) * w;
    const py = y + hash01(i * 17 + 7) * h;
    const tw = 0.35 + 0.65 * Math.sin(t * (1.2 + hash01(i) * 2.2) + i * 1.7);
    const r = 0.8 + hash01(i * 19 + 5) * 1.8;
    ctx.fillStyle = rgba(color, 0.18 + tw * 0.55);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawCatchCard(ctx, game) {
  const c = game.card;
  if (!c) return;
  const sp = c.fish.sp;
  const rar = RARITY[sp.rarity];
  const tone = RARITY_TONE[sp.rarity] || BRASS;
  const age = c.age === undefined ? 1 : c.age;
  const reveal = Math.max(0, Math.min(1, age / 0.55));
  scrim(ctx, 0.66);

  const w = 640, h = 548;
  const x = W / 2 - w / 2, y = 86;
  glassLight(ctx, x, y, w, h, 26, 0.97);

  const isNew = c.isNew;
  const kicker = isNew ? 'NEW SPECIES · ADDED TO THE JOURNAL' : c.isBest ? 'PERSONAL BEST' : 'LANDED';
  label(ctx, kicker, x + w / 2, y + 38, 10, isNew ? '#3F7D6E' : BRASS, 'center');
  title(ctx, sp.name, x + w / 2, y + 82, 38, INK, 'center');
  rarityEmblem(ctx, x + w / 2 - 52, y + 100, 6, tone, true);
  label(ctx, rar.label, x + w / 2 - 38, y + 104, 9.5, tone === '#C7A86A' ? '#8A6C3C' : MUTED);

  const px = x + 44, py = y + 124, pw = w - 88, ph = 190;
  drawPlate(ctx, px, py, pw, ph, tone, RARITY_GLOW[sp.rarity] || 0.14, game.t);
  if (sp.rarity === 'rare' || sp.rarity === 'legendary') drawSparkles(ctx, px, py, pw, ph, tone, game.t, sp.rarity === 'legendary' ? 26 : 16);

  const len = Math.min(pw * 0.72, c.fish.len * 2.7);
  if (reveal > 0) {
    ctx.save();
    ctx.globalAlpha = reveal;
    drawFishIllustration(ctx, sp, {
      x: px + pw / 2, y: py + ph / 2 + 4, len, heading: 1,
      phase: game.t * 1.3 + 1.2, detail: true,
    });
    ctx.restore();
  }
  revealSplash(ctx, px + pw / 2, py + ph / 2, reveal, game.t);

  const stats = [
    ['WEIGHT', c.fish.kg.toFixed(2) + ' kg', INK],
    ['DEPTH', c.rec.depth + ' m', INK],
    ['LANDED', clock(c.rec.hour), INK],
    ['HARBOUR VALUE', '$' + c.value, '#8A6C3C'],
  ];
  const sw = (w - 88) / 4;
  stats.forEach(([k, v, col], i) => {
    const sx = x + 44 + i * sw;
    if (i > 0) {
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(sx - 14, y + 336, 1, 38);
    }
    label(ctx, k, sx, y + 340, 8.5, MUTED);
    text(ctx, v, sx, y + 366, 20, 700, col);
  });

  text(ctx, '“' + sp.note + '”', x + w / 2, y + 402, 12.5, 400, MUTED, 'center');
  button(ctx, game, 'card-ok', 'Keep fishing  (Space)', x + w / 2 - 112, y + 422, 224, 44, true, 'brass');
  const record = 'Catch #' + game.dayLog.length + ' today  ·  day worth $' + dayWorth(game);
  label(ctx, record, x + w / 2, y + 500, 9, MUTED, 'center');
}

export function drawJournal(ctx, game) {
  scrim(ctx, 0.50);
  const x = 52, y = 74, w = W - 104, h = 592;
  glassLight(ctx, x, y, w, h, 26, 0.97);
  title(ctx, 'Angler’s Journal', x + 36, y + 52, 32, INK);
  const found = SPECIES.filter((s) => game.journal[s.id]).length;
  label(ctx, found + ' OF ' + SPECIES.length + ' SPECIES RECORDED  ·  DAY ' + game.day, x + 36, y + 76, 9, MUTED);
  button(ctx, game, 'close', 'Close  (J)', x + w - 260, y + 24, 122, 44);

  const mw = 330, mx = x + 36, my = y + 88;
  bar(ctx, mx, my, mw, 6, found / SPECIES.length, BRASS, 'rgba(16,47,59,0.10)');
  ctx.fillStyle = HAIRLINE;
  ctx.fillRect(mx, my + 12, mw, 1);

  const lx = x + 32, ly = y + 116, lw = 360, lh = 436;
  roundRect(ctx, lx, ly, lw, lh, 16);
  ctx.fillStyle = 'rgba(16,47,59,0.045)';
  ctx.fill();
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1;
  ctx.stroke();
  label(ctx, "TODAY'S CATCH" + (game.dayLog.length > 8 ? '  ·  LATEST 8 OF ' + game.dayLog.length : ''), lx + 18, ly + 28, 9, MUTED);
  divider(ctx, lx + 18, ly + 38, lw - 36);

  const rows = game.dayLog.slice(-8);
  rows.forEach((r, i) => {
    const ry = ly + 58 + i * 36;
    const sp = SPECIES.find((s) => s.id === r.id);
    if (sp) drawFishIllustration(ctx, sp, { x: lx + 30, y: ry - 4, len: 28, heading: 1, phase: 0, detail: false });
    text(ctx, r.name, lx + 54, ry, 13, 600, INK);
    label(ctx, r.kg.toFixed(2) + ' KG · ' + clock(r.hour), lx + 210, ry, 8, MUTED);
    text(ctx, '$' + r.value, lx + lw - 18, ry, 13, 700, INK, 'right');
    if (i < rows.length - 1) divider(ctx, lx + 18, ry + 12, lw - 36);
  });
  if (!rows.length) text(ctx, 'Nothing landed yet today.', lx + 18, ly + 64, 12, 500, MUTED);

  divider(ctx, lx + 18, ly + lh - 76, lw - 36);
  label(ctx, 'THE DAY WAS WORTH', lx + 18, ly + lh - 48, 9, MUTED);
  text(ctx, '$' + dayWorth(game), lx + lw - 18, ly + lh - 40, 26, 700, '#8A6C3C', 'right');

  const gx = x + 418, gy = y + 116, gw = w - 450;
  const cols = 4, gap = 10;
  const cw = (gw - gap * (cols - 1)) / cols;
  const ch = (h - 140 - gap * 2) / 3;
  SPECIES.forEach((sp, i) => {
    const cx = gx + (i % cols) * (cw + gap);
    const cy = gy + Math.floor(i / cols) * (ch + gap);
    const entry = game.journal[sp.id];
    const tone = RARITY_TONE[sp.rarity] || BRASS;
    roundRect(ctx, cx, cy, cw, ch, 13);
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.96)' : 'rgba(16,47,59,0.055)';
    ctx.fill();
    ctx.strokeStyle = entry ? HAIRLINE : 'rgba(16,47,59,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    rarityEmblem(ctx, cx + cw - 14, cy + 14, 4.4, entry ? tone : 'rgba(16,47,59,0.25)', entry);
    const ilen = Math.min(cw * 0.60, sp.flat ? 82 : 68);
    drawFishIllustration(ctx, sp, {
      x: cx + cw / 2, y: cy + ch * 0.42, len: ilen, heading: 1, phase: 0,
      silhouette: !entry, alpha: entry ? 1 : 0.72, haze: entry ? 0 : 0.4, detail: false,
    });
    text(ctx, entry ? sp.name : '? ? ?', cx + 11, cy + ch - 30, 12, 700, entry ? INK : 'rgba(16,47,59,0.55)');
    if (entry) {
      label(ctx, '×' + entry.count + '  ·  BEST ' + entry.best.toFixed(1) + ' KG', cx + 11, cy + ch - 13, 7.6, tone === '#C7A86A' ? '#8A6C3C' : MUTED);
    } else {
      label(ctx, RARITY[sp.rarity].label + '  ·  ' + sp.depth[0] + '–' + sp.depth[1] + ' M', cx + 11, cy + ch - 13, 7.4, 'rgba(16,47,59,0.44)');
    }
  });
}

function statValue(track, grade) {
  const g = TACKLE[track].grades[grade];
  if (track === 'rod') return g.cast;
  if (track === 'line') return g.max;
  if (track === 'reel') return g.speed;
  return g.depth;
}
function statMax(track) {
  const g = TACKLE[track].grades[TACKLE[track].grades.length - 1];
  return statValue(track, TACKLE[track].grades.length - 1);
}

export function drawShop(ctx, game) {
  scrim(ctx, 0.50);
  const x = 64, y = 74, w = W - 128, h = 592;
  glassLight(ctx, x, y, w, h, 26, 0.97);
  title(ctx, 'Harbour Tackle', x + 36, y + 52, 32, INK);
  label(ctx, 'PURSE $' + game.money + '  ·  TODAY’S HAUL $' + dayWorth(game) + '  ·  KEYS 1–4 TO BUY', x + 36, y + 76, 9, MUTED);
  button(ctx, game, 'close', 'Close  (T)', x + w - 260, y + 24, 122, 44);

  TRACKS.forEach((track, i) => {
    const tr = TACKLE[track];
    const lvl = game.tackle[track];
    const cur = tr.grades[lvl];
    const nxt = nextGrade(game, track);
    const cy = y + 104 + i * 112;
    const cx = x + 32, cw = w - 64;
    roundRect(ctx, cx, cy, cw, 102, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fill();
    ctx.strokeStyle = HAIRLINE;
    ctx.lineWidth = 1;
    ctx.stroke();

    roundRect(ctx, cx + 12, cy + 12, 100, 78, 10);
    ctx.fillStyle = 'rgba(16,47,59,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.stroke();
    drawTackle(ctx, track, lvl, cx + 62, cy + 51, 0.72);

    label(ctx, tr.key + '  ·  ' + tr.label, cx + 128, cy + 23, 9, MUTED);
    text(ctx, cur.name, cx + 128, cy + 47, 18, 700, INK);
    pill(ctx, cx + 128, cy + 55, 74, 17, SLATE);
    label(ctx, 'EQUIPPED', cx + 165, cy + 66, 7, WHITE, 'center');
    label(ctx, tr.stat(cur) + '  ·  ' + cur.blurb, cx + 212, cy + 66, 8, MUTED);

    const bx = cx + 470, by = cy + 22;
    label(ctx, 'STAT COMPARISON', bx, by, 8, MUTED);
    const maxV = statMax(track);
    const curV = statValue(track, lvl);
    const nextV = nxt ? statValue(track, lvl + 1) : curV;
    bar(ctx, bx, by + 13, 188, 7, curV / maxV, BRASS, 'rgba(16,47,59,0.10)');
    label(ctx, 'NOW', bx, by + 34, 6.8, MUTED);
    text(ctx, String(curV), bx + 228, by + 34, 9, 700, INK, 'right');
    if (nxt) {
      bar(ctx, bx, by + 40, 188, 7, nextV / maxV, 'rgba(16,47,59,0.24)', 'rgba(16,47,59,0.07)');
      bar(ctx, bx, by + 40, 188, 7, curV / maxV, 'rgba(16,47,59,0.34)', 'rgba(16,47,59,0)');
      label(ctx, 'NEXT', bx, by + 61, 6.8, MUTED);
      text(ctx, String(nextV), bx + 228, by + 61, 9, 700, '#3F7D6E', 'right');
    } else {
      label(ctx, 'TOP GRADE', bx, by + 52, 6.8, '#8A6C3C');
    }

    const nx = cx + 744;
    label(ctx, 'NEXT UPGRADE', nx, cy + 23, 8, MUTED);
    if (nxt) {
      text(ctx, nxt.name, nx, cy + 45, 15, 700, INK);
      label(ctx, tr.stat(nxt), nx, cy + 63, 8, '#3F7D6E');
      button(ctx, game, 'buy-' + track, 'Buy  $' + nxt.price, cx + cw - 176, cy + 24, 148, 44, game.money >= nxt.price, 'brass');
    } else {
      text(ctx, 'Fully upgraded', nx, cy + 48, 15, 700, '#3F7D6E');
      label(ctx, 'ALL THREE GRADES FITTED', nx, cy + 64, 8, MUTED);
      pill(ctx, cx + cw - 168, cy + 32, 140, 30, 'rgba(16,47,59,0.10)');
      label(ctx, 'COMPLETE', cx + cw - 98, cy + 50, 8, MUTED, 'center');
    }
  });
}

export function drawDayLedger(ctx, game) {
  scrim(ctx, 0.52);
  const x = W / 2 - 330, y = 94, w = 660, h = 536;
  glassLight(ctx, x, y, w, h, 26, 0.97);
  title(ctx, 'Day ' + game.day + ' at the harbour', x + w / 2, y + 56, 30, INK, 'center');
  label(ctx, 'WEIGHED IN AT ' + clock(game.hour), x + w / 2, y + 80, 9, MUTED, 'center');

  const bySp = {};
  for (const r of game.dayLog) {
    const b = bySp[r.id] || (bySp[r.id] = { name: r.name, n: 0, kg: 0, v: 0 });
    b.n++; b.kg += r.kg; b.v += r.value;
  }
  const rows = Object.values(bySp).sort((a, b) => b.v - a.v).slice(0, 7);
  rows.forEach((r, i) => {
    const ry = y + 128 + i * 36;
    text(ctx, r.name, x + 48, ry, 14, 600, INK);
    label(ctx, '×' + r.n + '   ' + r.kg.toFixed(1) + ' KG', x + 330, ry, 8.5, MUTED);
    text(ctx, '$' + r.v, x + w - 48, ry, 14, 700, INK, 'right');
    if (i < rows.length - 1) divider(ctx, x + 48, ry + 12, w - 96);
  });
  if (!rows.length) text(ctx, 'No fish weighed in today.', x + 48, y + 136, 13, 500, MUTED);

  divider(ctx, x + 48, y + 384, w - 96);
  label(ctx, game.dayLog.length + ' FISH  ·  THE DAY WAS WORTH', x + 48, y + 416, 9, MUTED);
  text(ctx, '$' + dayWorth(game), x + w - 48, y + 424, 32, 700, '#8A6C3C', 'right');
  button(ctx, game, 'sleep', game.hour >= 21 ? 'Sleep until dawn  (Enter)' : 'Back to the water  (L)', x + w / 2 - 132, y + 442, 264, 44, true, 'brass');
}

export function drawTitle(ctx, game) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(8,20,27,0.58)');
  g.addColorStop(1, 'rgba(4,12,18,0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 300, y = 132, w = 600, h = 420;
  glassLight(ctx, x, y, w, h, 30, 0.97);

  ctx.save();
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 29);
  ctx.clip();
  const ghost = SPECIES.find((s) => s.id === 'salmon');
  drawFishIllustration(ctx, ghost, { x: x + w * 0.72, y: y + h * 0.52, len: 460, heading: 1, phase: 1.4, alpha: 0.045, haze: 0.2, detail: false });
  ctx.restore();

  title(ctx, 'Fjordlight', x + w / 2, y + 88, 58, INK, 'center');
  tracked(ctx, 'A DAY ON THE LINE', x + w / 2, y + 118, 10, MUTED, 3.4, 'center');
  divider(ctx, x + 140, y + 136, w - 280);

  const lines = [
    'Aim into the deep with the mouse — hold and release to cast.',
    'Wait through the nibbles, then strike as the bite lands.',
    'Hold to reel, ease off in the red, and steer against a run.',
    'Sell the catch, upgrade the tackle, fill the field journal.',
  ];
  lines.forEach((l, i) => text(ctx, l, x + w / 2, y + 178 + i * 27, 13, 500, INK, 'center'));

  button(ctx, game, 'start', 'Cast off  (Space)', x + w / 2 - 112, y + 320, 224, 44, true, 'brass');
  label(ctx, 'J  JOURNAL     T  TACKLE     L  LEDGER     M  SOUND', x + w / 2, y + 390, 8, MUTED, 'center');
}

/** The ? overlay: every keyboard key and every on-screen control, in one place. */
export function drawHelp(ctx, game) {
  scrim(ctx, 0.55);
  const x = W / 2 - 430, y = 76, w = 860, h = 568;
  glassLight(ctx, x, y, w, h, 26, 0.97);
  title(ctx, 'How to fish', x + 36, y + 54, 30, INK);
  label(ctx, 'KEYBOARD  ·  MOUSE  ·  TOUCH', x + 36, y + 78, 9, MUTED);
  button(ctx, game, 'close', 'Close  (Esc)', x + w - 168, y + 24, 132, 44);

  const cols = [
    {
      head: 'KEYS',
      rows: [
        ['Mouse / touch', 'Aim in the water'],
        ['Hold Space / CAST', 'Charge, release to cast'],
        ['Click / STRIKE', 'Strike when the bite lands'],
        ['Hold Space / REEL', 'Reel during the fight'],
        ['A / D, ← / →', 'Steer against a run'],
        ['W / S, ↑ / ↓', 'Change lure depth'],
        ['R', 'Reel the lure back in'],
      ],
    },
    {
      head: 'ON SCREEN',
      rows: [
        ['Bottom dock', 'Journal · Tackle · Ledger · Sound'],
        ['Big brass button', 'CAST · STRIKE · HOLD REEL · REEL IN'],
        ['← Steer / Steer →', 'Hold to steer while fighting'],
        ['End Day', 'After 18:00, between casts'],
        ['? (top right)', 'This controls list'],
        ['Esc (top right)', 'Pause / resume · close panels'],
        ['J / T / L / M', 'Open the matching panel'],
      ],
    },
  ];
  cols.forEach((col, ci) => {
    const cx = x + 36 + ci * 400;
    label(ctx, col.head, cx, y + 116, 10, '#3F7D6E');
    divider(ctx, cx, y + 126, 350);
    col.rows.forEach(([k, v], i) => {
      const ry = y + 158 + i * 52;
      text(ctx, k, cx, ry, 13, 700, INK);
      text(ctx, v, cx, ry + 19, 11, 500, MUTED);
    });
  });
  divider(ctx, x + 36, y + 512, w - 72);
  label(ctx, 'Tip: watch the brass band when casting, and ease off when the tension bar burns red.', x + 36, y + 540, 10, MUTED);
}

/** The pause panel: the clock, fish and fight are frozen while it is open. */
export function drawPause(ctx, game) {
  scrim(ctx, 0.56);
  const x = W / 2 - 250, y = H / 2 - 170, w = 500, h = 340;
  glassLight(ctx, x, y, w, h, 26, 0.97);
  title(ctx, 'Paused', x + w / 2, y + 92, 40, INK, 'center');
  label(ctx, 'THE FJORD WILL WAIT', x + w / 2, y + 120, 10, MUTED, 'center');
  divider(ctx, x + 60, y + 142, w - 120);
  text(ctx, 'Day ' + game.day + '  ·  ' + clock(game.hour) + '  ·  ' + game.weather.toUpperCase(), x + w / 2, y + 178, 14, 600, INK, 'center');
  text(ctx, game.dayLog.length + ' fish in the creel  ·  $' + dayWorth(game) + ' today', x + w / 2, y + 204, 12, 500, MUTED, 'center');
  button(ctx, game, 'resume', 'Resume  (Esc)', x + w / 2 - 120, y + 236, 240, 46, true, 'brass');
  label(ctx, 'Press Esc or tap the pause button to return', x + w / 2, y + 310, 9, MUTED, 'center');
}
