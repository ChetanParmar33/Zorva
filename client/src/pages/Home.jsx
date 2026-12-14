import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { THEMES, LAYOUTS, FRAMES, SAMPLE_PHOTOS, layoutGeom, cmToFt, themeFill } from '@shared/catalog.js';
import { useStore } from '../store.jsx';
import { money } from '../lib.js';
import { Icon, Radios, useInView } from '../components/Ui.jsx';
import { Pane, Paper, Frame, Split, Wall, Media, ProductCard, PHOTO_PRODUCTS, cardPrice } from '../components/Art.jsx';

const HERO_LAYOUT = 'feature';
const HERO_THEMES = ['space', 'drive', 'motivation', 'divine', 'retro', 'calm'];
const LAYOUT_KEYS = Object.keys(LAYOUTS);
const MAX_SLOTS = Math.max(...LAYOUT_KEYS.map((k) => layoutGeom(k).slots.length));
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Home() {
  const { catalog } = useStore();
  const posters = useMemo(() => catalog.products.filter((p) => p.type === 'poster'), [catalog.products]);
  const best = useMemo(() => catalog.products.filter((p) => p.type !== 'pack').sort((a, b) => b.sold - a.sold).slice(0, 8), [catalog.products]);
  const s = catalog.prices.shipping;
  return (
    <>
      <Hero posters={posters} />
      <section className="slug" aria-label="Good to know">
        <ul className="wrap">
          <li>Posters from {money(catalog.prices.poster.A5[0])}</li>
          <li>Printed and packed in 48 hours</li>
          <li>Free delivery above {money(s.freeAbove)}</li>
          <li>Cash on delivery across India</li>
          <li>Free replacement if it arrives damaged</li>
        </ul>
      </section>
      <Moods posters={posters} />
      <Packs />
      <Builder posters={posters} />
      <section className="band duo-band" aria-label="Frames and split posters">
        <div className="wrap duo"><Frames posters={posters} /><Splits /></div>
      </section>
      <Photos />
      <section className="band best-band" aria-labelledby="best-title">
        <div className="wrap">
          <div className="sec-head"><h2 id="best-title">Bestsellers</h2><Link className="see-all" to="/shop">See all designs</Link></div>
          <div className="grid">{best.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>
      </section>
      <Process />
      <section className="band faq-band" aria-labelledby="faq-title">
        <div className="wrap faq-grid">
          <div className="faq-head">
            <h2 id="faq-title">Before you order</h2>
            <p>Still not sure? Ask on the <Link to="/help#help">Help page</Link> and a person from our team replies within 24 hours.</p>
          </div>
          <Faq />
        </div>
      </section>
    </>
  );
}

/* ---- the first screen: a wall at night, posters pasted up, a light that follows the pointer ---- */

function Hero({ posters }) {
  const { catalog } = useStore();
  const [theme, setTheme] = useState('space');
  const ref = useRef();
  const g = layoutGeom(HERO_LAYOUT);
  const fills = useMemo(() => themeFill(posters, theme, g.slots.length), [posters, theme, g.slots.length]);

  useEffect(() => {
    const el = ref.current;
    if (reduced() || window.matchMedia('(pointer: coarse)').matches) return;
    let raf = 0;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--lx', x.toFixed(3));
        el.style.setProperty('--ly', y.toFixed(3));
      });
    };
    el.addEventListener('pointermove', move);
    return () => {
      el.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="hero" ref={ref} aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1 id="hero-title" className="display">
            <span className="ln"><span>Put something</span></span> <span className="ln"><span>on that wall.</span></span>
          </h1>
          <p className="hero-sub">Posters, split sets, frames and prints of your own photos. Printed on thick 300 GSM matte paper within 48 hours and delivered across India, cash on delivery too.</p>
          <div className="cta-row">
            <Link className="btn btn-violet btn-lg" to="/build">Build your wall</Link>
            <Link className="btn btn-ghost btn-lg" to="/shop?type=pack">See ready walls</Link>
          </div>
        </div>
        <div className="hero-wall"><Wall layout={HERO_LAYOUT} fills={fills} animate /></div>
        <div className="hero-dial">
          <p className="dial-label" id="mood-label">Try a mood on this wall</p>
          <div className="dial-chips" role="group" aria-labelledby="mood-label">
            {HERO_THEMES.map((t) => (
              <button key={t} type="button" className="tag" aria-pressed={t === theme} onClick={() => setTheme(t)}>{THEMES[t].name}</button>
            ))}
          </div>
          <p className="dial-caption" aria-live="polite">
            <b>{THEMES[theme].name} on a feature wall</b> {g.slots.length} posters, {cmToFt(g.W)} × {cmToFt(g.H)} ft, {money(catalog.prices.layouts[HERO_LAYOUT][0])}
          </p>
          <Link className="text-link on-dark" to={`/build?layout=${HERO_LAYOUT}&theme=${theme}`}>Make this wall mine <Icon name="arrow" size={18} /></Link>
        </div>
      </div>
    </section>
  );
}

