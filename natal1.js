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
      '<svg class="xmas-hat" viewBox="0 0 150 132" aria-hidden="true"><defs><linearGradient id="xhRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ee3b52"/><stop offset=".6" stop-color="#d01f36"/><stop offset="1" stop-color="#9c1126"/></linearGradient><linearGradient id="xhBrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#f3f0ea"/><stop offset="1" stop-color="#d9d2c6"/></linearGradient><radialGradient id="xhPom" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9d2c6"/></radialGradient></defs><path d="M24 74 C30 48 54 30 86 28 C108 27 124 38 130 56 C136 74 137 96 134 114 C130 112 125 112 122 114 C121 96 117 80 106 68 C106 72 107 74 108 76 Z" fill="url(#xhRed)"/><path d="M106 68 C117 80 121 96 122 114 C125 111 130 111 134 114 C136 96 132 74 121 60 Z" fill="#7d0b1d" opacity=".42"/><path d="M42 60 C52 46 68 36 90 32" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".2"/><path d="M8.0 76.0 L12.1 74.6 L16.3 73.3 L20.4 72.2 L24.6 71.1 L28.7 70.1 L32.9 69.3 L37.0 68.5 L41.1 67.8 L45.3 67.3 L49.4 66.8 L53.6 66.5 L57.7 66.2 L61.9 66.1 L66.0 66.0 L70.1 66.1 L74.3 66.2 L78.4 66.5 L82.6 66.8 L86.7 67.3 L90.9 67.8 L95.0 68.5 L99.1 69.3 L103.3 70.1 L107.4 71.1 L111.6 72.2 L115.7 73.3 L119.9 74.6 L124.0 76.0 L124.0 105.7 L119.9 100.9 L115.7 103.0 L111.6 98.5 L107.4 100.8 L103.3 96.5 L99.1 98.9 L95.0 94.8 L90.9 97.5 L86.7 93.6 L82.6 96.5 L78.4 92.8 L74.3 95.9 L70.1 92.4 L66.0 95.7 L61.9 92.4 L57.7 95.9 L53.6 92.8 L49.4 96.5 L45.3 93.6 L41.1 97.5 L37.0 94.8 L32.9 98.9 L28.7 96.5 L24.6 100.8 L20.4 98.5 L16.3 103.0 L12.1 100.9 L8.0 105.7 Z" fill="url(#xhBrim)"/><g stroke="#ddd6ca" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".9"><path d="M46.3 72.9 q2 -3 4 -1" /><path d="M82.9 70.6 q2 -3 4 -1" /><path d="M70.0 76.8 q2 -3 4 -1" /><path d="M16.5 88.0 q2 -3 4 -1" /><path d="M14.2 87.0 q2 -3 4 -1" /><path d="M17.8 77.6 q2 -3 4 -1" /><path d="M57.5 88.1 q2 -3 4 -1" /><path d="M23.9 79.0 q2 -3 4 -1" /><path d="M80.3 91.4 q2 -3 4 -1" /><path d="M74.6 77.8 q2 -3 4 -1" /><path d="M119.3 78.2 q2 -3 4 -1" /><path d="M106.1 80.1 q2 -3 4 -1" /><path d="M26.2 75.9 q2 -3 4 -1" /><path d="M44.5 89.1 q2 -3 4 -1" /><path d="M30.2 86.0 q2 -3 4 -1" /><path d="M81.6 77.7 q2 -3 4 -1" /><path d="M71.3 69.6 q2 -3 4 -1" /><path d="M16.7 80.7 q2 -3 4 -1" /><path d="M86.2 79.6 q2 -3 4 -1" /><path d="M45.2 83.4 q2 -3 4 -1" /><path d="M60.8 75.3 q2 -3 4 -1" /><path d="M99.0 88.2 q2 -3 4 -1" /><path d="M37.3 84.4 q2 -3 4 -1" /><path d="M68.8 89.0 q2 -3 4 -1" /><path d="M91.7 77.0 q2 -3 4 -1" /><path d="M119.8 80.1 q2 -3 4 -1" /></g><g fill="url(#xhPom)"><circle cx="133" cy="119" r="11"/><circle cx="125" cy="115" r="5.5"/><circle cx="141" cy="114" r="5.5"/><circle cx="140" cy="125" r="5.5"/><circle cx="126" cy="125" r="5.5"/></g></svg>');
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
