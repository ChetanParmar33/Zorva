// What the store sells and how it is measured. Used by both the server and the client.

// The brand: change it here and the whole site follows.
export const BRAND = {
  name: 'Zorva',
  email: 'hello@zorva.example',
  phone: '+91 90000 00000',
  hours: 'Mon to Sat, 10 am to 6 pm',
  orderPrefix: 'ZV',
};

export const THEMES = {
  motivation: { name: 'Motivation', blurb: 'Words to wake up to' },
  cricket: { name: 'Cricket', blurb: 'Red balls, stumps and the last over' },
  football: { name: 'Football', blurb: 'Formations, floodlights and full time' },
  racing: { name: 'Racing', blurb: 'Circuits, start lights and the final lap' },
  cars: { name: 'Cars', blurb: 'Coupes, classics and four-by-fours' },
  bikes: { name: 'Bikes', blurb: 'Cafe racers, cruisers and mountain passes' },
  gym: { name: 'Gym', blurb: 'Iron, plates and one more rep' },
  gaming: { name: 'Gaming', blurb: 'Controllers, pixels and press start' },
  anime: { name: 'Anime', blurb: 'Summer skies, gates and late-night ramen' },
  cinema: { name: 'Movies & series', blurb: 'Tickets, popcorn and one more episode' },
  drive: { name: 'Drive', blurb: 'Roads, speed and race numbers' },
  space: { name: 'Space', blurb: 'Planets, moons and orbits' },
  divine: { name: 'Divine', blurb: 'Mandalas and Om for the pooja corner' },
  retro: { name: 'Retro', blurb: 'Sunsets and rainbows from the 80s' },
  calm: { name: 'Calm', blurb: 'Waves and hills for the bedroom' },
  minimal: { name: 'Minimal', blurb: 'Shapes and arches for the desk' },
};

export const TYPES = {
  poster: 'Posters',
  split: 'Split posters',
  pack: 'Wall packs',
  framed: 'Framed posters',
};

// physical sizes in cm
export const SIZES = {
  A6: { w: 10.5, h: 14.8, label: 'A6' },
  A5: { w: 14.8, h: 21, label: 'A5' },
  A4: { w: 21, h: 29.7, label: 'A4' },
  A3: { w: 29.7, h: 42, label: 'A3' },
  '13x19': { w: 33, h: 48.3, label: '13 × 19 in' },
  '5x7': { w: 12.7, h: 17.8, label: '5 × 7 in' },
  '8x10': { w: 20.3, h: 25.4, label: '8 × 10 in' },
  '12x18': { w: 30.5, h: 45.7, label: '12 × 18 in' },
  mini: { w: 8.9, h: 10.7, label: '3.5 × 4.2 in' },
};
export const POSTER_SIZES = ['A5', 'A4', 'A3', '13x19'];
export const SPLIT_SIZES = ['A4', 'A3', '13x19'];
export const PHOTO_FRAME_SIZES = ['5x7', '8x10', 'A4', 'A3', '12x18'];
export const RETRO_SIZES = ['mini', 'A6'];
export const RETRO_PACKS = [10, 20, 50];

export const FRAMES = [
  { id: 'black', name: 'Matte black' },
  { id: 'white', name: 'Gallery white' },
  { id: 'oak', name: 'Natural oak' },
  { id: 'walnut', name: 'Walnut' },
  { id: 'violet', name: 'Deep violet' },
];

// Wall layouts: columns of stacked sizes. Geometry is worked out by layoutGeom().
export const LAYOUTS = {
  starter: { name: 'Starter wall', note: 'A3 in the middle, four A5 around it', cols: [['A5', 'A5'], ['A3'], ['A5', 'A5']] },
  feature: { name: 'Feature wall', note: 'A diamond of A3, A4 and A5', cols: [['A5', 'A5'], ['A4', 'A5'], ['A3', 'A5'], ['A4', 'A5'], ['A5', 'A5']] },
  studio: { name: 'Studio grid', note: 'Two clean rows of A4', cols: [['A4', 'A4'], ['A4', 'A4'], ['A4', 'A4'], ['A4', 'A4'], ['A4', 'A4']] },
  gallery: { name: 'Gallery wall', note: 'Mixed sizes, balanced on both sides', cols: [['A5', 'A5', 'A5'], ['A4', 'A4'], ['A3', 'A5'], ['A4', 'A4'], ['A5', 'A5', 'A5']] },
  statement: { name: 'Statement wall', note: 'Wide, for the wall behind the bed', cols: [['A5', 'A5', 'A5'], ['A4', 'A4'], ['A4', 'A4'], ['A3', 'A4'], ['A4', 'A4'], ['A4', 'A4'], ['A5', 'A5', 'A5']] },
  grand: { name: 'Grand wall', note: '22 pieces, floor to ceiling', cols: [['A5', 'A5', 'A5', 'A5'], ['A4', 'A4', 'A4'], ['A4', 'A4', 'A4'], ['A3', 'A3'], ['A4', 'A4', 'A4'], ['A4', 'A4', 'A4'], ['A5', 'A5', 'A5', 'A5']] },
};

