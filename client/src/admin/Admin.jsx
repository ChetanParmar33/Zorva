// The admin side: sign in, then orders, products, prices and help requests.
import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BRAND, STATUS_LABEL, ORDER_STATUSES, LAYOUTS, THEMES, TYPES, FRAMES, SIZES, DEFAULT_PRICES } from '@shared/catalog.js';
import { STYLES, PALETTES, posterSVG } from '@shared/art.js';
import { api, money, uploadPhoto } from '../lib.js';
import { LogoMark } from '../components/Layout.jsx';
import '../fonts.css';
import '../style.css';
import './admin.css';

export default function Admin() {
  const [me, setMe] = useState(undefined);
  useEffect(() => {
    document.title = `Admin | ${BRAND.name}`;
    api('/admin/me').then(setMe, () => setMe(null));
  }, []);
  if (me === undefined) return <div className="loading">Loading…</div>;
  if (!me) return <Login onIn={setMe} />;
  const out = async () => {
    await api('/admin/logout', { method: 'POST' });
    setMe(null);
  };
  return (
    <div className="adm">
      <header className="adm-top">
        <Link className="logo logo-light" to="/admin"><LogoMark />{BRAND.name} admin</Link>
        <nav aria-label="Admin">
          <NavLink to="/admin" end>Orders</NavLink>
          <NavLink to="/admin/products">Products</NavLink>
          <NavLink to="/admin/prices">Prices</NavLink>
          <NavLink to="/admin/requests">Help requests</NavLink>
        </nav>
        <span className="adm-me">{me.email} <button type="button" className="link-btn" onClick={out}>Sign out</button></span>
      </header>
      <main className="adm-main" id="main">
        <Routes>
          <Route index element={<Orders />} />
          <Route path="orders/:number" element={<OrderPage />} />
          <Route path="products" element={<Products />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="prices" element={<Prices />} />
          <Route path="requests" element={<Requests />} />
        </Routes>
      </main>
    </div>
  );
}

function Login({ onIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      onIn(await api('/admin/login', { method: 'POST', body: { email, password } }));
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="adm-login">
      <form className="panel" onSubmit={submit}>
        <h1>{BRAND.name} admin</h1>
        <div className="field"><label htmlFor="a-email">Email</label><input id="a-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="field"><label htmlFor="a-pw">Password</label><input id="a-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {err && <p className="notice" role="alert">{err}</p>}
        <button type="submit" className="btn btn-violet btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}

// load something from the API, with a way to load it again
function useLoad(path) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api(path).then(setData, (e) => setErr(e.message)), [path]);
  useEffect(() => {
    load();
  }, [load]);
  return [data, err, load, setData];
}

const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const Status = ({ s }) => <span className={`badge badge-${s}`}>{STATUS_LABEL[s]}</span>;

/* ---- orders ---- */

function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [term, setTerm] = useState(params.get('q') || '');
  const [orders, err] = useLoad(`/admin/orders?status=${status}&q=${encodeURIComponent(params.get('q') || '')}`);
  const [stats] = useLoad('/admin/stats');
  return (
    <>
      <h1>Orders</h1>
      {stats && (
        <ul className="adm-stats">
          <li><b>{stats.today_orders}</b><span>orders today, {money(stats.today_sales)}</span></li>
          <li><b>{stats.week_orders}</b><span>orders in 7 days, {money(stats.week_sales)}</span></li>
          <li><b>{(stats.byStatus.placed || 0) + (stats.byStatus.printing || 0)}</b><span>to print and ship</span></li>
          <li><b>{stats.openRequests}</b><span><Link to="/admin/requests">open help requests</Link></span></li>
        </ul>
      )}
      <div className="adm-bar">
        <div className="chips" role="group" aria-label="Status">
          {['', ...ORDER_STATUSES].map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => setParams(s ? { status: s } : {})}>
              {s ? STATUS_LABEL[s] : 'All'}{s && stats?.byStatus[s] ? <span className="n"> {stats.byStatus[s]}</span> : null}
            </button>
          ))}
        </div>
        <form role="search" onSubmit={(e) => { e.preventDefault(); setParams({ ...(status ? { status } : {}), ...(term ? { q: term } : {}) }); }}>
          <label className="sr-only" htmlFor="o-q">Search orders</label>
          <input id="o-q" type="search" placeholder="Order number, phone or name" value={term} onChange={(e) => setTerm(e.target.value)} />
        </form>
      </div>
      {err && <p className="notice">{err}</p>}
      {orders && (orders.length ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>City</th><th>Lines</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.number}>
                  <td><Link to={`/admin/orders/${o.number}`}>{o.number}</Link></td>
                  <td>{when(o.created_at)}</td>
                  <td>{o.name}<br /><span className="fine">{o.phone}</span></td>
                  <td>{o.city}</td>
                  <td>{o.line_count}</td>
                  <td>{money(o.total)}</td>
                  <td>{o.pay_method === 'cod' ? 'Cash on delivery' : o.paid ? 'Paid online' : 'Not paid'}</td>
                  <td><Status s={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="fine">No orders here yet.</p>)}
    </>
  );
}

