/* Curio launcher: builds the game cards from LM.catalog and adds decorative petals. */
(function () {
  var T = LM.t, lang = LM.i18n.lang();

  // Static page text: data-i18n names the entry in home/strings.js.
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (n) {
    n.textContent = T(n.getAttribute('data-i18n'));
  });
  document.title = T('pageTitle');

  function duration(d) {
    return T('duration', { a: d * 10, b: d * 10 + 5 });
  }

  function rating(d) {
    var stars = document.createElement('span');
    stars.className = 'stars-rating';
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', T('difficulty', { d: d.toLocaleString(lang) }));
    for (var k = 0; k < 3; k++) {
      var star = document.createElement('span');
      star.setAttribute('aria-hidden', 'true');
      star.style.setProperty('--fill', Math.max(0, Math.min(1, d - k)) * 100 + '%');
      stars.appendChild(star);
    }
    return stars;
  }

  var count = LM.catalog.length;
  var forms = lang === 'uk' ? { one: 'гра', few: 'гри', many: 'ігор' } : { one: 'game', other: 'games' };
  document.getElementById('game-count').textContent = count + ' ' + forms[new Intl.PluralRules(lang).select(count)];
  document.getElementById('info-toggle').setAttribute('aria-label', T('about'));
  [0, 0.5, 1, 1.5, 2, 2.5, 3].forEach(function (d) {
    var row = document.createElement('div');
    row.append(rating(d), duration(d));
    document.getElementById('examples').appendChild(row);
  });

  // EN / UA switch.
  var sw = document.getElementById('lang-switch');
  sw.setAttribute('aria-label', T('language'));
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
  var cards = LM.catalog.map(function (g) {
    var li = document.createElement('li');
    var a = document.createElement('a'); a.className = 'card'; a.href = g.path;
    var th = document.createElement('div'); th.className = 'thumb';
    var img = document.createElement('img'); img.src = g.thumbnail; img.alt = ''; img.loading = 'lazy';
    var meta = document.createElement('span'); meta.className = 'meta'; meta.textContent = duration(g.difficulty);
    th.appendChild(img);
    var body = document.createElement('div'); body.className = 'body';
    var h = document.createElement('h3'); h.textContent = T(g.title);
    var p = document.createElement('p'); p.textContent = T(g.prompt);
    var play = document.createElement('span'); play.className = 'play'; play.textContent = T('play');
    // Play and the play time share the bottom row: Play left, time in the bottom-right corner.
    var foot = document.createElement('div'); foot.className = 'card-foot';
    var stars = rating(g.difficulty);
    var right = document.createElement('span'); right.className = 'foot-right';
    right.appendChild(stars); right.appendChild(meta);
    foot.appendChild(play); foot.appendChild(right);
    body.appendChild(h); body.appendChild(p); body.appendChild(foot);
    a.appendChild(th); a.appendChild(body); li.appendChild(a); list.appendChild(li);
    return { link: a, key: 'lm.save.' + g.id };
  });

  function refreshCompletion() {
    cards.forEach(function (card) {
      var save = LM.store.load(card.key);
      var solved = !!(save && save.puzzle && save.puzzle.solved);
      card.link.classList.toggle('solved', solved);
      if (solved) card.link.setAttribute('aria-description', T('solvedStatus'));
      else card.link.removeAttribute('aria-description');
    });
  }
  refreshCompletion();
  window.addEventListener('pageshow', refreshCompletion);
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key.startsWith('lm.save.')) refreshCompletion();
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
