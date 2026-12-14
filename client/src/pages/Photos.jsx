import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SIZES, POSTER_SIZES, PHOTO_FRAME_SIZES, RETRO_PACKS, RETRO_SIZES, FRAMES, SAMPLE_PHOTOS, DELIVERY_DAYS } from '@shared/catalog.js';
import { priceLine } from '@shared/pricing.js';
import { useStore } from '../store.jsx';
import { money, deliveryBy, readPhoto, uploadPhoto, minPixels } from '../lib.js';
import { DropZone, Icon, Radios, Stepper } from '../components/Ui.jsx';

const MODES = { frame: 'Photo in a frame', poster: 'Photo as a poster', prints: 'Retro prints' };
const ZERO = '00000000-0000-0000-0000-000000000000';
const WALL_CM = 100; // the wall behind the photo is 100 cm wide, so sizes show to scale

export default function Photos() {
  const [params, setParams] = useSearchParams();
  const mode = MODES[params.get('mode')] ? params.get('mode') : 'frame';
  return (
    <>
      <div className="wrap page-head">
        <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Your photos</span></nav>
        <h1>Your photos, printed</h1>
        <p>Upload from your phone or computer and see it on the wall before you order.</p>
        <div className="tabs photo-tabs" role="tablist" aria-label="What to make">
          {Object.entries(MODES).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={k === mode} onClick={() => setParams({ mode: k }, { replace: true })}>{label}</button>
          ))}
        </div>
      </div>
      <div className="wrap custom">{mode === 'prints' ? <Prints /> : <Single key={mode} mode={mode} />}</div>
    </>
  );
}

/* ---- one photo, framed or as a poster ---- */

