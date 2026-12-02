/* Curio launcher: builds the game cards from LM.catalog and adds decorative petals. */
(function () {
  var list = document.getElementById('games');
  LM.catalog.forEach(function (g) {
    var li = document.createElement('li');
    var a = document.createElement('a'); a.className = 'card'; a.href = g.path;
    var th = document.createElement('div'); th.className = 'thumb';
    var img = document.createElement('img'); img.src = g.thumbnail; img.alt = ''; img.loading = 'lazy';
    var meta = document.createElement('span'); meta.className = 'meta'; meta.textContent = g.length;
    th.appendChild(img); th.appendChild(meta);
    var body = document.createElement('div'); body.className = 'body';
    var h = document.createElement('h3'); h.textContent = g.title;
    var p = document.createElement('p'); p.textContent = g.prompt;
    var play = document.createElement('span'); play.className = 'play'; play.textContent = 'Play →';
    body.appendChild(h); body.appendChild(p); body.appendChild(play);
    a.appendChild(th); a.appendChild(body); li.appendChild(a); list.appendChild(li);
  });

  // Drifting sakura petals (decorative).
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sky = document.querySelector('.sky');
  for (var i = 0; i < 16; i++) {
    var s = document.createElement('span'); s.className = 'petal';
    var size = 7 + Math.random() * 8;
    s.style.left = (Math.random() * 100) + 'vw';
    s.style.width = size + 'px'; s.style.height = (size * 0.8) + 'px';
    var fall = 14 + Math.random() * 16, sway = 3 + Math.random() * 4;
    s.style.animationDuration = fall + 's, ' + sway + 's';
    s.style.animationDelay = (-Math.random() * fall) + 's, ' + (-Math.random() * sway) + 's';
    s.style.opacity = (0.45 + Math.random() * 0.45).toFixed(2);
    sky.appendChild(s);
  }
})();
