// The web server: the API under /api, customer photos under /uploads, and the built shop for everything else.
import express from 'express';
import { existsSync } from 'node:fs';
import { q } from './db.js';
import { HttpError } from './http.js';
import shop, { UPLOAD_DIR, uploadStore } from './routes/shop.js';
import admin from './routes/admin.js';
import { markPaid } from './orders.js';
import { webhookOk } from './razorpay.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback'); // behind nginx on the same machine, req.ip is the customer's address

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY' });
  next();
});

// Razorpay tells us about payments here; it needs the raw body to check the signature
app.post('/api/razorpay/webhook', express.raw({ type: () => true, limit: '1mb' }), async (req, res) => {
  if (!webhookOk(req.body, req.get('x-razorpay-signature'))) return res.status(400).json({ error: 'Bad signature.' });
  const ev = JSON.parse(req.body.toString('utf8'));
  const pay = ev.payload?.payment?.entity;
  if (['payment.captured', 'order.paid'].includes(ev.event) && pay?.order_id) await markPaid({ razorpayOrderId: pay.order_id }, pay.id);
  res.json({ ok: true });
});

// a change from another site is refused: the browser always sends Origin on these, and it must be us
const hostOf = (u) => {
  try {
    return new URL(u).host;
  } catch {
    return '';
  }
};
const PUBLIC_HOST = hostOf(process.env.PUBLIC_URL);
app.use('/api', (req, res, next) => {
  const origin = req.get('origin');
  if (req.method === 'GET' || !origin) return next();
  const host = hostOf(origin);
  if (!host || ![req.get('host'), req.get('x-forwarded-host'), PUBLIC_HOST].includes(host)) {
    return res.status(403).json({ error: 'Requests from other sites are not allowed.' });
  }
  next();
});

app.use('/api', express.json({ limit: '300kb' }));
app.get('/api/health', async (req, res) => {
  await q('select 1');
  res.json({ ok: true });
});
app.use('/api', shop);
app.use('/api/admin', admin);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

if (uploadStore) {
  app.get('/uploads/:file', async (req, res) => {
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(req.params.file)) return res.status(404).json({ error: 'Not found.' });
    const entry = await uploadStore().getWithMetadata(req.params.file, { type: 'arrayBuffer' });
    if (!entry) return res.status(404).json({ error: 'Not found.' });
    res.set({ 'Content-Type': entry.metadata.mime, 'Cache-Control': 'public, max-age=2592000, immutable' });
    res.send(Buffer.from(entry.data));
  });
} else {
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true, index: false }));
}

// the built shop (npm run build); in development Vite serves it instead
const dist = new URL('../../client/dist/', import.meta.url).pathname;
if (existsSync(dist)) {
  app.use(express.static(dist, { index: false, setHeaders: (res, path) => path.includes('/assets/') && res.set('Cache-Control', 'public, max-age=31536000, immutable') }));
  app.get('/{*any}', (req, res) => res.sendFile(`${dist}index.html`));
}

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That file is over 20 MB. Choose a smaller one.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'The request could not be read.' });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...err.extra });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Try again in a minute.' });
});

if (import.meta.main) {
  const port = Number(process.env.PORT) || 4310;
  app.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`Server on http://localhost:${port}`));
}

export default app;
