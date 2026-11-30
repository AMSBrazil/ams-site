/* Worker de downloads AMS — entrega arquivos do GitHub Releases com o endereço do site.
   Ex.: https://www.amsbrazil.com/ams-install.exe  (o visitante nunca vê github.com)
   Rotas na Cloudflare: www.amsbrazil.com/ams-install.exe  e  amsbrazil.com/ams-install.exe
   NOVA VERSÃO: troque só a TAG abaixo (e publique o .exe nesse release do GitHub). */

const TAG = 'v1.2_beta';
const RELEASES = 'https://github.com/AMSBrazil/AMS-EyeTracker-Releases/releases/download/';

// endereço no site  ->  arquivo no release
const FILES = {
  '/ams-install.exe': 'ams-install.exe'
};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const asset = FILES[url.pathname];
    if (!asset) return fetch(request);                       // qualquer outra coisa segue para o site
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    // repassa "Range" para permitir retomar downloads interrompidos
    const fwd = new Headers();
    const range = request.headers.get('Range');
    if (range) fwd.set('Range', range);

    const upstream = await fetch(RELEASES + TAG + '/' + asset, {
      method: request.method, headers: fwd, redirect: 'follow'
    });

    if (upstream.status === 404) {
      console.log(JSON.stringify({ download: asset, tag: TAG, outcome: 'arquivo não encontrado no release' }));
      return new Response('Arquivo indisponível no momento. Escreva para contact@amsbrazil.com.', {
        status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }

    const h = new Headers();
    for (const k of ['Content-Length', 'Content-Range', 'Accept-Ranges', 'ETag', 'Last-Modified']) {
      const v = upstream.headers.get(k);
      if (v) h.set(k, v);
    }
    h.set('Content-Type', 'application/octet-stream');
    h.set('Content-Disposition', `attachment; filename="${asset}"`);
    h.set('Cache-Control', 'public, max-age=600');
    if (!h.has('Accept-Ranges')) h.set('Accept-Ranges', 'bytes');
    return new Response(request.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: h });
  }
};
