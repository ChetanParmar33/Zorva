// The API end to end, against the real database (npm run db:up, db:migrate, db:seed first).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/index.js';
import { pool, q } from '../src/db.js';
import { orderTotals, priceLine } from '../../shared/pricing.js';
import { rm } from 'node:fs/promises';
import { UPLOAD_DIR } from '../src/routes/shop.js';

let server, base, catalog;
const call = async (path, { method = 'GET', body, headers = {}, raw } = {}) => {
  const r = await fetch(base + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
  return { status: r.status, body: await r.json().catch(() => null), headers: r.headers };
};
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
const ADDRESS = { name: 'Test Customer', phone: '9876500001', email: '', address: '12 Test Lane, Koramangala', pin: '560034', city: 'Bengaluru', state: 'Karnataka' };
const made = [];
const uploaded = [];

before(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  catalog = (await call('/catalog')).body;
});
after(async () => {
  await q('delete from orders where number = any($1)', [made]);
  await q("delete from support_request where phone = '9876500001'");
  const files = (await q('delete from upload where id = any($1::uuid[]) returning file', [uploaded])).rows;
  await Promise.all(files.map((f) => rm(UPLOAD_DIR + f.file.replace('/uploads/', ''), { force: true })));
  server.close();
  await pool.end();
});

const totalFor = (lines, pay) => {
  const find = (id) => catalog.products.find((p) => p.id === id);
  return orderTotals(lines.map((l) => priceLine(l, catalog.prices, find)), pay, catalog.prices).total;
};

test('the catalogue lists the seeded products and prices', () => {
  assert.ok(catalog.products.length >= 70);
  assert.equal(catalog.prices.poster.A4[0], 119);
  assert.equal(catalog.payments.online, true);
});

test('uploads take only real images', async () => {
  const text = await call('/uploads', { method: 'POST', raw: 'hello', headers: { 'Content-Type': 'image/jpeg' } });
  assert.equal(text.status, 400);
  const ok = await call('/uploads', { method: 'POST', raw: JPEG, headers: { 'Content-Type': 'image/jpeg' } });
  assert.equal(ok.status, 201);
  uploaded.push(ok.body.id);
  assert.match(ok.body.url, /^\/uploads\/[0-9a-f-]{36}\.jpg$/);
  const file = await fetch(base.replace('/api', '') + ok.body.url);
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), JPEG);
});

test('a cash on delivery order: priced by the server, tracked by number and phone', async () => {
  const up = (await call('/uploads', { method: 'POST', raw: JPEG })).body;
  uploaded.push(up.id);
  const lines = [
    { kind: 'poster', productId: 'toyota-gr-supra-mk5-car-icons-01', size: 'A3', frame: 'oak', mat: true, qty: 1 },
    { kind: 'photo-frame', uploadId: up.id, url: '/uploads/00000000-0000-0000-0000-000000000000.jpg', size: 'A4', frame: 'black', mat: false, orientation: 'portrait', qty: 1 },
  ];
  const total = totalFor(lines, 'cod');
  const stale = await call('/orders', { method: 'POST', body: { lines, pay: 'cod', address: ADDRESS, expectedTotal: total - 1 } });
  assert.equal(stale.status, 409, 'a total the browser got wrong is refused');
  assert.equal(stale.body.total, total);

  const badAddr = await call('/orders', { method: 'POST', body: { lines, pay: 'cod', address: { ...ADDRESS, phone: '12345' }, expectedTotal: total } });
  assert.equal(badAddr.status, 400);
  assert.deepEqual(badAddr.body.fields, ['phone']);

  const res = await call('/orders', { method: 'POST', body: { lines, pay: 'cod', address: ADDRESS, expectedTotal: total } });
  assert.equal(res.status, 201);
  made.push(res.body.number);
  assert.match(res.body.number, /^ZV\d{6}$/);
  assert.equal(res.body.status, 'placed');

  assert.equal((await call(`/orders/${res.body.number}?phone=9876500002`)).status, 404, 'the wrong phone finds nothing');
  const t = (await call(`/orders/${res.body.number}?phone=${ADDRESS.phone}`)).body;
  assert.equal(t.total, total);
  assert.equal(t.lines[1].url, up.url, 'the stored photo path is the server one');
  assert.equal(t.events[0].status, 'placed');
  assert.equal(t.address, undefined, 'tracking never shows the street address');
});

test('an online order waits for payment until it is confirmed', async () => {
  const lines = [{ kind: 'pack', productId: 'calm-bedroom-wall-setup-pack-5-piece-set', qty: 1 }];
  const res = await call('/orders', { method: 'POST', body: { lines, pay: 'online', address: ADDRESS, expectedTotal: totalFor(lines, 'online') } });
  assert.equal(res.status, 201);
  made.push(res.body.number);
  assert.equal(res.body.status, 'pending_payment');
  assert.equal(res.body.simulate, true);
  const fake = await call(`/orders/${res.body.number}/pay`, { method: 'POST', body: { razorpay_order_id: 'x', razorpay_payment_id: 'y', razorpay_signature: 'z' } });
  assert.equal(fake.status, 400, 'a made-up payment is refused');
  assert.equal((await call(`/orders/${res.body.number}/simulate-payment`, { method: 'POST' })).status, 200);
  const t = (await call(`/orders/${res.body.number}?phone=${ADDRESS.phone}`)).body;
  assert.equal(t.status, 'placed');
  assert.equal(t.paid, true);
});

test('a change sent from another site is refused', async () => {
  const r = await call('/support', { method: 'POST', body: {}, headers: { Origin: 'https://evil.example' } });
  assert.equal(r.status, 403);
});

test('a help request needs a real order', async () => {
  const body = { orderNumber: 'ZV000000', phone: ADDRESS.phone, reason: 'damaged', message: 'The corner of the frame is cracked.' };
  assert.equal((await call('/support', { method: 'POST', body })).status, 404);
  const ok = await call('/support', { method: 'POST', body: { ...body, orderNumber: made[0] } });
  assert.equal(ok.status, 201);
  uploaded.push(ok.body.id);
  assert.match(ok.body.ref, /^REQ-\d+$/);
});

test('admin: signed out is refused; signed in can move an order along', async () => {
  assert.equal((await call('/admin/orders')).status, 401);
  assert.equal((await call('/admin/login', { method: 'POST', body: { email: process.env.ADMIN_EMAIL, password: 'wrong-password' } })).status, 401);
  const login = await call('/admin/login', { method: 'POST', body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  assert.match(login.headers.get('set-cookie'), /HttpOnly/);
  const headers = { Cookie: cookie };
  const list = await call('/admin/orders', { headers });
  assert.ok(list.body.some((o) => o.number === made[0]));
  const moved = await call(`/admin/orders/${made[0]}`, { method: 'PATCH', headers, body: { status: 'shipped', courier: 'Delhivery', awb: '1234567890' } });
  assert.equal(moved.body.status, 'shipped');
  assert.equal(moved.body.events.at(-1).note, 'Delhivery 1234567890');
  const badPrices = await call('/admin/prices', { method: 'PUT', headers, body: { ...catalog.prices, poster: { ...catalog.prices.poster, A4: [300, 199] } } });
  assert.equal(badPrices.status, 400, 'a price above its listed price is refused');
  await call('/admin/logout', { method: 'POST', headers });
  assert.equal((await call('/admin/orders', { headers })).status, 401, 'the session ends on sign out');
});
