// Products as the shop sees them, and everything that happens to an order.
import { randomInt } from 'node:crypto';
import { BRAND, DELIVERY_DAYS, STATUS_LABEL, addWorkingDays } from '../../shared/catalog.js';
import { ADDRESS_RULES } from '../../shared/india.js';
import { priceLine, uploadIdsOf, orderTotals, LineError } from '../../shared/pricing.js';
import { q, tx } from './db.js';
import { HttpError, str } from './http.js';
import { getPrices } from './prices.js';

export function toProduct(r) {
  return {
    id: r.id, type: r.type, theme: r.theme, name: r.name, image: r.image, pieces: r.pieces, layout: r.layout,
    fills: r.fills, frame: r.frame, sold: r.sold, added: new Date(r.created_at).getTime(), active: r.active,
    ...(r.art || {}),
  };
}

function readAddress(a) {
  const out = Object.fromEntries(Object.keys(ADDRESS_RULES).map((k) => [k, str(a?.[k], k === 'address' ? 300 : 120)]));
  const fields = Object.keys(ADDRESS_RULES).filter((k) => ADDRESS_RULES[k](out[k]));
  if (fields.length) throw new HttpError(400, 'Check your delivery details.', { fields });
  return out;
}

// put the server's own upload paths on a line, so a stored order never carries a path the browser sent
function setUrls(line, urlOf) {
  if (line.kind === 'wall') line.fills.forEach((f) => f.uploadId && (f.url = urlOf(f.uploadId)));
  else if (line.kind === 'retro') line.urls = line.uploadIds.map(urlOf);
  else if (line.uploadId) line.url = urlOf(line.uploadId);
}

export async function placeOrder({ lines, pay, address, expectedTotal }) {
  if (!['online', 'cod'].includes(pay)) throw new HttpError(400, 'Choose how you want to pay.');
  if (!Array.isArray(lines) || !lines.length) throw new HttpError(400, 'Your cart is empty.');
  if (lines.length > 50) throw new HttpError(400, 'An order can have up to 50 lines.');
  const addr = readAddress(address);
  const prices = await getPrices();

  const ids = new Set();
  for (const l of lines) {
    if (typeof l?.productId === 'string') ids.add(l.productId);
    if (Array.isArray(l?.fills)) l.fills.forEach((f) => typeof f?.productId === 'string' && ids.add(f.productId));
  }
  const rows = (await q('select * from product where active and id = any($1)', [[...ids]])).rows;
  const products = new Map(rows.map((r) => [r.id, toProduct(r)]));

  let priced;
  try {
    priced = lines.map((l) => priceLine(l, prices, (id) => products.get(id)));
  } catch (e) {
    if (e instanceof LineError) throw new HttpError(400, e.message);
    throw e;
  }

  const uploadIds = [...new Set(priced.flatMap((x) => uploadIdsOf(x.line)))];
  const files = new Map((await q('select id, file from upload where id = any($1::uuid[])', [uploadIds])).rows.map((r) => [r.id, r.file]));
  if (files.size !== uploadIds.length) throw new HttpError(400, 'One of your photos did not upload. Remove it from the cart and add it again.');
  priced.forEach((x) => setUrls(x.line, (id) => files.get(id)));

  const t = orderTotals(priced, pay, prices);
  if (expectedTotal !== t.total) {
    throw new HttpError(409, `Prices changed while you were shopping. The new total is ₹${t.total}. Check your cart and place the order again.`, { total: t.total });
  }
  const stored = priced.map((x) => ({ ...x.line, unit: x.unit, mrp: x.mrp, title: x.title, desc: x.desc }));
  const expectedBy = addWorkingDays(new Date(), DELIVERY_DAYS[pay]).toISOString().slice(0, 10);

  for (let attempt = 0; ; attempt++) {
    const number = BRAND.orderPrefix + randomInt(100000, 1000000);
    try {
      return await tx(async (c) => {
        const r = await c.query(
          `insert into orders (number, status, pay_method, name, phone, email, address, city, state, pin, lines,
             subtotal, discount, shipping, cod_fee, total, expected_by)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) returning *`,
          [number, pay === 'cod' ? 'placed' : 'pending_payment', pay, addr.name, addr.phone, addr.email || null, addr.address,
            addr.city, addr.state, addr.pin, JSON.stringify(stored), t.subtotal, t.discount, t.shipping, t.codFee, t.total, expectedBy],
        );
        const order = r.rows[0];
        if (pay === 'cod') await onPlaced(c, order, 'Cash on delivery');
        return order;
      });
    } catch (e) {
      if (e.code !== '23505' || e.constraint !== 'orders_number_key' || attempt > 5) throw e;
    }
  }
}

// an order becomes real: record it and count what sold
async function onPlaced(c, order, note) {
  await c.query('insert into order_event (order_id, status, note) values ($1, $2, $3)', [order.id, 'placed', note]);
  const sold = {};
  for (const l of order.lines) {
    if (l.productId) sold[l.productId] = (sold[l.productId] || 0) + l.qty;
    if (l.kind === 'wall') l.fills.forEach((f) => f.productId && (sold[f.productId] = (sold[f.productId] || 0) + l.qty));
  }
  for (const [id, n] of Object.entries(sold)) await c.query('update product set sold = sold + $2 where id = $1', [id, n]);
}

// online payment confirmed (by the browser's signed reply or by the webhook, whichever comes first)
export async function markPaid(where, paymentId) {
  return tx(async (c) => {
    const r = await c.query(
      `update orders set status = 'placed', paid = true, razorpay_payment_id = $2, updated_at = now()
       where ${where.number ? 'number' : 'razorpay_order_id'} = $1 and status = 'pending_payment' returning *`,
      [where.number || where.razorpayOrderId, paymentId],
    );
    if (r.rows[0]) await onPlaced(c, r.rows[0], 'Paid online');
    return r.rows[0];
  });
}

// what the customer sees when tracking: no full address, only where it is going
export async function trackOrder(number, phone) {
  const r = await q('select * from orders where number = $1 and phone = $2', [String(number).toUpperCase(), phone]);
  const o = r.rows[0];
  if (!o) return null;
  const events = (await q('select status, note, at from order_event where order_id = $1 order by at', [o.id])).rows;
  return {
    number: o.number, status: o.status, statusLabel: STATUS_LABEL[o.status], payMethod: o.pay_method, paid: o.paid,
    name: o.name.split(' ')[0], city: o.city, pin: o.pin, expectedBy: o.expected_by, createdAt: o.created_at,
    courier: o.courier, awb: o.awb, subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, codFee: o.cod_fee, total: o.total,
    lines: o.lines, events: events.map((e) => ({ status: e.status, label: STATUS_LABEL[e.status], note: e.note, at: e.at })),
  };
}
