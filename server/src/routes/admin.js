// The admin side: sign in, orders, products, prices and help requests.
import { Router } from 'express';
import { q } from '../db.js';
import { HttpError, limit, str } from '../http.js';
import { checkPassword, startSession, endSession, requireAdmin } from '../auth.js';
import { getPrices, savePrices } from '../prices.js';
import { toProduct } from '../orders.js';
import { THEMES, TYPES, LAYOUTS, FRAMES, ORDER_STATUSES, layoutGeom, themeFill } from '../../../shared/catalog.js';
import { STYLES, PALETTES } from '../../../shared/art.js';

const r = Router();

r.post('/login', limit('login', 10, 15 * 60_000), async (req, res) => {
  const email = str(req.body?.email, 200).toLowerCase();
  const user = (await q('select * from admin_user where email = $1', [email])).rows[0];
  const ok = await checkPassword(req.body?.password ?? '', user?.password_hash);
  if (!user || !ok) throw new HttpError(401, 'That email and password do not match.');
  await startSession(res, user.id);
  res.json({ email: user.email });
});

r.post('/logout', async (req, res) => {
  await endSession(req, res);
  res.json({ ok: true });
});

r.use(requireAdmin);

r.get('/me', (req, res) => res.json({ email: req.admin.email }));

/* ---- orders ---- */

r.get('/stats', async (req, res) => {
  const [byStatus, sales, open] = await Promise.all([
    q('select status, count(*)::int as n from orders group by status'),
    q(`select count(*) filter (where created_at > now() - interval '1 day')::int as today_orders,
              coalesce(sum(total) filter (where created_at > now() - interval '1 day'), 0)::int as today_sales,
              count(*) filter (where created_at > now() - interval '7 days')::int as week_orders,
              coalesce(sum(total) filter (where created_at > now() - interval '7 days'), 0)::int as week_sales
       from orders where status not in ('pending_payment', 'cancelled')`),
    q("select count(*)::int as n from support_request where status = 'open'"),
  ]);
  res.json({ byStatus: Object.fromEntries(byStatus.rows.map((x) => [x.status, x.n])), ...sales.rows[0], openRequests: open.rows[0].n });
});

r.get('/orders', async (req, res) => {
  const status = ORDER_STATUSES.includes(req.query.status) ? req.query.status : null;
  const term = str(req.query.q, 60);
  const rows = (await q(
    `select number, status, pay_method, paid, name, phone, city, total, created_at, expected_by, jsonb_array_length(lines) as line_count
     from orders
     where ($1::text is null or status = $1) and ($2 = '' or number ilike '%' || $2 || '%' or phone like '%' || $2 || '%' or name ilike '%' || $2 || '%')
     order by created_at desc limit 300`,
    [status, term],
  )).rows;
  res.json(rows);
});

async function orderDetail(number) {
  const o = (await q('select * from orders where number = $1', [number])).rows[0];
  if (!o) throw new HttpError(404, 'No order with that number.');
  o.events = (await q('select status, note, at from order_event where order_id = $1 order by at', [o.id])).rows;
  return o;
}
r.get('/orders/:number', async (req, res) => res.json(await orderDetail(req.params.number)));

// move an order along, and note why; a paid order that is cancelled needs a refund from the Razorpay dashboard
r.patch('/orders/:number', async (req, res) => {
  const b = req.body ?? {};
  const o = await orderDetail(req.params.number);
  const status = b.status ?? o.status;
  if (!ORDER_STATUSES.includes(status) || (status === 'pending_payment' && o.status !== 'pending_payment')) throw new HttpError(400, 'Choose a valid status.');
  const courier = b.courier === undefined ? o.courier : str(b.courier, 60) || null;
  const awb = b.awb === undefined ? o.awb : str(b.awb, 60) || null;
  const note = str(b.note, 300);
  await q('update orders set status = $2, courier = $3, awb = $4, updated_at = now() where id = $1', [o.id, status, courier, awb]);
  if (status !== o.status || note) {
    await q('insert into order_event (order_id, status, note) values ($1, $2, $3)', [o.id, status, note || (status === 'shipped' && awb ? `${courier || 'Courier'} ${awb}` : null)]);
  }
  res.json(await orderDetail(o.number));
});

/* ---- products ---- */

r.get('/products', async (req, res) => {
  res.json((await q('select * from product order by created_at desc, id')).rows.map(toProduct));
});

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