// a print-ready SVG of a drawn poster, at 150 dots per inch for the size ordered
function downloadArt(p, size) {
  const z = SIZES[size] || SIZES.A4;
  const svg = posterSVG(p).replace('<svg ', `<svg width="${z.w}cm" height="${z.h}cm" `);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  a.download = `${p.id}-${size}.svg`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function PrintFiles({ line, products }) {
  const byId = (id) => products?.find((p) => p.id === id);
  const art = (id, size, label) => {
    const p = byId(id);
    if (!p) return <li key={label}>{label}: {id} (product not found)</li>;
    return <li key={label}>{label}: {p.image ? <a href={p.image} target="_blank" rel="noreferrer">{p.name} image</a> : <button type="button" className="link-btn" onClick={() => downloadArt(p, size)}>{p.name}, {size} SVG</button>}</li>;
  };
  const photo = (url, label) => <li key={label}>{label}: <a href={url} target="_blank" rel="noreferrer" download>photo</a></li>;
  if (line.kind === 'poster' || line.kind === 'split') return <ul className="adm-files">{art(line.productId, line.size, 'Artwork')}</ul>;
  if (line.kind === 'pack') {
    const p = byId(line.productId);
    return <ul className="adm-files">{p?.fills.map((id, i) => art(id, 'A4', `Spot ${i + 1}`))}</ul>;
  }
  if (line.kind === 'wall') return <ul className="adm-files">{line.fills.map((f, i) => (f.url ? photo(f.url, `Spot ${i + 1}`) : art(f.productId, 'A4', `Spot ${i + 1}`)))}</ul>;
  if (line.kind === 'retro') return <ul className="adm-files adm-files-row">{line.urls.map((u, i) => photo(u, `${i + 1}`))}</ul>;
  if (line.url) return <ul className="adm-files">{photo(line.url, 'Photo')}<li>Crop: centre {Math.round(line.crop.x)}% across, {Math.round(line.crop.y)}% down, zoom {line.crop.zoom}×</li></ul>;
  return null;
}

function OrderPage() {
  const { number } = useParams();
  const [o, err, , setO] = useLoad(`/admin/orders/${number}`);
  const [products] = useLoad('/admin/products');
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (o) setForm({ status: o.status, courier: o.courier || '', awb: o.awb || '', note: '' });
  }, [o]);
  if (err) return <p className="notice">{err}</p>;
  if (!o || !form) return <p className="loading">Loading…</p>;
  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      setO(await api(`/admin/orders/${o.number}`, { method: 'PATCH', body: form }));
      setMsg('Saved.');
    } catch (x) {
      setMsg(x.message);
    }
  };
  return (
    <>
      <p><Link to="/admin">All orders</Link></p>
      <h1>{o.number} <Status s={o.status} /></h1>
      <div className="adm-cols">
        <section className="panel">
          <h2>Items</h2>
          <ul className="adm-lines">
            {o.lines.map((l, i) => (
              <li key={i}>
                <p><b>{l.title}</b> × {l.qty} <span className="fine">{money(l.unit)} each</span></p>
                <p className="fine">{l.desc}</p>
                <PrintFiles line={l} products={products} />
              </li>
            ))}
          </ul>
          <dl className="kv">
            <dt>Subtotal</dt><dd>{money(o.subtotal)}</dd>
            {o.discount > 0 && <><dt>Online discount</dt><dd>− {money(o.discount)}</dd></>}
            <dt>Delivery</dt><dd>{o.shipping ? money(o.shipping) : 'Free'}</dd>
            {o.cod_fee > 0 && <><dt>Cash on delivery fee</dt><dd>{money(o.cod_fee)}</dd></>}
            <dt>Total</dt><dd><b>{money(o.total)}</b></dd>
            <dt>Payment</dt><dd>{o.pay_method === 'cod' ? 'Cash on delivery' : o.paid ? `Paid online (${o.razorpay_payment_id})` : 'Not paid yet'}</dd>
          </dl>
        </section>
        <div style={{ display: 'grid', gap: 20, alignContent: 'start' }}>
          <section className="panel">
            <h2>Ship to</h2>
            <p>{o.name}<br />{o.address}<br />{o.city}, {o.state} {o.pin}<br />+91 {o.phone}{o.email && <><br />{o.email}</>}</p>
            <p className="fine">Expected by {new Date(o.expected_by).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
          </section>
          <form className="panel adm-form" onSubmit={save}>
            <h2>Update</h2>
            <div className="field"><label htmlFor="u-status">Status</label>
              <select id="u-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {ORDER_STATUSES.filter((s) => s !== 'pending_payment' || o.status === 'pending_payment').map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </div>
            <div className="field"><label htmlFor="u-courier">Courier</label><input id="u-courier" value={form.courier} onChange={(e) => setForm({ ...form, courier: e.target.value })} placeholder="Delhivery" /></div>
            <div className="field"><label htmlFor="u-awb">Tracking number</label><input id="u-awb" value={form.awb} onChange={(e) => setForm({ ...form, awb: e.target.value })} /></div>
            <div className="field"><label htmlFor="u-note">Note for the timeline (the customer sees it)</label><input id="u-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
            {form.status === 'cancelled' && o.paid && <p className="notice">This order was paid online. Refund it from the Razorpay dashboard too.</p>}
            <button type="submit" className="btn btn-dark">Save</button>
            {msg && <p className="fine" role="status">{msg}</p>}
          </form>
          <section className="panel">
            <h2>History</h2>
            <ol className="adm-events">{o.events.map((e, i) => <li key={i}><b>{STATUS_LABEL[e.status]}</b> {when(e.at)}{e.note && <span className="fine"> · {e.note}</span>}</li>)}</ol>
          </section>
        </div>
      </div>
    </>
  );
}

