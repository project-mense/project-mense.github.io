/* MENSE. — the Anatomy Lab */
(function () {
  'use strict';
  var lab = document.getElementById('an-lab'); if (!lab) return;
  var svg = lab.querySelector('svg'), task = document.getElementById('an-task'), quizBtn = document.getElementById('an-quiz'), labBtn = document.getElementById('an-labels');
  var btns = [].slice.call(lab.querySelectorAll('.an-list button')), NAMES = {}; btns.forEach(function (b) { NAMES[b.dataset.part] = b.textContent; });
  var target = null, queue = [], score = 0, tries = 0;
  function each(sel, fn) { [].slice.call(lab.querySelectorAll(sel)).forEach(fn); }
  function select(k) {
    svg.classList.add('has-sel');
    each('.an-part', function (g) { g.classList.toggle('sel', g.dataset.part === k || (k === 'uterus' && g.dataset.part === 'endometrium' && false)); });
    each('[data-label]', function (g) { g.classList.toggle('sel', g.dataset.label === k); });
    btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.part === k); });
    each('[data-panel]', function (p) { p.classList.toggle('js-hide', p.dataset.panel !== k); });
  }
  function labels(on) { svg.classList.toggle('no-labels', !on); labBtn.setAttribute('aria-pressed', on); labBtn.textContent = on ? 'Labels on' : 'Labels off'; }
  function ask() {
    if (!queue.length) { task.textContent = 'Finished: ' + score + ' of 6 found on the first try. Labels are back on.'; end(); return; }
    target = queue.pop(); tries = 0; task.textContent = 'Find: ' + NAMES[target] + '. Click it on the drawing.';
  }
  function end() { target = null; quizBtn.setAttribute('aria-pressed', 'false'); quizBtn.textContent = 'Test me'; lab.classList.remove('testing'); labels(true); }
  function pick(k) {
    if (!target) { select(k); return; }
    if (k === target) { if (!tries) score++; select(k); task.textContent = 'Yes, that is the ' + NAMES[k].toLowerCase() + '.'; target = null; setTimeout(function () { if (lab.classList.contains('testing')) ask(); }, 1100); }
    else { tries++; task.textContent = 'That is the ' + NAMES[k].toLowerCase() + '. Try again: find ' + NAMES[target].toLowerCase() + '.'; }
  }
  each('.an-part', function (g) { g.addEventListener('click', function () { pick(g.dataset.part); }); });
  each('[data-label]', function (g) { g.addEventListener('click', function () { if (!target) select(g.dataset.label); }); });
  btns.forEach(function (b) { b.addEventListener('click', function () { pick(b.dataset.part); }); });
  labBtn.addEventListener('click', function () { labels(labBtn.getAttribute('aria-pressed') !== 'true'); });
  quizBtn.addEventListener('click', function () {
    if (lab.classList.contains('testing')) { task.textContent = ''; end(); return; }
    lab.classList.add('testing'); quizBtn.setAttribute('aria-pressed', 'true'); quizBtn.textContent = 'Stop the test'; labels(false); score = 0;
    svg.classList.remove('has-sel'); each('.an-part', function (g) { g.classList.remove('sel'); });
    queue = Object.keys(NAMES).sort(function () { return Math.random() - 0.5; }); ask();
  });
  select('uterus');
})();
