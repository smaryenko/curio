/* Curio launcher: builds the game cards from LM.catalog. */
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
  var cards = LM.catalog.map(function (g, index) {
    var li = document.createElement('li');
    var a = document.createElement('a'); a.className = 'card'; a.href = g.path;
    var th = document.createElement('div'); th.className = 'thumb';
    var img = document.createElement('img'); img.src = g.thumbnail; img.alt = ''; img.draggable = false;
    var meta = document.createElement('span'); meta.className = 'meta'; meta.textContent = duration(g.difficulty);
    if (g.id === 'thirteenth-chime') {
      th.classList.add('chime-preview');
      var square = document.createElement('div');
      square.className = 'square-plate';
      square.appendChild(img);
      th.appendChild(square);
    } else th.appendChild(img);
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
    var inner = document.createElement('div'); inner.className = 'card-inner';
    var front = document.createElement('div'); front.className = 'card-face';
    var number = document.createElement('span');
    number.className = 'number';
    number.textContent = T('caseNumber') + ' ' + String(index + 1).padStart(2, '0');
    front.append(th, number, body);
    var back = document.createElement('div'); back.className = 'card-face card-back';
    back.id = 'about-' + g.id;
    var description = document.createElement('p'); description.textContent = T(g.description);
    var feature = document.createElement('p'); feature.textContent = T(g.feature);
    var copy = document.createElement('div');
    copy.className = 'card-copy';
    copy.append(description, feature);
    back.append(h.cloneNode(true), copy, play.cloneNode(true));
    inner.append(front, back);
    a.appendChild(inner);

    var info = document.createElement('button');
    info.type = 'button'; info.className = 'card-info';
    info.setAttribute('aria-controls', back.id);
    var icon = document.querySelector('#info-toggle svg').cloneNode(true);
    info.appendChild(icon);
    function flip(showBack) {
      li.classList.toggle('flipped', showBack);
      front.setAttribute('aria-hidden', String(showBack));
      back.setAttribute('aria-hidden', String(!showBack));
      info.setAttribute('aria-expanded', String(showBack));
      info.setAttribute('aria-label', T(showBack ? 'cardFront' : 'cardInfo', { title: T(g.title) }));
      icon.querySelector('path').setAttribute('d', showBack ? 'M9 9l6 6M15 9l-6 6' : 'M12 11v6M12 7.5v.1');
    }
    flip(false);
    info.addEventListener('click', function () { flip(!li.classList.contains('flipped')); });
    li.addEventListener('keydown', function (e) { if (e.key === 'Escape') flip(false); });
    li.append(info, a); list.appendChild(li);
    return { link: a, key: 'lm.save.' + g.id };
  });

  // Rotate the real cards so each flip, link and progress indicator stays unique.
  var previous = document.getElementById('prev');
  var next = document.getElementById('next');
  previous.setAttribute('aria-label', T('previousCase'));
  next.setAttribute('aria-label', T('nextCase'));
  var motion;
  function updateSlides() {
    var visible = Number(getComputedStyle(list).getPropertyValue('--visible'));
    previous.hidden = next.hidden = count <= visible;
    Array.from(list.children).forEach(function (item, i) {
      item.inert = i >= visible;
    });
    document.getElementById('current').textContent = Array.from(list.children)
      .slice(0, visible).map(function (item) { return item.querySelector('h3').textContent; }).join(', ');
  }

  var drag, suppressClick = false;
  function spacing() {
    return list.children[1].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left;
  }
  function positionTrack(x, step) {
    // Preview the previous card in the empty space before the first one.
    list.lastElementChild.style.left = x > 0 ? -count * step + 'px' : '';
    list.style.transform = 'translateX(' + x + 'px)';
  }
  function slide(direction, offset) {
    if (previous.hidden || drag) return;
    if (motion) finishSlide();
    var focus = list.contains(document.activeElement);
    var step = spacing();
    var end = -direction * step;
    positionTrack(end, step);
    function settle() {
      positionTrack(0, step);
      if (direction > 0) list.append(list.firstElementChild);
      if (direction < 0) list.prepend(list.lastElementChild);
      motion = null;
      updateSlides();
      if (focus && direction) list.querySelector('.card').focus({ preventScroll: true });
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settle();
      return;
    }
    if (!direction && offset > 0) list.lastElementChild.style.left = -count * step + 'px';
    motion = list.animate([
      { transform: 'translateX(' + (offset || 0) + 'px)' },
      { transform: 'translateX(' + end + 'px)' }
    ], { duration: offset ? 210 : 330, easing: 'cubic-bezier(.22,.7,.25,1)' });
    motion.onfinish = settle;
  }
  previous.onclick = function () { slide(-1); };
  next.onclick = function () { slide(1); };
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('.utilities, #info-panel')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      slide(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  function finishSlide() {
    var settle = motion.onfinish;
    motion.onfinish = null;
    motion.cancel();
    settle();
  }
  list.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary || e.button !== 0 || previous.hidden) return;
    if (motion) finishSlide();
    suppressClick = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, step: spacing(), offset: 0 };
  });
  list.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!suppressClick) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      list.setPointerCapture(e.pointerId);
      suppressClick = true;
    }
    drag.offset = Math.max(-drag.step, Math.min(drag.step, dx));
    positionTrack(drag.offset, drag.step);
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    var offset = drag.offset;
    drag = null;
    if (!suppressClick) return;
    var commit = e.type === 'pointerup' && Math.abs(offset) >= 36;
    slide(commit ? -Math.sign(offset) : 0, offset);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  list.addEventListener('click', function (e) {
    if (suppressClick && e.detail) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  updateSlides();
  window.addEventListener('resize', function () {
    if (motion) finishSlide();
    if (drag) positionTrack(0, drag.step);
    drag = null;
    updateSlides();
  });

  function refreshCompletion() {
    var total = 0;
    cards.forEach(function (card) {
      var save = LM.store.load(card.key);
      var solved = !!(save && save.puzzle && save.puzzle.solved);
      if (solved) total++;
      card.link.classList.toggle('solved', solved);
      var action = solved ? 'revisit' : save && save.world ? 'resume' : 'play';
      card.link.querySelectorAll('.play').forEach(function (button) { button.textContent = T(action); });
      var coin = solved && save.puzzle.coin;
      if (coin === 'gold' || coin === 'silver' || coin === 'bronze') {
        card.link.dataset.coin = coin;
      } else {
        card.link.removeAttribute('data-coin');
      }
      if (solved) card.link.setAttribute('aria-description',
        T(card.link.dataset.coin ? coin + 'CoinStatus' : 'solvedStatus'));
      else card.link.removeAttribute('aria-description');
    });
    document.getElementById('solved-count').textContent = T('progress', { a: total, b: count });
  }
  refreshCompletion();
  window.addEventListener('pageshow', refreshCompletion);
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key.startsWith('lm.save.')) refreshCompletion();
  });

})();
