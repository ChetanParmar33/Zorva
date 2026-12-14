// The price tables: the defaults in shared/catalog.js, or the admin's saved version.
import { DEFAULT_PRICES } from '../../shared/catalog.js';
import { q } from './db.js';
import { HttpError } from './http.js';

// saved values over the defaults, so a price added to the code later still has a value
function merge(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(base) || typeof base !== 'object') return over ?? base;
  return Object.fromEntries(Object.keys(base).map((k) => [k, merge(base[k], over[k])]));
}

// ponytail: cached in this process; with more than one server process, re-read on every request instead
let cache = null;
export async function getPrices() {
  if (!cache) {
    const r = await q("select value from setting where key = 'prices'");
    cache = merge(DEFAULT_PRICES, r.rows[0]?.value);
  }
  return cache;
}

// the same shape as DEFAULT_PRICES; whole rupees; a [price, listed price] pair never sells above its listed price
export function checkPrices(v, ref = DEFAULT_PRICES, path = 'prices') {
  const fail = (msg) => {
    throw new HttpError(400, `${path} ${msg}`);
  };
  const rupees = (n) => Number.isInteger(n) && n >= 0 && n <= 100000;
  if (typeof ref === 'number') return rupees(v) || fail('must be a whole number of rupees.');
  if (Array.isArray(ref)) {
    if (!Array.isArray(v) || v.length !== 2 || !v.every(rupees)) fail('must be a price and a listed price.');
    return v[0] <= v[1] || fail('must not be above its listed price.');
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) fail('is missing.');
  for (const k of Object.keys(ref)) checkPrices(v[k], ref[k], `${path}.${k}`);
  if (path === 'prices' && v.shipping.prepaidOff > 50) throw new HttpError(400, 'The online payment discount cannot be above 50%.');
}

export async function savePrices(v) {
  checkPrices(v);
  const clean = merge(DEFAULT_PRICES, v);
  await q("insert into setting (key, value) values ('prices', $1) on conflict (key) do update set value = $1, updated_at = now()", [clean]);
  cache = clean;
  return clean;
}
