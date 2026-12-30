import type { IncomingMessage, ServerResponse } from 'node:http';
import pg from 'pg';
import { handle } from './handler.js';
import { webPushFromEnv } from './push.js';

let pool: pg.Pool | undefined;

async function readBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  // Vercel parses the body itself; the Vite dev server does not.
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 100_000) throw new SyntaxError('Body too large');
  }
  return text ? JSON.parse(text) : {};
}

export async function serve(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const send = (status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(body));
  };
  try {
    if (req.method !== 'POST' && req.method !== 'GET') return send(405, { error: 'method_not_allowed' });
    if (!process.env.DATABASE_URL) return send(500, { error: 'database_not_configured' });
    pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
    // GET is a health check: it says only whether the tables can be reached.
    if (req.method === 'GET') {
      await pool.query('SELECT 1 FROM users LIMIT 1');
      return send(200, { ok: true });
    }
    const action = new URL(req.url ?? '/', 'http://localhost').searchParams.get('action') ?? '';
    const token = (req.headers.authorization ?? '').replace(/^Bearer /, '');
    const result = await handle(pool, action, await readBody(req), token, new Date(), webPushFromEnv());
    send(result.status, result.body);
  } catch (error) {
    if (error instanceof SyntaxError) return send(400, { error: 'bad_json' });
    console.error(error);
    send(500, { error: 'server_error' });
  }
}