const GAP_CM = 3;
export function layoutGeom(key) {
  const cols = LAYOUTS[key].cols;
  const colW = cols.map((c) => Math.max(...c.map((s) => SIZES[s].w)));
  const colH = cols.map((c) => c.reduce((t, s) => t + SIZES[s].h, 0) + GAP_CM * (c.length - 1));
  const H = Math.max(...colH);
  const W = colW.reduce((a, b) => a + b, 0) + GAP_CM * (cols.length - 1);
  const slots = [];
  let x = 0;
  cols.forEach((c, i) => {
    let y = (H - colH[i]) / 2;
    c.forEach((s) => {
      const z = SIZES[s];
      slots.push({ size: s, x: x + (colW[i] - z.w) / 2, y, w: z.w, h: z.h });
      y += z.h + GAP_CM;
    });
    x += colW[i] + GAP_CM;
  });
  return { W, H, slots };
}
export const cmToFt = (cm) => (cm / 30.48).toFixed(1);
export function sizeCount(key) {
  const out = {};
  for (const s of layoutGeom(key).slots) out[s.size] = (out[s.size] || 0) + 1;
  return out;
}

export const ADDONS = {
  'glue-100': { name: 'Glue dots, 100', desc: 'Clear, double sided' },
  'glue-500': { name: 'Glue dots, 500', desc: 'Clear, double sided' },
};

// Prices in rupees. These are the defaults; the admin can change them (stored in the settings table).
export const DEFAULT_PRICES = {
  poster: { A5: [79, 149], A4: [119, 199], A3: [149, 249], '13x19': [179, 299] }, // [price, listed price]
  frameAdd: { A5: 170, A4: 280, A3: 400, '13x19': 470 },
  matAdd: 50,
  split: { 3: { A4: 349, A3: 449, '13x19': 549 }, 4: { A4: 449, A3: 579, '13x19': 699 }, 5: { A4: 549, A3: 699, '13x19': 849 } },
  layouts: { starter: [399, 625], feature: [549, 999], studio: [599, 1190], gallery: [699, 1299], statement: [899, 1699], grand: [1199, 2299] },
  photoPerSpot: 20, // each customer photo inside a wall
  photoFrame: { '5x7': [249, 399], '8x10': [349, 549], A4: [399, 649], A3: [549, 899], '12x18': [599, 999] },
  photoPosterAdd: 20, // a photo poster costs the poster price plus this
  retro: { 10: 179, 20: 319, 50: 629 },
  retroA6Add: { 10: 20, 20: 40, 50: 100 },
  addons: { 'glue-100': [39, 99], 'glue-500': [99, 199] },
  shipping: { freeAbove: 499, fee: 49, codFee: 49, prepaidOff: 5 }, // prepaidOff in percent
};

export const ORDER_STATUSES = ['pending_payment', 'placed', 'printing', 'shipped', 'delivered', 'cancelled'];
export const STATUS_LABEL = {
  pending_payment: 'Waiting for payment',
  placed: 'Order placed',
  printing: 'Printing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

// the sample photos that ship with the store, for people who want to try the tools
export const SAMPLE_PHOTOS = ['p64', 'p65', 'p91', 'p103', 'p49', 'p110', 'p76', 'p82', 'p29', 'p58', 'p111', 'p42'].map((n) => `/samples/${n}.jpg`);

// one poster of every subject before any repeats (in "SUBJECT | SERIES #NN | ..." the subject comes first)
export function spread(posters) {
  const seen = new Map();
  return posters
    .map((p) => { const k = p.name.split(' | ')[0]; seen.set(k, (seen.get(k) || 0) + 1); return [seen.get(k), p]; })
    .sort((a, b) => a[0] - b[0])
    .map(([, p]) => p);
}

// posters for a theme, topped up from the minimal ones and then the rest, so any layout can be filled
export function themeFill(posters, theme, n, offset = 0) {
  const own = spread(posters.filter((p) => p.theme === theme));
  const minimal = posters.filter((p) => p.theme !== theme && p.theme === 'minimal');
  const rest = posters.filter((p) => p.theme !== theme && p.theme !== 'minimal');
  const pool = own.concat(minimal, rest);
  return pool.length ? Array.from({ length: n }, (_, i) => pool[(i + offset) % pool.length].id) : [];
}

// a date some working days ahead (Sundays off), for "arrives by"
export function addWorkingDays(from, days) {
  const d = new Date(from);
  for (let n = 0; n < days; ) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) n++;
  }
  return d;
}
export const DELIVERY_DAYS = { online: 6, cod: 10 };
