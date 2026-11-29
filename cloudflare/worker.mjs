/* Worker de formulários AMS — rota /api/forms/*
   Secrets: TURNSTILE_SECRET, CONTACT_ENDPOINT (Formspree), SHEET_ENDPOINT (Apps Script)
   Opcional: binding de rate limit FORM_LIMITER (ver wrangler.toml) */

const MIN_FILL_MS = 3000;                 // ninguém preenche um formulário em menos de 3 s
const MAX_AGE_MS = 24 * 60 * 60 * 1000;   // página aberta há mais de 24 h: recarregar
const LIMITS = { name: 120, nome: 120, email: 200, subject: 200, message: 5000, observacoes: 3000 };
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

// Resposta "aceita" sem encaminhar nada: o robô não aprende o que o bloqueou.
const silentDrop = () => new Response(null, { status: 204 });

function looksLikeSpam(fields, sheet) {
  const text = [...fields.values()].filter(v => typeof v === 'string').join(' ');
  const links = (text.match(/https?:\/\/|www\./gi) || []).length;
  if (links > 2) return true;
  if (/\[url=|<a\s+href|\[link=/i.test(text)) return true;
  const name = String(fields.get(sheet ? 'nome' : 'name') || '');
  if (/https?:\/\/|www\.|@/.test(name)) return true;
  return false;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const kind = { '/api/forms/contact': 'contact', '/api/forms/sheet': 'sheet' }[url.pathname];
    if (!kind) return new Response(null, { status: 404 });
    if (request.method !== 'POST') return new Response(null, { status: 405 });
    if (request.headers.get('Origin') !== url.origin) return new Response(null, { status: 403 });
    const sheet = kind === 'sheet';
    const endpoint = sheet ? env.SHEET_ENDPOINT : env.CONTACT_ENDPOINT;
    if (!env.TURNSTILE_SECRET || !endpoint) return new Response(null, { status: 503 });

    const ip = request.headers.get('CF-Connecting-IP') || '';

    // Limite de envios por IP (opcional, se o binding existir).
    if (env.FORM_LIMITER && ip) {
      const { success } = await env.FORM_LIMITER.limit({ key: ip + ':' + kind });
      if (!success) return new Response(null, { status: 429 });
    }

    try {
      const size = Number(request.headers.get('Content-Length') || 0);
      if (size > 64 * 1024) return new Response(null, { status: 413 });
      const fields = await request.formData();

      // Campos-isca preenchidos = robô.
      if (fields.get('_gotcha') || fields.get('website')) return silentDrop();

      // Armadilha de tempo.
      const started = Number(fields.get('_t'));
      const elapsed = Date.now() - started;
      if (!Number.isFinite(started) || started <= 0 || elapsed < MIN_FILL_MS) return silentDrop();
      if (elapsed > MAX_AGE_MS) return new Response(null, { status: 400 });

      // Turnstile.
      const token = fields.get('cf-turnstile-response');
      if (typeof token !== 'string' || !token || token.length > 2048) return new Response(null, { status: 403 });
      const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
      if (ip) body.set('remoteip', ip);
      const verified = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
      const check = await verified.json();
      if (!check.success || check.hostname !== url.hostname || check.action !== kind) return new Response(null, { status: 403 });

      // Validação dos campos.
      const required = sheet ? ['nome', 'email', 'instituicao', 'pagamento'] : ['name', 'email', 'message'];
      if (required.some(key => !String(fields.get(key) || '').trim())) return new Response(null, { status: 400 });
      if (!EMAIL_RE.test(String(fields.get('email')).trim())) return new Response(null, { status: 400 });
      for (const [key, max] of Object.entries(LIMITS)) {
        if (String(fields.get(key) || '').length > max) return new Response(null, { status: 400 });
      }
      if (looksLikeSpam(fields, sheet)) return silentDrop();

      ['cf-turnstile-response', '_gotcha', 'website', '_t'].forEach(k => fields.delete(k));
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: sheet ? { 'Content-Type': 'text/plain;charset=utf-8' } : { 'Accept': 'application/json' },
        body: sheet ? JSON.stringify(Object.fromEntries(fields)) : fields
      });
      return new Response(null, { status: upstream.ok ? 204 : 502 });
    } catch { return new Response(null, { status: 502 }); }
  }
};
