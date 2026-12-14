// The money path: what a customer is charged for each kind of line, and what a tampered cart gets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PRICES as P } from '../../shared/catalog.js';
import { priceLine, orderTotals, LineError } from '../../shared/pricing.js';

const products = {
  tide: { id: 'tide', type: 'poster' },
  'framed-tide': { id: 'framed-tide', type: 'framed', frame: 'oak' },
  strip: { id: 'strip', type: 'split', pieces: 3 },
  wall: { id: 'wall', type: 'pack', layout: 'starter' },
};
const find = (id) => products[id];
const price = (line) => priceLine(line, P, find);
const U = '0b5c7f9e-2a41-4c4e-9a6a-1f2e3d4c5b6a';

test('a poster: size, frame and mat add up', () => {
  assert.equal(price({ kind: 'poster', productId: 'tide', size: 'A4', qty: 1 }).unit, 119);
  const framed = price({ kind: 'poster', productId: 'tide', size: 'A3', frame: 'oak', mat: true, qty: 2 });
  assert.equal(framed.unit, 149 + 400 + 50);
  assert.equal(framed.mrp, 249 + 640 + 80);
  assert.equal(framed.line.qty, 2);
  // a mat without a frame is ignored, not charged
  assert.equal(price({ kind: 'poster', productId: 'tide', size: 'A4', mat: true, qty: 1 }).unit, 119);
});

test('a framed product must keep a frame', () => {
  assert.throws(() => price({ kind: 'poster', productId: 'framed-tide', size: 'A4', qty: 1 }), LineError);
});

test('split, pack, wall, photo, prints and add-ons', () => {
  assert.equal(price({ kind: 'split', productId: 'strip', size: 'A3', qty: 1 }).unit, 449);
  assert.equal(price({ kind: 'pack', productId: 'wall', qty: 1 }).unit, 399);
  const fills = [{ productId: 'tide' }, { productId: 'tide' }, { uploadId: U, url: 'https://evil.example/x.jpg' }, { productId: 'tide' }, { productId: 'tide' }];
  const wall = price({ kind: 'wall', layout: 'starter', fills, qty: 1 });
  assert.equal(wall.unit, 399 + 20);
  assert.equal(wall.line.fills[2].url, undefined, 'a url the browser sent is dropped');
  assert.equal(price({ kind: 'photo-frame', uploadId: U, size: '8x10', frame: 'black', mat: true, orientation: 'portrait', qty: 1 }).unit, 349 + 50);
  assert.equal(price({ kind: 'photo-poster', uploadId: U, size: 'A3', orientation: 'landscape', qty: 1 }).unit, 149 + 20);
  assert.equal(price({ kind: 'retro', pack: 20, size: 'A6', uploadIds: Array(20).fill(U), qty: 1 }).unit, 319 + 40);
  assert.equal(price({ kind: 'addon', id: 'glue-100', qty: 3 }).unit, 39);
});

test('tampered lines are refused', () => {
  const refuse = (line) => assert.throws(() => price(line), LineError, JSON.stringify(line));
  refuse({ kind: 'poster', productId: 'tide', size: 'A4', qty: 0 });
  refuse({ kind: 'poster', productId: 'tide', size: 'A4', qty: 21 });
  refuse({ kind: 'poster', productId: 'tide', size: 'A4', qty: 1.5 });
  refuse({ kind: 'poster', productId: 'tide', size: 'A0', qty: 1 });
  refuse({ kind: 'poster', productId: 'gone', size: 'A4', qty: 1 });
  refuse({ kind: 'poster', productId: 'strip', size: 'A4', qty: 1 });
  refuse({ kind: 'wall', layout: 'starter', fills: [{ productId: 'tide' }], qty: 1 });
  refuse({ kind: 'wall', layout: 'starter', fills: Array(5).fill({ productId: 'wall' }), qty: 1 });
  refuse({ kind: 'retro', pack: 10, size: 'mini', uploadIds: [U], qty: 1 });
  refuse({ kind: 'photo-frame', uploadId: '../../etc/passwd', size: 'A4', frame: 'oak', orientation: 'portrait', qty: 1 });
  refuse({ kind: 'free-stuff', qty: 1 });
  refuse({ kind: 'poster', productId: 'tide', size: 'A4', frame: 'gold', qty: 1 });
});

test('order totals: online discount, delivery fee, cash on delivery fee', () => {
  const small = [price({ kind: 'poster', productId: 'tide', size: 'A4', qty: 2 })];
  assert.deepEqual(orderTotals(small, 'online', P), { subtotal: 238, mrp: 398, discount: 12, shipping: 49, codFee: 0, total: 238 - 12 + 49 });
  assert.deepEqual(orderTotals(small, 'cod', P), { subtotal: 238, mrp: 398, discount: 0, shipping: 49, codFee: 49, total: 238 + 49 + 49 });
  const big = [price({ kind: 'pack', productId: 'wall', qty: 2 })];
  assert.equal(orderTotals(big, 'online', P).shipping, 0);
  assert.equal(orderTotals(big, 'online', P).total, 798 - 40);
});
