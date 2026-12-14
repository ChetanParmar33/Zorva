import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { THEMES, TYPES } from '@shared/catalog.js';
import { useStore } from '../store.jsx';
import { money } from '../lib.js';
import { ProductCard, PHOTO_PRODUCTS, cardPrice } from '../components/Art.jsx';

const ALL_TYPES = { ...TYPES, custom: 'Your photos' };
const TYPE_SUB = {
  poster: 'Single posters in four sizes. Add a frame on the next page.',
  split: 'One artwork printed across three, four or five panels.',
  pack: 'A complete wall in one box, with a layout guide.',
  framed: 'Posters in a ready-to-hang frame, in five finishes.',
  custom: 'Frames, posters and retro prints made from your own photos.',
};
const SORTS = {
  popular: (a, b) => b.sold - a.sold,
  new: (a, b) => b.added - a.added,
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
};
const MAX = 1300;

export default function Shop() {
  const { catalog, find } = useStore();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const type = ALL_TYPES[params.get('type')] ? params.get('type') : '';
  const theme = THEMES[params.get('theme')] ? params.get('theme') : '';
  const q = (params.get('q') || '').trim();
  const max = Math.min(MAX, Number(params.get('max')) || MAX);
  const sort = SORTS[params.get('sort')] ? params.get('sort') : 'popular';

  const set = (k, v) => {
    const next = new URLSearchParams(params);
    if (v === '' || v === null || (k === 'max' && v >= MAX) || (k === 'sort' && v === 'popular')) next.delete(k);
    else next.set(k, v);
    setParams(next, { replace: true });
  };

  const all = useMemo(
    () => [...catalog.products, ...PHOTO_PRODUCTS].map((p) => ({ ...p, ...cardPrice(p, catalog.prices, find) })),
    [catalog, find],
  );
  const matches = (p, { ignoreType } = {}) => {
    if (!ignoreType && type && p.type !== type) return false;
    if (theme && p.theme !== theme) return false;
    if (p.price > max) return false;
    if (q) {
      const hay = `${p.name} ${p.theme ? THEMES[p.theme].name : ''} ${ALL_TYPES[p.type]} ${p.words || ''}`.toLowerCase();
      if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  };
  const list = all.filter((p) => matches(p)).sort(SORTS[sort]);
  const title = q ? `Results for “${q}”` : theme ? `${THEMES[theme].name}${type ? ` ${ALL_TYPES[type].toLowerCase()}` : ' designs'}` : type ? ALL_TYPES[type] : 'All designs';
  const reset = () => setParams({}, { replace: true });

  return (
    <>
      <div className="wrap page-head">
        <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>{title}</span></nav>
        <h1 id="shop-title">{title}</h1>
        <p>{type ? TYPE_SUB[type] : theme ? `${THEMES[theme].blurb}.` : 'Every design in four sizes, from A5 to 13 × 19 inches, on 300 GSM matte paper.'}</p>
      </div>
      <div className="wrap shop-layout">
        <aside className={`filters${open ? ' is-open' : ''}`} id="filters" aria-label="Filters">
          <div>
            <h2>What you want</h2>
            <div className="chips" role="group" aria-label="Product type">
              {[['', 'Everything'], ...Object.entries(ALL_TYPES)].map(([k, label]) => (
                <button key={k} type="button" className="chip" aria-pressed={type === k} onClick={() => set('type', k)}>
                  {label} <span className="n">{all.filter((p) => (!k || p.type === k) && matches(p, { ignoreType: true })).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2>Category</h2>
            <div className="chips" role="group" aria-label="Theme">
              {[['', 'All categories'], ...Object.entries(THEMES).map(([k, t]) => [k, t.name])].map(([k, label]) => (
                <button key={k} type="button" className="chip" aria-pressed={theme === k} onClick={() => set('theme', k)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="range">
            <h2><label htmlFor="f-price">Price up to</label></h2>
            <input type="range" id="f-price" min="100" max={MAX} step="50" value={max} onChange={(e) => set('max', Number(e.target.value))} />
            <output htmlFor="f-price">{max >= MAX ? 'Any price' : money(max)}</output>
          </div>
          <button type="button" className="link-btn" style={{ justifySelf: 'start' }} onClick={reset}>Clear all filters</button>
        </aside>
        <section aria-labelledby="shop-title">
          <div className="shop-bar">
            <button type="button" className="btn btn-line btn-sm filter-toggle" aria-controls="filters" aria-expanded={open} onClick={() => setOpen(!open)}>Filters</button>
            <p role="status">{list.length} {list.length === 1 ? 'design' : 'designs'}</p>
            <label className="sr-only" htmlFor="sort">Sort by</label>
            <select id="sort" value={sort} onChange={(e) => set('sort', e.target.value)}>
              <option value="popular">Most popular</option>
              <option value="new">Newest</option>
              <option value="low">Price, low to high</option>
              <option value="high">Price, high to low</option>
            </select>
          </div>
          <div className="grid">
            {list.length ? list.map((p) => <ProductCard key={p.id} p={p} />) : (
              <div className="empty" style={{ gridColumn: '1/-1' }}>
                <p className="empty-title">Nothing matches these filters</p>
                <p>Try another category, raise the price limit, or clear the filters.</p>
                <button type="button" className="btn btn-dark" onClick={reset}>Clear all filters</button>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
