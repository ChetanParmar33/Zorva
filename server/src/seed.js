// Fills an empty shop: the starting designs, wall packs and framed posters, and the first admin account.
// Safe to run again: existing products and accounts are left as they are.
import { pool, q } from './db.js';
import { layoutGeom, themeFill, FRAMES } from '../../shared/catalog.js';
import { hashPassword } from './auth.js';

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// name, theme, style, palette, words
const POSTER_SPECS = [
  ['Stay Hungry', 'motivation', 'quote', 'night', 'STAY HUNGRY STAY FOCUSED'],
  ['Do It Now', 'motivation', 'outline', 'ember', 'DO IT NOW'],
  ['Discipline', 'motivation', 'quote', 'mono', 'DISCIPLINE OVER MOOD'],
  ['Work in Silence', 'motivation', 'outline', 'lilac', 'WORK IN SILENCE'],
  ['One More Rep', 'motivation', 'quote', 'rose', 'ONE MORE REP'],
  ['Build Different', 'motivation', 'quote', 'saffron', 'BUILD DIFFERENT'],
  ['No Days Off', 'motivation', 'outline', 'mono', 'NO DAYS OFF'],
  ['Progress', 'motivation', 'quote', 'paper', 'PROGRESS NOT PERFECTION'],
  ['Dream Big', 'motivation', 'outline', 'dusk', 'DREAM BIG WORK HARD'],
  ['Night Drive', 'drive', 'road', 'night', 'NIGHT DRIVE'],
  ['Coastal Run', 'drive', 'road', 'sea', 'COASTAL RUN'],
  ['Desert Highway', 'drive', 'road', 'ember', 'DESERT HWY'],
  ['Number Seven', 'drive', 'racing', 'paper', 'RACE DAY', '07'],
  ['Pole Position', 'drive', 'racing', 'night', 'POLE POSITION', '01'],
  ['Redline', 'drive', 'gauge', 'mono', 'REDLINE'],
  ['Full Throttle', 'drive', 'gauge', 'ember', 'FULL THROTTLE'],
  ['Midnight Lap', 'drive', 'racing', 'dusk', 'MIDNIGHT LAP', '24'],
  ['Saturn Days', 'space', 'planet', 'night'],
  ['Red Planet', 'space', 'planet', 'ember'],
  ['Moon Phases', 'space', 'moons', 'mono'],
  ['Lunar Diary', 'space', 'moons', 'dusk'],
  ['Solar System', 'space', 'orbit', 'night'],
  ['Orbit Study', 'space', 'orbit', 'paper'],
  ['Blue Giant', 'space', 'planet', 'sea'],
  ['Mandala Calm', 'divine', 'mandala', 'saffron'],
  ['Lotus Mandala', 'divine', 'mandala', 'rose'],
  ['Om Shanti', 'divine', 'om', 'saffron', 'SHANTI'],
  ['Om Night', 'divine', 'om', 'night', 'OM NAMAH'],
  ['Midnight Mandala', 'divine', 'mandala', 'night'],
  ['Sacred Dawn', 'divine', 'om', 'ember', 'SUPRABHAT'],
  ['Sunset 1984', 'retro', 'sun', 'dusk', 'SUNSET 1984'],
  ['Miami Nights', 'retro', 'sun', 'rose', 'MIAMI NIGHTS'],
  ['Rainbow Room', 'retro', 'rainbow', 'paper', 'GOOD DAYS'],
  ['Soft Rainbow', 'retro', 'rainbow', 'sand', 'SLOW DOWN'],
  ['Golden Hour', 'retro', 'sun', 'ember', 'GOLDEN HOUR'],
  ['Tide', 'calm', 'waves', 'sea'],
  ['Morning Ridge', 'calm', 'mountains', 'mint'],
  ['Blue Hour', 'calm', 'mountains', 'dusk'],
  ['Forest Ridge', 'calm', 'mountains', 'forest'],
  ['Lilac Waves', 'calm', 'waves', 'lilac'],
  ['Shapes No. 1', 'minimal', 'bauhaus', 'paper'],
  ['Shapes No. 2', 'minimal', 'bauhaus', 'mint'],
  ['Arches', 'minimal', 'arches', 'sand'],
  ['Desert Arches', 'minimal', 'arches', 'paper'],
  ['Shapes No. 3', 'minimal', 'bauhaus', 'lilac'],
];

