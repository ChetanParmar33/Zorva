// Prices a cart line and a whole order. The browser uses this to show prices; the server uses the
// same code to charge, so the two can never disagree. Anything a customer can tamper with is checked here.

import { SIZES, POSTER_SIZES, SPLIT_SIZES, PHOTO_FRAME_SIZES, RETRO_SIZES, RETRO_PACKS, FRAMES, LAYOUTS, ADDONS, layoutGeom, cmToFt } from './catalog.js';

export const MAX_QTY = 20;
const FRAME_IDS = FRAMES.map((f) => f.id);
const UPLOAD_URL = /^\/uploads\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export class LineError extends Error {}
const bad = (msg) => {
  throw new LineError(msg);
};
const oneOf = (v, list, what) => (list.includes(v) ? v : bad(`Choose a valid ${what}.`));
const listed = (n) => Math.round(n * 1.6); // the "listed" price shown struck through for extras
const round9 = (n) => Math.round(n / 10) * 10 - 1;
const frameName = (id) => FRAMES.find((f) => f.id === id).name.toLowerCase();
const url = (u) => (typeof u === 'string' && UPLOAD_URL.test(u) ? u : undefined);
const uploadId = (v) => (typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v) ? v : bad('Upload your photo again.'));
function crop(c) {
  const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  return { x: num(c?.x, 0, 100, 50), y: num(c?.y, 0, 100, 50), zoom: num(c?.zoom, 1, 2.5, 1) };
}

/**
 * Price one cart line.
 * @param line   what the customer chose, e.g. { kind: 'poster', productId, size, frame, mat, qty }
 * @param P      the price tables (DEFAULT_PRICES, or the admin's version of them)
 * @param find   productId -> an active product, or undefined
 * @returns { line, unit, mrp, title, desc }: `line` holds only the fields that matter, checked
 */
