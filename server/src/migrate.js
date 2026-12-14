// Creates the tables. ponytail: one idempotent schema file; switch to numbered migrations once a live database needs a change.
import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

await pool.query(await readFile(new URL('../../netlify/database/migrations/0001_store.sql', import.meta.url), 'utf8'));
console.log('Database ready.');
await pool.end();