/* ---- the themes as a big index; pointing at one fans out its posters ---- */

function Moods({ posters }) {
  const keys = Object.keys(THEMES);
  const [mood, setMood] = useState(keys[0]);
  const own = (k) => posters.filter((p) => p.theme === k);
  return (
    <section className="band moods" aria-labelledby="moods-title">
      <div className="wrap moods-grid">
        <div className="moods-side">
          <h2 id="moods-title">Start with a mood</h2>
          <p className="lede">Every design is our own, printed in four sizes from A5 to 13 × 19 inches.</p>
          <div className="mood-preview" aria-hidden="true">
            <div className="mood-fan" key={mood}>{own(mood).slice(0, 3).map((p, i) => <Paper key={p.id} p={p} style={{ '--i': i }} />)}</div>
          </div>
        </div>
        <ul className="mood-list">
          {keys.map((k) => {
            const list = own(k);
            return (
              <li key={k}>
                <Link className="mood" to={`/shop?theme=${k}`} data-on={k === mood || undefined}
                  onPointerEnter={() => setMood(k)} onFocus={() => setMood(k)}>
                  <span className="mood-name">{THEMES[k].name}</span>
                  <span className="mood-blurb">{THEMES[k].blurb}</span>
                  <span className="mood-n">{list.length} designs</span>
                  <span className="mood-thumbs" aria-hidden="true">{list.slice(0, 3).map((p) => <Paper key={p.id} p={p} />)}</span>
                  <Icon name="arrow" size={26} />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---- ready-made walls on a rail ---- */

function Packs() {
  const { catalog } = useStore();
  const rail = useRef();
  const go = (d) => rail.current.scrollBy({ left: d * rail.current.clientWidth * 0.8, behavior: reduced() ? 'auto' : 'smooth' });
  return (
    <section className="band packs" aria-labelledby="packs-title">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 id="packs-title">Whole walls, in one box</h2>
            <p className="lede">Each pack comes with a printed layout guide and glue dots, so it goes up in under an hour.</p>
          </div>
          <div className="rail-nav">
            <button type="button" className="round-btn" aria-label="Scroll back" onClick={() => go(-1)}><Icon name="left" /></button>
            <button type="button" className="round-btn" aria-label="Scroll on" onClick={() => go(1)}><Icon name="right" /></button>
          </div>
        </div>
        <div className="rail" ref={rail}>{catalog.products.filter((p) => p.type === 'pack').map((p) => <ProductCard key={p.id} p={p} />)}</div>
        <Link className="see-all" to="/shop?type=pack">See all wall packs</Link>
      </div>
    </section>
  );
}

/* ---- the builder, shown working: a wall above a sofa that moves between layouts, to scale ---- */

const ROOM = { W: 230, H: 200, artBottom: 108 }; // cm of wall shown; the art's lower edge, from the top
const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;

function RoomWall({ layout, fills }) {
  const { find } = useStore();
  const g = layoutGeom(layout);
  const x0 = (ROOM.W - g.W) / 2;
  const y0 = ROOM.artBottom - g.H;
  return (
    <div className="room-stage" role="img" aria-label={`${LAYOUTS[layout].name}: ${g.slots.length} posters, ${cmToFt(g.W)} by ${cmToFt(g.H)} feet, above a three-seater sofa`}>
      <div className="room-glow" style={{ left: pct(x0 + g.W / 2, ROOM.W) }} />
      {Array.from({ length: MAX_SLOTS }, (_, i) => {
        const sl = g.slots[i];
        const style = sl
          ? { left: pct(x0 + sl.x, ROOM.W), top: pct(y0 + sl.y, ROOM.H), width: pct(sl.w, ROOM.W), height: pct(sl.h, ROOM.H), '--i': i }
          : { left: '50%', top: pct(y0 + g.H / 2, ROOM.H), width: 0, height: 0, opacity: 0, '--i': i };
        const p = find(fills[i]);
        return p ? <Pane key={i} className="mslot" style={style} p={p} /> : <div key={i} className="mslot" style={style} />;
      })}
      <div className="dim dim-w" style={{ left: pct(x0, ROOM.W), width: pct(g.W, ROOM.W), top: pct(y0 - 8, ROOM.H) }}><span>{cmToFt(g.W)} ft</span></div>
      <div className="dim dim-h" style={{ left: pct(x0 + g.W + 7, ROOM.W), top: pct(y0, ROOM.H), height: pct(g.H, ROOM.H) }}><span>{cmToFt(g.H)} ft</span></div>
      <div className="sofa"><i /></div>
    </div>
  );
}

function Builder({ posters }) {
  const { catalog } = useStore();
  const [layout, setLayout] = useState('starter');
  const [auto, setAuto] = useState(true);
  const [ref, live] = useInView({ once: false, threshold: 0.35 });
  const fills = useMemo(() => themeFill(posters, 'retro', MAX_SLOTS), [posters]);
  useEffect(() => {
    if (!auto || !live || reduced()) return;
    const t = setInterval(() => setLayout((k) => LAYOUT_KEYS[(LAYOUT_KEYS.indexOf(k) + 1) % LAYOUT_KEYS.length]), 3000);
    return () => clearInterval(t);
  }, [auto, live]);
  const pick = (k) => {
    setLayout(k);
    setAuto(false);
  };
  const g = layoutGeom(layout);
  return (
    <section className="band builder-band" aria-labelledby="build-title">
      <div className="wrap builder-teaser">
        <div className="bt-copy">
          <h2 id="build-title">Or build it spot by spot</h2>
          <ol className="steps">
            <li><b>Pick a layout</b><span>Six layouts from 5 to 22 pieces, measured in feet so you know it fits.</span></li>
            <li><b>Fill every spot</b><span>Our designs, your own photos, or a whole mood in one tap.</span></li>
            <li><b>We print and ship</b><span>Printed in 48 hours, packed flat, at your door in 3 to 6 days.</span></li>
          </ol>
          <Link className="btn btn-violet btn-lg" to={`/build?layout=${layout}&theme=retro`}>Start with the {LAYOUTS[layout].name.toLowerCase()}</Link>
        </div>
        <div className={`bt-stage${auto && live ? ' is-auto' : ''}`} ref={ref}>
          <RoomWall layout={layout} fills={fills} />
          <div className="bt-bar">
            <Radios className="layout-pick" aria-label="Wall layout" value={layout} onChange={pick} itemClass="lp"
              items={LAYOUT_KEYS.map((k) => ({
                value: k, label: `${LAYOUTS[k].name}, ${layoutGeom(k).slots.length} pieces, ${money(catalog.prices.layouts[k][0])}`,
                content: <><b>{LAYOUTS[k].name.replace(' wall', '').replace(' grid', '')}</b><span>{layoutGeom(k).slots.length} pieces</span></>,
              }))} />
            <button type="button" className="play-btn" onClick={() => setAuto(!auto)} aria-pressed={!auto}>{auto ? 'Pause' : 'Play'}</button>
          </div>
          <p className="bt-caption"><b>{LAYOUTS[layout].name}</b> {LAYOUTS[layout].note}. {g.slots.length} posters for {money(catalog.prices.layouts[layout][0])}.</p>
        </div>
      </div>
    </section>
  );
}

/* ---- frames: the frame leans toward the pointer ---- */

function Frames({ posters }) {
  const { catalog, find } = useStore();
  const [frame, setFrame] = useState('oak');
  const [mat, setMat] = useState(true);
  const ref = useRef();
  const p = find('sunset-1984') || posters[0];
  const tilt = (e) => {
    if (e.pointerType !== 'mouse' || reduced()) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--rx', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    ref.current.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
  };
  const rest = () => {
    ref.current.style.setProperty('--rx', 0);
    ref.current.style.setProperty('--ry', 0);
  };
  return (
    <article className="duo-tile frames-tile" aria-labelledby="frames-title">
      <div className="tilt-stage" ref={ref} onPointerMove={tilt} onPointerLeave={rest}>{p && <Frame frame={frame} mat={mat} p={p} />}</div>
      <div className="duo-copy">
        <h2 id="frames-title">Framed and ready for the hook</h2>
        <p>A shatter-safe acrylic front, light enough for adhesive hooks. Five finishes, with or without a white mat.</p>
        <div className="frame-opts">
          <Radios className="swatches" aria-label="Frame finish" value={frame} onChange={setFrame}
            items={FRAMES.map((f) => ({ value: f.id, frame: f.id, label: f.name, className: 'swatch' }))} />
          <label className="check"><input type="checkbox" checked={mat} onChange={(e) => setMat(e.target.checked)} /> White mat</label>
        </div>
        <p className="fine">{FRAMES.find((f) => f.id === frame).name}. A4 framed from {money(catalog.prices.poster.A4[0] + catalog.prices.frameAdd.A4)}.</p>
        <div className="cta-row">
          <Link className="btn btn-dark" to="/shop?type=framed">Shop framed posters</Link>
          <Link className="btn btn-line" to="/photos?mode=frame">Frame your own photo</Link>
        </div>
      </div>
    </article>
  );
}

/* ---- split posters: the picture comes apart into its panels when it scrolls into view ---- */

function Splits() {
  const { catalog, find } = useStore();
  const splits = catalog.products.filter((p) => p.type === 'split').sort((a, b) => b.sold - a.sold);
  const counts = [...new Set(splits.map((p) => p.pieces))].sort();
  const [n, setN] = useState(counts[0]);
  const [ref, seen] = useInView({ threshold: 0.5 });
  const p = splits.find((x) => x.pieces === n);
  if (!p) return null;
  return (
    <article className="duo-tile splits-tile" aria-labelledby="splits-title">
      <div className={`split-stage${seen ? ' is-in' : ''}`} ref={ref}><Split p={p} /></div>
      <div className="duo-copy">
        <h2 id="splits-title">One picture, cut into panels</h2>
        <p>Each panel is its own sheet. Hang them 1.5 cm apart and the picture carries on across the gaps.</p>
        <Radios className="seg seg-dark" aria-label="Number of panels" value={n} onChange={setN}
          items={counts.map((c) => ({ value: c, content: `${c} panels` }))} />
        <p className="fine">{p.name}, from {money(cardPrice(p, catalog.prices, find).price)} for the set.</p>
        <div className="cta-row"><Link className="btn btn-light" to="/shop?type=split">Shop split posters</Link></div>
      </div>
    </article>
  );
}

/* ---- your photos: prints on a string of fairy lights, a frame, a poster ---- */

const CORD = (t) => (1 - t) ** 2 * 4 + 2 * (1 - t) * t * 30 + t ** 2 * 4; // the sag of the string, 0..20 of its box

function PhotoString({ urls }) {
  const n = urls.length;
  return (
    <div className="pstring" aria-hidden="true">
      <svg className="cord" viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 4 Q50 30 100 4" /></svg>
      {Array.from({ length: 9 }, (_, i) => {
        const t = (i + 0.5) / 9;
        return <i className="bulb" key={i} style={{ left: `${t * 100}%`, top: `${(CORD(t) / 20) * 34}%` }} />;
      })}
      {urls.map((u, i) => {
        const t = (i + 0.5) / n;
        return <div className="pol" key={u} style={{ left: `${t * 100}%`, top: `${(CORD(t) / 20) * 34}%`, '--i': i }}><img src={u} alt="" /></div>;
      })}
    </div>
  );
}

function Photos() {
  const { catalog, find } = useStore();
  const [frame, poster, prints] = PHOTO_PRODUCTS;
  const from = (p) => money(cardPrice(p, catalog.prices, find).price);
  return (
    <section className="band photos-band" aria-labelledby="photos-title">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 id="photos-title">Your photos, on paper</h2>
            <p className="lede">Upload from your phone. We tell you before you order if a photo is too small to print sharp.</p>
          </div>
        </div>
        <div className="bento">
          <Link className="bento-tile bento-prints" to="/photos?mode=prints">
            <PhotoString urls={SAMPLE_PHOTOS.slice(0, 5)} />
            <div className="bento-copy">
              <h3>Retro prints</h3>
              <p>Polaroid-style prints for a string wall or a heart collage, in packs of 10, 20 or 50.</p>
              <p className="price"><span className="from">10 for</span> <b>{from(prints)}</b></p>
            </div>
          </Link>
          <Link className="bento-tile" to="/photos?mode=frame">
            <Media p={frame} />
            <div className="bento-copy"><h3>A photo in a frame</h3><p>Five finishes, five sizes, with or without a mat.</p><p className="price"><span className="from">From</span> <b>{from(frame)}</b></p></div>
          </Link>
          <Link className="bento-tile" to="/photos?mode=poster">
            <Media p={poster} />
            <div className="bento-copy"><h3>A photo as a poster</h3><p>Any photo, from A5 up to 13 × 19 inches.</p><p className="price"><span className="from">From</span> <b>{from(poster)}</b></p></div>
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---- how an order travels ---- */

function Process() {
  const [ref, seen] = useInView({ threshold: 0.4 });
  return (
    <section className="band process-band" aria-labelledby="process-title">
      <div className="wrap">
        <div className="sec-head"><h2 id="process-title">From our printer to your wall</h2></div>
        <ol className={`process${seen ? ' is-in' : ''}`} ref={ref}>
          <li><span className="stop"><Icon name="print" size={26} /></span><h3>Printed in 48 hours</h3><p>Every order is printed fresh on 300 GSM matte paper, then checked by hand for colour and cuts.</p></li>
          <li><span className="stop"><Icon name="box" size={26} /></span><h3>Packed to arrive flat</h3><p>Posters travel in a rigid flat box or a thick tube, frames in corner guards and bubble wrap.</p></li>
          <li><span className="stop"><Icon name="truck" size={26} /></span><h3>Delivered in 3 to 6 days</h3><p>Track it on our Help page with your order number. Cash on delivery takes 7 to 10 days.</p></li>
        </ol>
      </div>
    </section>
  );
}

export function Faq() {
  const { catalog } = useStore();
  const glue = catalog.prices.addons['glue-100'][0];
  return (
    <div className="faq">
      <details><summary>Are the posters self-adhesive?</summary><p>No. Each poster is a clean 300 GSM matte sheet. Put it up with glue dots or double-sided tape; a strip of 100 glue dots is {money(glue)} at checkout. Frames come with adhesive hooks.</p></details>
      <details><summary>How long does delivery take?</summary><p>We print and pack within 48 hours. Prepaid orders arrive in 3 to 6 working days, cash on delivery in 7 to 10. Remote pin codes can take a little longer.</p></details>
      <details><summary>Can I return a poster?</summary><p>Posters are printed for you, so we do not take returns for a change of mind. If something arrives damaged, wrong or missing, tell us within 48 hours of delivery with an unboxing video and we send a replacement.</p></details>
      <details><summary>Will it damage my wall paint?</summary><p>Glue dots come off cleanly from most emulsion paints. On fresh or textured paint, test one dot in a corner first.</p></details>
      <details><summary>What photos work best for printing?</summary><p>Photos straight from a phone camera are perfect. Screenshots and photos saved from WhatsApp lose detail; we warn you before you order if a photo is too small for the size you picked.</p></details>
      <details><summary>Can I get a GST invoice?</summary><p>Yes. Raise a request on the Help page with your GST number after ordering and we email the invoice within a day.</p></details>
    </div>
  );
}
