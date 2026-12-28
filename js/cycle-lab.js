/* MENSE. — the Cycle Lab
   One state (day, length) drives the dial, chart, ovary, lining and notes. Nothing is stored. */
(function () {
  'use strict';
  var F = window.MENSE_FIG, $ = function (i) { return document.getElementById(i); };
  if (!F || !$('lab')) return;
  document.querySelector('.phase-notes').classList.add('ready');
  var S = { day: 1, len: 28, show: ['estrogen', 'progesterone', 'fsh', 'lh'] }, lastPhase = '', timer = null;
  var NAMES = { menstruation: 'Menstruation', follicular: 'Follicular phase', ovulation: 'Ovulation', luteal: 'Luteal phase' };
  var tabs = [].slice.call(document.querySelectorAll('.phase-tabs button')), panels = [].slice.call(document.querySelectorAll('[data-panel]'));
  var narrow = window.matchMedia('(max-width: 40rem)');

  var dial = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  dial.setAttribute('viewBox', '0 0 600 600'); dial.setAttribute('aria-hidden', 'true'); $('dial').appendChild(dial);

  F.HORMONES.forEach(function (h) {
    var li = document.createElement('li');
    li.innerHTML = '<button type="button" aria-pressed="true" data-h="' + h.key + '"><svg viewBox="0 0 34 8" width="34" height="8" aria-hidden="true"><path d="M0 4H34" stroke="' + h.color + '" stroke-width="3" stroke-dasharray="' + h.dash + '"/></svg><b>' + h.name + '</b> <span></span></button>';
    $('levels').appendChild(li);
  });

  function trend(key, t) {
    var f = F.level[key], v = f(t), d = f(Math.min(29, t + 0.6)) - f(Math.max(1, t - 0.6));
    var peak = { estrogen: 88, progesterone: 90, fsh: 55, lh: 96 }[key];
    var lvl = v / peak > 0.72 ? 'high' : v / peak > 0.38 ? 'medium' : 'low';
    return lvl + (Math.abs(d) < peak * 0.03 ? ', steady' : d > 0 ? ', rising' : ', falling');
  }
  function draw() {
    var day = Math.min(S.day, S.len), t = F.toRef(day, S.len), ph = F.phaseOf(day, S.len), n = Math.floor(day);
    dial.innerHTML = F.dial({ len: S.len, day: day }) +
      '<text x="300" y="300" text-anchor="middle" font-size="70" fill="#F3EDE2" style="font-family:var(--serif)">Day ' + n + '</text>' +
      '<text x="300" y="332" text-anchor="middle" font-size="19" fill="#F3EDE2">' + NAMES[ph] + '</text>' +
      '<text x="300" y="358" text-anchor="middle" font-size="16" fill="#D5D2C9">of a ' + S.len + '-day example</text>';
    $('fig-horm').innerHTML = F.hormoneChart(narrow.matches ? { len: S.len, day: day, show: S.show, phase: ph, w: 480, h: 400, compact: true, fs: 17 } : { len: S.len, day: day, show: S.show, phase: ph, h: 360, fs: 15 });
    $('fig-ov').innerHTML = F.ovary(t);
    $('fig-lin').innerHTML = F.lining(t);
    $('day').max = S.len; $('day').value = n; $('day-out').textContent = n + ' of ' + S.len;
    $('len').value = S.len; $('len-out').textContent = S.len + ' days';
    $('day').setAttribute('aria-valuetext', 'Day ' + n + ', ' + NAMES[ph]);
    $('cap-lin').textContent = 'about ' + Math.round(F.thickness(t)) + ' mm' + (t < 5 ? ', shedding' : t < 14.5 ? ', growing' : t < 26.5 ? ', maturing' : ', breaking down');
    $('cap-ov').textContent = t < 6 ? 'follicles begin to grow' : t < 13.9 ? 'one follicle leads' : t < 15.4 ? 'egg released' : t < 24.5 ? 'corpus luteum active' : 'corpus luteum fading';
    $('cap-horm').textContent = 'illustrative, each on its own scale';
    F.HORMONES.forEach(function (h) { $('levels').querySelector('[data-h="' + h.key + '"] span').textContent = trend(h.key, t); });
    var sp = F.phaseSpans(S.len);
    tabs.forEach(function (b) {
      var k = b.dataset.phase, a = sp[k][0], z = Math.min(S.len, k === 'ovulation' ? sp[k][1] : sp[k][1] - 1);
      b.setAttribute('aria-pressed', k === ph);
      b.querySelector('small').textContent = k === 'ovulation' ? 'Around days ' + a + ' and ' + (z - 1) : a === z ? 'Day ' + a : 'Days ' + a + ' to ' + z;
    });
    if (ph !== lastPhase) {
      panels.forEach(function (p) { p.hidden = p.dataset.panel !== ph; });
      $('live').textContent = 'Now showing: ' + NAMES[ph] + ', day ' + n + ' of ' + S.len + '.';
      lastPhase = ph;
    }
  }
  function setDay(d) { S.day = Math.max(1, Math.min(S.len, d)); draw(); }
  function stop() { if (timer) cancelAnimationFrame(timer); timer = null; $('play').setAttribute('aria-pressed', 'false'); $('play').textContent = 'Play the cycle'; }
  function play() {
    var last = null; if (S.day >= S.len) S.day = 1;
    $('play').setAttribute('aria-pressed', 'true'); $('play').textContent = 'Pause';
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, acc = 0;
    timer = requestAnimationFrame(function tick(ts) {
      if (last !== null) {
        acc += Math.min(0.1, (ts - last) / 1000);
        if (reduce) { if (acc > 1.1) { acc = 0; if (S.day + 1 > S.len) { stop(); return; } setDay(Math.floor(S.day) + 1); } }
        else if (acc > 0.045) { S.day += acc * 1.7; acc = 0; if (S.day >= S.len + 0.95) S.day = 1; draw(); }
      }
      last = ts; timer = requestAnimationFrame(tick);
    });
  }
  $('play').addEventListener('click', function () { if (timer) { stop(); S.day = Math.floor(S.day); draw(); } else play(); });
  $('prev').addEventListener('click', function () { stop(); setDay(Math.floor(S.day) - 1); });
  $('next').addEventListener('click', function () { stop(); setDay(Math.floor(S.day) + 1); });
  $('day').addEventListener('input', function () { stop(); setDay(+this.value); });
  $('len').addEventListener('input', function () { // keep the same point in the cycle when the length changes
    stop(); var ov = F.ovulationDay(S.len), d = Math.floor(S.day), L = +this.value, nov = F.ovulationDay(L), ph = F.phaseOf(d, S.len);
    S.len = L; S.day = ph === 'menstruation' ? d : ph === 'follicular' ? Math.max(6, Math.min(nov - 2, Math.round(d * nov / ov))) : Math.min(L, nov + d - ov); draw();
  });
  tabs.forEach(function (b) { b.addEventListener('click', function () { stop(); var ov = F.ovulationDay(S.len); setDay({ menstruation: 2, follicular: Math.max(6, Math.round((6 + ov - 2) / 2)), ovulation: ov, luteal: Math.round(ov + (S.len - ov) / 2) }[b.dataset.phase]); }); });
  $('levels').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var k = b.dataset.h, i = S.show.indexOf(k);
    if (i > -1) S.show.splice(i, 1); else S.show.push(k); b.setAttribute('aria-pressed', i < 0); draw();
  });
  var drag = false;
  function at(e) { var r = dial.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + Math.PI / 2; if (a < 0) a += Math.PI * 2; setDay(1 + Math.min(S.len - 1, Math.floor(a / (Math.PI * 2) * S.len))); }
  dial.addEventListener('pointerdown', function (e) { stop(); drag = true; dial.setPointerCapture(e.pointerId); at(e); });
  dial.addEventListener('pointermove', function (e) { if (drag) at(e); });
  ['pointerup', 'pointercancel'].forEach(function (n) { dial.addEventListener(n, function () { drag = false; }); });
  narrow.addEventListener('change', draw);
  draw();
})();
