/* MENSE. — Hormone Visualizer */
(function () {
  'use strict';
  var F = window.MENSE_FIG, $ = function (i) { return document.getElementById(i); }; if (!F || !$('hv')) return;
  var STEPS = [
    ['A quiet start', 2, ['fsh', 'estrogen', 'progesterone'], 'Estrogen and progesterone are low. With nothing holding it back, FSH edges up and a group of follicles starts to grow.'],
    ['One follicle leads', 10, ['fsh', 'estrogen'], 'Growing follicles make estrogen. Rising estrogen quiets FSH, so the smaller follicles fade and one takes over. This is negative feedback.'],
    ['The switch', 13, ['estrogen', 'lh', 'fsh'], 'After about two days of high estrogen, the brain’s response flips. Instead of holding LH back, estrogen now unleashes it. LH surges and ovulation follows.'],
    ['Progesterone takes over', 21, ['progesterone', 'estrogen'], 'The emptied follicle becomes the corpus luteum and pours out progesterone, which matures the uterine lining.'],
    ['The fall', 27, ['progesterone', 'estrogen', 'fsh'], 'With no pregnancy, the corpus luteum fades. Progesterone and estrogen drop, the lining sheds, and FSH starts to rise again.']
  ];
  var S = { day: 1, show: ['estrogen', 'progesterone', 'fsh', 'lh'], step: -1 }, narrow = window.matchMedia('(max-width: 40rem)');
  $('hv-steps').innerHTML = STEPS.map(function (s, i) { return '<li><button type="button" data-step="' + i + '" aria-pressed="false"><b>' + s[0] + '</b><span>' + s[3] + '</span></button></li>'; }).join('');
  $('hv-toggles').innerHTML = F.HORMONES.map(function (h) { return '<button type="button" class="chip" data-h="' + h.key + '" aria-pressed="true">' + h.name + '</button>'; }).join('');
  function word(k) { var pk = { estrogen: 88, progesterone: 90, fsh: 55, lh: 96 }[k], v = F.level[k](S.day) / pk; return v > 0.72 ? 'high' : v > 0.38 ? 'medium' : 'low'; }
  function draw() {
    $('hv-chart').innerHTML = F.hormoneChart(narrow.matches ? { day: S.day, show: S.show, w: 480, h: 440, compact: true, fs: 17 } : { day: S.day, show: S.show, h: 460 });
    $('hv-day').value = S.day; $('hv-out').textContent = S.day;
    $('hv-read').innerHTML = '<b>Day ' + S.day + '</b> ' + F.HORMONES.filter(function (h) { return S.show.indexOf(h.key) > -1; }).map(function (h) { return '<span>' + h.name + ' ' + word(h.key) + '</span>'; }).join('');
    [].forEach.call($('hv-toggles').children, function (b) { b.setAttribute('aria-pressed', S.show.indexOf(b.dataset.h) > -1); });
    [].forEach.call($('hv-steps').querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.step === S.step); });
  }
  $('hv-steps').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.step = +b.dataset.step; S.day = STEPS[S.step][1]; S.show = STEPS[S.step][2].slice(); draw(); });
  $('hv-toggles').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var i = S.show.indexOf(b.dataset.h); if (i > -1) S.show.splice(i, 1); else S.show.push(b.dataset.h); S.step = -1; draw(); });
  $('hv-day').addEventListener('input', function () { S.day = +this.value; S.step = -1; draw(); });
  $('hv-chart').addEventListener('pointermove', function (e) {
    var svg = this.querySelector('svg'), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = (e.clientX - r.left) / r.width * vb.width, l = narrow.matches ? 14 : 56;
    var d = Math.max(1, Math.min(28, Math.round(1 + (x - l) / (vb.width - l - 18) * 28))); if (d !== S.day) { S.day = d; draw(); }
  });
  narrow.addEventListener('change', draw); draw();
})();
