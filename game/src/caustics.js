// Procedural caustic light: an offscreen tile of thin interference ridges, tiled and drifted over the seabed.

const TILE = 256;
let tile = null;
let tileCtx = null;

function buildTile() {
  const c = document.createElement('canvas');
  c.width = TILE;
  c.height = TILE;
  const g = c.getContext('2d');
  const img = g.createImageData(TILE, TILE);
  const d = img.data;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const nx = (x / TILE) * Math.PI * 2;
      const ny = (y / TILE) * Math.PI * 2;
      const f =
        Math.sin(nx * 3.0 + Math.sin(ny * 2.0) * 2.1) +
        Math.sin(ny * 3.6 + Math.sin(nx * 1.7 + 1.3) * 2.3) +
        0.7 * Math.sin((nx + ny) * 2.2 + Math.sin(nx - ny) * 1.6);
      const ridge = Math.pow(Math.max(0, 1 - Math.abs(f) / 1.15), 7);
      const web = Math.pow(Math.max(0, Math.sin(nx * 5 + ny * 2) * 0.5 + 0.5), 3) * 0.35;
      const v = Math.min(1, ridge + web);
      const i = (y * TILE + x) * 4;
      d[i] = 186;
      d[i + 1] = 240;
      d[i + 2] = 236;
      d[i + 3] = Math.round(255 * v);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function ensureTile() {
  if (!tile) {
    tile = buildTile();
    tileCtx = tile.getContext('2d');
  }
}

/** Drifting caustic network over the floor. `clip` may trace a path to confine the light. */
export function drawCaustics(ctx, game, intensity = 0.55, region = { x: 0, y: 610, w: 1280, h: 110 }, clip = null) {
  ensureTile();
  const t = game.t;
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  if (clip) { clip(); ctx.clip(); }
  ctx.globalCompositeOperation = 'lighter';
  const layer = (scale, ox, oy, alpha) => {
    if (pattern.setTransform && typeof DOMMatrix !== 'undefined') {
      pattern.setTransform(new DOMMatrix([scale, 0, 0, scale, -ox, -oy]));
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pattern;
    ctx.fillRect(region.x, region.y, region.w, region.h);
  };
  layer(1.35, (t * 10) % TILE, (t * 6) % TILE, intensity * 0.72);
  layer(1.8, (t * 6.5) % TILE, (t * 3.8) % TILE, intensity * 0.34);
  ctx.restore();
}
