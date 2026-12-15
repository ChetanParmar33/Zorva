// How products look: drawn posters, frames, split sets, walls, product cards and cart thumbnails.
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { posterSVG } from '@shared/art.js';
import { layoutGeom, cmToFt, THEMES, SAMPLE_PHOTOS } from '@shared/catalog.js';
import { priceLine } from '@shared/pricing.js';
import { useStore } from '../store.jsx';
import { money } from '../lib.js';
import { Icon } from './Ui.jsx';

// the inside of a paper, a wall spot or a frame: the drawn poster, or an image
export function Pane({ as: Tag = 'div', className, p, img, panel, W, ...rest }) {
  const html = useMemo(() => (p && !p.image && !img ? posterSVG(p, { W, panel }) : null), [p, img, W, panel?.x]); // eslint-disable-line react-hooks/exhaustive-deps
  if (html) return <Tag className={className} {...rest} dangerouslySetInnerHTML={{ __html: html }} />;
  return <Tag className={className} {...rest}>{img || <img src={p.image} alt="" loading="lazy" decoding="async" style={panel?.imgStyle} />}</Tag>;
}

export const Paper = (props) => <Pane className="paper" {...props} />;
export function Frame({ frame, mat, ...pane }) {
  return <div className="frame" data-frame={frame}><Pane className={mat ? 'mat' : 'frame-inner'} {...pane} /></div>;
}
export function Photo({ url, crop }) {
  const pos = crop ? `${crop.x}% ${crop.y}%` : '50% 50%';
  return <img src={url} alt="" draggable="false" style={{ objectPosition: pos, transformOrigin: pos, transform: crop?.zoom > 1 ? `scale(${crop.zoom})` : undefined }} />;
}

export function Split({ p }) {
  const n = p.pieces;
  return (
    <div className="split" style={{ '--n': n }}>
      {Array.from({ length: n }, (_, i) => (
        <Paper key={i} p={p} W={n * 300}
          panel={{ x: i * 300, w: 300, imgStyle: { width: `${n * 100}%`, maxWidth: 'none', marginLeft: `${-i * 100}%` } }} />
      ))}
    </div>
  );
}

// a wall to scale. fills: a poster id, or { url } for a photo, or nothing
export function Wall({ layout, fills = [], interactive = false, animate = false, active = -1, onSlot }) {
  const { find } = useStore();
  const g = layoutGeom(layout);
  return (
    <div className="wall" style={{ '--ar': (g.W / g.H).toFixed(4) }}>
      {g.slots.map((s, i) => {
        const f = fills[i];
        const p = typeof f === 'string' ? find(f) : null;
        const filled = Boolean(p || f?.url);
        const style = { left: `${(s.x / g.W) * 100}%`, top: `${(s.y / g.H) * 100}%`, width: `${(s.w / g.W) * 100}%`, height: `${(s.h / g.H) * 100}%`, '--i': i };
        const cls = `slot${filled ? '' : ' is-empty'}${animate && filled ? ' drop' : ''}${i === active ? ' is-active' : ''}`;
        const key = `${i}|${typeof f === 'string' ? f : f?.url || ''}`;
        const extra = interactive
          ? { as: 'button', type: 'button', 'data-i': i, onClick: () => onSlot(i), 'aria-label': `Spot ${i + 1}, ${s.size}: ${p ? p.name : f?.url ? 'your photo' : 'empty'}` }
          : {};
        if (filled) return <Pane key={key} className={cls} style={style} p={p} img={f?.url && <img src={f.url} alt="" />} {...extra} />;
        const Tag = interactive ? 'button' : 'div';
        return (
          <Tag key={key} className={cls} style={style} {...(interactive ? { type: 'button', 'data-i': i, onClick: extra.onClick, 'aria-label': extra['aria-label'] } : {})}>
            {interactive && <><span className="slot-plus" aria-hidden="true">+</span><span className="slot-size">{s.size}</span></>}
          </Tag>
        );
      })}
    </div>
  );
}

export function Fan({ urls }) {
  return <div className="fan">{urls.slice(0, 3).map((u, i) => <div className="polaroid" key={i}><img src={u} alt="" /></div>)}</div>;
}

/* ---- the photo products, which are tools rather than rows in the catalogue ---- */

