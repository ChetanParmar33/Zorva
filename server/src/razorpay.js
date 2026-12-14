// Razorpay: create a payment order, check the signature the checkout returns, check webhooks.
import { createHmac, timingSafeEqual } from 'node:crypto';

const KEY = process.env.RAZORPAY_KEY_ID;
const SECRET = process.env.RAZORPAY_KEY_SECRET;
const HOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET;

export const razorpayReady = () => Boolean(KEY && SECRET);
export const razorpayKey = () => KEY || null;

export async function createPaymentOrder(rupees, receipt) {
  const r = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${KEY}:${SECRET}`).toString('base64')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: rupees * 100, currency: 'INR', receipt }),
  });
  if (!r.ok) throw new Error(`Razorpay order failed: ${r.status} ${await r.text()}`);
  return r.json();
}

const same = (a, b) => typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const hmac = (secret, data) => createHmac('sha256', secret).update(data).digest('hex');

export const paymentSignatureOk = (orderId, paymentId, signature) => same(hmac(SECRET, `${orderId}|${paymentId}`), signature);
export const webhookOk = (rawBody, signature) => Boolean(HOOK_SECRET) && same(hmac(HOOK_SECRET, rawBody), signature);
