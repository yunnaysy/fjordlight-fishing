// The harbour tackle shop: four upgrade tracks of three grades each.
export const TACKLE = {
  rod: {
    label: 'Rod', key: '1',
    grades: [
      { name: 'Willow Rod', price: 0, cast: 520, blurb: 'Light and forgiving.' },
      { name: 'Ashwood Rod', price: 120, cast: 720, blurb: 'Reaches the middle channel.' },
      { name: 'Carbon Fjordline', price: 420, cast: 930, blurb: 'Casts to the far cliffs.' },
    ],
    stat: (g) => (g.cast / 10).toFixed(0) + ' m cast',
  },
  line: {
    label: 'Line', key: '2',
    grades: [
      { name: 'Hemp Line', price: 0, max: 7, blurb: 'Snaps on anything heavy.' },
      { name: 'Braided Line', price: 150, max: 18, blurb: 'Holds a running salmon.' },
      { name: 'Spectra Line', price: 480, max: 48, blurb: 'Rated for the Old Gray.' },
    ],
    stat: (g) => g.max + ' kg test',
  },
  reel: {
    label: 'Reel', key: '3',
    grades: [
      { name: 'Brass Reel', price: 0, speed: 70, blurb: 'Steady, slow retrieve.' },
      { name: 'Tidegear Reel', price: 140, speed: 104, blurb: 'Smooth drag, quick gears.' },
      { name: 'Northstar Reel', price: 400, speed: 150, blurb: 'Tournament retrieve.' },
    ],
    stat: (g) => g.speed + ' cm/s retrieve',
  },
  lure: {
    label: 'Lure', key: '4',
    grades: [
      { name: 'Silver Spoon', price: 0, depth: 20, pull: 1, blurb: 'Flashes in the shallows.' },
      { name: 'Weighted Jig', price: 110, depth: 38, pull: 1.25, blurb: 'Drops to the cod ledge.' },
      { name: 'Deepglow Lure', price: 360, depth: 60, pull: 1.6, blurb: 'Shines on the kelp floor.' },
    ],
    stat: (g) => g.depth + ' m depth',
  },
};

export const TRACKS = ['rod', 'line', 'reel', 'lure'];

export const gear = (game, track) => TACKLE[track].grades[game.tackle[track]];

export function nextGrade(game, track) {
  return TACKLE[track].grades[game.tackle[track] + 1] || null;
}

/** Buy the next grade on a track; returns a message for the shop toast. */
export function buyUpgrade(game, track) {
  const next = nextGrade(game, track);
  if (!next) return { ok: false, text: TACKLE[track].label + ' is fully upgraded' };
  if (game.money < next.price) return { ok: false, text: 'Need $' + (next.price - game.money) + ' more for ' + next.name };
  game.money -= next.price;
  game.tackle[track] += 1;
  return { ok: true, text: next.name + ' fitted' };
}
