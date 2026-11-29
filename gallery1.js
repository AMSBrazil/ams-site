(() => {
  // pasta do site, a partir do próprio script (funciona em /, /en/ e ao abrir o arquivo direto)
  const SITE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : '/';
  const gallery = document.querySelector('.gallery');
  const photo = document.querySelector('#slide');
  const motion = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const slides = [
    ['dex', 'Pinça fina em tabuleiro de encaixes', 'Fine pinch on a dexterity board'],
    ['escrita_adaptada1', 'Criança escrevendo com guia de escrita adaptada e engrossador de lápis', 'Child writing with an adapted writing guide and pencil grip']
  ];
  let index = 0, timer, hovered = false, paused = reduced.matches, touchX;
  function paint() {
    const english = document.documentElement.lang === 'en';
    const item = slides[index];
    photo.src = SITE + 'media/' + item[0] + '.webp';
    photo.alt = item[english ? 2 : 1];
    motion.textContent = paused ? (english ? 'Resume' : 'Retomar') : (english ? 'Pause' : 'Pausar');
    document.querySelector('#prev').ariaLabel = english ? 'Previous image' : 'Imagem anterior';
    document.querySelector('#next').ariaLabel = english ? 'Next image' : 'Próxima imagem';
  }
  function schedule() {
    clearTimeout(timer);
    if (paused || hovered || gallery.contains(document.activeElement) || document.hidden) return;
    timer = setTimeout(() => { index = (index + 1) % slides.length; paint(); schedule(); }, 5000);
  }
  function move(step) { index = (index + slides.length + step) % slides.length; paused = true; paint(); schedule(); }
  document.querySelector('#prev').onclick = () => move(-1);
  document.querySelector('#next').onclick = () => move(1);
  motion.onclick = () => { paused = !paused; paint(); schedule(); };
  gallery.onmouseenter = () => { hovered = true; schedule(); };
  gallery.onmouseleave = () => { hovered = false; schedule(); };
  gallery.onfocusin = schedule;
  gallery.onfocusout = () => setTimeout(schedule, 0);
  gallery.onkeydown = e => { if (['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1); } };
  gallery.ontouchstart = e => { touchX = e.changedTouches[0].clientX; };
  gallery.ontouchend = e => { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx)>45) move(dx<0 ? 1 : -1); };
  document.addEventListener('visibilitychange',schedule);
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  const badge = document.querySelector('#badge');
  function animateLogo() { if (!reduced.matches) badge.src = SITE + 'media/logo-once.webp?play=' + Date.now(); }
  badge.parentElement.onmouseenter = animateLogo;
  animateLogo(); paint(); schedule();
})();
