/* Aviso de cookies (LGPD). O Google Analytics só é carregado após "Aceitar".
   A escolha fica salva no navegador (localStorage "ams_consent": granted | denied).
   Qualquer elemento com [data-cookie-prefs] reabre o aviso. */
(() => {
  // pasta do site, a partir do próprio script (funciona em /, /en/ e ao abrir o arquivo direto)
  const SITE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : '/';
  const FILE = location.protocol === 'file:';
  const KEY = 'ams_consent';
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const set = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const isEn = () => (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  const T = {
    pt: { text: 'Usamos cookies do Google Analytics para entender como o site é usado. Eles só são ativados se você aceitar.',
          more: 'Política de privacidade', accept: 'Aceitar', reject: 'Recusar', label: 'Aviso de cookies' },
    en: { text: 'We use Google Analytics cookies to understand how the site is used. They are only enabled if you accept.',
          more: 'Privacy policy', accept: 'Accept', reject: 'Decline', label: 'Cookie notice' }
  };
  let box = null;

  function styles() {
    if (document.getElementById('ams-consent-style')) return;
    const st = document.createElement('style');
    st.id = 'ams-consent-style';
    st.textContent = `
      .ams-consent{position:fixed;left:16px;bottom:16px;z-index:1000;max-width:460px;background:#0d0d0b;color:#ecebe4;
        border-left:4px solid #c8f500;border-radius:12px;padding:16px 18px;box-shadow:0 18px 50px rgba(0,0,0,.35);
        font:400 14px/1.5 'Lexend',ui-sans-serif,system-ui,sans-serif}
      .ams-consent p{margin:0}
      .ams-consent a{color:#c8f500;text-decoration:underline;text-underline-offset:2px}
      .ams-consent .ams-c-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
      .ams-consent button{border-radius:999px;padding:8px 18px;font-weight:500;font-size:14px;line-height:1.2;font-family:inherit;cursor:pointer;border:1.5px solid #c8f500}
      .ams-consent .ams-c-accept{background:#c8f500;color:#111}
      .ams-consent .ams-c-reject{background:transparent;color:#fff;border-color:#fff}
      .ams-consent button:focus-visible{outline:2px solid #fff;outline-offset:2px}
      body.ams-consent-open .waFloat{bottom:calc(var(--ams-consent-h,0px) + 28px)!important}
      @media (max-width:700px){.ams-consent{left:12px;right:12px;bottom:12px;max-width:none;font-size:13px;padding:14px 16px}}`;
    document.head.appendChild(st);
  }

  function paint() {
    if (!box) return;
    const t = T[isEn() ? 'en' : 'pt'];
    box.setAttribute('aria-label', t.label);
    box.querySelector('.ams-c-text').textContent = t.text + ' ';
    const a = box.querySelector('a');
    a.textContent = t.more;
    a.href = SITE + 'privacidade/' + (FILE ? 'index.html' : '') + (isEn() ? '?lang=en' : '');
    box.querySelector('.ams-c-accept').textContent = t.accept;
    box.querySelector('.ams-c-reject').textContent = t.reject;
  }

  function show() {
    styles();
    if (!box) {
      box = document.createElement('div');
      box.className = 'ams-consent';
      box.setAttribute('role', 'region');
      box.innerHTML = '<p><span class="ams-c-text"></span><a></a>.</p><div class="ams-c-actions">'
        + '<button type="button" class="ams-c-accept"></button><button type="button" class="ams-c-reject"></button></div>';
      box.querySelector('.ams-c-accept').onclick = () => choose('granted');
      box.querySelector('.ams-c-reject').onclick = () => choose('denied');
      document.body.appendChild(box);
    }
    paint();
    box.hidden = false;
    document.body.classList.add('ams-consent-open');
    document.body.style.setProperty('--ams-consent-h', box.offsetHeight + 'px');
  }

  function hide() {
    if (box) box.hidden = true;
    document.body.classList.remove('ams-consent-open');
  }

  function clearGA() {   // ao recusar, remove cookies do Analytics que já existam
    const host = location.hostname, parts = host.split('.');
    const domains = ['', host, '.' + host, '.' + parts.slice(-2).join('.')];
    document.cookie.split(';').map(c => c.trim().split('=')[0]).filter(n => /^_ga/.test(n)).forEach(n => {
      domains.forEach(d => { document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : ''); });
    });
  }

  function choose(v) {
    set(v);
    hide();
    if (v === 'granted') { if (window.amsLoadGA) window.amsLoadGA(); }
    else clearGA();
  }

  window.amsOpenConsent = show;
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-cookie-prefs]');
    if (el) { e.preventDefault(); show(); }
  });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  // ao abrir os arquivos direto do computador, links de pasta ("privacidade/") abrem o index.html
  function fixFileLinks() {
    if (!FILE) return;
    document.querySelectorAll('a[href]').forEach(a => {
      const h = a.getAttribute('href');
      if (/^(https?:|mailto:|tel:|#|javascript:)/i.test(h)) return;
      const m = h.match(/^([^?#]*\/)([?#].*)?$/);
      if (m) a.setAttribute('href', m[1] + 'index.html' + (m[2] || ''));
    });
  }

  const start = () => {
    fixFileLinks();
    const c = get();
    if (c === 'granted') { if (window.amsLoadGA) window.amsLoadGA(); }
    else if (c !== 'denied') show();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