export function priceLine(line, P, find) {
  const qty = line?.qty;
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) bad(`Quantity must be between 1 and ${MAX_QTY}.`);
  const product = (types) => {
    const p = find(line.productId);
    return p && types.includes(p.type) ? p : bad('One of the designs in your cart is no longer available.');
  };

  switch (line.kind) {
    case 'poster': {
      const p = product(['poster', 'framed']);
      const size = oneOf(line.size, POSTER_SIZES, 'size');
      const frame = line.frame ? oneOf(line.frame, FRAME_IDS, 'frame') : null;
      if (p.type === 'framed' && !frame) bad('Choose a frame.');
      const mat = Boolean(frame && line.mat);
      return {
        line: { kind: 'poster', productId: p.id, size, frame, mat, qty },
        unit: P.poster[size][0] + (frame ? P.frameAdd[size] + (mat ? P.matAdd : 0) : 0),
        mrp: P.poster[size][1] + (frame ? listed(P.frameAdd[size]) + (mat ? listed(P.matAdd) : 0) : 0),
        title: p.name,
        desc: `${SIZES[size].label}${frame ? `, ${frameName(frame)} frame${mat ? ' with mat' : ''}` : ', poster only'}`,
      };
    }
    case 'split': {
      const p = product(['split']);
      const size = oneOf(line.size, SPLIT_SIZES, 'size');
      const unit = P.split[p.pieces][size];
      return { line: { kind: 'split', productId: p.id, size, qty }, unit, mrp: round9(unit * 1.45), title: p.name, desc: `${p.pieces} panels, each ${SIZES[size].label}` };
    }
    case 'pack': {
      const p = product(['pack']);
      const [unit, mrp] = P.layouts[p.layout];
      return { line: { kind: 'pack', productId: p.id, qty }, unit, mrp, title: p.name, desc: `${layoutGeom(p.layout).slots.length} pieces, ${LAYOUTS[p.layout].name}` };
    }
    case 'wall': {
      const layout = oneOf(line.layout, Object.keys(LAYOUTS), 'layout');
      const g = layoutGeom(layout);
      if (!Array.isArray(line.fills) || line.fills.length !== g.slots.length) bad('Fill every spot on the wall first.');
      const fills = line.fills.map((f) => {
        if (f?.uploadId) return { uploadId: uploadId(f.uploadId), url: url(f.url) };
        const p = find(f?.productId);
        return p && p.type === 'poster' ? { productId: p.id } : bad('One of the designs on your wall is no longer available.');
      });
      const photos = fills.filter((f) => f.uploadId).length;
      const [price, mrp] = P.layouts[layout];
      return {
        line: { kind: 'wall', layout, fills, qty, title: typeof line.title === 'string' ? line.title.slice(0, 80) : undefined },
        unit: price + photos * P.photoPerSpot,
        mrp: mrp + photos * listed(P.photoPerSpot),
        title: typeof line.title === 'string' && line.title ? line.title.slice(0, 80) : `${LAYOUTS[layout].name}, your design`,
        desc: `${g.slots.length} pieces, ${cmToFt(g.W)} × ${cmToFt(g.H)} ft${photos ? `, ${photos} of your photos` : ''}`,
      };
    }
    case 'photo-frame':
    case 'photo-poster': {
      const framed = line.kind === 'photo-frame';
      const size = oneOf(line.size, framed ? PHOTO_FRAME_SIZES : POSTER_SIZES, 'size');
      const frame = framed ? oneOf(line.frame, FRAME_IDS, 'frame') : null;
      const mat = Boolean(framed && line.mat);
      const orientation = oneOf(line.orientation, ['portrait', 'landscape'], 'orientation');
      const base = framed ? P.photoFrame[size] : [P.poster[size][0] + P.photoPosterAdd, P.poster[size][1] + listed(P.photoPosterAdd)];
      return {
        line: { kind: line.kind, uploadId: uploadId(line.uploadId), url: url(line.url), size, frame, mat, orientation, crop: crop(line.crop), qty },
        unit: base[0] + (mat ? P.matAdd : 0),
        mrp: base[1] + (mat ? listed(P.matAdd) : 0),
        title: framed ? 'Your photo, framed' : 'Your photo as a poster',
        desc: `${SIZES[size].label} ${orientation}${framed ? `, ${frameName(frame)} frame${mat ? ' with mat' : ''}` : ''}`,
      };
    }
    case 'retro': {
      const pack = oneOf(line.pack, RETRO_PACKS, 'pack');
      const size = oneOf(line.size, RETRO_SIZES, 'print size');
      if (!Array.isArray(line.uploadIds) || line.uploadIds.length !== pack) bad(`Add ${pack} photos for this pack.`);
      const urls = Array.isArray(line.urls) ? line.urls.map(url) : [];
      const unit = P.retro[pack] + (size === 'A6' ? P.retroA6Add[pack] : 0);
      return {
        line: { kind: 'retro', pack, size, uploadIds: line.uploadIds.map(uploadId), urls, qty },
        unit,
        mrp: round9(unit * 1.6),
        title: `${pack} retro prints`,
        desc: `${SIZES[size].label}, from your photos`,
      };
    }
    case 'addon': {
      const id = oneOf(line.id, Object.keys(ADDONS), 'item');
      const [unit, mrp] = P.addons[id];
      return { line: { kind: 'addon', id, qty }, unit, mrp, title: ADDONS[id].name, desc: ADDONS[id].desc };
    }
    default:
      return bad('Something in your cart is not a product we sell.');
  }
}

// every customer upload a line uses
export function uploadIdsOf(line) {
  if (line.kind === 'wall') return line.fills.filter((f) => f.uploadId).map((f) => f.uploadId);
  if (line.kind === 'retro') return line.uploadIds;
  if (line.uploadId) return [line.uploadId];
  return [];
}

// the whole order; pay is 'online' or 'cod'
export function orderTotals(priced, pay, P) {
  const subtotal = priced.reduce((t, x) => t + x.unit * x.line.qty, 0);
  const mrp = priced.reduce((t, x) => t + x.mrp * x.line.qty, 0);
  const shipping = subtotal === 0 || subtotal >= P.shipping.freeAbove ? 0 : P.shipping.fee;
  const discount = pay === 'cod' ? 0 : Math.round((subtotal * P.shipping.prepaidOff) / 100);
  const codFee = pay === 'cod' ? P.shipping.codFee : 0;
  return { subtotal, mrp, discount, shipping, codFee, total: subtotal - discount + shipping + codFee };
}
