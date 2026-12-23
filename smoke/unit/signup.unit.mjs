import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signup } from '../../worker/signup.js';

function fakeEnv({ fail = false, allow = true } = {}) {
  const rows = [];
  return {
    rows,
    SIGNUP_LIMIT: { limit: async () => ({ success: allow }) },
    DB: { prepare: () => ({ bind: (...values) => ({ run: async () => { if (fail) throw new Error('down'); rows.push(values); } }) }) },
  };
}

const post = (body, { url = 'https://inducive.ai/api/cross-stitch/signup', headers = {} } = {}) =>
  new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

test('stores a lowercased address as a real sign-up', async () => {
  const env = fakeEnv();
  const response = await signup(post({ email: '  Jane@Example.com ' }), env);
  assert.equal(response.status, 200);
  assert.deepEqual([env.rows[0][0], env.rows[0][1], env.rows[0][3]], ['jane@example.com', 'cross-stitch', 0]);
});

test('rejects empty, malformed, oversized and non-JSON input without storing', async () => {
  const env = fakeEnv();
  for (const body of [{ email: '' }, { email: 'jane' }, { email: 'a b@c.com' }, {}, 'not json', { email: `${'a'.repeat(300)}@example.com` }, { email: 'a@example.com', pad: 'x'.repeat(3000) }]) {
    assert.equal((await signup(post(body), env)).status, 400);
  }
  const form = new Request('https://inducive.ai/api/cross-stitch/signup', { method: 'POST', body: new URLSearchParams({ email: 'a@example.com' }) });
  assert.equal((await signup(form, env)).status, 400);
  assert.equal(env.rows.length, 0);
});

test('flags our own, automated and preview sign-ups as internal', async () => {
  const env = fakeEnv();
  await signup(post({ email: 'a@example.com', internal: true }), env);
  await signup(post({ email: 'skein@inducive.ai' }), env);
  await signup(post({ email: 'b@example.com' }, { url: 'https://x-inducive-site.induciveai.workers.dev/api/cross-stitch/signup' }), env);
  assert.deepEqual(env.rows.map((r) => r[3]), [1, 1, 1]);
});

test('drops bots, other origins, other methods and floods', async () => {
  const env = fakeEnv();
  assert.equal((await signup(post({ email: 'a@example.com', company_url: 'http://spam' }), env)).status, 200);
  assert.equal((await signup(post({ email: 'a@example.com' }, { headers: { origin: 'https://evil.example' } }), env)).status, 403);
  assert.equal((await signup(new Request('https://inducive.ai/api/cross-stitch/signup'), env)).status, 405);
  assert.equal((await signup(post({ email: 'a@example.com' }), fakeEnv({ allow: false }))).status, 429);
  assert.equal(env.rows.length, 0);
});

test('reports a storage failure as a failure', async () => {
  assert.equal((await signup(post({ email: 'a@example.com' }), fakeEnv({ fail: true }))).status, 500);
});
