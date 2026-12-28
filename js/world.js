/* MENSE. — world map and country pages */
(function () {
  'use strict';
  var C = window.MENSE_COUNTRIES, $ = function (i) { return document.getElementById(i); }; if (!C) return;
  var IND = {
    cover: { t: 'What data exists', q: 'How many of four menstrual health measures has each country published?', low: 0 },
    priv: { t: 'A private place at home', q: 'Women and girls who had a private place to wash and change at home during their last period', lo: 50, src: 'direct' },
    part: { t: 'Taking part in daily life', q: 'Women and girls who took part in work, school and social activities during their last period', lo: 40, src: 'direct' },
    miss: { t: 'Missing out as a teenager', q: 'Girls aged 15 to 19 who did not take part in work, school or social activities during their last period', lo: 0, hi: 50, src: 'direct' },
    mat: { t: 'Using menstrual materials', q: 'Women and girls who used any menstrual material during their last period', lo: 80, src: 'direct' },
    schS: { t: 'School toilets', q: 'Schools with usable, single-sex toilets', lo: 0, src: 'context' },
    schH: { t: 'Soap and water at school', q: 'Schools with handwashing facilities that have water and soap', lo: 0, src: 'context' },
    san: { t: 'Toilets at home', q: 'People with at least basic sanitation at home', lo: 0, src: 'context' },
    hyg: { t: 'Soap and water at home', q: 'People with a handwashing facility with soap and water at home', lo: 0, src: 'context' }
  };
  var DIRECT = ['priv', 'part', 'miss', 'mat'], CTX = ['schS', 'schH', 'san', 'hyg'], COL = ['#EBCDC8', '#D09C99', '#B37378', '#8C4A57', '#5E2433'];
  var ids = Object.keys(C).sort(function (a, b) { return C[a].n.localeCompare(C[b].n); });
  function cover(c) { return DIRECT.filter(function (k) { return c.d[k]; }).length; }
  function val(id, k) { return k === 'cover' ? (cover(C[id]) || null) : C[id].d[k] ? C[id].d[k][0] : null; }
  function bins(k) { if (k === 'cover') return null; var a = IND[k], hi = a.hi || 100, s = (hi - a.lo) / 5; return [0, 1, 2, 3, 4].map(function (i) { return [a.lo + s * i, a.lo + s * (i + 1)]; }); }
  function colr(id, k) { var v = val(id, k); if (v === null) return 'url(#nd)'; if (k === 'cover') return COL[v]; var b = bins(k), i = 0; while (i < 4 && v >= b[i][1]) i++; return COL[i]; }
  function phrase(id, k) { var v = val(id, k); if (k === 'cover') return v ? v + ' of 4 measures published' : 'No direct menstrual health data found'; return v === null ? 'No data' : v + '% (' + C[id].d[k][1] + ')'; }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  /* ---------- map page ---------- */
  var box = $('map');
  if (box && window.MENSE_MAP) {
    var M = window.MENSE_MAP, cur = 'cover', VIEW = { World: [0, -12, 1000, 440], Africa: [420, 105, 210, 200], Americas: [130, 20, 290, 360], Asia: [590, 40, 280, 190], Europe: [430, 25, 170, 110], 'Middle East': [545, 90, 130, 95], Pacific: [780, 150, 215, 175] };
    var s = '<svg viewBox="0 -12 1000 440" aria-hidden="true"><defs><pattern id="nd" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)' + (innerWidth < 700 ? ' scale(2.2)' : '') + '"><rect width="5" height="5" fill="#EFE8DB"/><path d="M0 0V5" stroke="#B5AB99" stroke-width="1.4"/></pattern></defs><path d="' + M.other + '" fill="#E3DACA"/>';
    ids.forEach(function (id) { if (M.paths[id]) s += '<a href="country.html?c=' + id + '" tabindex="-1" data-id="' + id + '"><path d="' + M.paths[id] + '"/></a>'; });
    ids.forEach(function (id) { if (M.dots[id]) s += '<a href="country.html?c=' + id + '" tabindex="-1" data-id="' + id + '" class="dot"><circle cx="' + M.dots[id][0] + '" cy="' + M.dots[id][1] + '" r="3"/></a>'; });
    box.innerHTML = s + '</svg><div class="tip" hidden></div>';
    var svg = box.firstChild, tip = box.lastChild, links = [].slice.call(svg.querySelectorAll('a'));
    $('inds').innerHTML = Object.keys(IND).map(function (k) { return '<button type="button" class="chip" data-k="' + k + '" aria-pressed="' + (k === cur) + '">' + IND[k].t + '</button>'; }).join('');
    $('zoom').innerHTML = Object.keys(VIEW).map(function (k, i) { return '<button type="button" class="chip" data-v="' + k + '" aria-pressed="' + !i + '">' + k + '</button>'; }).join('');
    $('regions').innerHTML = '<option value="">All regions</option>' + ids.map(function (i) { return C[i].r; }).filter(function (r, i, a) { return a.indexOf(r) === i; }).sort().map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('');
    var paint = function () {
      links.forEach(function (a) { a.firstChild.setAttribute('fill', colr(a.dataset.id, cur)); });
      var n = ids.filter(function (i) { return val(i, cur) !== null; }).length, b = bins(cur);
      $('ind-q').textContent = IND[cur].q; $('ind-n').textContent = n + ' of ' + ids.length + ' countries and territories have ' + (cur === 'cover' ? 'published at least one.' : 'a figure.') + (IND[cur].src === 'context' ? ' This is background information. It is not a measure of menstrual health.' : '');
      $('legend').innerHTML = (b ? b.map(function (x, i) { return '<li><i style="background:' + COL[i] + '"></i>' + x[0] + (i === 4 ? ' to ' + x[1] : ' to under ' + x[1]) + '%</li>'; }) : [1, 2, 3, 4].map(function (x) { return '<li><i style="background:' + COL[x] + '"></i>' + x + ' of 4</li>'; })).join('') + '<li><i class="nd"></i>No data</li>';
      list();
    };
    var all = false; // on phones the full list stays folded until asked for
    var list = function () {
      var q = $('find').value.trim().toLowerCase(), r = $('regions').value, h = ids.filter(function (i) { return (!r || C[i].r === r) && C[i].n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').indexOf(q.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) > -1; });
      var few = innerWidth < 640 && !all && !q && !r;
      $('clist').innerHTML = (few ? h.slice(0, 8) : h).map(function (i) { return '<li><a href="country.html?c=' + i + '"><b>' + esc(C[i].n) + '</b><span>' + phrase(i, cur) + '</span></a></li>'; }).join('') + (few ? '<li><button type="button" class="btn" id="show-all">Show all ' + h.length + '</button></li>' : '');
      if (few) $('show-all').addEventListener('click', function () { all = true; list(); $('clist').querySelectorAll('a')[8].focus(); });
      $('found').textContent = h.length ? h.length + (h.length === 1 ? ' result' : ' results') : 'Nothing matches. Check the spelling or choose all regions.';
    };
    $('inds').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; cur = b.dataset.k;[].forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', x === b); }); paint(); });
    $('zoom').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var v = VIEW[b.dataset.v]; svg.setAttribute('viewBox', v.join(' ')); svg.style.setProperty('--z', v[2] / 1000);[].forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', x === b); });[].forEach.call(svg.querySelectorAll('circle'), function (c) { c.setAttribute('r', Math.max(0.9, 3 * v[2] / 1000)); }); });
    svg.addEventListener('pointermove', function (e) { var a = e.target.closest('a'); if (!a) { tip.hidden = true; return; } var r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; tip.innerHTML = '<b>' + esc(C[a.dataset.id].n) + '</b>' + phrase(a.dataset.id, cur); tip.hidden = false; tip.style.left = Math.max(4, Math.min(r.width - tip.offsetWidth - 4, x + 14)) + 'px'; tip.style.top = Math.max(4, y > r.height - 90 ? y - tip.offsetHeight - 10 : y + 16) + 'px'; });
    svg.addEventListener('pointerleave', function () { tip.hidden = true; });
    $('find').addEventListener('input', list); $('regions').addEventListener('change', list);
    $('find-form').addEventListener('submit', function (e) { e.preventDefault(); var a = $('clist').querySelector('a'); if (a && $('find').value.trim()) location.href = a.href; });
    paint();
  }

  /* ---------- country page ---------- */
  var page = $('country');
  if (page) {
    var id = (new URLSearchParams(location.search).get('c') || '').toUpperCase(), c = C[id];
    if (!c) { $('c-name').textContent = 'Choose a country'; $('c-lead').innerHTML = 'We could not tell which country you wanted. <a href="world-map.html">Go to the world map</a> and pick one.'; return; }
    document.title = 'Menstrual health in ' + c.n + ' | MENSE.'; $('c-crumb').textContent = c.n; $('c-name').textContent = c.n;
    var n = cover(c), lead, med = function (k) { var v = ids.filter(function (i) { return C[i].d[k]; }).map(function (i) { return C[i].d[k][0]; }).sort(function (a, b) { return a - b; }), m = v.length >> 1; return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2); };
    if (n) lead = 'National surveys here have asked about menstruation directly. ' + (n === 4 ? 'All four of the measures we track have been published.' : (n === 1 ? 'One' : n === 2 ? 'Two' : 'Three') + ' of the four measures we track ' + (n === 1 ? 'has' : 'have') + ' been published.');
    else lead = 'We found no internationally comparable data on menstrual health here. That does not mean there is no problem. It means nobody has published the answer in a form that can be compared.';
    $('c-lead').textContent = lead;
    var fem = c.d.fem, big = function (x) { return x >= 1e9 ? (x / 1e9).toFixed(2) + ' billion' : x >= 1e6 ? (x / 1e6).toFixed(x < 1e7 ? 1 : 0) + ' million' : x.toLocaleString('en-US'); };
    $('c-facts').innerHTML = '<div><dt>Region</dt><dd>' + c.r + '</dd></div>' + (fem ? '<div><dt>Women and girls</dt><dd>' + big(fem[0]) + ' (' + fem[1] + ')</dd></div>' : '') + '<div><dt>Direct measures</dt><dd>' + n + ' of 4</dd></div>';
    if (window.MENSE_MAP) {
      var MM = window.MENSE_MAP, d = MM.paths[id]; $('c-map').innerHTML = '<svg viewBox="0 0 10 10" role="img" aria-label="Outline map of ' + esc(c.n) + ' and its surroundings"><g class="oth">' + ids.map(function (i) { return i !== id && MM.paths[i] ? '<path d="' + MM.paths[i] + '"/>' : ''; }).join('') + '<path d="' + MM.other + '"/></g>' + (d ? '<path class="me" d="' + d + '"/>' : '') + '</svg>';
      var g = $('c-map').firstChild, me = g.querySelector('.me'), bb = me ? me.getBBox() : null, dt = MM.dots[id], X, Y, W;
      if (bb && Math.max(bb.width, bb.height) > 3) { W = Math.max(bb.width * 1.35, bb.height * 1.35, 22); X = bb.x + bb.width / 2; Y = bb.y + bb.height / 2; } else if (dt) { W = 46; X = dt[0]; Y = dt[1]; g.insertAdjacentHTML('beforeend', '<circle class="ring" cx="' + X + '" cy="' + Y + '" r="2.4"/>'); }
      if (W) g.setAttribute('viewBox', [X - W / 2, Y - W / 2, W, W].join(' ')); else $('c-map').hidden = true;
    }
    var row = function (k) {
      var v = c.d[k], m = med(k), a = IND[k]; if (!v) return '<div class="ind none"><h3>' + a.t + '</h3><p>' + a.q + '.</p><p class="nil">No published figure</p></div>';
      var gap = c.d[k + 'R'] ? '<p class="gap">Rural areas ' + c.d[k + 'R'][0] + '%, urban areas ' + c.d[k + 'U'][0] + '%.</p>' : '';
      return '<div class="ind"><h3>' + a.t + '</h3><p>' + a.q + '.</p><p class="num">' + v[0] + '%<small>' + v[1] + '</small></p><div class="bar" aria-hidden="true"><i style="width:' + v[0] + '%"></i><b style="left:' + m + '%"></b></div><p class="mid">Middle value among countries with data: ' + m + '%</p>' + gap + '</div>';
    };
    $('c-direct').innerHTML = n ? DIRECT.map(row).join('') : '<div class="blank"><p>0 of 4</p><p>We looked for four measures: a private place to wash and change, use of menstrual materials, taking part in daily activities, and teenagers missing out. None has been published for this country or territory in the international databases we use. Local studies may exist.</p></div>';
    $('c-context').innerHTML = CTX.map(row).join('');
    var p = (window.MENSE_POLICY || {})[id];
    $('c-policy').innerHTML = p ? '<ul>' + p.map(function (x) { return '<li>' + x[0] + ' <a href="' + x[2] + '" rel="noopener">' + x[1] + '</a></li>'; }).join('') + '</ul>' : '<p>We have not researched laws and policies here yet. This gap is ours, and it says nothing about whether policies exist.</p>';
    var gaps = [];
    if (c.d.mat && c.d.mat[0] >= 90) gaps.push('A high figure for using “any menstrual material” does not tell us whether people had enough, whether it was comfortable, or whether they could afford it.');
    if (n) { var yrs = DIRECT.filter(function (k) { return c.d[k]; }).map(function (k) { return c.d[k][1]; }), oldest = Math.min.apply(null, yrs); if (oldest <= 2020) gaps.push('Some of these figures date from ' + oldest + '. Prices, services and policies may have changed since.'); }
    if (id === 'NPL') gaps.push('An international database lists 0% for women taking part in activities in Nepal in 2019. This contradicts the figure for teenagers from the same year, so we left it out.');
    gaps.push('Surveys rarely reach people in prisons, camps, shelters or on the street, and usually count only those recorded as women and girls.');
    gaps.push('No international dataset shows how many people here live with untreated period pain, heavy bleeding or endometriosis.');
    $('c-gaps').innerHTML = gaps.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    var reg = ids.filter(function (i) { return C[i].r === c.r && i !== id; }).sort(function (a, b) { return cover(C[b]) - cover(C[a]) || C[a].n.localeCompare(C[b].n); }).slice(0, 8);
    $('c-near').innerHTML = reg.map(function (i) { return '<li><a href="country.html?c=' + i + '"><b>' + esc(C[i].n) + '</b><span>' + phrase(i, 'cover') + '</span></a></li>'; }).join('');
    var at = ids.indexOf(id), pv = ids[(at + ids.length - 1) % ids.length], nx = ids[(at + 1) % ids.length];
    $('c-step').innerHTML = '<a href="country.html?c=' + pv + '">← ' + esc(C[pv].n) + '</a><a href="world-map.html">World map</a><a href="country.html?c=' + nx + '">' + esc(C[nx].n) + ' →</a>';
  }
})();