// name, theme, style, palette, pieces, words
const SPLIT_SPECS = [
  ['Night Drive Triptych', 'drive', 'road', 'night', 3, 'NIGHT DRIVE'],
  ['Saturn Panorama', 'space', 'planet', 'night', 3],
  ['Mandala Triptych', 'divine', 'mandala', 'saffron', 3],
  ['Sunset Strip', 'retro', 'sun', 'dusk', 3, 'SUNSET STRIP'],
  ['Tide Panorama', 'calm', 'waves', 'sea', 4],
  ['Ridge Line', 'calm', 'mountains', 'dusk', 3],
  ['Discipline Split', 'motivation', 'quote', 'mono', 3, 'DISCIPLINE'],
  ['Shapes Panorama', 'minimal', 'bauhaus', 'paper', 5],
  ['Moon Walk', 'space', 'moons', 'dusk', 4],
];

const PACK_SPECS = [
  ['Gym Corner Wall', 'motivation', 'gallery'],
  ['Night Drive Wall', 'drive', 'feature'],
  ['Deep Space Wall', 'space', 'feature'],
  ['Pooja Corner Wall', 'divine', 'starter'],
  ['Retro Room Wall', 'retro', 'starter'],
  ['Calm Bedroom Wall', 'calm', 'starter'],
  ['Minimal Desk Wall', 'minimal', 'starter'],
  ['Big Motivation Wall', 'motivation', 'statement'],
];

const FRAMED = ['stay-hungry', 'saturn-days', 'mandala-calm', 'sunset-1984', 'tide', 'shapes-no-1', 'night-drive', 'arches'];

// a starting order for "most popular", so the shop does not open sorted by chance
const rank = (i) => (i * 53) % 900;

const posters = POSTER_SPECS.map(([name, theme, style, pal, words, num], i) => ({
  id: slug(name), type: 'poster', theme, name, sold: rank(i), art: { style, pal, words: words || name.toUpperCase(), num: num || null, no: i + 1 },
}));
const splits = SPLIT_SPECS.map(([name, theme, style, pal, pieces, words], i) => ({
  id: slug(name), type: 'split', theme, name, pieces, sold: rank(60 + i), art: { style, pal, words: words || name.toUpperCase(), no: 100 + i },
}));
const packs = PACK_SPECS.map(([name, theme, layout], i) => ({
  id: slug(name), type: 'pack', theme, name, layout, fills: themeFill(posters, theme, layoutGeom(layout).slots.length, i % 2), sold: rank(80 + i),
}));
const framed = FRAMED.map((pid, i) => {
  const p = posters.find((x) => x.id === pid);
  return { id: `framed-${pid}`, type: 'framed', theme: p.theme, name: `${p.name}, framed`, frame: FRAMES[i % FRAMES.length].id, sold: rank(90 + i), art: { ...p.art, seed: pid } };
});

let added = 0;
for (const [i, p] of [...posters, ...splits, ...packs, ...framed].entries()) {
  const r = await q(
    `insert into product (id, type, theme, name, art, pieces, layout, fills, frame, sold, created_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now() - make_interval(mins => $11)) on conflict (id) do nothing`,
    [p.id, p.type, p.theme, p.name, p.art ?? null, p.pieces ?? null, p.layout ?? null, p.fills ?? null, p.frame ?? null, p.sold, 1000 - i],
  );
  added += r.rowCount;
}
console.log(`Products: ${added} added.`);

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
if (!email || password.length < 10 || password === 'change-this-password') {
  console.log('Admin: set ADMIN_EMAIL and a password of 10 or more characters (ADMIN_PASSWORD) in .env, then run this again.');
} else {
  const r = await q('insert into admin_user (email, password_hash) values ($1, $2) on conflict (email) do nothing', [email, await hashPassword(password)]);
  console.log(r.rowCount ? `Admin: ${email} created.` : `Admin: ${email} already exists, password unchanged.`);
}
await pool.end();
