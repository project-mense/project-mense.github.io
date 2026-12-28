/* MENSE. — quiz, myth cards and glossary filter. Nothing is stored. */
(function () {
  'use strict';
  var root = document.documentElement.getAttribute('data-root') || '';
  /* ---------- quiz ---------- */
  var box = document.getElementById('quiz');
  if (box && window.MENSE_QUIZ) {
    var N = 10, qs, i, score, wrong;
    var shuffle = function (a) { a = a.slice(); for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), t = a[k]; a[k] = a[j]; a[j] = t; } return a; };
    var start = function () { qs = shuffle(window.MENSE_QUIZ).slice(0, N); i = 0; score = 0; wrong = []; ask(); };
    var ask = function (focus) {
      var q = qs[i], opts = shuffle(q[1].map(function (o, k) { return [o, k]; }));
      box.innerHTML = '<div class="qz-bar" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="' + N + '" aria-valuenow="' + i + '"><i style="width:' + (i / N * 100) + '%"></i></div><p class="qz-n">Question ' + (i + 1) + ' of ' + N + '</p><h2 tabindex="-1">' + q[0] + '</h2><div class="qz-opts">' + opts.map(function (o) { return '<button type="button" data-k="' + o[1] + '">' + o[0] + '</button>'; }).join('') + '</div><div class="qz-fb" role="status"></div>';
      if (focus) box.querySelector('h2').focus();
    };
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k !== undefined) {
        var q = qs[i], ok = +b.dataset.k === q[2]; if (ok) score++; else wrong.push(q);
        [].forEach.call(box.querySelectorAll('.qz-opts button'), function (o) { o.disabled = true; if (+o.dataset.k === q[2]) { o.classList.add('right'); o.insertAdjacentHTML('beforeend', '<em>Correct answer</em>'); } else if (o === b) { o.classList.add('wrong'); o.insertAdjacentHTML('beforeend', '<em>Your answer</em>'); } });
        box.querySelector('.qz-fb').innerHTML = '<p><b>' + (ok ? 'Correct.' : 'Not quite.') + '</b> ' + q[3] + ' <a href="' + root + q[4] + '">Read more</a></p><button type="button" class="btn" data-next>' + (i + 1 < N ? 'Next question' : 'See your result') + '</button>';
        box.querySelector('[data-next]').focus();
      } else if (b.hasAttribute('data-next')) { i++; if (i < N) ask(true); else done(); }
      else if (b.hasAttribute('data-again')) { start(); box.querySelector('h2').focus(); }
    });
    var done = function () {
      box.innerHTML = '<div class="qz-bar"><i style="width:100%"></i></div><h2 tabindex="-1" class="qz-score">' + score + ' out of ' + N + '</h2><p class="qz-msg">' + (score >= 9 ? 'You know this subject well. Pass it on: someone near you probably does not.' : score >= 6 ? 'A solid grounding. The gaps are worth a few minutes.' : 'Most of us were never taught this. Now you know where to look.') + '</p>' + (wrong.length ? '<h3>Worth another look</h3><ul>' + wrong.map(function (q) { return '<li><a href="' + root + q[4] + '">' + q[0] + '</a></li>'; }).join('') + '</ul>' : '') + '<div class="actions"><button type="button" class="btn" data-again>Try ten more</button><a class="txt-link" href="' + root + 'explore/index.html">Explore the library</a></div>';
      box.querySelector('h2').focus();
    };
    start();
  }
  /* ---------- myth vs fact ---------- */
  var mf = document.getElementById('mf');
  if (mf) {
    var got = 0, seen = 0, total = mf.children.length, sc = document.getElementById('mf-score');
    mf.classList.add('ready');
    [].forEach.call(mf.children, function (li) { li.querySelector('.mf-act').innerHTML = '<button type="button" class="chip" data-v="0">Myth</button> <button type="button" class="chip" data-v="1">Fact</button>'; });
    mf.addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return; var li = b.closest('li'); if (li.classList.contains('done')) return;
      var ok = b.dataset.v === li.dataset.a; seen++; if (ok) got++;
      li.classList.add('done'); b.setAttribute('aria-pressed', 'true');
      [].forEach.call(li.querySelectorAll('[data-v]'), function (x) { x.disabled = true; });
      li.querySelector('.mf-ans p').insertAdjacentHTML('afterbegin', '<span>' + (ok ? 'You were right. ' : 'You said ' + (b.dataset.v === '1' ? 'fact' : 'myth') + '. ') + '</span>');
      sc.textContent = got + ' right out of ' + seen + (seen === total ? '. That is all twelve.' : ' answered');
    });
  }
  /* ---------- glossary ---------- */
  var gq = document.getElementById('gl-q');
  if (gq) gq.addEventListener('input', function () {
    var v = gq.value.trim().toLowerCase(), n = 0;
    [].forEach.call(document.querySelectorAll('#gl section'), function (s) {
      var any = false;
      [].forEach.call(s.querySelectorAll('dl > div'), function (d) { var on = d.textContent.toLowerCase().indexOf(v) > -1; d.hidden = !on; if (on) { any = true; n++; } });
      s.hidden = !any;
    });
    document.getElementById('gl-n').textContent = n ? n + (n === 1 ? ' term' : ' terms') : 'No terms match. Try fewer letters.';
  });
})();
