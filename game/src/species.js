// The fjord's twelve species: where they swim, what they weigh, what the harbour pays.
export const RARITY = {
  common:    { label: 'Common',    weight: 10,  ink: '#5d6b76' },
  uncommon:  { label: 'Uncommon',  weight: 4.5, ink: '#2b7a66' },
  rare:      { label: 'Rare',      weight: 1.5, ink: '#2c5c9e' },
  legendary: { label: 'Legendary', weight: 0.3, ink: '#9a6a1e' },
};

const s = (o) => o;
export const SPECIES = [
  s({ id: 'herring', name: 'Glass Herring', rarity: 'common', depth: [2, 14], kg: [0.1, 0.45], base: 3, perKg: 12, body: '#a9c1cf', back: '#5f7f93', belly: '#eef4f7', len: [24, 32], strength: 0.18, stamina: 0.45, school: true, note: 'Flickering shoals that ride just under the chop.' }),
  s({ id: 'char', name: 'Fjord Char', rarity: 'common', depth: [4, 22], kg: [0.5, 3.2], base: 8, perKg: 14, body: '#9aa88f', back: '#4e5e4c', belly: '#e9a07a', len: [34, 52], strength: 0.34, stamina: 0.6, hours: [5, 9, 17, 21], note: 'Bites best when the sun is low on the ridge.' }),
  s({ id: 'pollock', name: 'Copper Pollock', rarity: 'common', depth: [8, 30], kg: [0.8, 5], base: 9, perKg: 11, body: '#b07a4e', back: '#5c3d27', belly: '#dbe3e1', len: [40, 60], strength: 0.38, stamina: 0.7, school: true, note: 'Loose schools that sweep the mid-water.' }),
  s({ id: 'wrasse', name: 'Ember Wrasse', rarity: 'uncommon', depth: [3, 12], kg: [0.3, 1.4], base: 22, perKg: 30, body: '#d0603f', back: '#8c3524', belly: '#eaa07e', len: [26, 36], strength: 0.3, stamina: 0.55, weather: ['clear', 'breezy'], note: 'Shows its colours only in bright weather.' }),
  s({ id: 'cod', name: 'Slate Cod', rarity: 'uncommon', depth: [12, 38], kg: [1.2, 9], base: 14, perKg: 13, body: '#7d8b8f', back: '#414c51', belly: '#dfe3e2', len: [48, 72], strength: 0.48, stamina: 0.85, note: 'Heavy-headed and patient. Pulls straight down.' }),
  s({ id: 'eel', name: 'Ribbon Eel', rarity: 'uncommon', depth: [28, 56], kg: [1, 6], base: 26, perKg: 12, body: '#5a6d58', back: '#2d3a2e', belly: '#a9b79c', len: [70, 96], strength: 0.44, stamina: 1.1, eel: true, hours: [19, 24, 0, 6], note: 'Uncoils from the kelp floor after dusk.' }),
  s({ id: 'salmon', name: 'Mist Salmon', rarity: 'rare', depth: [5, 26], kg: [2.5, 11], base: 48, perKg: 16, body: '#c3ccd2', back: '#4b6a84', belly: '#edf3f5', len: [56, 80], strength: 0.62, stamina: 1, weather: ['fog', 'drizzle', 'overcast'], note: 'Runs hard and leaps. Arrives with the mist.' }),
  s({ id: 'trout', name: 'Moonscale Trout', rarity: 'rare', depth: [6, 24], kg: [1.5, 6], base: 60, perKg: 18, body: '#bcc7dd', back: '#56607f', belly: '#f4f1fb', len: [44, 62], strength: 0.5, stamina: 0.9, hours: [20, 24, 0, 6], note: 'Silver at night, near invisible by day.' }),
  s({ id: 'halibut', name: 'Lantern Halibut', rarity: 'rare', depth: [38, 60], kg: [5, 40], base: 70, perKg: 7, body: '#7f8874', back: '#3f4a3e', belly: '#d8e0db', len: [70, 110], strength: 0.7, stamina: 1.3, flat: true, note: 'A floor-hugger that glows faintly from its gill.' }),
  s({ id: 'ling', name: 'Old Gray Ling', rarity: 'legendary', depth: [46, 60], kg: [15, 55], base: 220, perKg: 9, body: '#6f7678', back: '#33393b', belly: '#c9cccb', len: [110, 140], strength: 0.9, stamina: 1.6, eel: true, note: 'Harbour talk says it has broken a hundred lines.' }),
  s({ id: 'skate', name: 'Tideglass Skate', rarity: 'legendary', depth: [30, 58], kg: [8, 30], base: 180, perKg: 10, body: '#7f98a3', back: '#3e5562', belly: '#e1eaee', len: [80, 104], strength: 0.8, stamina: 1.4, flat: true, weather: ['fog', 'drizzle'], note: 'Glides in only when the fog lies low.' }),
  s({ id: 'perch', name: 'Bracken Perch', rarity: 'common', depth: [2, 10], kg: [0.2, 1.1], base: 5, perKg: 12, body: '#9aa05a', back: '#4c5128', belly: '#dbe4cd', len: [24, 36], strength: 0.24, stamina: 0.5, school: true, note: 'Bold little striped perch of the shallows.' }),
];

export const speciesById = Object.fromEntries(SPECIES.map((sp) => [sp.id, sp]));

function inHours(ranges, hour) {
  for (let i = 0; i < ranges.length; i += 2) if (hour >= ranges[i] && hour < ranges[i + 1]) return true;
  return false;
}

/** How likely a species is to be about right now, by rarity, hour and weather. */
export function presenceWeight(sp, hour, weather) {
  let w = RARITY[sp.rarity].weight;
  if (sp.hours) w *= inHours(sp.hours, hour) ? 2.2 : 0.15;
  if (sp.weather) w *= sp.weather.includes(weather) ? 2.4 : 0.2;
  return w;
}

/** Harbour price of one fish. */
export function priceOf(sp, kg) {
  return Math.round(sp.base + sp.perKg * kg);
}

export function lengthFor(sp, kg) {
  const t = (kg - sp.kg[0]) / (sp.kg[1] - sp.kg[0]);
  return sp.len[0] + (sp.len[1] - sp.len[0]) * Math.max(0, Math.min(1, t));
}
