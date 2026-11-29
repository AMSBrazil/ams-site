/* Formulários AMS com proteção anti-bot.
   1. Cole a chave pública (site key) do Cloudflare Turnstile abaixo.
   2. Publique o Worker de cloudflare/worker.mjs na rota /api/forms/* (ver cloudflare/ATIVACAO.txt).
   Camadas: Turnstile (invisível para a maioria das pessoas) + armadilha de tempo + campo-isca. */
const AMS_TURNSTILE_SITE_KEY = '0x4AAAAAAGW_0duAgHde563Y';
(() => {
  const siteKey = AMS_TURNSTILE_SITE_KEY;
  const widgets = new Map();
  const forms = [...document.querySelectorAll('#contactForm,#productSheetForm')];
  const english = () => document.documentElement.lang === 'en';
  const loadedAt = Date.now();
  // A chave do Turnstile e o Worker só existem no domínio publicado.
  const liveHost = /(^|\.)amsbrazil\.com$/i.test(location.hostname);
  const failed = new Set();
  const say = (pt, en) => english() ? en : pt;

  for (const form of forms) {
    const contact = form.id === 'contactForm';
    const kind = contact ? 'contact' : 'sheet';
    const status = document.getElementById(contact ? 'formStatus' : 'productSheetStatus');
    const submit = form.querySelector('[type=submit]');

    // Campo-isca: invisível para pessoas, tentador para robôs que preenchem tudo.
    const trap = document.createElement('div');
    trap.className = 'hp';
    trap.setAttribute('aria-hidden', 'true');
    trap.innerHTML = '<label>Deixe em branco<input name="hp_field" type="text" tabindex="-1" autocomplete="off" data-lpignore="true" data-1p-ignore></label>';
    form.prepend(trap);

    // Armadilha de tempo: momento em que o formulário apareceu.
    const started = document.createElement('input');
    started.type = 'hidden'; started.name = '_t'; started.value = String(loadedAt);
    form.append(started);

    const box = document.createElement('div');
    box.className = 'verification';
    submit.before(box);
    if (!siteKey) {
      const link = document.createElement('a');
      link.href = 'mailto:contact@amsbrazil.com';
      link.textContent = 'contact@amsbrazil.com';
      box.append(link);
    }

    form.addEventListener('submit', async e => {
      e.preventDefault(); e.stopImmediatePropagation();
      if (submit.disabled) return;
      if (!siteKey || !liveHost) {
        status.textContent = say('Prévia fora do amsbrazil.com: o envio só funciona no site publicado. Escreva para contact@amsbrazil.com.',
                                 'Preview outside amsbrazil.com: sending only works on the published site. Email contact@amsbrazil.com.');
        return;
      }
      if (failed.has(form)) {
        status.textContent = say('Não foi possível verificar seu navegador. Recarregue a página ou escreva para contact@amsbrazil.com.',
                                 'We could not verify your browser. Reload the page or email contact@amsbrazil.com.');
        return;
      }
      const widget = widgets.get(form);
      const token = widget == null || !window.turnstile ? '' : window.turnstile.getResponse(widget);
      if (!token) {
        status.textContent = say('Verificando… tente novamente em instantes.', 'Verifying… please try again in a moment.');
        if (widget != null) window.turnstile.execute(widget);
        return;
      }
      submit.disabled = true;
      status.textContent = english() ? 'Sending…' : 'Enviando…';
      try {
        const response = await fetch('/api/forms/' + kind, { method: 'POST', body: new FormData(form) });
        if (response.status === 429) {
          status.textContent = english() ? 'Too many attempts. Please wait a few minutes.' : 'Muitas tentativas. Aguarde alguns minutos.';
          return;
        }
        if (!response.ok) throw Error('Submission failed');
        status.textContent = english() ? 'Request received.' : 'Solicitação recebida.';
        form.reset();
      } catch {
        status.textContent = english() ? 'Could not confirm receipt. Contact contact@amsbrazil.com.' : 'Não foi possível confirmar o recebimento. Escreva para contact@amsbrazil.com.';
      } finally { submit.disabled = false; if (widget != null) window.turnstile.reset(widget); }
    }, true);
  }

  if (!siteKey || !liveHost) return;
  window.amsRenderWidgets = () => forms.forEach(form => {
    widgets.set(form, turnstile.render(form.querySelector('.verification'), {
      sitekey: siteKey,
      action: form.id === 'contactForm' ? 'contact' : 'sheet',
      appearance: 'interaction-only',      // só aparece se o Cloudflare desconfiar
      theme: 'light',
      language: document.documentElement.lang === 'en' ? 'en' : 'pt-br',
      callback: () => failed.delete(form),
      'error-callback': () => { failed.add(form); return true; },   // evita erro solto no console
      'expired-callback': () => window.turnstile.reset(widgets.get(form))
    }));
  });
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=amsRenderWidgets&render=explicit';
  script.async = true; document.head.append(script);
})();
