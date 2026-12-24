/* Decoração de Natal (temporária): chapéu de Papai Noel na logo + flocos e estrelinhas caindo.
   Ativa só entre 1º de dezembro e 6 de janeiro; fora disso não faz nada. */
(function () {
  var d = new Date(), m = d.getMonth(), day = d.getDate();
  if (!((m === 11) || (m === 0 && day <= 6))) return;

  // 1) chapéu sobre a logo do topo
  var badge = document.getElementById('badge');
  if (badge && !badge.closest('.xmas-badge')) {
    // <i> (e não <span>) para não herdar a linha vertical do ".signature span"
    var wrap = document.createElement('i');
    wrap.className = 'xmas-badge';
    badge.parentNode.insertBefore(wrap, badge);
    wrap.appendChild(badge);
    wrap.insertAdjacentHTML('beforeend',
      '<svg class="xmas-hat" viewBox="0 0 140 120" aria-hidden="true">' +
        // copa alta em cone, que sobe e cai para a direita
        '<path d="M18 88 C24 52 50 18 86 8 C104 4 118 12 124 28 C128 40 128 54 124 66 C116 58 106 58 100 64 C104 72 108 80 110 90 Z" fill="#d7263d"/>' +
        '<path d="M48 40 C62 22 80 12 98 10" stroke="#ff6b7d" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>' +
        // aba branca larga e curva, acompanhando o círculo da logo
        '<path d="M8 86 Q70 62 132 86 L132 100 Q70 76 8 100 Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>' +
        // pompom na ponta
        '<circle cx="124" cy="70" r="12" fill="#fff"/>' +
      '</svg>');
  }

  // 2) flocos de neve e estrelinhas caindo
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sky = document.createElement('div');
  sky.className = 'xmas-sky';
  sky.setAttribute('aria-hidden', 'true');
  document.body.appendChild(sky);
  var glyphs = ['❄', '❅', '✦', '•', '✧'];
  var small = innerWidth < 700;
  function drop() {
    if (document.hidden) return;
    var f = document.createElement('span');
    var g = glyphs[Math.floor(Math.random() * glyphs.length)];
    f.className = 'xmas-flake' + ((g === '✦' || g === '✧') ? ' star' : '');
    f.textContent = g;
    var dur = 7 + Math.random() * 7;
    f.style.left = (Math.random() * 100) + 'vw';
    f.style.fontSize = (g === '•' ? 6 + Math.random() * 6 : 9 + Math.random() * 10) + 'px';
    f.style.setProperty('--sway', (Math.random() * 80 - 40) + 'px');
    f.style.animationDuration = dur + 's';
    sky.appendChild(f);
    setTimeout(function () { f.remove(); }, dur * 1000);
  }
  for (var i = 0; i < (small ? 8 : 16); i++) setTimeout(drop, i * 250);
  setInterval(drop, small ? 650 : 380);

  // 3) estrela cadente de vez em quando, cruzando a parte de cima da tela
  function shoot() {
    if (!document.hidden) {
      var s = document.createElement('span');
      s.className = 'xmas-shoot';
      s.style.left = (35 + Math.random() * 55) + 'vw';
      s.style.top = (2 + Math.random() * 22) + 'vh';
      sky.appendChild(s);
      setTimeout(function () { s.remove(); }, 1600);
    }
    setTimeout(shoot, 5000 + Math.random() * 6000);
  }
  setTimeout(shoot, 1800);
})();