async function readProduct(b, existing) {
  const fail = (m) => {
    throw new HttpError(400, m);
  };
  const name = str(b.name, 80);
  if (name.length < 2) fail('Give the product a name.');
  const type = existing?.type ?? b.type;
  if (!TYPES[type]) fail('Choose a product type.');
  if (!THEMES[b.theme]) fail('Choose a theme.');

  let image = null;
  if (b.image) {
    const ok = typeof b.image === 'string' && (await q('select 1 from upload where file = $1', [b.image])).rowCount;
    if (!ok) fail('Upload the image again.');
    image = b.image;
  }
  let art = null;
  if (b.art?.style) {
    if (!STYLES[b.art.style]) fail('Choose an artwork style.');
    if (!PALETTES[b.art.pal]) fail('Choose a colour palette.');
    const no = existing?.no ?? Number((await q("select coalesce(max((art->>'no')::int), 0) + 1 as n from product")).rows[0].n);
    art = { style: b.art.style, pal: b.art.pal, words: str(b.art.words, 40).toUpperCase() || name.toUpperCase(), num: str(b.art.num, 3) || null, no, ...(existing?.seed ? { seed: existing.seed } : {}) };
  }
  if (type !== 'pack' && !art && !image) fail('Upload an image or choose an artwork style.');

  const pieces = type === 'split' ? Number(b.pieces) : null;
  if (type === 'split' && ![3, 4, 5].includes(pieces)) fail('A split poster has 3, 4 or 5 panels.');
  const frame = type === 'framed' ? b.frame : null;
  if (type === 'framed' && !FRAMES.some((f) => f.id === frame)) fail('Choose the frame it comes in.');
  let layout = null, fills = null;
  if (type === 'pack') {
    layout = b.layout;
    if (!LAYOUTS[layout]) fail('Choose a wall layout.');
    const n = layoutGeom(layout).slots.length;
    const posters = (await q("select id, theme from product where type = 'poster' and active order by sold desc")).rows;
    fills = Array.isArray(b.fills) && b.fills.length ? b.fills.map(String) : themeFill(posters, b.theme, n);
    const known = new Set(posters.map((p) => p.id));
    if (fills.length !== n) fail(`This layout has ${n} spots: list ${n} poster ids.`);
    const unknown = fills.filter((id) => !known.has(id));
    if (unknown.length) fail(`These are not active posters: ${unknown.join(', ')}.`);
  }
  return { name, type, theme: b.theme, image, art, pieces, frame, layout, fills, active: b.active !== false };
}

r.post('/products', async (req, res) => {
  const p = await readProduct(req.body ?? {});
  const id = slug(str(req.body?.id, 60) || p.name);
  if (id.length < 2) throw new HttpError(400, 'Give the product a name with letters or numbers.');
  if ((await q('select 1 from product where id = $1', [id])).rowCount) throw new HttpError(409, `A product with the id "${id}" already exists. Change the name.`);
  const row = (await q(
    `insert into product (id, type, theme, name, image, art, pieces, frame, layout, fills, active)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning *`,
    [id, p.type, p.theme, p.name, p.image, p.art, p.pieces, p.frame, p.layout, p.fills, p.active],
  )).rows[0];
  res.status(201).json(toProduct(row));
});

r.put('/products/:id', async (req, res) => {
  const old = (await q('select * from product where id = $1', [req.params.id])).rows[0];
  if (!old) throw new HttpError(404, 'No product with that id.');
  const p = await readProduct(req.body ?? {}, toProduct(old));
  const row = (await q(
    `update product set theme = $2, name = $3, image = $4, art = $5, pieces = $6, frame = $7, layout = $8, fills = $9, active = $10
     where id = $1 returning *`,
    [old.id, p.theme, p.name, p.image, p.art, p.pieces, p.frame, p.layout, p.fills, p.active],
  )).rows[0];
  res.json(toProduct(row));
});

/* ---- prices ---- */

r.get('/prices', async (req, res) => res.json(await getPrices()));
r.put('/prices', async (req, res) => res.json(await savePrices(req.body)));

/* ---- help requests ---- */

r.get('/requests', async (req, res) => {
  const status = ['open', 'closed'].includes(req.query.status) ? req.query.status : null;
  const rows = (await q('select * from support_request where ($1::text is null or status = $1) order by created_at desc limit 300', [status])).rows;
  res.json(rows.map((x) => ({ ...x, ref: `REQ-${1000 + Number(x.id)}` })));
});
r.patch('/requests/:id', async (req, res) => {
  const status = req.body?.status;
  if (!['open', 'closed'].includes(status)) throw new HttpError(400, 'Choose open or closed.');
  const row = (await q('update support_request set status = $2 where id = $1 returning *', [Number(req.params.id) || 0, status])).rows[0];
  if (!row) throw new HttpError(404, 'No request with that id.');
  res.json({ ...row, ref: `REQ-${1000 + Number(row.id)}` });
});

export default r;
