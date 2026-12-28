/* MENSE. — homepage: Cycle Lab preview and myth prompt */
(function () {
  'use strict';
  var F = window.MENSE_FIG, box = document.getElementById('home-dial'), out = document.getElementById('home-phase');
  var TEXT = {
    menstruation: ['Menstruation', 'Day 1 is the first day of bleeding. The upper layer of the lining sheds while the ovaries are already preparing for the next round.'],
    follicular: ['Follicular phase', 'Follicles grow in the ovaries. One takes the lead and makes estrogen, which rebuilds the lining from a few millimeters.'],
    ovulation: ['Ovulation', 'High estrogen triggers a surge of LH. The leading follicle opens and releases an egg, which survives for up to about a day.'],
    luteal: ['Luteal phase', 'The empty follicle becomes the corpus luteum and makes progesterone. If no pregnancy begins, it fades, and the lining is shed again.']
  };
  var LEN = 28, day = 14, btns = [].slice.call(document.querySelectorAll('.lab-copy [data-phase]')), last = '';
  if (box && F) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 600 600'); svg.setAttribute('aria-hidden', 'true'); box.appendChild(svg);
    var draw = function () {
      var ph = F.phaseOf(day, LEN);
      svg.innerHTML = F.dial({ len: LEN, day: day }) + '<text x="300" y="306" text-anchor="middle" font-size="68" fill="#F3EDE2" style="font-family:var(--serif)">Day ' + Math.floor(day) + '</text><text x="300" y="342" text-anchor="middle" font-size="19" fill="#F3EDE2">' + TEXT[ph][0] + '</text>';
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.phase === ph); });
      if (ph !== last) { out.textContent = TEXT[ph][1]; last = ph; }
    };
    var toDay = function (e) { var r = svg.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + Math.PI / 2; if (a < 0) a += Math.PI * 2; day = Math.min(LEN, 1 + Math.floor(a / (Math.PI * 2) * LEN)); draw(); };
    var drag = false;
    svg.addEventListener('pointerdown', function (e) { drag = true; svg.setPointerCapture(e.pointerId); toDay(e); });
    svg.addEventListener('pointermove', function (e) { if (drag) toDay(e); });
    svg.addEventListener('pointerup', function () { drag = false; }); svg.addEventListener('pointercancel', function () { drag = false; });
    btns.forEach(function (b) { b.addEventListener('click', function () { day = { menstruation: 2, follicular: 9, ovulation: 14, luteal: 21 }[b.dataset.phase]; draw(); }); });
    draw();
  }

  var M = [
    ['A normal cycle is 28 days long.', false, 'Twenty-eight is a textbook average. Anywhere from 24 to 38 days is typical for adults, and cycles are often longer or less predictable in the first years after a first period.'],
    ['Severe period pain is something you just have to put up with.', false, 'Mild cramping is common. Pain that stops you doing things is a reason to seek care: it can be treated, and it can be a sign of a condition such as endometriosis.'],
    ['Your period is made of more than blood.', true, 'Menstrual fluid is a mix of blood, tissue and fluid from the uterine lining, and mucus. In one small study, blood averaged 36% of it.'],
    ['People who live together end up with synced cycles.', false, 'The idea dates from 1971. Later, more careful studies did not find it. Cycles of different lengths drift in and out of overlap by chance.'],
    ['You can swim during your period.', true, 'Yes. A tampon, cup or period swimwear makes it practical, and water does not make menstruation unsafe.']
  ], i = 0, stage = document.getElementById('home-myth');
  if (!stage) return;
  function ask(focus) {
    stage.innerHTML = '<p class="myth-q" tabindex="-1">“' + M[i][0] + '”</p><div class="myth-btns"><button class="btn plain" type="button" data-a="0">Myth</button><button class="btn plain" type="button" data-a="1">Fact</button></div>';
    if (focus) stage.querySelector('.myth-q').focus();
  }
  stage.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a) {
      var ok = (b.dataset.a === '1') === M[i][1];
      stage.querySelector('.myth-btns').outerHTML = '<div class="myth-a" role="status"><b>' + (M[i][1] ? 'Fact.' : 'Myth.') + '</b><p>' + (ok ? 'You had it. ' : 'Not this time. ') + M[i][2] + '</p><button type="button" class="chip next">Next statement</button></div>';
      stage.querySelector('.next').focus({ preventScroll: true });
    } else { i = (i + 1) % M.length; ask(true); }
  });
  ask(false);
})();
