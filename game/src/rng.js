// Seeded xorshift random source: every scene and screenshot replays the same way from its seed.
export function makeRng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.int = (a, b) => Math.floor(a + (b - a + 1) * next());
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  return next;
}

/** Weighted pick from [{ item, weight }]. */
export function weightedPick(rng, entries) {
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let roll = rng() * total;
  for (const e of entries) { roll -= e.weight; if (roll <= 0) return e.item; }
  return entries[entries.length - 1].item;
}

/** A pure 0..1 hash of one integer. Drawing code uses it so a frame never touches game.rng. */
export function hash01(n) {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Fractional part, kept positive for negative inputs. */
export const fract = (x) => x - Math.floor(x);

/** Smooth one-dimensional value noise, pure in x and seed. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash01(i + seed * 131);
  const b = hash01(i + 1 + seed * 131);
  return a + (b - a) * u;
}

/** Two octaves of noise1, still pure, for organic edges. */
export const fbm1 = (x, seed = 0) => noise1(x, seed) * 0.65 + noise1(x * 2.13 + 4.7, seed + 9) * 0.35;
