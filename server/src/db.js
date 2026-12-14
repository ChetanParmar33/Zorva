import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set. Copy .env.example to .env.');
pg.types.setTypeParser(1082, (v) => v); // dates stay '2026-12-20', never shifted by the time zone
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

export const q = (text, params) => pool.query(text, params);

// run fn(client) inside one transaction
export async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally {
    c.release();
  }
}
