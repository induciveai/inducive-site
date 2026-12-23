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
