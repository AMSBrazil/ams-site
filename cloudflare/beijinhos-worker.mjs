/* Worker "ams-beijinhos" — contador compartilhado de beijinhos (amsbrazil.com/meuamor/beijinhos.html)
   Rotas na Cloudflare:  www.amsbrazil.com/api/beijinhos*   e   amsbrazil.com/api/beijinhos*
   Binding D1:  DB  ->  banco "beijinhos", com a tabela criada assim (uma vez, no Console do D1):
     CREATE TABLE IF NOT EXISTS contador (id INTEGER PRIMARY KEY, total INTEGER NOT NULL, dia TEXT NOT NULL, hoje INTEGER NOT NULL);
     INSERT OR IGNORE INTO contador VALUES (1, 0, '', 0);
   GET  -> { hoje, total }
   POST { n } (1 a 50 beijinhos de uma vez) -> soma e devolve { hoje, total }
   "hoje" zera à meia-noite de Brasília. */

const TZ = 'America/Sao_Paulo';
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());   // AAAA-MM-DD
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/beijinhos') return fetch(request);
    const dia = hoje();

    if (request.method === 'GET') {
      const r = await env.DB.prepare('SELECT total, dia, hoje FROM contador WHERE id = 1').first();
      if (!r) return json({ hoje: 0, total: 0 });
      return json({ hoje: r.dia === dia ? r.hoje : 0, total: r.total });
    }

    if (request.method === 'POST') {
      if (request.headers.get('Origin') !== url.origin) return json({ erro: 'origem' }, 403);
      let n = 1;
      try { n = parseInt((await request.json()).n, 10) || 1; } catch {}
      n = Math.max(1, Math.min(50, n));
      // soma atômica: se virou o dia, o "hoje" recomeça
      const r = await env.DB.prepare(
        'UPDATE contador SET hoje = CASE WHEN dia = ?1 THEN hoje + ?2 ELSE ?2 END, dia = ?1, total = total + ?2 ' +
        'WHERE id = 1 RETURNING total, hoje'
      ).bind(dia, n).first();
      return json(r ? { hoje: r.hoje, total: r.total } : { erro: 'tabela vazia' }, r ? 200 : 500);
    }

    return json({ erro: 'método' }, 405);
  }
};
