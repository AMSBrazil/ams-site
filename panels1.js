/* Seções que só aparecem ao clicar (Sobre, Rastreador, Contato). */
(() => {
  const panels = [...document.querySelectorAll('.panel[data-group]')];
  if (!panels.length) return;
  const sheet = document.getElementById('acquisition');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function groupOf(id) {
    if (id === 'acquisition' || id === 'product-sheet-form') return 'tracker';
    const el = document.getElementById(id);
    const panel = el && el.closest('.panel[data-group]');
    return panel ? panel.dataset.group : null;
  }

  function open(group, targetId, scroll) {
    panels.forEach(p => {
      const on = p.dataset.group === group;
      if (on && p.hidden) {
        p.hidden = false;
        // imagens opcionais: só carregam quando a seção abre (somem se o arquivo não existir)
        p.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
        p.classList.remove('in');
        requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('in')));
      } else if (!on) {
        p.hidden = true;
        p.classList.remove('in');
      }
    });
    if (group !== 'tracker' && sheet) sheet.classList.remove('open');
    document.dispatchEvent(new CustomEvent('ams:panel', { detail: group }));
    if (scroll) {
      const target = document.getElementById(targetId);
      if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' }));
    }
  }

  document.addEventListener('click', e => {
    if (e.defaultPrevented) return;                 // ex.: botão do product sheet já tratou
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const group = id && groupOf(id);
    if (!group) return;                             // #home etc. seguem o padrão
    e.preventDefault();
    open(group, id, true);
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
  });

  function fromHash(scroll) {
    const id = location.hash.slice(1);
    const group = id && groupOf(id);
    if (group) open(group, id, scroll);
  }
  window.addEventListener('popstate', () => fromHash(true));
  fromHash(true);
})();