const ZERO = '00000000-0000-0000-0000-000000000000';
export const PHOTO_PRODUCTS = [
  { id: 'custom-frame', type: 'custom', mode: 'frame', name: 'Your photo in a frame', photo: SAMPLE_PHOTOS[1], sold: 700, added: 0,
    line: { kind: 'photo-frame', uploadId: ZERO, size: '5x7', frame: 'oak', orientation: 'portrait', qty: 1 } },
  { id: 'custom-poster', type: 'custom', mode: 'poster', name: 'Your photo as a poster', photo: SAMPLE_PHOTOS[4], sold: 500, added: 0,
    line: { kind: 'photo-poster', uploadId: ZERO, size: 'A5', orientation: 'portrait', qty: 1 } },
  { id: 'custom-prints', type: 'custom', mode: 'prints', name: 'Retro prints of your photos', photo: SAMPLE_PHOTOS[0], sold: 600, added: 0,
    line: { kind: 'retro', pack: 10, size: 'mini', uploadIds: Array(10).fill(ZERO), qty: 1 } },
];

// the line a product's card adds to the cart, and what it costs
export function defaultLine(p) {
  if (p.line) return p.line;
  if (p.type === 'pack') return { kind: 'pack', productId: p.id, qty: 1 };
  if (p.type === 'split') return { kind: 'split', productId: p.id, size: 'A4', qty: 1 };
  return { kind: 'poster', productId: p.id, size: 'A4', frame: p.type === 'framed' ? p.frame : null, mat: false, qty: 1 };
}
export function cardPrice(p, prices, find) {
  const x = priceLine(defaultLine(p), prices, find);
  return { price: x.unit, mrp: x.mrp, from: p.type === 'custom' };
}

export const productHref = (p) => (p.type === 'custom' ? `/photos?mode=${p.mode}` : `/p/${p.id}`);

export function Media({ p }) {
  if (p.type === 'poster') return <div className="media"><Paper p={p} /></div>;
  if (p.type === 'framed') return <div className="media"><Frame frame={p.frame} p={p} /></div>;
  if (p.type === 'split') return <div className="media media-split"><Split p={p} /></div>;
  if (p.type === 'pack') return <div className="media media-pack"><div className="wallscape"><Wall layout={p.layout} fills={p.fills} /></div></div>;
  if (p.mode === 'frame') return <div className="media media-warm"><Frame frame="oak" mat img={<img src={p.photo} alt="" />} /></div>;
  if (p.mode === 'poster') return <div className="media media-warm"><Paper img={<img src={p.photo} alt="" />} /></div>;
  return <div className="media media-warm media-prints"><Fan urls={SAMPLE_PHOTOS} /></div>;
}

export function ProductCard({ p }) {
  const { catalog, find, cart, toast } = useStore();
  const { price, mrp, from } = cardPrice(p, catalog.prices, find);
  const g = p.type === 'pack' ? layoutGeom(p.layout) : null;
  const meta = g ? `${g.slots.length} pieces, ${cmToFt(g.W)} × ${cmToFt(g.H)} ft` : p.type === 'split' ? `${p.pieces} panels` : p.theme ? THEMES[p.theme].name : 'Printed from your photo';
  return (
    <article className={`pcard pcard-${p.type}`}>
      <Link className="pcard-link" to={productHref(p)}><Media p={p} /><h3 className="pcard-name">{p.name}</h3></Link>
      <p className="pcard-meta">{meta}</p>
      <div className="pcard-foot">
        <p className="price">{from && <span className="from">From </span>}<b>{money(price)}</b> <s>{money(mrp)}</s></p>
        {p.type === 'custom'
          ? <Link className="pcard-add" to={productHref(p)}><Icon name="upload" size={17} />Upload</Link>
          : <button type="button" className="pcard-add" aria-label={`Add ${p.name} to cart`} onClick={() => { cart.add(defaultLine(p)); toast(`${p.name} added to cart`); }}><Icon name="bag" size={17} />Add</button>}
      </div>
    </article>
  );
}

// the small picture beside a cart line
export function LineThumb({ line }) {
  const { find } = useStore();
  const p = line.productId ? find(line.productId) : null;
  switch (line.kind) {
    case 'poster':
      if (!p) return null;
      return line.frame ? <Frame frame={line.frame} mat={line.mat} p={p} /> : <Paper p={p} />;
    case 'split':
      return p ? <Split p={p} /> : null;
    case 'pack':
      return p ? <div className="wallscape"><Wall layout={p.layout} fills={p.fills} /></div> : null;
    case 'wall':
      return <div className="wallscape"><Wall layout={line.layout} fills={line.fills.map((f) => f.productId || (f.url ? { url: f.url } : null))} /></div>;
    case 'photo-frame':
      return <Frame frame={line.frame} mat={line.mat} img={<Photo url={line.url} crop={line.crop} />} />;
    case 'photo-poster':
      return <Paper img={<Photo url={line.url} crop={line.crop} />} />;
    case 'retro':
      return <Fan urls={line.urls || []} />;
    default:
      return <div className="dots-thumb" />;
  }
}
