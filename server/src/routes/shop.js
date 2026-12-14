// What the shop needs: the catalogue, photo uploads, orders, payments, tracking and help requests.
import express, { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { writeFile, mkdir } from 'node:fs/promises';
import { getStore } from '@netlify/blobs';
import { q } from '../db.js';
import { HttpError, isProd, limit, str } from '../http.js';
import { getPrices } from '../prices.js';
import { placeOrder, markPaid, trackOrder, toProduct } from '../orders.js';
import { razorpayReady, razorpayKey, createPaymentOrder, paymentSignatureOk } from '../razorpay.js';
import { BRAND } from '../../../shared/catalog.js';
import { PHONE } from '../../../shared/india.js';

export const UPLOAD_DIR = new URL('../../uploads/', import.meta.url).pathname;
export const uploadStore = process.env.UPLOAD_STORAGE === 'netlify' ? () => getStore({ name: 'uploads', consistency: 'strong' }) : null;
if (!uploadStore) await mkdir(UPLOAD_DIR, { recursive: true });

const MIN = 60_000;
const r = Router();

// online payments: real with Razorpay keys; simulated in development without them; off in production without them
const payments = () => ({ online: razorpayReady() || !isProd, simulated: !razorpayReady(), key: razorpayKey() });

r.get('/catalog', async (req, res) => {
  const [rows, prices] = await Promise.all([q('select * from product where active order by created_at, id'), getPrices()]);
  res.set('Cache-Control', 'no-cache').json({ products: rows.rows.map(toProduct), prices, payments: payments() });
});

/* ---- photo uploads: the bytes are checked, never the name or the type the browser claims ---- */

const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
function sniff(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
r.post('/uploads', limit('upload', 150, 10 * MIN), express.raw({ type: () => true, limit: '20mb' }), async (req, res) => {
  const ext = Buffer.isBuffer(req.body) ? sniff(req.body) : null;
  if (!ext) throw new HttpError(400, 'Use a JPG, PNG or WebP photo.');
  const id = randomUUID();
  const file = `/uploads/${id}.${ext}`;
  if (uploadStore) await uploadStore().set(`${id}.${ext}`, req.body, { metadata: { mime: MIME[ext] } });
  else await writeFile(`${UPLOAD_DIR}${id}.${ext}`, req.body);
  await q('insert into upload (id, file, mime, bytes) values ($1, $2, $3, $4)', [id, file, MIME[ext], req.body.length]);
  res.status(201).json({ id, url: file });
});

/* ---- orders and payment ---- */

r.post('/orders', limit('order', 30, 10 * MIN), async (req, res) => {
  const body = req.body ?? {};
  if (body.pay === 'online' && !payments().online) throw new HttpError(400, 'Online payment is not available right now. Choose cash on delivery.');
  const order = await placeOrder(body);
  const out = { number: order.number, phone: order.phone, total: order.total, status: order.status };
  if (order.pay_method === 'cod') return res.status(201).json(out);
  if (!razorpayReady()) return res.status(201).json({ ...out, simulate: true });
  let pay;
  try {
    pay = await createPaymentOrder(order.total, order.number);
  } catch (e) {
    console.error(e);
    throw new HttpError(502, 'We could not start the payment. Try again in a minute, or choose cash on delivery.');
  }
  await q('update orders set razorpay_order_id = $2 where id = $1', [order.id, pay.id]);
  res.status(201).json({
    ...out,
    razorpay: { key: razorpayKey(), orderId: pay.id, amount: pay.amount, name: BRAND.name, prefill: { name: order.name, contact: order.phone, email: order.email || undefined } },
  });
});

r.post('/orders/:number/pay', limit('pay', 30, 10 * MIN), async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: sig } = req.body ?? {};
  const o = (await q('select number, status, razorpay_order_id from orders where number = $1', [req.params.number])).rows[0];
  if (!o || !orderId || o.razorpay_order_id !== orderId || !paymentSignatureOk(orderId, String(paymentId), sig)) {
    throw new HttpError(400, 'We could not confirm this payment. If money left your account, write to us with your order number.');
  }
  await markPaid({ number: o.number }, String(paymentId));
  res.json({ ok: true });
});

// development only: there are no Razorpay keys, so "paying" just confirms the order
r.post('/orders/:number/simulate-payment', async (req, res) => {
  if (isProd || razorpayReady()) throw new HttpError(404, 'Not found.');
  const o = await markPaid({ number: req.params.number }, `simulated-${Date.now()}`);
  if (!o) throw new HttpError(400, 'This order is not waiting for payment.');
  res.json({ ok: true });
});

r.get('/orders/:number', limit('track', 60, 10 * MIN), async (req, res) => {
  const o = await trackOrder(req.params.number, str(req.query.phone, 10));
  if (!o) throw new HttpError(404, 'We could not find that order with this mobile number. Check both against your confirmation.');
  res.json(o);
});

/* ---- help requests ---- */

const REASONS = ['damaged', 'missing', 'wrong', 'quality', 'late', 'address', 'cancel', 'other'];
r.post('/support', limit('support', 10, 10 * MIN), async (req, res) => {
  const b = req.body ?? {};
  const number = str(b.orderNumber, 12).toUpperCase(), phone = str(b.phone, 10), message = str(b.message, 2000);
  if (!REASONS.includes(b.reason)) throw new HttpError(400, 'Choose what went wrong.');
  if (!PHONE.test(phone)) throw new HttpError(400, 'Enter the 10-digit mobile number used on the order.');
  if (message.length < 10) throw new HttpError(400, 'Tell us a little more, at least a sentence.');
  const ids = Array.isArray(b.photoIds) ? b.photoIds.slice(0, 5).filter((x) => typeof x === 'string' && /^[0-9a-f-]{36}$/.test(x)) : [];
  const order = (await q('select 1 from orders where number = $1 and phone = $2', [number, phone])).rows[0];
  if (!order) throw new HttpError(404, 'We could not find that order with this mobile number.');
  const files = (await q('select file from upload where id = any($1::uuid[])', [ids])).rows.map((x) => x.file);
  const row = (await q('insert into support_request (order_number, phone, reason, message, photos) values ($1, $2, $3, $4, $5) returning id',
    [number, phone, b.reason, message, files])).rows[0];
  res.status(201).json({ ref: `REQ-${1000 + Number(row.id)}` });
});

export default r;
