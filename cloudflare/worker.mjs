/* Worker de formulários AMS — rota /api/forms/*  (www.amsbrazil.com e amsbrazil.com)
   Secrets: TURNSTILE_SECRET, CONTACT_ENDPOINT (Apps Script de contato ou Formspree), SHEET_ENDPOINT (Apps Script)
   Opcional: CONTACT_KEY (mesma CHAVE do contato-apps-script.gs)
   Opcional: binding de rate limit FORM_LIMITER (ver wrangler.toml)
   Diagnóstico: cada envio gera uma linha de log (sem dados pessoais) visível em
   Cloudflare → Workers & Pages → ams-forms → Logs. */

const MIN_FILL_MS = 3000;                 // ninguém preenche um formulário em menos de 3 s
const MAX_AGE_MS = 24 * 60 * 60 * 1000;   // página aberta há mais de 24 h: recarregar
const LIMITS = { name: 120, nome: 120, email: 200, subject: 200, message: 5000, observacoes: 3000 };
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
const HONEYPOTS = ['_gotcha', 'website', 'hp_field'];

const log = (kind, outcome, extra = {}) =>
  console.log(JSON.stringify({ form: kind, outcome, ...extra }));

function looksLikeSpam(fields, sheet) {
  const text = [...fields.values()].filter(v => typeof v === 'string').join(' ');
  const links = (text.match(/https?:\/\/|www\./gi) || []).length;
  if (links > 2) return 'muitos links';
  if (/\[url=|<a\s+href|\[link=/i.test(text)) return 'html/bbcode';
  const name = String(fields.get(sheet ? 'nome' : 'name') || '');
  if (/https?:\/\/|www\.|@/.test(name)) return 'link no nome';
  return '';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const kind = { '/api/forms/contact': 'contact', '/api/forms/sheet': 'sheet' }[url.pathname];
    if (!kind) return new Response(null, { status: 404 });
    if (request.method !== 'POST') return new Response(null, { status: 405 });
    if (request.headers.get('Origin') !== url.origin) { log(kind, 'recusado: origem', { origin: request.headers.get('Origin') }); return new Response(null, { status: 403 }); }
    const sheet = kind === 'sheet';
    const endpoint = sheet ? env.SHEET_ENDPOINT : env.CONTACT_ENDPOINT;
    if (!env.TURNSTILE_SECRET || !endpoint) { log(kind, 'erro: secrets ausentes'); return new Response(null, { status: 503 }); }

    const ip = request.headers.get('CF-Connecting-IP') || '';

    // Limite de envios por IP (opcional, se o binding existir).
    if (env.FORM_LIMITER && ip) {
      const { success } = await env.FORM_LIMITER.limit({ key: ip + ':' + kind });
      if (!success) { log(kind, 'recusado: limite por IP'); return new Response(null, { status: 429 }); }
    }

    try {
      const size = Number(request.headers.get('Content-Length') || 0);
      if (size > 64 * 1024) { log(kind, 'recusado: tamanho'); return new Response(null, { status: 413 }); }
      const fields = await request.formData();

      // Campos-isca preenchidos = robô. Resposta "aceita" sem encaminhar, para o robô não aprender.
      const hp = HONEYPOTS.find(k => fields.get(k));
      if (hp) { log(kind, 'descartado: campo-isca', { field: hp }); return new Response(null, { status: 204 }); }

      // Armadilha de tempo.
      const started = Number(fields.get('_t'));
      const elapsed = Date.now() - started;
      if (!Number.isFinite(started) || started <= 0 || elapsed < MIN_FILL_MS) {
        log(kind, 'descartado: tempo', { elapsed_ms: Number.isFinite(elapsed) ? elapsed : null });
        return new Response(null, { status: 204 });
      }
      if (elapsed > MAX_AGE_MS) { log(kind, 'recusado: página antiga'); return new Response(null, { status: 400 }); }

      // Turnstile.
      const token = fields.get('cf-turnstile-response');
      if (typeof token !== 'string' || !token || token.length > 2048) { log(kind, 'recusado: sem token turnstile'); return new Response(null, { status: 403 }); }
      const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
      if (ip) body.set('remoteip', ip);
      const verified = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
      const check = await verified.json();
      if (!check.success || check.hostname !== url.hostname || check.action !== kind) {
        log(kind, 'recusado: turnstile', { success: check.success, hostname: check.hostname, action: check.action, codes: check['error-codes'] });
        return new Response(null, { status: 403 });
      }

      // Validação dos campos.
      const required = sheet ? ['nome', 'email', 'instituicao', 'pagamento'] : ['name', 'email', 'message'];
      const missing = required.filter(key => !String(fields.get(key) || '').trim());
      if (missing.length) { log(kind, 'recusado: campos obrigatórios', { missing }); return new Response(null, { status: 400 }); }
      if (!EMAIL_RE.test(String(fields.get('email')).trim())) { log(kind, 'recusado: e-mail inválido'); return new Response(null, { status: 400 }); }
      for (const [key, max] of Object.entries(LIMITS)) {
        if (String(fields.get(key) || '').length > max) { log(kind, 'recusado: campo longo', { field: key }); return new Response(null, { status: 400 }); }
      }

      // Suspeita de spam: encaminha mesmo assim, marcada no assunto (não perde contato real).
      const spam = looksLikeSpam(fields, sheet);
      if (spam) fields.set('_subject', '[possível spam] ' + String(fields.get('_subject') || 'Contato via site AMS'));

      [...HONEYPOTS, 'cf-turnstile-response', '_t'].forEach(k => fields.delete(k));

      // Contato via Google Apps Script (planilha + e-mail): envia JSON e só confirma se o script responder {"ok":true}.
      if (!sheet && /script\.google(usercontent)?\.com/i.test(endpoint)) {
        const data = Object.fromEntries(fields);
        if (env.CONTACT_KEY) data._key = env.CONTACT_KEY;
        const up = await fetch(endpoint, {
          method: 'POST', redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(data)
        });
        let ok = false, error;
        try { const j = JSON.parse(await up.text()); ok = j.ok === true; error = j.error; } catch { error = 'resposta não-JSON'; }
        log(kind, ok ? 'encaminhado' : 'erro no destino', { destino: 'apps-script', status: up.status, error, spam: spam || undefined });
        return new Response(null, { status: ok ? 204 : 502 });
      }

      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: sheet ? { 'Content-Type': 'text/plain;charset=utf-8' } : { 'Accept': 'application/json' },
        body: sheet ? JSON.stringify(Object.fromEntries(fields)) : fields
      });
      // resposta do Formspree (sem dados pessoais); da planilha registra só o status
      const reply = sheet ? undefined : (await upstream.text()).slice(0, 300);
      log(kind, upstream.ok ? 'encaminhado' : 'erro no destino', { status: upstream.status, reply, spam: spam || undefined });
      return new Response(null, { status: upstream.ok ? 204 : 502 });
    } catch (err) {
      log(kind, 'erro: exceção', { message: String(err && err.message || err) });
      return new Response(null, { status: 502 });
    }
  }
};
