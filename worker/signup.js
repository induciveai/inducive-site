const LIST = 'cross-stitch';
const PRODUCTION_HOSTS = new Set(['inducive.ai', 'www.inducive.ai']);
const EMAIL = /^[^\s@<>()",;:]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const MAX_BODY = 2000;

const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function readJson(request) {
  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function admin(request, env) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!token || (await sha256(token)) !== env.SIGNUP_ADMIN_SHA256) return reply(401, { ok: false });
  if (request.method === 'GET') {
    const row = await env.DB.prepare('SELECT COALESCE(SUM(internal = 0), 0) AS counted, COALESCE(SUM(internal = 1), 0) AS internal FROM signups WHERE list = ?1').bind(LIST).first();
    return reply(200, { ok: true, counted: row.counted, internal: row.internal });
  }
  if (request.method === 'DELETE') {
    const body = await readJson(request);
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email) return reply(400, { ok: false, error: 'email' });
    const { meta } = await env.DB.prepare('DELETE FROM signups WHERE email = ?1 AND list = ?2').bind(email, LIST).run();
    return reply(200, { ok: true, deleted: meta.changes });
  }
  return reply(405, { ok: false, error: 'method' });
}

export async function signup(request, env) {
  if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return reply(403, { ok: false, error: 'origin' });
  if (env.SIGNUP_LIMIT) {
    const { success } = await env.SIGNUP_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });
    if (!success) return reply(429, { ok: false, error: 'limited' });
  }
  const body = await readJson(request);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email)) return reply(400, { ok: false, error: 'email' });
  if (body.company_url) return reply(200, { ok: true });
  const internal = body.internal === true || !PRODUCTION_HOSTS.has(url.hostname) || email.endsWith('@inducive.ai');
  try {
    await env.DB.prepare('INSERT OR IGNORE INTO signups (email, list, created_at, internal) VALUES (?1, ?2, ?3, ?4)')
      .bind(email, LIST, new Date().toISOString(), internal ? 1 : 0)
      .run();
  } catch {
    console.error('signup insert failed');
    return reply(500, { ok: false, error: 'store' });
  }
  return reply(200, { ok: true });
}
