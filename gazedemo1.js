/* Demonstração animada do olhar em 4 situações: leitura, supermercado, filme e tarefa manual.
   Fixações (círculos ∝ duração), sacadas rápidas e trilha do olhar sobre cenas desenhadas em SVG. */
(() => {
  const host = document.getElementById('gazeDemo');
  if (!host) return;
  const NS = 'http://www.w3.org/2000/svg';
  const W = 1600, H = 900, SACCADE = 70;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  // gerador pseudoaleatório determinístico (mesma cena sempre)
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const t = key => {
    const i18n = window.AMS_i18n, lang = i18n ? i18n.getLang() : 'pt';
    return (i18n && i18n.dict[lang] && i18n.dict[lang][key]) || key;
  };

  /* ---------------- cenas ---------------- */

  function sceneReading(g) {
    const r = rng(7);
    el('rect', { width: W, height: H, fill: '#e9e3d6' }, g);
    el('rect', { x: 236, y: 92, width: 1128, height: 740, rx: 6, fill: '#000', opacity: .08 }, g);
    el('rect', { x: 226, y: 80, width: 1128, height: 740, rx: 6, fill: '#fbf8f1' }, g);
    el('rect', { x: 316, y: 150, width: 420, height: 30, rx: 6, fill: '#1c1c19' }, g);
    const fix = [];
    let y = 248;
    for (let line = 0; line < 9; line++, y += 62) {
      let x = 316; const words = [];
      const end = line === 8 ? 900 : 1264;
      while (x < end - 60) {
        const w = 36 + Math.floor(r() * 130);
        if (x + w > end) break;
        el('rect', { x, y, width: w, height: 17, rx: 5, fill: '#3a3934', opacity: .78 }, g);
        words.push(x + w * 0.42);
        x += w + 22;
      }
      if (line < 5) {                                   // o olhar lê as 5 primeiras linhas
        let i = 0;
        while (i < words.length) {
          fix.push({ x: words[i], y: y + 8, d: 170 + r() * 160 });
          if (r() < 0.12 && i > 1) fix.push({ x: words[i - 1], y: y + 8, d: 160 });  // regressão
          i += r() < 0.55 ? 1 : 2;
        }
      }
    }
    return { fix };
  }

  function sceneShop(g) {
    const r = rng(11);
    el('rect', { width: W, height: H, fill: '#ddd6c6' }, g);
    el('rect', { x: 0, y: 0, width: W, height: 60, fill: '#c9c1ae' }, g);
    const palette = ['#c9452e', '#2e5aa8', '#e0b43c', '#3f8f5a', '#f4f1ea', '#6b4aa0', '#e07b2e', '#1f1f1c'];
    const shelves = [300, 560, 820];
    const items = [];
    shelves.forEach((sy, si) => {
      let x = 70;
      while (x < W - 160) {
        const w = 90 + Math.floor(r() * 90), h = 120 + Math.floor(r() * 90);
        const c = palette[Math.floor(r() * palette.length)];
        const top = sy - h;
        el('rect', { x, y: top, width: w, height: h, rx: 8, fill: c }, g);
        el('rect', { x: x + 12, y: top + h * 0.35, width: w - 24, height: h * 0.28, rx: 4, fill: '#fff', opacity: c === '#f4f1ea' ? .0 : .85 }, g);
        el('rect', { x: x + 20, y: top + h * 0.43, width: (w - 40) * 0.7, height: 8, rx: 3, fill: c, opacity: .9 }, g);
        items.push({ x: x + w / 2, y: top + h * 0.45, tag: { x: x + w / 2, y: sy + 30 } });
        x += w + 26;
      }
      el('rect', { x: 30, y: sy, width: W - 60, height: 22, fill: '#7d725d' }, g);
      for (let tx = 90; tx < W - 120; tx += 240) {
        el('rect', { x: tx, y: sy + 22, width: 70, height: 28, rx: 3, fill: '#fffdf6' }, g);
        el('rect', { x: tx + 10, y: sy + 32, width: 40, height: 8, rx: 2, fill: '#c9452e' }, g);
      }
      if (si === 2) el('rect', { x: 0, y: sy + 50, width: W, height: H - sy - 50, fill: '#bfb6a2' }, g);
    });
    const pick = i => items[Math.min(items.length - 1, i)];
    const seq = [3, 4, 4, 11, 12, 12, 5, 19, 12];
    const fix = seq.map((i, k) => {
      const it = pick(i);
      const onTag = k === 2 || k === 5;
      return onTag ? { x: it.tag.x, y: it.tag.y, d: 380 } : { x: it.x + (r() - .5) * 30, y: it.y + (r() - .5) * 30, d: k === 4 ? 950 : 260 + r() * 300 };
    });
    return { fix };
  }

  function sceneFilm(g) {
    el('rect', { width: W, height: H, fill: '#0b0d10' }, g);
    const grad = el('linearGradient', { id: 'filmSky', x1: 0, y1: 0, x2: 0, y2: 1 }, el('defs', {}, g));
    el('stop', { offset: 0, 'stop-color': '#2f3d48' }, grad);
    el('stop', { offset: 1, 'stop-color': '#151b21' }, grad);
    el('rect', { x: 0, y: 90, width: W, height: 720, fill: 'url(#filmSky)' }, g);
    el('rect', { x: 980, y: 170, width: 380, height: 300, rx: 8, fill: '#e6b86a', opacity: .18 }, g); // janela
    el('rect', { x: 0, y: 640, width: W, height: 170, fill: '#10151a', opacity: .9 }, g);
    const person = (cx, skin, hair, coat, flip) => {
      el('path', { d: `M${cx - 190} 810 Q${cx - 170} 560 ${cx} 545 Q${cx + 170} 560 ${cx + 190} 810 Z`, fill: coat }, g);
      el('rect', { x: cx - 34, y: 470, width: 68, height: 90, rx: 20, fill: skin }, g);
      el('ellipse', { cx, cy: 400, rx: 92, ry: 112, fill: skin }, g);
      el('path', { d: `M${cx - 96} 392 Q${cx - 100} 270 ${cx} 278 Q${cx + 104} 272 ${cx + 96} 380 Q${cx + 60} 318 ${cx - 10} 330 Q${cx - 70} 332 ${cx - 96} 392 Z`, fill: hair }, g);
      const ex = flip ? -1 : 1;
      el('ellipse', { cx: cx - 30 * ex + 12 * ex, cy: 405, rx: 9, ry: 6, fill: '#1a1210' }, g);
      el('ellipse', { cx: cx + 30 * ex + 12 * ex, cy: 405, rx: 9, ry: 6, fill: '#1a1210' }, g);
      el('path', { d: `M${cx - 20 + 10 * ex} 462 Q${cx + 10 * ex} 474 ${cx + 22 + 10 * ex} 462`, stroke: '#6b3a2e', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, g);
    };
    person(500, '#c99a7a', '#2a1d16', '#3b4a5a', false);
    person(1110, '#8a5a44', '#14100e', '#5a3b33', true);
    el('rect', { x: 0, y: 0, width: W, height: 90, fill: '#000' }, g);
    el('rect', { x: 0, y: 810, width: W, height: 90, fill: '#000' }, g);
    // legenda
    const sub = [[560, 120], [700, 90], [810, 150], [980, 70]];
    sub.forEach(([x, w]) => el('rect', { x, y: 742, width: w, height: 22, rx: 6, fill: '#fff', opacity: .92 }, g));
    // áreas de interesse
    const aoi = (x, y, w, h, label) => {
      el('rect', { x, y, width: w, height: h, rx: 10, fill: 'none', stroke: '#c8f500', 'stroke-width': 3, 'stroke-dasharray': '14 10', opacity: .75 }, g);
      el('text', { x: x + 10, y: y - 12, fill: '#c8f500', 'font-size': 26, 'font-family': 'Lexend, system-ui, sans-serif', opacity: .9 }, g).textContent = label;
    };
    aoi(392, 286, 220, 230, 'AOI 1');
    aoi(1000, 286, 220, 230, 'AOI 2');
    aoi(540, 728, 530, 50, 'AOI 3');
    const fix = [
      { x: 505, y: 408, d: 520 }, { x: 488, y: 462, d: 260 }, { x: 1118, y: 404, d: 620 },
      { x: 600, y: 752, d: 230 }, { x: 760, y: 752, d: 220 }, { x: 900, y: 752, d: 240 }, { x: 1010, y: 752, d: 200 },
      { x: 1100, y: 410, d: 420 }, { x: 510, y: 405, d: 560 }
    ];
    return { fix };
  }

  function sceneHand(g) {
    el('rect', { width: W, height: H, fill: '#b49b7c' }, g);
    for (let y = 40; y < H; y += 70) el('path', { d: `M0 ${y} Q400 ${y + 18} 800 ${y} T1600 ${y}`, stroke: '#a68d6e', 'stroke-width': 3, fill: 'none', opacity: .6 }, g);
    el('rect', { x: 150, y: 140, width: 900, height: 640, rx: 40, fill: '#163d9c', opacity: .35, transform: 'translate(14 18)' }, g);
    el('rect', { x: 150, y: 140, width: 900, height: 640, rx: 40, fill: '#1f4fbf' }, g);
    const hole = (cx, cy, shape, fill = '#0f2c74') => {
      const s = 62;
      if (shape === 'circle') return el('circle', { cx, cy, r: s, fill }, g);
      if (shape === 'square') return el('rect', { x: cx - s, y: cy - s, width: 2 * s, height: 2 * s, rx: 8, fill }, g);
      if (shape === 'tri') return el('path', { d: `M${cx} ${cy - s} L${cx + s * 1.1} ${cy + s * .8} L${cx - s * 1.1} ${cy + s * .8} Z`, fill }, g);
      if (shape === 'hex') return el('path', { d: [0, 1, 2, 3, 4, 5].map(i => `${i ? 'L' : 'M'}${cx + s * Math.cos(i * Math.PI / 3)} ${cy + s * Math.sin(i * Math.PI / 3)}`).join(' ') + 'Z', fill }, g);
    };
    const holes = [[330, 300, 'circle'], [600, 300, 'square'], [870, 300, 'hex'], [330, 600, 'hex'], [600, 600, 'tri'], [870, 600, 'circle']];
    holes.forEach(([x, y, s]) => hole(x, y, s));
    // peças já encaixadas
    const piece = (parent, shape, cx, cy) => {
      const gg = el('g', { transform: `translate(${cx} ${cy})` }, parent);
      const s = 56, c = '#e8d21d';
      if (shape === 'circle') el('circle', { r: s, fill: c }, gg);
      if (shape === 'square') el('rect', { x: -s, y: -s, width: 2 * s, height: 2 * s, rx: 8, fill: c }, gg);
      if (shape === 'tri') el('path', { d: `M0 ${-s} L${s * 1.1} ${s * .8} L${-s * 1.1} ${s * .8} Z`, fill: c }, gg);
      if (shape === 'hex') el('path', { d: [0, 1, 2, 3, 4, 5].map(i => `${i ? 'L' : 'M'}${s * Math.cos(i * Math.PI / 3)} ${s * Math.sin(i * Math.PI / 3)}`).join(' ') + 'Z', fill: c }, gg);
      el('circle', { r: 17, fill: '#f3e44f', stroke: '#b9a512', 'stroke-width': 3 }, gg);
      return gg;
    };
    piece(g, 'circle', 330, 300); piece(g, 'square', 600, 300); piece(g, 'hex', 330, 600);
    // peças soltas à direita
    piece(g, 'circle', 1330, 700);
    const moving = piece(g, 'tri', 1300, 420);
    // mão de criança (traços arredondados)
    const hand = el('g', {}, g);
    const skin = '#eab993', edge = '#c98f6c';
    const limb = (x1, y1, x2, y2, w) => {
      el('line', { x1, y1, x2, y2, stroke: edge, 'stroke-width': w + 6, 'stroke-linecap': 'round' }, hand);
      el('line', { x1, y1, x2, y2, stroke: skin, 'stroke-width': w, 'stroke-linecap': 'round' }, hand);
    };
    limb(150, 40, 600, 160, 150);            // antebraço
    el('ellipse', { cx: 130, cy: 20, rx: 92, ry: 76, fill: edge }, hand);
    el('ellipse', { cx: 130, cy: 20, rx: 88, ry: 72, fill: skin }, hand);
    limb(80, -40, 140, -78, 32); limb(110, -20, 175, -55, 32); limb(130, 5, 190, -20, 30);   // dedos dobrados
    limb(14, -10, 92, -52, 34);              // indicador
    limb(10, 14, 82, 58, 38);                // polegar
    const fix = [
      { x: 1300, y: 420, d: 650 },          // olha a peça
      { x: 1290, y: 440, d: 300 },
      { x: 600, y: 610, d: 1500 },          // antecipa o encaixe
      { x: 610, y: 600, d: 600 },
      { x: 870, y: 600, d: 450 },
      { x: 1330, y: 700, d: 600 }
    ];
    // trajetória da mão/peça (ms -> posição)
    const keys = [[0, 1300, 420], [900, 1300, 420], [2500, 600, 600], [3100, 600, 600], [4300, 1360, 520]];
    const pos = ms => {
      for (let i = 1; i < keys.length; i++) {
        if (ms <= keys[i][0]) {
          const [t0, x0, y0] = keys[i - 1], [t1, x1, y1] = keys[i];
          const k = (ms - t0) / (t1 - t0), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          return [x0 + (x1 - x0) * e, y0 + (y1 - y0) * e];
        }
      }
      return keys[keys.length - 1].slice(1);
    };
    const update = ms => {
      const [hx, hy] = pos(ms);
      hand.setAttribute('transform', `translate(${hx + 20} ${hy - 30})`);
      const [px, py] = ms < 3100 ? [hx, hy] : [600, 600];
      moving.setAttribute('transform', `translate(${px} ${py})`);
    };
    return { fix, update };
  }

  const SCENES = [
    { key: 'demo_read', build: sceneReading },
    { key: 'demo_shop', build: sceneShop },
    { key: 'demo_film', build: sceneFilm },
    { key: 'demo_hand', build: sceneHand }
  ];

  /* ---------------- montagem ---------------- */
  const stage = document.createElement('div');
  stage.className = 'gdStage';
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', preserveAspectRatio: 'xMidYMid slice' });
  stage.appendChild(svg);
  const layers = SCENES.map((s, i) => {
    const g = el('g', { class: 'gdScene' + (i === 0 ? ' on' : '') }, svg);
    const data = s.build(g);
    let total = 0;
    data.fix.forEach(f => { f.start = total; total += f.d + SACCADE; });
    data.total = total + 600;
    return { g, data };
  });
  const trail = el('g', { class: 'gdTrail' }, svg);
  const gaze = el('g', { class: 'gdGaze' }, svg);
  el('circle', { r: 30, class: 'gdRingBack' }, gaze);
  el('circle', { r: 30, class: 'gdRing' }, gaze);
  el('circle', { r: 6, class: 'gdDot' }, gaze);

  const ui = document.createElement('div');
  ui.className = 'gdUi';
  const tabs = SCENES.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gdTab';
    b.innerHTML = '<span class="gdLabel"></span><span class="gdBar"><i></i></span>';
    b.addEventListener('click', () => { go(i); });
    ui.appendChild(b);
    return b;
  });
  const toggle = document.createElement('button');
  toggle.type = 'button'; toggle.className = 'gdToggle';
  toggle.addEventListener('click', () => { paused = !paused; last = performance.now(); paint(); });
  stage.appendChild(toggle);
  const caption = document.createElement('figcaption');
  caption.className = 'gdCaption';
  host.append(stage, ui, caption);

  let current = 0, elapsed = 0, paused = reduced, visible = false, last = 0, mark = 1;
  // em telas pequenas, engrossa anel/fixações para continuarem legíveis
  const measure = () => { const ctm = svg.getScreenCTM(); mark = ctm ? Math.max(1, 0.42 / ctm.a) : 1; };
  new ResizeObserver(() => { measure(); if (reduced || paused) drawStatic(); }).observe(stage);

  function paint() {
    tabs.forEach((b, i) => {
      b.querySelector('.gdLabel').textContent = t(SCENES[i].key);
      b.setAttribute('aria-pressed', i === current ? 'true' : 'false');
    });
    caption.textContent = t(SCENES[current].key + '_d');
    toggle.textContent = paused ? t('demo_play') : t('demo_pause');
  }

  function go(i) {
    current = i; elapsed = 0;
    layers.forEach((l, k) => l.g.classList.toggle('on', k === i));
    trail.textContent = '';
    if (reduced) drawStatic(); else frame(performance.now(), true);
    paint();
  }

  function gazeAt(fix, ms) {
    let idx = fix.length - 1;
    for (let i = 0; i < fix.length; i++) if (ms < fix[i].start + fix[i].d + SACCADE) { idx = i; break; }
    const f = fix[idx], prev = fix[idx - 1];
    const local = ms - f.start;
    if (prev && local < SACCADE) {
      const k = local / SACCADE, e = 1 - Math.pow(1 - k, 3);
      return { x: prev.x + (f.x - prev.x) * e, y: prev.y + (f.y - prev.y) * e, idx: idx - 1 };
    }
    return { x: f.x, y: f.y, idx };
  }

  function drawTrail(fix, upto, now) {
    trail.textContent = '';
    const from = Math.max(0, upto - 5);
    let prev = null;
    for (let i = from; i <= upto; i++) {
      const f = fix[i], age = upto - i, op = Math.max(0.12, 0.75 - age * 0.13);
      if (prev) {
        el('line', { x1: prev.x, y1: prev.y, x2: f.x, y2: f.y, class: 'gdSacBack', opacity: op, 'stroke-width': 7 * mark }, trail);
        el('line', { x1: prev.x, y1: prev.y, x2: f.x, y2: f.y, class: 'gdSac', opacity: op, 'stroke-width': 3 * mark }, trail);
      }
      const grow = i === upto && now !== undefined ? Math.min(1, (now - f.start - SACCADE) / f.d) : 1;
      el('circle', { cx: f.x, cy: f.y, r: (9 + (Math.min(f.d, 650) / 26) * Math.max(0.15, grow)) * mark, class: 'gdFix', opacity: op, 'stroke-width': 2.5 * mark }, trail);
      prev = f;
    }
  }

  function drawStatic() {
    const { fix, update } = layers[current].data;
    if (update) update(0);
    const f = fix[fix.length - 1];
    drawTrail(fix, fix.length - 1);
    gaze.setAttribute('transform', `translate(${f.x} ${f.y}) scale(${mark})`);
  }

  function frame(now, force) {
    if (!force) {
      if (!visible || paused) { last = now; return requestAnimationFrame(frame); }
      elapsed += now - last;
    }
    last = now;
    const L = layers[current].data;
    if (elapsed > L.total) { go((current + 1) % SCENES.length); return requestAnimationFrame(frame); }
    const p = gazeAt(L.fix, elapsed);
    const jitter = () => (Math.random() - 0.5) * 2.2;
    gaze.setAttribute('transform', `translate(${(p.x + jitter()).toFixed(1)} ${(p.y + jitter()).toFixed(1)}) scale(${mark.toFixed(2)})`);
    drawTrail(L.fix, p.idx, elapsed);
    if (L.update) L.update(elapsed);
    tabs.forEach((b, i) => { b.querySelector('i').style.transform = `scaleX(${i === current ? Math.min(1, elapsed / L.total) : 0})`; });
    if (!force) requestAnimationFrame(frame);
  }

  new IntersectionObserver(es => { visible = es[0].isIntersecting; last = performance.now(); }, { threshold: 0.2 }).observe(host);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  measure();
  paint();
  if (reduced) drawStatic(); else requestAnimationFrame(frame);
})();
