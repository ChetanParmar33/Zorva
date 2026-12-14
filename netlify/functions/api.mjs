import { withLambda } from '@netlify/aws-lambda-compat';
import serverless from 'serverless-http';
import app from '../../server/src/index.js';
import { q } from '../../server/src/db.js';

const handle = serverless(app, { binary: ['image/*'] });
let ready;
async function initialize() {
  const { rows } = await q('select exists(select 1 from product) as seeded');
  if (!rows[0].seeded) await import('../../server/src/seed.js');
}

export default withLambda(async (event, context) => {
  try {
    await (ready ??= initialize());
    return await handle(event, context);
  } catch (error) {
    ready = undefined;
    throw error;
  }
});

export const config = { path: ['/api/*', '/uploads/*'] };
