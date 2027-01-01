/* D2MMS course shell: topbar, sidebar, TOC, pager, materials, quizzes,
   theme toggle, KaTeX rendering, and the (client-side) course access gate. */
(function () {
  'use strict';

  // Client-side gate only: keeps casual visitors out, not real security.
  var COURSE_PASSWORDS = ['vibrations2026'];

  var ROOT = window.D2_ROOT || '/';
  var C = window.D2_COURSE;

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function here() { return location.pathname.replace(/index\.html$/, ''); }
  function isCur(path) { return here().slice(-path.length) === path; }

  // ------------------------------------------------------------------ lecture locks
  // Units and lectures stay hidden until the admin lists them in unlocks.json (admin.html). Client-side only.
  // A unit appears once one of its lectures is listed; a unit without lectures has its own entry, "unit-<n>".
  // The signed-in admin sees everything, with a lock on whatever students cannot see.
  var UNLOCKED = [];
  function isAdmin() { try { return sessionStorage.getItem('d2_admin') === '1'; } catch (e) { return false; } }
  function isPublic(l) { return UNLOCKED.indexOf(l.path) !== -1; }
  function isOpen(l) { return isAdmin() || isPublic(l); }
  function unitPublic(u) { return u.lectures.length ? u.lectures.some(isPublic) : UNLOCKED.indexOf('unit-' + u.n) !== -1; }
  function unitOpen(u) { return isAdmin() || unitPublic(u); }
  var LOCK = '<span class="d2-lock-ic" role="img" aria-label="Hidden from students" title="Hidden from students">🔒</span> ';

  // ------------------------------------------------------------------ theme
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    store('vibrations_theme', t);
    var b = document.getElementById('d2-theme');
    if (b) b.textContent = t === 'dark' ? '☀ Light' : '☾ Dark';
    window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: t } }));
  }

  // ------------------------------------------------------------------ shell
  function allLectures() {
    var out = [];
    C.units.forEach(function (u) { u.lectures.forEach(function (l, i) { out.push({ u: u, i: i, l: l }); }); });
    return out;
  }

  function buildTop(mark, title, sub) {
    var top = el('header', { class: 'd2-top' });
    top.innerHTML =
      '<button class="d2-btn d2-menu-btn" id="d2-menu" aria-label="Open course menu">☰</button>' +
      '<a class="d2-brand" href="' + ROOT + 'index.html"><span class="d2-mark">' + mark + '</span>' +
      '<span style="min-width:0"><div class="d2-brand-t">' + title + '</div><div class="d2-brand-s">' + sub + '</div></span></a>' +
      '<span class="d2-top-sp"></span>' +
      '<button class="d2-btn" id="d2-lock" title="Lock course portal">Lock</button>' +
      '<button class="d2-btn" id="d2-theme" aria-label="Toggle dark mode"></button>';
    return top;
  }

  function buildSide() {
    var side = el('nav', { class: 'd2-side', 'aria-label': 'Course contents' });
    var h = '<h4>Course units</h4>';
    C.units.filter(unitOpen).forEach(function (u) {
      var open = u.lectures.some(function (l) { return isCur(l.path); });
      h += '<div class="d2-unit' + (open ? ' open' : '') + '"><button aria-expanded="' + open + '"><span class="n">' + u.n +
        '</span><span>' + (unitPublic(u) ? '' : LOCK) + u.title + '</span><span class="chev">›</span></button><ul>';
      if (!u.lectures.length) h += '<li><span class="soon">In preparation</span></li>';
      u.lectures.forEach(function (l, i) {
        if (isOpen(l)) h += '<li><a href="' + ROOT + l.path + 'index.html"' + (isCur(l.path) ? ' class="cur" aria-current="page"' : '') + '>' +
          (isPublic(l) ? '' : LOCK) + u.n + '.' + (i + 1) + ' ' + l.title + '</a></li>';
      });
      h += '</ul></div>';
    });
    side.innerHTML = h;
    side.querySelectorAll('.d2-unit > button').forEach(function (b) {
      b.onclick = function () {
        var o = b.parentNode.classList.toggle('open');
        b.setAttribute('aria-expanded', o);
      };
    });
    return side;
  }

  function contentRoot() {
    return document.getElementById('quarto-document-content') || document.querySelector('main') || document.body;
  }

  function buildLecturePage() {
    var src = contentRoot();
    var all = allLectures();
    var idx = -1;
    all.forEach(function (x, k) { if (isCur(x.l.path) && isOpen(x.l)) idx = k; });
    var me = all[idx];

    var page = el('div', { class: 'd2-page' });
    var art = el('article', { class: 'd2-article' });
    while (src.firstChild) art.appendChild(src.firstChild);

    // kicker above h1
    var h1 = art.querySelector('h1');
    if (h1 && me) h1.insertAdjacentElement('beforebegin', el('div', { class: 'd2-kicker' }, 'Unit ' + me.u.n + ' · Lecture ' + (me.i + 1)));

    // materials cards
    art.querySelectorAll('.d2-materials').forEach(function (m) {
      var h = '';
      if (m.dataset.slides) h += '<a class="d2-mat" href="' + m.dataset.slides + '" download><span class="ic">PDF</span><span><b>Lecture slides</b><span>Beamer deck, ' + (m.dataset.slidesNote || 'PDF') + '</span></span></a>';
      if (m.dataset.nb) h += '<a class="d2-mat" href="' + m.dataset.nb + '" download><span class="ic">NB</span><span><b>Jupyter notebook</b><span>Runnable Python companion</span></span></a>';
      m.innerHTML = h;
    });

    // pager
    if (me) {
      var pg = el('nav', { class: 'd2-pager', 'aria-label': 'Lecture navigation' });
      var p = all[idx - 1], n = all[idx + 1];
      if (p && isOpen(p.l)) pg.innerHTML += '<a href="' + ROOT + p.l.path + 'index.html"><small>← Previous</small>' + p.u.n + '.' + (p.i + 1) + ' ' + p.l.title + '</a>';
      if (n && isOpen(n.l)) pg.innerHTML += '<a class="nx" href="' + ROOT + n.l.path + 'index.html"><small>Next →</small>' + n.u.n + '.' + (n.i + 1) + ' ' + n.l.title + '</a>';
      art.appendChild(pg);
    }
    art.appendChild(el('div', { class: 'd2-foot' }, C.code + ' · ' + C.title));

    // TOC
    var toc = el('aside', { class: 'd2-toc' }, '<h4>On this page</h4>');
    var heads = art.querySelectorAll('h2');
    heads.forEach(function (h, k) {
      if (!h.id) h.id = 'sec-' + k;
      var a = el('a', { href: '#' + h.id });
      a.textContent = h.textContent.replace(/^\s*[\d.]+\s*/, '');
      toc.appendChild(a);
    });

    page.appendChild(art);
    page.appendChild(toc);
    return { page: page, me: me, toc: toc, heads: heads };
  }

  // ------------------------------------------- Unit-2 style shell (html.d2-vib)

  function buildVibPage() {
    var src = contentRoot(), all = allLectures(), idx = -1;
    all.forEach(function (x, k) { if (isCur(x.l.path) && isOpen(x.l)) idx = k; });
    var me = all[idx];
    var art = el('div', { class: 'd2-article' });
    while (src.firstChild) art.appendChild(src.firstChild);

    // hero band: eyebrow, copper bar, h1, lead
    var h1 = art.querySelector('h1'), lead = art.querySelector('.d2-lead');
    var hero = el('section', { class: 'hero-band', id: 'top' }), hin = el('div', { class: 'hero-inner' });
    var eb = me ? 'Unit ' + me.u.n + ' · Lecture ' + me.u.n + '.' + (me.i + 1) + ' · ' + me.l.title : C.title;
    if (lead && lead.dataset.time) eb += ' · ' + lead.dataset.time;
    hin.appendChild(el('div', { class: 'eyebrow' }, eb));
    hin.appendChild(el('div', { class: 'copper-bar' }));
    if (h1) hin.appendChild(h1);
    if (lead) { lead.classList.add('hero-lead'); hin.appendChild(lead); }
    hero.appendChild(hin);

    // numbered section tags; chapter nav from sections that carry data-nav
    var nav = el('nav', { class: 'chapter-nav', 'aria-label': 'Sections' }), heads = [], k = 0;
    art.querySelectorAll('h2').forEach(function (h) {
      var s = h.closest('section'), t = s && s.id ? s : h;
      var label = (s && s.getAttribute('data-nav')) || h.getAttribute('data-nav');
      if (!t.id) t.id = 'sec-' + k;
      if (!h.classList.contains('unnumbered') && !(s && s.classList.contains('unnumbered'))) {
        k++;
        h.insertAdjacentElement('beforebegin', el('div', { class: 'section-tag' }, (k < 10 ? '0' : '') + k + ' · ' + (label || h.textContent)));
      }
      if (label) { var a = el('a', { href: '#' + t.id }); a.textContent = label; nav.appendChild(a); heads.push(t); }
    });

    art.querySelectorAll('.d2-materials').forEach(function (m) {
      var h = '';
      if (m.dataset.slides) h += '<a class="btn-download-primary" href="' + m.dataset.slides + '" download>Download slides (PDF)</a>';
      if (m.dataset.nb) h += '<a class="btn-download-' + (m.dataset.slides ? 'secondary' : 'primary') + '" href="' + m.dataset.nb + '" download>Download Jupyter notebook (.ipynb)</a>';
      m.className = 'download-bar';
      m.innerHTML = h;
    });

    // Quarto code blocks become Unit-2 code boxes with a copy button
    art.querySelectorAll('div.sourceCode').forEach(function (d) {
      var pre = d.querySelector('pre');
      if (!pre) return;
      var lang = (pre.className.match(/sourceCode (\w+)/) || [])[1] || 'code';
      var box = el('div', { class: 'code-box' },
        '<div class="code-header"><span class="code-tab-btn active">' + (lang === 'python' ? 'Python · NumPy' : lang) + '</span>' +
        '<button type="button" class="btn-copy">Copy code</button></div>');
      d.replaceWith(box);
      pre.classList.add('code-block');
      box.appendChild(pre);
      var btn = box.querySelector('.btn-copy');
      btn.onclick = function () {
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(pre.innerText).then(function () {
          btn.textContent = 'Copied';
          setTimeout(function () { btn.textContent = 'Copy code'; }, 1500);
        });
      };
    });

    var main = el('main', { class: 'page-wrap' });
    main.appendChild(art);

    var links = '<a href="' + ROOT + 'index.html">Course home</a>';
    if (me) {
      var p = all[idx - 1], n = all[idx + 1];
      if (p && isOpen(p.l)) links = '<a href="' + ROOT + p.l.path + 'index.html">← ' + p.u.n + '.' + (p.i + 1) + ' ' + p.l.title + '</a> · ' + links;
      if (n && isOpen(n.l)) links += ' · <a href="' + ROOT + n.l.path + 'index.html">' + n.u.n + '.' + (n.i + 1) + ' ' + n.l.title + ' →</a>';
    }
    var foot = el('footer', { class: 'footer-band' },
      '<div class="footer-inner"><div><div class="footer-brand-title">' + C.title + '</div><div>' + C.code +
      (me ? ' · Unit ' + me.u.n + ' · ' + me.u.title : '') + '</div></div><div>' + links + '</div></div>');
    return { hero: hero, main: main, foot: foot, nav: nav, heads: heads, me: me };
  }

  function buildVibTop(me, nav) {
    var top = el('header', { class: 'topbar' }), inner = el('div', { class: 'topbar-inner' });
    inner.innerHTML = '<a class="brand" href="' + ROOT + 'index.html"><div class="brand-mark">' + (me ? me.u.n + '.' + (me.i + 1) : 'D²') +
      '</div><div class="brand-meta"><div class="brand-title">' + (me ? me.l.title : C.title) + '</div><div class="brand-sub">' + C.code +
      (me ? ' · Unit ' + me.u.n + ' · ' + me.u.title : '') + '</div></div></a>';
    inner.appendChild(nav);
    inner.appendChild(el('div', { class: 'topbar-actions' },
      (me ? '<a class="btn-nav" href="' + ROOT + 'index.html">← Back</a>' : '') +
      '<button class="btn-nav btn-lock" id="d2-lock" title="Lock course portal">Lock</button>' +
      '<button class="btn-nav" id="d2-theme" aria-label="Toggle dark mode"></button>'));
    top.appendChild(inner);
    return top;
  }

  function spy(toc, heads, cls) {
    var links = toc.querySelectorAll('a');
    function on() {
      var y = window.scrollY + 120, k = -1;
      heads.forEach(function (h, i) { if (h.getBoundingClientRect().top + window.scrollY <= y) k = i; });
      links.forEach(function (a, i) { a.classList.toggle(cls || 'on', i === k); });
    }
    window.addEventListener('scroll', on, { passive: true });
    on();
  }

  // -------------------------------------------------------------------- hub
  function buildHub() {
    var box = document.getElementById('d2-units');
    if (!box) return;
    var badge = { 'new': ['b-new', 'Interactive'], legacy: ['b-legacy', 'Legacy pages'], soon: ['b-soon', 'In preparation'] };
    var units = C.units.filter(unitOpen);
    if (!units.length) { box.innerHTML = '<p>No units are available yet.</p>'; return; }
    box.innerHTML = (isAdmin() ? '<p><b>Admin view.</b> Items marked ' + LOCK + 'are hidden from students. <a href="' + ROOT + 'admin.html">Change what is visible</a></p>' : '') +
      units.map(function (u) {
        var b = unitPublic(u) ? badge[u.status] : ['b-soon', '🔒 Hidden from students'];
        var lecs = u.lectures.map(function (l, i) {
          return isOpen(l) ? '<li><a href="' + ROOT + l.path + 'index.html"><span class="i">' + u.n + '.' + (i + 1) + '</span><span>' +
            (isPublic(l) ? '' : LOCK) + l.title + '<small>' + l.sub + '</small></span></a></li>' : '';
        }).join('');
        return '<section class="unit-card' + (u.status === 'soon' ? ' soon' : '') + '"><div class="unit-n">' + String(u.n).padStart(2, '0') + '</div><div>' +
          '<div class="unit-top"><h3>' + u.title + '</h3><span class="unit-badge ' + b[0] + '">' + b[1] + '</span></div>' +
          '<p class="unit-desc">' + u.desc + '</p>' + (lecs ? '<ul class="unit-lecs">' + lecs + '</ul>' : '') + '</div></section>';
      }).join('');
  }

  // ---------------------------------------------------------------- quizzes
  function initQuizzes(scope) {
    var n = 0;
    scope.querySelectorAll('.quiz').forEach(function (q) {
      n++;
      var ans = (q.getAttribute('data-answer') || '').toUpperCase().split(/[\s,]+/).filter(Boolean);
      var list = q.querySelector('ul, ol');
      if (!list) return;
      var stem = el('div', { class: 'quiz-q', 'data-n': 'Self-check ' + n });
      while (q.firstChild && q.firstChild !== list) stem.appendChild(q.firstChild);
      q.insertBefore(stem, list);
      if (ans.length > 1) stem.appendChild(el('div', { class: 'quiz-multi' }, 'More than one option is correct — find them all.'));
      var opts = el('ol', { class: 'opts' });
      var found = 0;
      Array.prototype.forEach.call(list.children, function (li, i) {
        var L = String.fromCharCode(65 + i);
        var b = el('button', { type: 'button' }, '<span class="L">' + L + '</span><span>' + li.innerHTML + '</span>');
        var ok = ans.indexOf(L) !== -1;
        b.onclick = function () {
          if (b.classList.contains('right') || b.classList.contains('wrong')) return;
          b.classList.add(ok ? 'right' : 'wrong');
          if (ok) found++;
          if (!ok || found === ans.length) q.classList.add('done');
          if (found === ans.length) opts.querySelectorAll('button').forEach(function (x, j) {
            if (ans.indexOf(String.fromCharCode(65 + j)) !== -1) x.classList.add('right');
          });
        };
        var w = el('li'); w.appendChild(b); opts.appendChild(w);
      });
      list.replaceWith(opts);
    });
  }

  // ------------------------------------------------------------------ math
  function renderMath(node) {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(node || document.body, {
      delimiters: [
        { left: '\\[', right: '\\]', display: true },
        { left: '$$', right: '$$', display: true },
        { left: '\\(', right: '\\)', display: false },
        { left: '$', right: '$', display: false }
      ],
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'canvas'],
      throwOnError: false
    });
  }
  window.D2Math = renderMath;

  // ------------------------------------------------------------------- gate
  function authed() {
    try { return sessionStorage.getItem('course_auth') === 'granted' || localStorage.getItem('course_auth') === 'granted'; } catch (e) { return false; }
  }
  function gate() {
    if (authed()) { document.documentElement.classList.remove('gatekeeper-locked'); return; }
    document.documentElement.classList.add('gatekeeper-locked');
    if (document.getElementById('gatekeeper-screen')) return;
    var s = el('div', { id: 'gatekeeper-screen', class: 'gatekeeper-screen' });
    s.innerHTML = '<form class="gatekeeper-card"><span class="d2-mark">D²</span><h2>' + C.title + '</h2>' +
      '<p>' + C.code + ' course portal. Enter the course access password to continue.</p>' +
      '<label for="gk-in" style="font-size:13px;font-weight:600">Course password</label>' +
      '<input id="gk-in" type="password" autocomplete="current-password" required>' +
      '<div class="err">Incorrect password — please try again.</div>' +
      '<label class="rem"><input type="checkbox" id="gk-rem" checked> Remember on this browser</label>' +
      '<button type="submit">Unlock</button></form>';
    document.body.appendChild(s);
    var f = s.querySelector('form'), inp = s.querySelector('#gk-in'), err = s.querySelector('.err');
    setTimeout(function () { inp.focus(); }, 50);
    f.onsubmit = function (e) {
      e.preventDefault();
      var v = inp.value.trim().toLowerCase();
      if (COURSE_PASSWORDS.some(function (p) { return p.toLowerCase() === v; })) {
        try { sessionStorage.setItem('course_auth', 'granted'); if (s.querySelector('#gk-rem').checked) localStorage.setItem('course_auth', 'granted'); } catch (x) {}
        document.documentElement.classList.remove('gatekeeper-locked');
        s.classList.add('unlocked');
        setTimeout(function () { s.remove(); window.dispatchEvent(new Event('resize')); }, 300);
      } else {
        err.style.display = 'block';
        f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
        inp.select();
      }
    };
  }

  // ------------------------------------------------------------------- boot
  function lockPage() { // a hidden lecture opened by its address shows neither its title nor its unit
    var mine = allLectures().filter(function (x) { return location.pathname.indexOf(x.l.path) !== -1; })[0];
    if (!mine || isOpen(mine.l)) return;
    var src = contentRoot();
    src.innerHTML = '<h1>Page not available</h1>';
    src.appendChild(el('div', { class: 'd2-lead' }, 'This page is not open yet. It appears when the instructor unlocks it.'));
    document.title = C.title;
  }

  function boot() {
    if (document.body.dataset.d2) return;
    document.body.dataset.d2 = '1';
    fetch(ROOT + 'unlocks.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { UNLOCKED = j.unlocked || []; }, function () {})  // unreadable list: everything stays locked
      .then(start);
  }

  function start() {
    lockPage();
    document.documentElement.classList.remove('d2-wait');
    var isHub = !!document.getElementById('d2-hub');
    var nav = null, heads = null, cls = 'on';

    // read at boot: head-vib.html sets the class after this script has loaded
    if (document.documentElement.classList.contains('d2-vib')) {
      var v = buildVibPage(), vhost = contentRoot();
      document.body.insertBefore(buildVibTop(v.me, v.nav), document.body.firstChild);
      vhost.appendChild(v.hero);
      vhost.appendChild(v.main);
      vhost.appendChild(v.foot);
      nav = v.nav; heads = v.heads; cls = 'active';
    } else {
      var built = isHub ? null : buildLecturePage();
      var me = built && built.me;
      var top = isHub ? buildTop('D²', C.title, C.code + ' · Course portal')
        : buildTop(me ? me.u.n + '.' + (me.i + 1) : 'D²', me ? me.l.title : C.title, me ? 'Unit ' + me.u.n + ' · ' + me.u.title : C.code);
      var side = buildSide();
      var scrim = el('div', { class: 'd2-scrim' });

      document.body.insertBefore(scrim, document.body.firstChild);
      document.body.insertBefore(side, document.body.firstChild);
      document.body.insertBefore(top, document.body.firstChild);
      if (built) {
        contentRoot().appendChild(built.page);
        nav = built.toc; heads = built.heads;
      }
      document.getElementById('d2-menu').onclick = function () { document.body.classList.toggle('side-open'); };
      scrim.onclick = function () { document.body.classList.remove('side-open'); };
    }

    document.getElementById('d2-theme').onclick = function () {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    };
    document.getElementById('d2-lock').onclick = function () {
      try { sessionStorage.removeItem('course_auth'); localStorage.removeItem('course_auth'); } catch (e) {}
      gate();
    };
    setTheme(store('vibrations_theme') || 'light');

    buildHub();
    initQuizzes(document.body);
    renderMath(document.body);
    if (nav) spy(nav, heads, cls);
    gate();
    if (window.LAViz) window.LAViz.mountAll(document.body);

    // jump to hash after layout moved things
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
