// Cloudflare Worker: lets your terminal talk to Claude without putting your Anthropic key in the app.
// Secrets to add in Cloudflare: ANTHROPIC_KEY (required) and GOOGLE_CLIENT_ID (optional, turns on sign-in checking).
const ALLOWED = 'https://banele-ui.github.io';
const MODELS = ['claude-sonnet-5-6', 'claude-haiku-5-5'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Vary': 'Origin'
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.headers.get('Origin') !== ALLOWED) return reply({ error: { message: 'Not allowed from this site.' } }, 403, cors);
    if (request.method !== 'POST' || url.pathname !== '/chat') return reply({ error: { message: 'Not found.' } }, 404, cors);

    // Optional: only let signed-in Google users use it.
    if (env.GOOGLE_CLIENT_ID) {
      const token = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
      const check = token ? await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token)) : null;
      const info = check && check.ok ? await check.json() : null;
      if (!info || info.aud !== env.GOOGLE_CLIENT_ID || info.email_verified !== 'true') {
        return reply({ error: { message: 'Your sign-in expired. Sign out and sign in again.' } }, 401, cors);
      }
    }

    let body;
    try { body = await request.json(); } catch (e) { return reply({ error: { message: 'Bad request.' } }, 400, cors); }
    const model = MODELS.includes(body.model) ? body.model : MODELS[0];
    const max_tokens = Math.min(parseInt(body.max_tokens, 10) || 600, 800);
    const system = String(body.system || '').slice(0, 14000);
    const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-12).map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || '').slice(0, 6000)
    }));
    if (!messages.length || messages[0].role !== 'user') return reply({ error: { message: 'Bad request.' } }, 400, cors);

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env.ANTHROPIC_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens, system, messages })
    });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};

function reply(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
}
