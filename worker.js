// Cloudflare Worker: passes candle requests from your terminal to London Strategic Edge.
// Your London Strategic Edge key stays here as a secret named LSE_KEY, never in the app.
const ALLOWED = 'https://banele-ui.github.io';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.headers.get('Origin') !== ALLOWED) return reply({ detail: 'forbidden' }, 403, cors);
    if (url.pathname !== '/candles') return reply({ detail: 'not found' }, 404, cors);

    const q = new URLSearchParams();
    for (const k of ['symbol', 'timeframe', 'order', 'start', 'end']) {
      if (url.searchParams.has(k)) q.set(k, url.searchParams.get(k));
    }
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '500', 10) || 500, 3000);
    q.set('limit', String(limit));

    const r = await fetch('https://api.londonstrategicedge.com/vault/candles?' + q.toString(), {
      headers: { 'x-api-key': env.LSE_KEY },
      cf: { cacheTtl: 5, cacheEverything: true }
    });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};

function reply(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
}
