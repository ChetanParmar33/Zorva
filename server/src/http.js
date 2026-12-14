// Small HTTP helpers shared by the routes.

export class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export const isProd = process.env.NODE_ENV === 'production';

// ponytail: in-memory counters, per process; move to Redis if the server runs as more than one process
const hits = new Map();
export function limit(name, max, windowMs) {
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 50000) for (const [k, h] of hits) if (h.reset < now) hits.delete(k);
    const key = `${name}|${req.ip}`;
    const h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
    else if (++h.n > max) return res.status(429).json({ error: 'Too many tries. Wait a few minutes and try again.' });
    next();
  };
}

export const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
