/* Curio launcher: builds the game cards from LM.catalog and adds decorative petals. */
(function () {
  var T = LM.t, lang = LM.i18n.lang();

  // Static page text marked with data-i18n.
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (n) {
    n.textContent = T(n.textContent.trim());
  });
  document.title = T('Curio · Little Mysteries');

  // EN / UA switch (top left).
  var sw = document.getElementById('lang-switch');
  sw.setAttribute('aria-label', T('Language'));
  LM.i18n.langs.forEach(function (l) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'radio'); b.lang = l.id;
    b.setAttribute('aria-checked', lang === l.id ? 'true' : 'false');
    b.setAttribute('aria-label', l.name);
    b.textContent = l.label;
    b.addEventListener('click', function () { LM.i18n.set(l.id); });
    sw.appendChild(b);
  });

  var list = document.getElementById('games');
  LM.catalog.forEach(function (g) {
    var loc = (g.i18n && g.i18n[lang]) || {};
    var li = document.createElement('li');
    var a = document.createElement('a'); a.className = 'card'; a.href = g.path;
    var th = document.createElement('div'); th.className = 'thumb';
    var img = document.createElement('img'); img.src = g.thumbnail; img.alt = ''; img.loading = 'lazy';
    var meta = document.createElement('span'); meta.className = 'meta'; meta.textContent = loc.length || g.length;
    th.appendChild(img);
    var body = document.createElement('div'); body.className = 'body';
    var h = document.createElement('h3'); h.textContent = loc.title || g.title;
    var p = document.createElement('p'); p.textContent = loc.prompt || g.prompt;
    var play = document.createElement('span'); play.className = 'play'; play.textContent = T('Play →');
    // Play and the play time share the bottom row: Play left, time in the bottom-right corner.
    var foot = document.createElement('div'); foot.className = 'card-foot';
    // Difficulty: filled (gold) stars out of 3, the rest white.
    var d = g.difficulty || 1, stars = document.createElement('span');
    stars.className = 'stars-rating'; stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', T('Difficulty {d} of 3', { d: d }));
    for (var k = 0; k < 3; k++) {
      var st = document.createElement('span'); st.className = k < d ? 'on' : ''; st.textContent = '★';
      st.setAttribute('aria-hidden', 'true'); stars.appendChild(st);
    }
    var right = document.createElement('span'); right.className = 'foot-right';
    right.appendChild(stars); right.appendChild(meta);
    foot.appendChild(play); foot.appendChild(right);
    body.appendChild(h); body.appendChild(p); body.appendChild(foot);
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
