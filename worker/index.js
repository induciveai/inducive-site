import { admin, signup } from './signup.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/cross-stitch/signup') return signup(request, env);
    if (pathname === '/api/cross-stitch/signups') return admin(request, env);
    if (pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
