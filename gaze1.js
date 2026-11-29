/* Desenha um círculo verde em volta da pupila quando o mouse passa sobre o olho. */
(() => {
  // pasta do site, a partir do próprio script (funciona em /, /en/ e ao abrir o arquivo direto)
  const SITE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : '/';
  const mast = document.querySelector('.mast');
  const svg = mast && mast.querySelector('.gaze');
  if (!svg) return;
  const g = svg.querySelector('.gaze-g');
  const ring = svg.querySelector('.gaze-ring');
  const halo = svg.querySelector('.gaze-halo');
  const ticks = [...svg.querySelectorAll('.gaze-ticks line')];
  const probe = document.createElement('div');   // mede var(--eye-h) já resolvida pelo CSS
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0;height:var(--eye-h,0px)';
  mast.appendChild(probe);

  // Posição da pupila em media/eye.webp (fração da largura/altura) e proporção da imagem.
  const IMG_RATIO = 2.4, PUPIL_X = 0.7202, PUPIL_Y = 0.519, PUPIL_R = 0.0645;

  function pct(v, fallback) {
    const n = parseFloat(v);
    if (v && v.trim().endsWith('%')) return n / 100;
    if (v === 'left' || v === 'top') return 0;
    if (v === 'right' || v === 'bottom') return 1;
    if (v === 'center') return 0.5;
    return fallback;
  }

  function place() {
    const w = mast.clientWidth, h = mast.clientHeight;
    const cs = getComputedStyle(mast);
    const [px, py] = (cs.backgroundPosition.split(',')[0] || '50% 50%').trim().split(/\s+/);
    // altura renderizada da imagem: "cover" no desktop; no celular, a altura vem de var(--eye-h)
    const scale = cs.backgroundSize.includes('cover')
      ? Math.max(w / IMG_RATIO, h)
      : probe.offsetHeight;
    const iw = scale * IMG_RATIO, ih = scale;
    const ox = (w - iw) * pct(px, 0.5), oy = (h - ih) * pct(py, 0.5);
    const x = ox + PUPIL_X * iw, y = oy + PUPIL_Y * ih;
    const r = Math.max(8, PUPIL_R * ih * 1.04);   // traço sobre a borda da pupila
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    ring.setAttribute('r', r.toFixed(1));
    halo.setAttribute('r', r.toFixed(1));
    const a = r * 1.22, b = r * 1.48;
    [[a, 0, b, 0], [0, a, 0, b], [-a, 0, -b, 0], [0, -a, 0, -b]].forEach((c, i) => {
      ['x1', 'y1', 'x2', 'y2'].forEach((k, j) => ticks[i].setAttribute(k, c[j].toFixed(1)));
    });
    return { x, w };
  }

  let geo = place();
  new ResizeObserver(() => { geo = place(); }).observe(mast);
  matchMedia('(max-width: 700px)').addEventListener('change', () => { geo = place(); });
  addEventListener('resize', () => { geo = place(); }, { passive: true });

  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (/[?&]gaze\b/.test(location.search)) mast.classList.add('gazing');   // teste: index.html?gaze
  else if (canHover) {
    // Ativa quando o mouse está sobre a metade direita (o olho).
    mast.addEventListener('pointermove', e => {
      const rect = mast.getBoundingClientRect();
      mast.classList.toggle('gazing', e.clientX - rect.left > rect.width * 0.45);
    });
    mast.addEventListener('pointerleave', () => mast.classList.remove('gazing'));
  } else {
    // Em telas de toque, desenha uma vez depois que a imagem carrega.
    const img = new Image();
    img.onload = () => setTimeout(() => mast.classList.add('gazing'), 900);
    img.src = SITE + (matchMedia('(max-width: 900px)').matches ? 'media/eye-sm.webp' : 'media/eye.webp');
  }
})();