/* ---- products ---- */

function Products() {
  const [list, err] = useLoad('/admin/products');
  const [type, setType] = useState('');
  return (
    <>
      <div className="adm-head"><h1>Products</h1><Link className="btn btn-violet btn-sm" to="/admin/products/new">Add a product</Link></div>
      <div className="chips" role="group" aria-label="Type" style={{ marginBottom: 16 }}>
        {[['', 'All'], ...Object.entries(TYPES)].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={type === k} onClick={() => setType(k)}>{l}</button>)}
      </div>
      {err && <p className="notice">{err}</p>}
      {list && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th /><th>Name</th><th>Type</th><th>Theme</th><th>Sold</th><th>Shown</th></tr></thead>
            <tbody>
              {list.filter((p) => !type || p.type === type).map((p) => (
                <tr key={p.id} className={p.active ? '' : 'is-off'}>
                  <td className="adm-thumb">{p.image ? <img src={p.image} alt="" /> : p.style ? <span dangerouslySetInnerHTML={{ __html: posterSVG(p) }} /> : null}</td>
                  <td><Link to={`/admin/products/${p.id}`}>{p.name}</Link><br /><span className="fine">{p.id}</span></td>
                  <td>{TYPES[p.type]}</td><td>{THEMES[p.theme]?.name}</td><td>{p.sold}</td><td>{p.active ? 'Yes' : 'Hidden'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function ProductForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const nav = useNavigate();
  const [list] = useLoad('/admin/products');
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!list) return;
    const p = isNew ? null : list.find((x) => x.id === id);
    setF(p
      ? { ...p, art: { style: p.style || '', pal: p.pal || 'night', words: p.words || '', num: p.num || '' }, fillsText: (p.fills || []).join(', ') }
      : { type: 'poster', name: '', theme: 'motivation', image: null, art: { style: 'quote', pal: 'night', words: '', num: '' }, pieces: 3, frame: 'black', layout: 'starter', fillsText: '', active: true });
  }, [list, id, isNew]);
  if (!list || !f) return <p className="loading">Loading…</p>;
  if (!isNew && !list.find((x) => x.id === id)) return <p className="notice">No product with that id. <Link to="/admin/products">All products</Link></p>;

  const set = (k, v) => setF({ ...f, [k]: v });
  const setArt = (k, v) => setF({ ...f, art: { ...f.art, [k]: v } });
  const upload = async (file) => {
    if (!file) return;
    setMsg('Uploading…');
    try {
      set('image', (await uploadPhoto(file)).url);
      setMsg('');
    } catch (e) {
      setMsg(e.message);
    }
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    const body = {
      type: f.type, name: f.name, theme: f.theme, image: f.image || null, active: f.active,
      art: f.art.style ? f.art : null, pieces: Number(f.pieces), frame: f.frame, layout: f.layout,
      fills: f.fillsText.split(/[\s,]+/).filter(Boolean),
    };
    try {
      const p = await api(isNew ? '/admin/products' : `/admin/products/${id}`, { method: isNew ? 'POST' : 'PUT', body });
      if (isNew) nav(`/admin/products/${p.id}`, { replace: true });
      setMsg('Saved.');
    } catch (x) {
      setMsg(x.message);
    } finally {
      setBusy(false);
    }
  };
  const preview = { id: f.id || 'preview', name: f.name || 'Preview', ...f.art, no: f.no || 0, words: (f.art.words || f.name || 'PREVIEW').toUpperCase() };

  return (
    <>
      <p><Link to="/admin/products">All products</Link></p>
      <h1>{isNew ? 'Add a product' : f.name}</h1>
      <form className="adm-cols" onSubmit={save}>
        <section className="panel adm-form">
          <div className="field"><label htmlFor="p-type">Type</label>
            <select id="p-type" value={f.type} disabled={!isNew} onChange={(e) => set('type', e.target.value)}>
              {Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="p-name">Name</label><input id="p-name" value={f.name} onChange={(e) => set('name', e.target.value)} required /></div>
          <div className="field"><label htmlFor="p-theme">Theme</label>
            <select id="p-theme" value={f.theme} onChange={(e) => set('theme', e.target.value)}>{Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.name}</option>)}</select>
          </div>
          {f.type === 'split' && (
            <div className="field"><label htmlFor="p-pieces">Panels</label>
              <select id="p-pieces" value={f.pieces} onChange={(e) => set('pieces', e.target.value)}>{[3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
            </div>
          )}
          {f.type === 'framed' && (
            <div className="field"><label htmlFor="p-frame">Comes in this frame</label>
              <select id="p-frame" value={f.frame} onChange={(e) => set('frame', e.target.value)}>{FRAMES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            </div>
          )}
          {f.type === 'pack' ? (
            <>
              <div className="field"><label htmlFor="p-layout">Wall layout</label>
                <select id="p-layout" value={f.layout} onChange={(e) => set('layout', e.target.value)}>{Object.entries(LAYOUTS).map(([k, l]) => <option key={k} value={k}>{l.name}</option>)}</select>
              </div>
              <div className="field"><label htmlFor="p-fills">Poster ids, one per spot, in order</label>
                <textarea id="p-fills" value={f.fillsText} onChange={(e) => set('fillsText', e.target.value)} />
                <span className="hint">Leave empty to fill it from the theme’s posters.</span>
              </div>
            </>
          ) : (
            <>
              <div className="field"><label htmlFor="p-image">Artwork image (JPG, PNG or WebP, at print size)</label>
                <input id="p-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files[0])} />
                {f.image && <span className="hint">Using {f.image} <button type="button" className="link-btn" onClick={() => set('image', null)}>Remove</button></span>}
              </div>
              <fieldset className="adm-art" disabled={Boolean(f.image)}>
                <legend>Or draw it in code{f.image ? ' (the image is used instead)' : ''}</legend>
                <div className="field"><label htmlFor="p-style">Style</label>
                  <select id="p-style" value={f.art.style} onChange={(e) => setArt('style', e.target.value)}>{Object.keys(STYLES).map((s) => <option key={s}>{s}</option>)}</select>
                </div>
                <div className="field"><label htmlFor="p-pal">Colours</label>
                  <select id="p-pal" value={f.art.pal} onChange={(e) => setArt('pal', e.target.value)}>{Object.keys(PALETTES).map((s) => <option key={s}>{s}</option>)}</select>
                </div>
                <div className="field"><label htmlFor="p-words">Words on the poster</label><input id="p-words" value={f.art.words} onChange={(e) => setArt('words', e.target.value)} placeholder="Uses the name if empty" /></div>
                <div className="field"><label htmlFor="p-num">Big number (racing style)</label><input id="p-num" value={f.art.num || ''} maxLength={3} onChange={(e) => setArt('num', e.target.value)} /></div>
              </fieldset>
            </>
          )}
          <label className="check"><input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} /> Shown in the shop</label>
          {msg && <p className="notice" role="status">{msg}</p>}
          <button type="submit" className="btn btn-violet" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </section>
        {f.type !== 'pack' && (
          <section className="panel">
            <h2>Preview</h2>
            <div className="adm-preview">{f.image ? <div className="paper"><img src={f.image} alt="" /></div> : f.art.style && <div className="paper" dangerouslySetInnerHTML={{ __html: posterSVG(preview) }} />}</div>
          </section>
        )}
      </form>
    </>
  );
}

/* ---- prices ---- */

const PRICE_LABELS = {
  poster: 'Posters by size: price, listed price', frameAdd: 'A frame adds, by size', matAdd: 'A white mat adds',
  split: 'Split posters: by panels, then size', layouts: 'Walls and wall packs: price, listed price', photoPerSpot: 'Each of the customer’s photos in a wall adds',
  photoFrame: 'Photo in a frame, by size: price, listed price', photoPosterAdd: 'A photo poster costs the poster price plus',
  retro: 'Retro prints, by pack', retroA6Add: 'A6 retro prints add, by pack', addons: 'Add-ons: price, listed price',
  shipping: 'Delivery and payment',
};
const SHIP_LABELS = { freeAbove: 'Free delivery above', fee: 'Delivery fee', codFee: 'Cash on delivery fee', prepaidOff: 'Online payment discount, %' };

function PriceInputs({ value, onChange, path }) {
  if (typeof value === 'number') {
    return <input type="number" min="0" step="1" value={value} aria-label={path} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />;
  }
  if (Array.isArray(value)) {
    return <span className="adm-pair">{value.map((v, i) => <PriceInputs key={i} value={v} path={`${path} ${i ? 'listed price' : 'price'}`} onChange={(x) => onChange(value.map((y, j) => (j === i ? x : y)))} />)}</span>;
  }
  return (
    <div className="adm-prices">
      {Object.entries(value).map(([k, v]) => (
        <label key={k}><span>{SHIP_LABELS[k] || LAYOUTS[k]?.name || SIZES[k]?.label || (/^\d+$/.test(k) ? `${k} ${path === 'split' ? 'panels' : 'prints'}` : k)}</span><PriceInputs value={v} path={`${path} ${k}`} onChange={(x) => onChange({ ...value, [k]: x })} /></label>
      ))}
    </div>
  );
}

function Prices() {
  const [p, err, , setP] = useLoad('/admin/prices');
  const [msg, setMsg] = useState('');
  if (err) return <p className="notice">{err}</p>;
  if (!p) return <p className="loading">Loading…</p>;
  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      setP(await api('/admin/prices', { method: 'PUT', body: p }));
      setMsg('Saved. The shop shows the new prices from the next page load.');
    } catch (x) {
      setMsg(x.message);
    }
  };
  return (
    <>
      <h1>Prices</h1>
      <p className="fine">Whole rupees. The listed price is the struck-through one; a price can never be above it.</p>
      <form onSubmit={save} className="adm-price-form">
        {Object.keys(DEFAULT_PRICES).map((k) => (
          <section className="panel" key={k}>
            <h2>{PRICE_LABELS[k] || k}</h2>
            <PriceInputs value={p[k]} path={k} onChange={(v) => setP({ ...p, [k]: v })} />
          </section>
        ))}
        <div className="adm-save">
          <button type="submit" className="btn btn-violet">Save prices</button>
          {msg && <p className="notice" role="status">{msg}</p>}
        </div>
      </form>
    </>
  );
}

/* ---- help requests ---- */

function Requests() {
  const [status, setStatus] = useState('open');
  const [list, err, load] = useLoad(`/admin/requests?status=${status}`);
  const flip = async (r) => {
    await api(`/admin/requests/${r.id}`, { method: 'PATCH', body: { status: r.status === 'open' ? 'closed' : 'open' } });
    load();
  };
  return (
    <>
      <h1>Help requests</h1>
      <div className="chips" role="group" aria-label="Status" style={{ marginBottom: 16 }}>
        {[['open', 'Open'], ['closed', 'Closed'], ['', 'All']].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={status === k} onClick={() => setStatus(k)}>{l}</button>)}
      </div>
      {err && <p className="notice">{err}</p>}
      {list && (list.length ? (
        <ul className="adm-requests">
          {list.map((r) => (
            <li className="panel" key={r.id}>
              <p><b>{r.ref}</b> · {r.reason} · <Link to={`/admin/orders/${r.order_number}`}>{r.order_number}</Link> · +91 {r.phone} · <span className="fine">{when(r.created_at)}</span></p>
              <p>{r.message}</p>
              {r.photos.length > 0 && <p className="adm-files-row">{r.photos.map((u, i) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={`Photo ${i + 1}`} /></a>)}</p>}
              <button type="button" className="btn btn-line btn-sm" onClick={() => flip(r)}>{r.status === 'open' ? 'Mark as done' : 'Open again'}</button>
            </li>
          ))}
        </ul>
      ) : <p className="fine">Nothing here.</p>)}
    </>
  );
}
