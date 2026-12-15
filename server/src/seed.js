// Fills an empty shop: the image posters with the split sets, wall packs and framed posters made from them, and the first admin account.
// Safe to run again: existing products and accounts are left as they are.
import { pool, q } from './db.js';
import { layoutGeom, themeFill, spread, FRAMES, THEMES } from '../../shared/catalog.js';
import { hashPassword } from './auth.js';
import { PHOTO_POSTERS } from './photo-posters.js';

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
  ['Howzat', 'cricket', 'ball', 'ember'],
  ['Sixer', 'cricket', 'ball', 'night'],
  ['White Ball', 'cricket', 'ball', 'mono'],
  ['The 22 Yards', 'cricket', 'pitch', 'turf'],
  ['Field Set', 'cricket', 'pitch', 'mint'],
  ['Clean Bowled', 'cricket', 'stumps', 'night'],
  ['Last Ball', 'cricket', 'scorecard', 'turf'],
  ['Top Bins', 'football', 'football', 'night'],
  ['Golazo', 'football', 'football', 'turf'],
  ['The Plan', 'football', 'tactics', 'chalk'],
  ['Press High', 'football', 'tactics', 'mono'],
  ['Late Winner', 'football', 'fulltime', 'turf'],
  ['Under the Lights', 'football', 'floodlights', 'night'],
  ['Matchday', 'football', 'floodlights', 'dusk'],
  ['Circuit No. 1', 'racing', 'circuit', 'mono'],
  ['Circuit No. 7', 'racing', 'circuit', 'paper'],
  ['Night Race', 'racing', 'circuit', 'night'],
  ['Lights Out', 'racing', 'lights', 'mono'],
  ['Final Lap', 'racing', 'flag', 'ember'],
  ['Full Send', 'racing', 'formula', 'pitlane', 'FULL SEND', '08'],
  ['Pit Wall', 'racing', 'formula', 'sea', 'PIT WALL', '21'],
  ['Sunday Coupe', 'cars', 'coupe', 'dusk', 'SUNDAY DRIVE'],
  ['Midnight Coupe', 'cars', 'coupe', 'night', 'MIDNIGHT RUN'],
  ['Weekend Classic', 'cars', 'classic', 'mint'],
  ['Old School', 'cars', 'classic', 'paper'],
  ['Off Road', 'cars', 'offroad', 'ember'],
  ['Long Way Round', 'cars', 'offroad', 'forest', 'TAKE THE LONG WAY'],
  ['Blueprint No. 1', 'cars', 'blueprint', 'blueprint'],
  ['Blueprint No. 2', 'cars', 'blueprint', 'blueprint'],
  ['Cafe Racer', 'bikes', 'cafe', 'ember'],
  ['Night Rider', 'bikes', 'cafe', 'night'],
  ['Long Road', 'bikes', 'cruiser', 'saffron'],
  ['Low and Slow', 'bikes', 'cruiser', 'dusk'],
  ['Dirt and Dust', 'bikes', 'scrambler', 'sand'],
  ['The Pass', 'bikes', 'switchback', 'mono'],
  ['High Pass', 'bikes', 'switchback', 'sea'],
  ['Heavy Day', 'gym', 'dumbbell', 'ember'],
  ['Iron Hour', 'gym', 'dumbbell', 'night'],
  ['Load the Bar', 'gym', 'plates', 'mono'],
  ['Plate Stack', 'gym', 'plates', 'paper', 'ONE MORE REP'],
  ['Swing Hard', 'gym', 'kettlebell', 'saffron', 'SWING HARD', '24'],
  ['Kettle Club', 'gym', 'kettlebell', 'mint', 'KETTLE CLUB', '16'],
  ['Lift Heavy', 'gym', 'quote', 'ember'],
  ['Player One', 'gaming', 'controller', 'neon'],
  ['Couch Co-op', 'gaming', 'controller', 'dusk'],
  ['Game Night', 'gaming', 'controller', 'ember'],
  ['Press Start', 'gaming', 'pixel', 'neon'],
  ['Level Up', 'gaming', 'pixel', 'night'],
  ['Boss Fight', 'gaming', 'pixel', 'ember'],
  ['Respawn', 'gaming', 'pixel', 'sea'],
  ['Summer Sky', 'anime', 'skyline', 'sky', 'ONE MORE SUMMER'],
  ['After School', 'anime', 'skyline', 'dusk'],
  ['Sea Gate', 'anime', 'torii', 'dusk', 'STILL WATER'],
  ['Gate at Dusk', 'anime', 'torii', 'ember', 'GOLDEN HOUR'],
  ['Petal Season', 'anime', 'blossom', 'sakura'],
  ['Spring Night', 'anime', 'blossom', 'night'],
  ['Late Night Ramen', 'anime', 'ramen', 'ember'],
  ['Noodle Shop', 'anime', 'ramen', 'sea', 'SLURP'],
  ['Admit One', 'cinema', 'ticket', 'ember'],
  ['First Day First Show', 'cinema', 'ticket', 'night'],
  ['Interval', 'cinema', 'popcorn', 'night'],
  ['Extra Butter', 'cinema', 'popcorn', 'saffron'],
  ['Take One', 'cinema', 'clapper', 'dusk', 'ACTION'],
  ['Final Cut', 'cinema', 'clapper', 'mono', "THAT'S A WRAP"],
  ['One More Episode', 'cinema', 'tv', 'sea'],
  ['Binge Night', 'cinema', 'tv', 'dusk'],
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
  ['Ground Panorama', 'cricket', 'pitch', 'turf', 3, 'THE 22 YARDS'],
  ['Tactics Board', 'football', 'tactics', 'chalk', 3, 'THE PLAN'],
  ['Stadium Night', 'football', 'floodlights', 'night', 3, 'UNDER THE LIGHTS'],
  ['Grand Circuit', 'racing', 'circuit', 'night', 3],
  ['Race Day Panorama', 'racing', 'formula', 'pitlane', 3, 'RACE DAY'],
  ['Coupe Panorama', 'cars', 'coupe', 'dusk', 3, 'SUNDAY DRIVE'],
  ['Cafe Racer Triptych', 'bikes', 'cafe', 'ember', 3, 'CAFE RACER'],
  ['Iron Triptych', 'gym', 'quote', 'ember', 3, 'STRONGER'],
  ['Arcade Night', 'gaming', 'pixel', 'neon', 3, 'PRESS START'],
  ['Summer Sky Panorama', 'anime', 'skyline', 'sky', 3, 'ONE MORE SUMMER'],
  ['Torii Triptych', 'anime', 'torii', 'dusk', 3, 'STILL WATER'],
  ['Movie Night Panorama', 'cinema', 'ticket', 'night', 3, 'ADMIT ONE'],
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
  ['Cricket Fan Wall', 'cricket', 'starter'],
  ['Matchday Wall', 'football', 'starter'],
  ['Race Day Wall', 'racing', 'starter'],
  ['Garage Wall', 'cars', 'starter'],
  ['Rider Wall', 'bikes', 'starter'],
  ['Home Gym Wall', 'gym', 'starter'],
  ['Gaming Setup Wall', 'gaming', 'starter'],
  ['Anime Room Wall', 'anime', 'starter'],
  ['Movie Night Wall', 'cinema', 'starter'],
];

