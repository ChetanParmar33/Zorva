import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BRAND, THEMES, TYPES, SIZES, POSTER_SIZES, SPLIT_SIZES, FRAMES, layoutGeom, cmToFt, sizeCount, DELIVERY_DAYS } from '@shared/catalog.js';
import { PIN } from '@shared/india.js';
import { priceLine } from '@shared/pricing.js';
import { useStore } from '../store.jsx';
import { money, deliveryBy } from '../lib.js';
import { Icon, Radios, Stepper } from '../components/Ui.jsx';
import { Paper, Frame, Split, Wall, ProductCard } from '../components/Art.jsx';
import NotFound from './NotFound.jsx';

const ROOM_CM = 220; // the wall in the preview is 220 cm wide, so sizes show to scale

export default function Product() {
  const { id } = useParams();
  const { catalog, find } = useStore();
  const p = find(id);
  if (!p) return <NotFound title="We could not find that design" text="It may have been renamed or is no longer sold." />;
  return <ProductView key={p.id} p={p} catalog={catalog} find={find} />;
}

function ProductView({ p, catalog, find }) {
  const { cart, toast } = useStore();
  const nav = useNavigate();
  const [size, setSize] = useState('A4');
  const [frame, setFrame] = useState(p.type === 'framed' ? p.frame : null);
  const [lastFrame, setLastFrame] = useState(p.frame || 'black');
  const [mat, setMat] = useState(false);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState('room');
  const [pin, setPin] = useState('');
  const [pinMsg, setPinMsg] = useState(null);
  useEffect(() => {
    document.title = `${p.name} | ${BRAND.name}`;
  }, [p.name]);

  const isPoster = p.type === 'poster' || p.type === 'framed';
  const lineFor = (s = size) =>
    p.type === 'pack' ? { kind: 'pack', productId: p.id, qty }
      : p.type === 'split' ? { kind: 'split', productId: p.id, size: s, qty }
        : { kind: 'poster', productId: p.id, size: s, frame, mat, qty };
  const priced = priceLine(lineFor(), catalog.prices, find);
  const g = p.type === 'pack' ? layoutGeom(p.layout) : null;
  const sizes = p.type === 'split' ? SPLIT_SIZES : POSTER_SIZES;

  const related = useMemo(
    () => catalog.products.filter((x) => x.id !== p.id && x.theme === p.theme && x.name !== p.name.replace(', framed', '')).sort((a, b) => b.sold - a.sold).slice(0, 4),
    [catalog.products, p],
  );

  const pickFinish = (v) => {
    if (v === 'framed') setFrame(frame || lastFrame);
    else {
      if (frame) setLastFrame(frame);
      setFrame(null);
      setMat(false);
    }
  };
  const add = (go) => {
    cart.add(lineFor(), { open: !go });
    if (go) nav('/cart');
    else toast(`${p.name} added to cart`);
  };
  const checkPin = (e) => {
    e.preventDefault();
    if (!PIN.test(pin.trim())) return setPinMsg({ ok: false, text: 'Enter a 6-digit pin code, like 560001.' });
    const remote = /^(79|18|19|744|737)/.test(pin);
    setPinMsg({ ok: true, text: remote ? `Delivers to ${pin} by ${deliveryBy(DELIVERY_DAYS.online + 3)}. Remote pin codes take a few extra days.` : `Delivers to ${pin} by ${deliveryBy(DELIVERY_DAYS.online)}. Cash on delivery available.` });
  };

  /* the artwork as chosen */
  const art = p.type === 'split' ? <Split p={p} /> : frame ? <Frame frame={frame} mat={mat} p={p} /> : <Paper p={p} />;
  const z = SIZES[size];
  const widthCm = p.type === 'split' ? p.pieces * z.w + (p.pieces - 1) * 1.5 : z.w + (frame ? 5 + (mat ? 8 : 0) : 0);
  const scaleLabel = p.type === 'split' ? `${p.pieces} × ${z.label}, ${widthCm.toFixed(0)} cm wide` : `${z.label}, ${z.w} × ${z.h} cm${frame ? ' plus frame' : ''}`;
  const off = Math.round((1 - priced.unit / priced.mrp) * 100);

  return (
    <>
      <div className="wrap page-head" style={{ paddingBottom: 20 }}>
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span><Link to={`/shop?type=${p.type}`}>{TYPES[p.type]}</Link>
          <span aria-hidden="true">/</span><Link to={`/shop?theme=${p.theme}`}>{THEMES[p.theme].name}</Link>
        </nav>
      </div>
      <div className="wrap pdp">
        <div className="pdp-media">
          {p.type === 'pack' ? (
            <>
              <div className="wallscape" style={{ '--maxh': '520px', minHeight: 380 }}><Wall layout={p.layout} fills={p.fills} /></div>
              <p className="fine" style={{ marginTop: 10 }}>Shown as it goes up: {g.slots.length} pieces, about {cmToFt(g.W)} ft wide and {cmToFt(g.H)} ft tall.</p>
            </>
          ) : (
            <>
              <div className="view-toggle" role="group" aria-label="Preview">
                <button type="button" aria-pressed={view === 'room'} onClick={() => setView('room')}>On a wall, to scale</button>
                <button type="button" aria-pressed={view === 'flat'} onClick={() => setView('flat')}>Close up</button>
              </div>
              {view === 'flat' ? (
                <div className="room room-flat" style={{ padding: p.type === 'split' ? '0 7%' : '10% 24%' }}><div style={{ width: '100%' }}>{art}</div></div>
              ) : (
                <div className="room" role="img" aria-label={`${p.name} at ${scaleLabel}, shown to scale above a 110 cm desk`}>
                  <div className="room-floor" />
                  <div className="room-desk"><div className="top" /><div className="leg l" /><div className="leg r" /></div>
                  <div className="room-plant" aria-hidden="true"><div className="leaf" /><div className="leaf" /><div className="leaf" /><div className="pot" /></div>
                  <div className="room-art" style={{ width: `${((widthCm / ROOM_CM) * 100).toFixed(2)}%` }}>{art}</div>
                  <span className="room-scale">{scaleLabel}</span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="pdp-info">
          <div><h1>{p.name}</h1><p className="pdp-rating"><Link to={`/shop?theme=${p.theme}`}>{THEMES[p.theme].name}</Link></p></div>
          <div>
            <div className="pdp-price">
              <b>{money(priced.unit * qty)}</b><s>{money(priced.mrp * qty)}</s>{off > 0 && <span className="save-tag">Save {off}%</span>}
              {qty > 1 && <span className="fine">{money(priced.unit)} each</span>}
            </div>
            <p className="fine" style={{ marginTop: 6 }}>Inclusive of all taxes. Free delivery above {money(catalog.prices.shipping.freeAbove)}.</p>
          </div>

          {p.type === 'pack' ? (
            <>
              <div className="opt">
                <p className="label">What is in the box</p>
                <table className="pack-table">
                  <thead><tr><th>Size</th><th>Each</th><th>Pieces</th></tr></thead>
                  <tbody>
                    {Object.entries(sizeCount(p.layout)).sort((a, b) => SIZES[b[0]].w - SIZES[a[0]].w).map(([s, n]) => (
                      <tr key={s}><td>{s}</td><td className="spec">{SIZES[s].w} × {SIZES[s].h} cm</td><td>× {n}</td></tr>
                    ))}
                  </tbody>
                  <tfoot><tr><td>Whole wall</td><td className="spec">{cmToFt(g.W)} × {cmToFt(g.H)} ft</td><td>{g.slots.length}</td></tr></tfoot>
                </table>
                <p className="fine">Also in the box: a printed layout guide and 100 glue dots.</p>
              </div>
              <Link className="btn btn-line" to={`/build?pack=${p.id}`}>Change any poster in this wall</Link>
            </>
          ) : (
            <div className="opt">
              <p className="label" id="size-label">Size{p.type === 'split' && <span> of each panel</span>}</p>
              <Radios className="size-grid" aria-labelledby="size-label" value={size} onChange={setSize} itemClass="size"
                items={sizes.map((s) => {
                  const dims = `${SIZES[s].w} × ${SIZES[s].h} cm${p.type === 'split' ? ' each' : ''}`;
                  const u = priceLine(lineFor(s), catalog.prices, find).unit;
                  return { value: s, label: `${SIZES[s].label}, ${dims}, ${money(u)}`, content: <><b>{SIZES[s].label}</b><span className="spec">{dims}</span><span className="p">{money(u)}</span><i className="size-glyph" style={{ '--w': SIZES[s].w, '--h': SIZES[s].h }} /></> };
                })} />
            </div>
          )}

          {p.type === 'poster' && (
            <div className="opt">
              <p className="label" id="finish-label">Finish</p>
              <Radios className="seg" aria-labelledby="finish-label" value={frame ? 'framed' : 'poster'} onChange={pickFinish}
                items={[{ value: 'poster', content: 'Poster only' }, { value: 'framed', content: 'Framed' }]} />
            </div>
          )}
          {isPoster && frame && (
            <div className="opt">
              <p className="label" id="frame-label">Frame <span>{FRAMES.find((f) => f.id === frame).name}</span></p>
              <Radios className="swatches" aria-labelledby="frame-label" value={frame} onChange={(v) => { setFrame(v); setLastFrame(v); }}
                items={FRAMES.map((f) => ({ value: f.id, frame: f.id, label: f.name, className: 'swatch' }))} />
              <label className="check"><input type="checkbox" checked={mat} onChange={(e) => setMat(e.target.checked)} /> Add a white mat (+{money(catalog.prices.matAdd)})</label>
            </div>
          )}

          <div className="opt">
            <p className="label" id="qty-label">Quantity</p>
            <Stepper large value={qty} onChange={setQty} label="Quantity" />
          </div>
          <div className="buy-row">
            <button type="button" className="btn btn-dark" onClick={() => add(false)}>Add to cart</button>
            <button type="button" className="btn btn-violet" onClick={() => add(true)}>Buy now</button>
          </div>
          <div className="deliver">
            <p><Icon name="truck" /><span>Order today, get it by <b>{deliveryBy(DELIVERY_DAYS.online)}</b></span></p>
            <form onSubmit={checkPin} noValidate>
              <label className="sr-only" htmlFor="pin">Your pin code</label>
              <input id="pin" inputMode="numeric" maxLength={6} placeholder="Enter pin code" autoComplete="postal-code" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
              <button type="submit" className="btn btn-line btn-sm">Check</button>
            </form>
            <p className={`msg${pinMsg ? (pinMsg.ok ? ' ok' : ' bad') : ''}`} role="status">{pinMsg?.text}</p>
          </div>
          <div className="acc">
            <details open><summary>Paper and print</summary><div>
              <p>Printed on 300 GSM matte paper with archival inks, so colours stay true for years and there is no glare from lights.</p>
              <p>{p.type === 'split' ? 'Each panel is a separate sheet. Leave about 1.5 cm between panels.' : 'A thin white border is added so the design is not cut while trimming.'}</p>
              {isPoster && <p>Frames are 2.5 cm wide engineered wood with a shatter-safe acrylic front, and come with adhesive hooks.</p>}
            </div></details>
            <details><summary>Packaging</summary><div><p>Posters ship flat in a rigid box, or rolled in a thick tube for larger orders. Frames travel with corner guards and bubble wrap.</p></div></details>
            <details><summary>Delivery</summary><div><p>Printed and packed within 48 hours. Prepaid orders arrive in 3 to 6 working days, cash on delivery in 7 to 10.</p></div></details>
            <details><summary>Damage and replacement</summary><div><p>If it arrives damaged, wrong or missing, raise a request within 48 hours of delivery with an unboxing video. We send a replacement first.</p></div></details>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="band band-white" aria-labelledby="related-title">
          <div className="wrap">
            <div className="sec-head"><div><h2 id="related-title">More {THEMES[p.theme].name.toLowerCase()} designs</h2></div><Link className="see-all" to={`/shop?theme=${p.theme}`}>See all</Link></div>
            <div className="grid">{related.map((x) => <ProductCard key={x.id} p={x} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
