/* MENSE. — site-wide behavior: menu, search, contents highlighting */
(function () {
  'use strict';
  var root = document.documentElement.getAttribute('data-root') || '';
  document.documentElement.classList.remove('no-js');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ---------- mobile menu ---------- */
  var menuBtn = $('.menu-btn'), nav = $('.main-nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    $('.lbl', menuBtn).textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
    window.matchMedia('(min-width: 64.01rem)').addEventListener('change', function () { setMenu(false); });
  }

  /* ---------- search ---------- */
  var STOP = ' a an and are at be can do does for from get how i if in is it me my of on or our should so that the their them there these they this to was what when where which who why will with you your have has happens happen mean means during '.split(' ');
  // Everyday words → the vocabulary used on the site
  var SYN = { cramps: 'cramp pain dysmenorrhea', cramp: 'cramps pain dysmenorrhea', hurt: 'pain', hurts: 'pain', painful: 'pain', period: 'menstruation', periods: 'menstruation', monthly: 'menstruation', womb: 'uterus', egg: 'ovulation ovum ovary', eggs: 'ovulation ovary', late: 'missed irregular', missed: 'irregular amenorrhea', missing: 'amenorrhea', stopped: 'amenorrhea', late_: '', irregular: 'irregular', heavy: 'heavy bleeding', clots: 'heavy bleeding', flooding: 'heavy bleeding', pcos: 'pmos polycystic', pmos: 'pcos polycystic', polycystic: 'pmos', pads: 'products', pad: 'products', tampon: 'products', tampons: 'products', cup: 'products', cups: 'products', underwear: 'products', mood: 'pms', moody: 'pms', pmdd: 'pms', sad: 'pms', first: 'menarche puberty', teen: 'puberty', teenager: 'puberty', tax: 'poverty policy', law: 'policy rights', laws: 'policy rights', leave: 'policy', free: 'poverty policy', shame: 'stigma', taboo: 'stigma', embarrassed: 'stigma', doctor: 'appointment', doctors: 'appointment', country: 'map world', countries: 'map world', map: 'world', trans: 'transgender', sync: 'myth synchronize', swim: 'myth', pregnant: 'pregnancy', bloating: 'symptoms', tired: 'symptoms fatigue', headache: 'symptoms', toxic: 'tss products', tss: 'products toxic', oestrogen: 'estrogen', school: 'education', schools: 'education', phases: 'phases cycle', fibroids: 'heavy fibroids' };
  function stem(w) { return w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1') : w; }
  function words(q) { return q.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(Boolean); }
  function search(q) {
    var raw = words(q), ws = raw.filter(function (w) { return STOP.indexOf(w) < 0; });
    if (!ws.length) ws = raw;
    if (!ws.length || !window.MENSE_INDEX) return [];
    var out = [];
    window.MENSE_INDEX.forEach(function (p) {
      var score = 0, matched = 0;
      ws.forEach(function (w) {
        var best = 0;
        [w].concat((SYN[w] || '').split(' ')).filter(Boolean).forEach(function (v, i) {
          var k = stem(v), f = i ? 0.55 : 1, has = function (s) { return s.length > 3 && k.length > 3 ? s.indexOf(k) > -1 : (' ' + s + ' ').indexOf(' ' + v + ' ') > -1; };
          if (has(p._t)) best = Math.max(best, 12 * f);
          if (has(p._k)) best = Math.max(best, 9 * f);
          if (has(p._h)) best = Math.max(best, 5 * f);
          if (has(p._d)) best = Math.max(best, 4 * f);
          if (has(p._b)) best = Math.max(best, 1.2 * f);
        });
        if (best) matched++;
        score += best;
      });
      if (matched) { score *= matched / ws.length; if (p._k.indexOf(raw.join(' ')) > -1 && raw.length > 1) score += 14; out.push([score * (p.w || 1), p]); }
    });
    out.sort(function (a, b) { return b[0] - a[0]; });
    var top = out.length ? out[0][0] : 0;
    return out.filter(function (x) { return x[0] > Math.max(1, top * 0.05); }).slice(0, 12).map(function (x) { return x[1]; });
  }
  function hitList(hits) {
    return '<ul class="hits">' + hits.map(function (p) { return '<li><a href="' + root + p.u + '"><span class="s">' + esc(p.s) + '</span><span class="t">' + esc(p.t) + '</span><span class="d">' + esc(p.d) + '</span></a></li>'; }).join('') + '</ul>';
  }
  var ASKS = ['Why do I get cramps?', 'What happens during ovulation?', 'What is endometriosis?', 'Why can periods be irregular?', 'What are the phases of the menstrual cycle?'];
  function asks() { return '<p>Try asking:</p><ul class="asks">' + ASKS.map(function (a) { return '<li><button type="button" class="chip" data-ask>' + a + '</button></li>'; }).join('') + '</ul>'; }
  function render(q, out) {
    if (!q.trim()) { out.innerHTML = asks(); return; }
    var h = search(q);
    out.innerHTML = '<p role="status">' + (h.length ? h.length + (h.length === 1 ? ' page' : ' pages') + ' for “' + esc(q) + '”' : 'Nothing found for “' + esc(q) + '”. Try a shorter phrase, or browse the <a href="' + root + 'explore/index.html">library</a> or <a href="' + root + 'learn/glossary.html">glossary</a>.') + '</p>' + (h.length ? hitList(h) : asks());
  }
  function wire(input, out) {
    render(input.value, out);
    input.addEventListener('input', function () { render(input.value, out); });
    out.addEventListener('click', function (e) { var b = e.target.closest('[data-ask]'); if (b) { input.value = b.textContent; render(input.value, out); input.focus(); } });
  }
  var idx = null;
  function loadIndex() {
    return idx || (idx = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = root + 'js/data/search-index.js';
      s.onload = function () { window.MENSE_INDEX.forEach(function (p) { p._t = words(p.t).join(' '); p._d = words(p.d).join(' '); p._h = words(p.h).join(' '); p._k = words(p.k).join(' '); p._b = words(p.b).join(' '); }); ok(); };
      s.onerror = no; document.head.appendChild(s);
    }));
  }
  var openBtn = $('.search-btn'), dlg = $('.search-dialog');
  if (openBtn && dlg && dlg.showModal) {
    var wired = false;
    openBtn.addEventListener('click', function (e) {
      e.preventDefault(); if (nav.classList.contains('open')) setMenu(false);
      loadIndex().then(function () { if (!wired) { wire($('input', dlg), $('.search-out', dlg)); wired = true; } dlg.showModal(); $('input', dlg).select(); }).catch(function () { location.href = root + 'search.html'; });
    });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); dlg.close(); } }); // some browsers use Escape to clear the box first
    $('.search-close', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    $('form', dlg).addEventListener('submit', function (e) { e.preventDefault(); var a = $('.hits a', dlg); if (a) location.href = a.href; });
  }
  var page = $('#search-page');
  if (page) loadIndex().then(function () {
    var i = $('input', page), q = new URLSearchParams(location.search).get('q'); if (q) i.value = q;
    wire(i, $('.search-out', page));
    $('form', page).addEventListener('submit', function (e) { e.preventDefault(); history.replaceState(null, '', '?q=' + encodeURIComponent(i.value)); });
  });

  /* ---------- contents list: mark the section being read ---------- */
  var toc = $('.toc');
  if (toc && 'IntersectionObserver' in window) {
    var links = [].slice.call(toc.querySelectorAll('a')), seen = {};
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var cur = links.filter(function (a) { return seen[a.hash.slice(1)]; })[0]; if (!cur) return;
      links.forEach(function (a) { if (a === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }, { rootMargin: '-15% 0px -65% 0px' });
    links.forEach(function (a) { var h = document.getElementById(a.hash.slice(1)); if (h) io.observe(h); });
  }
})();