const FRAMED = ['stay-hungry', 'saturn-days', 'mandala-calm', 'sunset-1984', 'tide', 'shapes-no-1', 'night-drive', 'arches',
  'howzat', 'under-the-lights', 'circuit-no-1', 'sunday-coupe', 'cafe-racer', 'load-the-bar', 'player-one', 'summer-sky', 'admit-one'];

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

// posters printed from image files (assets/posters/), shown from their WebP copies, and the sets made from them
const photos = PHOTO_POSTERS.map(([id, theme, name, image], i) => ({ id, type: 'poster', theme, name, image, sold: rank(200 + i) }));
const subject = (p) => p.name.split(' | ')[0];
// the landscape ones, wide enough to cut into three panels
const WIDE = ['coastal-road-road-culture-02', 'outrun-sunset-road-culture-02', 'retro-gas-station-road-culture-04', 'vintage-car-ads-road-culture-04',
  'moonlit-village-calm-places-02', 'kerala-mural-divine-art-01', 'horn-ok-please-retro-vibes-01'];
const photoSplits = WIDE.map((pid, i) => {
  const p = photos.find((x) => x.id === pid);
  const name = `${subject(p)} | SPLIT POSTER | 3 PIECE SET`;
  return { id: slug(name), type: 'split', theme: p.theme, name, image: p.image, pieces: 3, sold: rank(300 + i) };
});
const photoPacks = PACK_SPECS.map(([name, theme, layout], i) => {
  const n = layoutGeom(layout).slots.length;
  const full = `${name.replace(/ Wall$/, '').toUpperCase()} | WALL SETUP PACK | ${n} PIECE SET`;
  return { id: slug(full), type: 'pack', theme, name: full, layout, fills: themeFill(photos, theme, n, i % 2), sold: rank(320 + i) };
});
const photoFramed = Object.keys(THEMES).flatMap((t) => spread(photos.filter((p) => p.theme === t)).slice(0, 2)).map((p, i) => ({
  id: `framed-${p.id}`, type: 'framed', theme: p.theme, name: p.name.replace(/\| ([^|]+) POSTERS$/, '| FRAMED $1 POSTER'),
  image: p.image, frame: FRAMES[i % FRAMES.length].id, sold: rank(340 + i),
}));

// one statement: on Netlify this runs inside the first request after a deploy, which must not time out
const drawn = [...posters, ...splits, ...packs, ...framed];
const all = [...drawn, ...photos, ...photoSplits, ...photoPacks, ...photoFramed];
const { rowCount: added } = await q(
  `insert into product (id, type, theme, name, art, image, pieces, layout, fills, frame, sold, created_at)
   select id, type, theme, name, art, image, pieces, layout, fills, frame, sold, now() - make_interval(mins => age)
   from jsonb_to_recordset($1::jsonb) as p(id text, type text, theme text, name text, art jsonb, image text,
     pieces int, layout text, fills text[], frame text, sold int, age int)
   on conflict (id) do nothing`,
  [JSON.stringify(all.map((p, i) => ({ ...p, age: all.length - i })))],
);
console.log(`Products: ${added} added.`);
// the designs drawn in code stay in the database, hidden (Admin can show them again): the shop sells the image posters
await q('update product set active = false where active and id = any($1)', [drawn.map((p) => p.id)]);

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
if (!email || password.length < 10 || password === 'change-this-password') {
  console.log('Admin: set ADMIN_EMAIL and a password of 10 or more characters (ADMIN_PASSWORD) in .env, then run this again.');
} else {
  const r = await q('insert into admin_user (email, password_hash) values ($1, $2) on conflict (email) do nothing', [email, await hashPassword(password)]);
  console.log(r.rowCount ? `Admin: ${email} created.` : `Admin: ${email} already exists, password unchanged.`);
}
if (import.meta.main) await pool.end();