function Single({ mode }) {
  const { catalog, find, cart, toast } = useStore();
  const nav = useNavigate();
  const framed = mode === 'frame';
  const sizes = framed ? PHOTO_FRAME_SIZES : POSTER_SIZES;
  const [photo, setPhoto] = useState({ url: SAMPLE_PHOTOS[1], w: 1400, h: 1750, sample: 1 });
  const [size, setSize] = useState('A4');
  const [frame, setFrame] = useState('oak');
  const [mat, setMat] = useState(true);
  const [land, setLand] = useState(false);
  const [crop, setCrop] = useState({ x: 50, y: 50, zoom: 1 });
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const drag = useRef(null);

  const line = (s = size) => ({
    kind: framed ? 'photo-frame' : 'photo-poster', uploadId: photo.uploadId || ZERO, url: photo.url, size: s,
    frame: framed ? frame : null, mat: framed && mat, orientation: land ? 'landscape' : 'portrait', crop, qty,
  });
  const priced = priceLine(line(), catalog.prices, find);
  const z = SIZES[size];
  const need = minPixels(z);
  const sharp = Math.min(photo.w, photo.h) >= need;

  const choose = async (file) => {
    setErr('');
    let ph;
    try {
      ph = await readPhoto(file);
    } catch (e) {
      return setErr(e.message);
    }
    setBusy(true);
    try {
      const up = await uploadPhoto(file);
      setPhoto({ url: up.url, uploadId: up.id, w: ph.w, h: ph.h });
      setLand(ph.w > ph.h);
      setCrop({ x: 50, y: 50, zoom: 1 });
      toast('Photo added');
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
      URL.revokeObjectURL(ph.src);
    }
  };
  const pickSample = (k, img) => {
    setPhoto({ url: SAMPLE_PHOTOS[k], w: img.naturalWidth || 1400, h: img.naturalHeight || 1750, sample: k });
    setLand(false);
    setCrop({ x: 50, y: 50, zoom: 1 });
  };
  const add = (go) => {
    if (!photo.uploadId) return toast('Upload your own photo to order. Sample photos are only for trying the look.');
    cart.add(line(), { open: !go });
    if (go) nav('/cart');
    else toast(`${priced.title} added to cart, ${z.w} × ${z.h} cm`);
  };

  // drag the photo, or use the arrow keys, to choose what part of it is printed
  const clamp = (v) => Math.max(0, Math.min(100, v));
  const onDown = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    drag.current = { px: e.clientX, py: e.clientY, x: crop.x, y: crop.y, w: box.width, h: box.height };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    setCrop((c) => ({ ...c, x: clamp(d.x - ((e.clientX - d.px) / d.w) * 100 / c.zoom), y: clamp(d.y - ((e.clientY - d.py) / d.h) * 100 / c.zoom) }));
  };
  const onKey = (e) => {
    const d = { ArrowLeft: [5, 0], ArrowRight: [-5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
    if (!d) return;
    e.preventDefault();
    setCrop((c) => ({ ...c, x: clamp(c.x + d[0]), y: clamp(c.y + d[1]) }));
  };
  const pos = `${crop.x}% ${crop.y}%`;
  const paneProps = {
    tabIndex: 0, role: 'img', 'aria-label': 'Your photo. Drag, or use the arrow keys, to move it inside the print.',
    onPointerDown: onDown, onPointerMove: onMove, onPointerUp: () => (drag.current = null), onPointerCancel: () => (drag.current = null), onKeyDown: onKey,
  };
  const img = <img src={photo.url} alt="" draggable="false" style={{ objectPosition: pos, transformOrigin: pos, transform: `scale(${crop.zoom})` }} />;
  const widthCm = (land ? z.h : z.w) + (framed ? 5 + (mat ? 8 : 0) : 0);

  return (
    <>
      <div>
        <div className="studio">
          <div className={`studio-art${land ? ' is-land' : ''}`} style={{ width: `${((widthCm / WALL_CM) * 100).toFixed(1)}%` }}>
            {framed
              ? <div className="frame" data-frame={frame}><div className={mat ? 'mat' : 'frame-inner'} {...paneProps}>{img}</div></div>
              : <div className="paper" {...paneProps}>{img}</div>}
          </div>
          <p className="studio-hint">Drag the photo to adjust it</p>
        </div>
      </div>
      <div className="pdp-info">
        <div><h2 style={{ fontSize: 'clamp(28px,3vw,38px)' }}>{MODES[mode]}</h2></div>
        <div className="pdp-price"><b>{money(priced.unit * qty)}</b><s>{money(priced.mrp * qty)}</s><span className="save-tag">Save {Math.round((1 - priced.unit / priced.mrp) * 100)}%</span></div>
        <div className="opt">
          <p className="label">Your photo</p>
          <DropZone title={busy ? 'Uploading…' : 'Upload a photo'} note="JPG, PNG or WebP, up to 20 MB" onFiles={(f) => !busy && choose(f[0])} />
          {err && <p className="notice" role="alert">{err}</p>}
          <p className="fine">Or see how it looks with a sample photo:</p>
          <div className="samples">
            {SAMPLE_PHOTOS.slice(0, 8).map((src, k) => (
              <button key={src} type="button" aria-pressed={photo.sample === k} aria-label={`Sample photo ${k + 1}`} onClick={(e) => pickSample(k, e.currentTarget.querySelector('img'))}><img src={src} alt="" /></button>
            ))}
          </div>
          {photo.sample !== undefined
            ? <p className="notice" role="status">This is a sample photo, for trying sizes and frames. Upload your own to order.</p>
            : <p className={`notice${sharp ? ' is-ok' : ''}`} role="status">
                {sharp ? `Sharp enough for ${z.label}.` : `This photo is ${photo.w} × ${photo.h} px. For a sharp ${z.label} print use at least ${need.toLocaleString('en-IN')} px on the shorter side, or pick a smaller size.`}
              </p>}
        </div>
        <div className="opt">
          <p className="label" id="size-label">Size</p>
          <Radios className="size-grid" aria-labelledby="size-label" value={size} onChange={setSize} itemClass="size"
            items={sizes.map((s) => {
              const u = priceLine(line(s), catalog.prices, find).unit;
              return { value: s, label: `${SIZES[s].label}, ${money(u)}`, content: <><b>{SIZES[s].label}</b><span className="spec">{SIZES[s].w} × {SIZES[s].h} cm</span><span className="p">{money(u)}</span><i className="size-glyph" style={{ '--w': SIZES[s].w, '--h': SIZES[s].h }} /></> };
            })} />
        </div>
        {framed && (
          <div className="opt">
            <p className="label" id="frame-label">Frame <span>{FRAMES.find((f) => f.id === frame).name}</span></p>
            <Radios className="swatches" aria-labelledby="frame-label" value={frame} onChange={setFrame} items={FRAMES.map((f) => ({ value: f.id, frame: f.id, label: f.name, className: 'swatch' }))} />
            <label className="check"><input type="checkbox" checked={mat} onChange={(e) => setMat(e.target.checked)} /> Add a white mat (+{money(catalog.prices.matAdd)})</label>
          </div>
        )}
        <div className="opt">
          <p className="label" id="orient-label">Orientation</p>
          <Radios className="seg" aria-labelledby="orient-label" value={land ? 'land' : 'port'} onChange={(v) => setLand(v === 'land')}
            items={[{ value: 'port', content: 'Portrait' }, { value: 'land', content: 'Landscape' }]} />
        </div>
        <div className="zoom">
          <label htmlFor="zoom" className="label" style={{ fontWeight: 600 }}>Zoom</label>
          <input type="range" id="zoom" min="1" max="2.5" step="0.05" value={crop.zoom} onChange={(e) => setCrop((c) => ({ ...c, zoom: Number(e.target.value) }))} />
        </div>
        <div className="opt">
          <p className="label" id="qty-label">Quantity</p>
          <Stepper large value={qty} onChange={setQty} label="Quantity" />
        </div>
        <div className="buy-row">
          <button type="button" className="btn btn-dark" onClick={() => add(false)} disabled={busy}>Add to cart</button>
          <button type="button" className="btn btn-violet" onClick={() => add(true)} disabled={busy}>Buy now</button>
        </div>
        <div className="deliver"><p><Icon name="truck" /><span>Order today, get it by <b>{deliveryBy(DELIVERY_DAYS.online)}</b>. Photo orders start printing right away, so they cannot be cancelled.</span></p></div>
      </div>
    </>
  );
}

/* ---- retro prints ---- */

function Prints() {
  const { catalog, find, cart, toast } = useStore();
  const [pack, setPack] = useState(10);
  const [size, setSize] = useState('mini');
  const [photos, setPhotos] = useState([]); // { url, uploadId } ; a sample has no uploadId
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const priceOf = (pk = pack, sz = size) => priceLine({ kind: 'retro', pack: pk, size: sz, uploadIds: Array(pk).fill(ZERO), qty: 1 }, catalog.prices, find);
  const priced = priceOf();
  const left = pack - photos.length;
  const samples = photos.filter((p) => !p.uploadId).length;

  const addFiles = async (files) => {
    const room = pack - photos.length;
    if (room <= 0) return toast('All prints are filled. Remove one to add another.');
    const take = files.slice(0, room);
    setBusy(true);
    let bad = 0;
    for (const [i, f] of take.entries()) {
      setStatus(`Uploading ${i + 1} of ${take.length}…`);
      try {
        await readPhoto(f).then((ph) => URL.revokeObjectURL(ph.src));
        const up = await uploadPhoto(f);
        setPhotos((ps) => [...ps, { url: up.url, uploadId: up.id }]);
      } catch {
        bad++;
      }
    }
    setBusy(false);
    setStatus([bad ? `${bad} file${bad === 1 ? ' was' : 's were'} not added: use JPG, PNG or WebP photos under 20 MB.` : '', files.length > take.length ? `Only ${take.length} fitted in this pack. Pick a bigger pack for more.` : ''].join(' ').trim());
  };
  const addToCart = () => {
    if (left > 0) return;
    if (samples) return toast('Swap the sample photos for your own before ordering.');
    cart.add({ kind: 'retro', pack, size, uploadIds: photos.map((p) => p.uploadId), urls: photos.map((p) => p.url), qty: 1 });
    toast(`${pack} retro prints added to cart`);
  };

  return (
    <>
      <div className="prints-board" aria-label="Your prints" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${size === 'A6' ? 104 : 86}px, 1fr))` }}>
        {Array.from({ length: pack }, (_, i) => photos[i] ? (
          <div className="polaroid" key={i}>
            <img src={photos[i].url} alt={`Print ${i + 1}`} />
            <button type="button" aria-label={`Remove print ${i + 1}`} onClick={() => setPhotos((ps) => ps.filter((_, k) => k !== i))}>×</button>
          </div>
        ) : <div className="polaroid is-empty" key={i} aria-label={`Empty print ${i + 1}`} />)}
      </div>
      <div className="pdp-info">
        <div><h2 style={{ fontSize: 'clamp(28px,3vw,38px)' }}>Retro prints</h2></div>
        <div className="pdp-price"><b>{money(priced.unit)}</b><s>{money(priced.mrp)}</s><span className="save-tag">{money(Math.round(priced.unit / pack))} a print</span></div>
        <div className="opt">
          <p className="label" id="pack-label">How many prints</p>
          <Radios className="size-grid" aria-labelledby="pack-label" value={pack} itemClass="size"
            onChange={(v) => {
              setPack(v);
              if (photos.length > v) {
                setPhotos((ps) => ps.slice(0, v));
                toast(`Kept your first ${v} photos`);
              }
            }}
            items={RETRO_PACKS.map((n) => {
              const u = priceOf(n).unit;
              return { value: n, label: `${n} prints, ${money(u)}`, content: <><b>{n} prints</b><span className="spec">{money(Math.round(u / n))} a print</span><span className="p">{money(u)}</span></> };
            })} />
        </div>
        <div className="opt">
          <p className="label" id="psize-label">Print size</p>
          <Radios className="size-grid" aria-labelledby="psize-label" value={size} onChange={setSize} itemClass="size"
            items={RETRO_SIZES.map((s) => {
              const extra = priceOf(pack, s).unit - priceOf(pack, 'mini').unit;
              return { value: s, label: SIZES[s].label, content: <><b>{SIZES[s].label}</b><span className="spec">{SIZES[s].w} × {SIZES[s].h} cm</span><span className="p">{extra ? `+${money(extra)}` : 'Included'}</span><i className="size-glyph" style={{ '--w': SIZES[s].w, '--h': SIZES[s].h }} /></> };
            })} />
        </div>
        <div className="opt">
          <p className="label">Your photos <span>({photos.length} of {pack} added)</span></p>
          <DropZone multiple title={busy ? status : 'Upload your photos'} note="Select many at once. JPG, PNG or WebP, up to 20 MB each" onFiles={(f) => !busy && addFiles(f)} />
          <button type="button" className="link-btn" style={{ justifySelf: 'start' }}
            onClick={() => setPhotos((ps) => [...ps, ...Array.from({ length: pack - ps.length }, (_, k) => ({ url: SAMPLE_PHOTOS[k % SAMPLE_PHOTOS.length] }))])}>
            Preview the empty prints with sample photos
          </button>
          {!busy && status && <p className="notice" role="status">{status}</p>}
          {samples > 0 && <p className="notice">{samples} print{samples === 1 ? ' shows a sample photo' : 's show sample photos'}. Remove them and upload your own to order.</p>}
        </div>
        <button type="button" className="btn btn-violet btn-block" disabled={left > 0 || samples > 0 || busy} onClick={addToCart}>
          {left > 0 ? `Add ${left} more photo${left === 1 ? '' : 's'}` : samples ? 'Replace the sample photos' : `Add to cart for ${money(priced.unit)}`}
        </button>
        <div className="deliver"><p><Icon name="truck" /><span>Order today, get it by <b>{deliveryBy(DELIVERY_DAYS.online)}</b>. Each print has a white border at the bottom for a note.</span></p></div>
      </div>
    </>
  );
}
