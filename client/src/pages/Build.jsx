import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { THEMES, LAYOUTS, SIZES, SAMPLE_PHOTOS, layoutGeom, cmToFt, sizeCount, themeFill } from '@shared/catalog.js';
import { priceLine } from '@shared/pricing.js';
import { useStore } from '../store.jsx';
import { money, readPhoto, uploadPhoto, minPixels } from '../lib.js';
import { Drawer, DropZone, Radios } from '../components/Ui.jsx';
import { Paper, Wall } from '../components/Art.jsx';

// a spot holds a poster id, or a photo { url, uploadId } (a sample photo has no uploadId), or nothing
const isPhoto = (f) => f && typeof f === 'object';

export default function Build() {
  const { catalog, find, cart, toast } = useStore();
  const [params] = useSearchParams();
  const posters = useMemo(() => catalog.products.filter((p) => p.type === 'poster'), [catalog.products]);
  const pack = find(params.get('pack'));
  const startLayout = pack?.type === 'pack' ? pack.layout : LAYOUTS[params.get('layout')] ? params.get('layout') : 'gallery';

  const [layout, setLayout] = useState(startLayout);
  const [fills, setFills] = useState(() => {
    if (pack?.type === 'pack') return pack.fills.slice();
    if (THEMES[params.get('theme')]) return themeFill(posters, params.get('theme'), layoutGeom(startLayout).slots.length);
    return [];
  });
  const [active, setActive] = useState(-1);
  const [animate, setAnimate] = useState(fills.length > 0);
  const [tab, setTab] = useState('designs');
  const [pickTheme, setPickTheme] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const pickerBody = useRef();
  const lastActive = useRef(-1);

  useEffect(() => {
    if (pack?.type === 'pack') toast(`${pack.name} loaded. Tap any poster to swap it.`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const g = layoutGeom(layout);
  const n = g.slots.length;
  const shown = fills.slice(0, n);
  const filled = g.slots.filter((_, i) => shown[i]).length;
  const samples = shown.filter((f) => isPhoto(f) && !f.uploadId).length;
  const left = n - filled;
  const line = { kind: 'wall', layout, fills: shown.map((f) => (isPhoto(f) ? { uploadId: f.uploadId || '00000000-0000-0000-0000-000000000000', url: f.url } : { productId: f })), title: pack ? `${pack.name}, your version` : undefined, qty: 1 };
  const full = left === 0;
  const priced = full ? priceLine(line, catalog.prices, find) : { unit: catalog.prices.layouts[layout][0], mrp: catalog.prices.layouts[layout][1] };
  const photos = shown.filter(isPhoto).length;

  const openPicker = (i) => {
    setActive(i);
    lastActive.current = i;
    setNote('');
  };
  const closePicker = () => {
    setActive(-1);
    requestAnimationFrame(() => document.querySelector(`.builder-stage [data-i="${lastActive.current}"]`)?.focus());
  };

  // put something in the active spot, then move on to the next empty one
  const place = (fill, what) => {
    const next = shown.slice();
    next[active] = fill;
    setFills(next);
    setAnimate(false);
    const k = [...Array(n).keys()].map((j) => (active + 1 + j) % n).find((j) => !next[j]);
    if (k === undefined) {
      closePicker();
      toast('Every spot is filled. Your wall is ready.');
      return;
    }
    setActive(k);
    lastActive.current = k;
    pickerBody.current?.scrollTo({ top: 0 });
    toast(`${what} added. Now spot ${k + 1}.`);
  };

  const usePhoto = async (file) => {
    setNote('');
    let ph;
    try {
      ph = await readPhoto(file);
    } catch (e) {
      return setNote(e.message);
    }
    const size = g.slots[active].size;
    setBusy(true);
    try {
      const up = await uploadPhoto(file);
      if (Math.min(ph.w, ph.h) < minPixels(SIZES[size])) toast(`This photo is small for ${size} and may print soft.`);
      place({ url: up.url, uploadId: up.id }, 'Photo');
    } catch (e) {
      setNote(e.message);
    } finally {
      setBusy(false);
      URL.revokeObjectURL(ph.src);
    }
  };

  const fillTheme = (t) => {
    const empty = [...Array(n).keys()].filter((i) => !shown[i]);
    if (!empty.length) {
      setFills(themeFill(posters, t, n));
      toast(`Wall re-filled with ${THEMES[t].name} designs`);
    } else {
      const used = new Set(shown.filter((f) => typeof f === 'string'));
      const pool = themeFill(posters, t, n + used.size).filter((id) => !used.has(id));
      const next = shown.slice();
      empty.forEach((i, k) => (next[i] = pool[k % pool.length]));
      setFills(next);
      toast(`${empty.length} spot${empty.length === 1 ? '' : 's'} filled with ${THEMES[t].name} designs`);
    }
    setAnimate(true);
  };

  const addWall = () => {
    if (!full) return;
    if (samples) return toast('Swap the sample photos for your own before adding the wall to the cart.');
    cart.add(line);
    toast('Your wall is in the cart');
  };
  const addLabel = !full ? `Fill ${left} more spot${left === 1 ? '' : 's'}` : samples ? 'Replace the sample photos' : `Add to cart for ${money(priced.unit)}`;
  const mix = Object.entries(sizeCount(layout)).sort((a, b) => SIZES[b[0]].w - SIZES[a[0]].w).map(([s, c]) => `${s} × ${c}`).join(', ');
  const cur = active >= 0 ? shown[active] : null;
  const slot = active >= 0 ? g.slots[active] : null;

  return (
    <>
      <div className="wrap page-head">
        <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Build your wall</span></nav>
        <h1>Build your wall</h1>
        <p>Pick a layout, then tap each spot to choose a poster or add your own photo. Everything is shown to scale.</p>
      </div>
      <div className="wrap builder">
        <div className="builder-main">
          <div className="opt">
            <p className="label" id="layout-label">1. Pick a layout</p>
            <Radios className="layout-rail" aria-labelledby="layout-label" value={layout} itemClass="layout-card"
              onChange={(k) => { setLayout(k); setAnimate(false); }}
              items={Object.entries(LAYOUTS).map(([key, l]) => {
                const lg = layoutGeom(key);
                const [price, mrp] = catalog.prices.layouts[key];
                return {
                  value: key, label: `${l.name}, ${lg.slots.length} pieces, ${money(price)}`,
                  content: <><div className="schematic"><Wall layout={key} /></div><h3>{l.name}</h3>
                    <span className="spec">{lg.slots.length} pieces<br />{cmToFt(lg.W)} × {cmToFt(lg.H)} ft</span>
                    <span className="price"><b>{money(price)}</b> <s>{money(mrp)}</s></span></>,
                };
              })} />
          </div>
          <div className="opt">
            <p className="label">2. Fill every spot</p>
            <div className="builder-tools">
              <span className="fine">Fill the empty spots from a category:</span>
              <div className="chips chips-scroll" role="group" aria-label="Fill empty spots with a theme">
                {Object.entries(THEMES).map(([k, t]) => <button key={k} type="button" className="chip" onClick={() => fillTheme(k)}>{t.name}</button>)}
              </div>
              <button type="button" className="link-btn" onClick={() => { setFills([]); toast('Wall cleared'); }}>Clear the wall</button>
            </div>
          </div>
          <div className="builder-stage"><div className="wallscape"><Wall layout={layout} fills={shown} interactive animate={animate} active={active} onSlot={openPicker} /></div></div>
          <p className="fine">Tap any poster to swap it. Tap an empty spot to fill it.</p>
        </div>

        <aside className="summary" aria-labelledby="sum-title">
          <h2 id="sum-title">Your wall</h2>
          <div className="progress">
            <div className="bar" role="progressbar" aria-label="Spots filled" aria-valuemin="0" aria-valuemax={n} aria-valuenow={filled}><i style={{ width: `${(filled / n) * 100}%` }} /></div>
            <p role="status">{left ? `${filled} of ${n} spots filled` : `All ${n} spots filled. Your wall is ready.`}</p>
          </div>
          <dl className="kv">
            <dt>Layout</dt><dd>{LAYOUTS[layout].name}</dd>
            <dt>Pieces</dt><dd>{n}</dd>
            <dt>Sizes</dt><dd>{mix}</dd>
            <dt>Wall size</dt><dd>{cmToFt(g.W)} × {cmToFt(g.H)} ft</dd>
            {photos > 0 && <><dt>Your photos</dt><dd>{photos} (+{money(catalog.prices.photoPerSpot)} each)</dd></>}
          </dl>
          <div className="pdp-price"><b>{money(priced.unit)}</b><s>{money(priced.mrp)}</s><span className="save-tag">Save {money(priced.mrp - priced.unit)}</span></div>
          {samples > 0 && <p className="notice">{samples === 1 ? 'One spot has' : `${samples} spots have`} a sample photo. Sample photos are only for trying the look; tap the spot and upload your own.</p>}
          <button type="button" className="btn btn-violet btn-block add-btn" disabled={!full || samples > 0} onClick={addWall}>{addLabel}</button>
          <p className="fine">Every wall comes with a printed layout guide and glue dots.</p>
        </aside>
      </div>
      <div className="mobile-bar">
        <p><span>{filled} of {n} filled</span><b>{money(priced.unit)}</b></p>
        <button type="button" className="btn btn-violet" disabled={!full || samples > 0} onClick={addWall}>{full && !samples ? 'Add to cart' : addLabel}</button>
      </div>

      <Drawer open={active >= 0} onClose={closePicker} title={cur ? 'Change this spot' : 'Fill this spot'} bodyRef={pickerBody}>
        {slot && (
          <>
            <div className="picker-head">
              <p>Spot <b>{active + 1} of {n}</b>, size <b>{slot.size}</b> <span className="spec">{SIZES[slot.size].w} × {SIZES[slot.size].h} cm</span></p>
              <div className="tabs" role="tablist" aria-label="What to put here">
                <button type="button" role="tab" aria-selected={tab === 'designs'} onClick={() => setTab('designs')}>Our designs</button>
                <button type="button" role="tab" aria-selected={tab === 'photo'} onClick={() => setTab('photo')}>Your photo</button>
              </div>
              {tab === 'designs' && (
                <div className="chips chips-scroll" role="group" aria-label="Category">
                  {[['', 'All'], ...Object.entries(THEMES).map(([k, t]) => [k, t.name])].map(([k, label]) => (
                    <button key={k} type="button" className="chip" aria-pressed={pickTheme === k} onClick={() => setPickTheme(k)}>{label}</button>
                  ))}
                </div>
              )}
              {cur && <button type="button" className="link-btn" style={{ justifySelf: 'start' }} onClick={() => { const next = shown.slice(); next[active] = null; setFills(next); closePicker(); }}>Empty this spot</button>}
            </div>
            {tab === 'designs' ? (
              <div className="picker-grid">
                {posters.filter((p) => !pickTheme || p.theme === pickTheme).map((p) => (
                  <button key={p.id} type="button" className="pick" aria-label={p.name} onClick={() => place(p.id, p.name)}><Paper p={p} /><span>{p.name}</span></button>
                ))}
              </div>
            ) : (
              <>
                <DropZone title={busy ? 'Uploading…' : 'Upload a photo'} note="JPG, PNG or WebP, up to 20 MB" onFiles={(f) => !busy && usePhoto(f[0])} />
                {note && <p className="notice" role="alert">{note}</p>}
                <p className="fine" style={{ margin: '14px 0 8px' }}>No photo handy? See how one looks with a sample.</p>
                <div className="samples">
                  {SAMPLE_PHOTOS.map((src, k) => (
                    <button key={src} type="button" aria-label={`Sample photo ${k + 1}`} onClick={() => place({ url: src }, 'Sample photo')}><img src={src} alt="" /></button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </Drawer>
    </>
  );
}
