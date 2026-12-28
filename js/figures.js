/* MENSE. scientific figures
   One simplified model of the cycle draws every diagram on the site, so the dial,
   hormone chart, ovary and uterine lining always agree with each other.
   Curves are ILLUSTRATIVE: they show typical shape and timing, not measurements.   */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  var r1 = function (n) { return Math.round(n * 10) / 10; };
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  // Bell with different left and right widths
  var bell = function (x, m, sl, sr) { var s = x < m ? sl : sr; return Math.exp(-((x - m) * (x - m)) / (2 * s * s)); };

  /* ---------- the model ---------- */
  var BLEED = 5;
  // Most variation in cycle length comes from the days before ovulation (Bull et al., 2019).
  function ovulationDay(len) { return Math.round(len - (14 - (28 - len) * 0.15)); }
  // Map a day in a cycle of any length onto the 28-day reference drawing.
  function toRef(day, len) {
    var ov = ovulationDay(len);
    return day <= ov ? 1 + (day - 1) * 13 / (ov - 1) : 14 + (day - ov) * 14 / (len - ov);
  }
  function phaseOf(day, len) {
    var ov = ovulationDay(len);
    if (day < BLEED + 1) return 'menstruation';
    if (day < ov - 1) return 'follicular';
    if (day <= ov + 1) return 'ovulation';
    return 'luteal';
  }
  function phaseSpans(len) {
    var ov = ovulationDay(len);
    return { menstruation: [1, BLEED + 1], follicular: [BLEED + 1, ov - 1], ovulation: [ov - 1, ov + 1], luteal: [ov + 1, len + 1] };
  }
  var H = {
    estrogen: function (t) { return 8 + 80 * bell(t, 12.6, 2.9, 1.05) + 47 * bell(t, 21, 3.6, 3); },
    progesterone: function (t) { return 4 + 86 * bell(t, 21.4, 3, 2.7); },
    fsh: function (t) { return 20 + 14 * bell(t, 3, 2.5, 3.2) + 33 * bell(t, 13.3, 0.8, 0.95) - 10 * bell(t, 21, 4, 3.4) + 8 * bell(t, 28.5, 1.6, 2); },
    lh: function (t) { return 9 + 5 * bell(t, 8, 5, 4) + 84 * bell(t, 13.3, 0.72, 0.85); }
  };
  var HORMONES = [
    { key: 'estrogen', name: 'Estrogen', color: '#8C2F4B', dash: '' },
    { key: 'progesterone', name: 'Progesterone', color: '#7A6BC4', dash: '10 5' },
    { key: 'fsh', name: 'FSH', color: '#3F7A35', dash: '2 5' },
    { key: 'lh', name: 'LH', color: '#C98A2B', dash: '12 4 2 4' }
  ];
  // Illustrative thickness of the uterine lining in millimetres
  function thickness(t) {
    if (t < 5) return lerp(9, 2, ease((t - 1) / 4));
    if (t < 14.5) return lerp(2, 10, ease((t - 5) / 9.5));
    if (t < 26.5) return lerp(10, 12, ease((t - 14.5) / 8));
    return lerp(12, 9, ease((t - 26.5) / 2.5));
  }

  /* ---------- hormone chart ---------- */
  function hormoneChart(o) {
    o = o || {};
    var len = o.len || 28, W = o.w || 900, Ht = o.h || 420, show = o.show || ['estrogen', 'progesterone', 'fsh', 'lh'];
    var m = { l: o.compact ? 14 : 56, r: 18, t: 58, b: 54 }, iw = W - m.l - m.r, ih = Ht - m.t - m.b;
    var X = function (d) { return m.l + (d - 1) / len * iw; }, Y = function (v) { return m.t + ih - v / 100 * ih; };
    var sp = phaseSpans(len), s = '', fs = o.fs || 14;
    var tint = { menstruation: '#D8A59D', follicular: '#B7C7A7', ovulation: '#F9F6EF', luteal: '#D9D3EB' };
    var names = { menstruation: 'Menstruation', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal phase' };
    Object.keys(sp).forEach(function (k) {
      var a = X(sp[k][0]), b = X(sp[k][1]);
      s += '<rect x="' + r1(a) + '" y="' + m.t + '" width="' + r1(b - a) + '" height="' + ih + '" fill="' + tint[k] + '" opacity="' + (o.phase && o.phase !== k ? 0.22 : 0.55) + '"/>';
      if (k !== 'ovulation') s += '<text x="' + r1((a + b) / 2) + '" y="' + (m.t - 12) + '" text-anchor="middle" font-size="' + fs + '" class="f-lab">' + (b - a < fs * 6.6 ? (k === 'menstruation' ? 'Period' : names[k].split(' ')[0]) : names[k]) + '</text>';
    });
    var ox = X(ovulationDay(len));
    s += '<line x1="' + r1(ox) + '" x2="' + r1(ox) + '" y1="' + (m.t - 28) + '" y2="' + (m.t + ih) + '" stroke="#252A2A" stroke-width="1" stroke-dasharray="2 3"/><text x="' + r1(ox) + '" y="' + (m.t - 34) + '" text-anchor="middle" font-size="' + fs + '" class="f-lab f-strong">Ovulation</text>';
    s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + (m.t + ih) + '" y2="' + (m.t + ih) + '" stroke="#252A2A"/>';
    var step = len > 30 || o.compact ? 7 : 1;
    for (var d = 1; d <= len; d++) {
      var major = (d - 1) % 7 === 0 || d === len;
      s += '<line x1="' + r1(X(d)) + '" x2="' + r1(X(d)) + '" y1="' + (m.t + ih) + '" y2="' + (m.t + ih + (major ? 8 : 4)) + '" stroke="#252A2A"/>';
      if (major && !(d === len && (d - 1) % 7 < 2 && (d - 1) % 7 > 0)) s += '<text x="' + r1(X(d)) + '" y="' + (m.t + ih + 8 + fs + 2) + '" text-anchor="middle" font-size="' + fs + '" class="f-num">' + d + '</text>';
    }
    s += '<text x="' + (m.l + iw / 2) + '" y="' + (Ht - 4) + '" text-anchor="middle" font-size="' + fs + '" class="f-lab">Day of cycle</text>';
    if (!o.compact) s += '<text transform="translate(20 ' + (m.t + ih / 2) + ') rotate(-90)" text-anchor="middle" font-size="' + fs + '" class="f-lab">Relative level</text><text x="' + (m.l - 8) + '" y="' + (m.t + 10) + '" text-anchor="end" font-size="' + (fs - 2) + '" class="f-lab">high</text><text x="' + (m.l - 8) + '" y="' + (m.t + ih - 4) + '" text-anchor="end" font-size="' + (fs - 2) + '" class="f-lab">low</text>';
    var lab = { estrogen: [9.6, 14, 'end'], progesterone: [21.6, -16, 'middle'], fsh: [4, -10, 'middle'], lh: [14.7, 2, 'start'] };
    HORMONES.forEach(function (h) {
      if (show.indexOf(h.key) < 0) return;
      var p = '';
      for (var x = 1; x <= len + 1; x += 0.2) p += (p ? 'L' : 'M') + r1(X(x)) + ' ' + r1(Y(H[h.key](toRef(x, len))));
      s += '<path d="' + p + '" fill="none" stroke="#F3EDE2" stroke-width="6" stroke-linejoin="round"/><path d="' + p + '" fill="none" stroke="' + h.color + '" stroke-width="2.6" stroke-linejoin="round"' + (h.dash ? ' stroke-dasharray="' + h.dash + '"' : '') + '/>';
    });
    HORMONES.forEach(function (h) { // direct labels on top of all lines
      if (show.indexOf(h.key) < 0) return;
      var L = lab[h.key], day = 1; while (toRef(day, len) < L[0] && day < len) day += 0.1;
      var y = Y(H[h.key](L[0])) + L[1]; if (h.key === 'lh') y = Y(78); if (h.key === 'estrogen') y = Y(62);
      if (h.key === 'fsh') y = Y(41);
      s += '<text x="' + r1(X(day)) + '" y="' + r1(y) + '" text-anchor="' + L[2] + '" font-size="' + (fs + 1) + '" class="f-lab f-strong f-halo">' + h.name + '</text>';
    });
    if (o.day) {
      var cx = X(o.day);
      s += '<line x1="' + r1(cx) + '" x2="' + r1(cx) + '" y1="' + m.t + '" y2="' + (m.t + ih) + '" stroke="#702F40" stroke-width="1.5"/>';
      HORMONES.forEach(function (h) { if (show.indexOf(h.key) < 0) return; s += '<circle cx="' + r1(cx) + '" cy="' + r1(Y(H[h.key](toRef(o.day, len)))) + '" r="5.5" fill="' + h.color + '" stroke="#F3EDE2" stroke-width="2"/>'; });
    }
    return '<svg viewBox="0 0 ' + W + ' ' + Ht + '" class="fig-svg" role="img" aria-label="' + (o.label || 'Illustrative line chart of estrogen, progesterone, FSH and LH across a ' + len + '-day example cycle. Estrogen peaks just before ovulation, LH and FSH surge together to trigger it, and progesterone peaks about a week after.') + '">' + s + '</svg>';
  }

  /* ---------- uterine lining ---------- */
  function lining(t, o) {
    o = o || {};
    var W = 640, Ht = 340, base = 292, scale = 15, th = thickness(t), fn = Math.max(0, th - 1.4) * scale, top = base - 24 - fn, s = '';
    var sec = ease((t - 14.5) / 8), bleed = t < 5.6 ? 1 - ease((t - 3.2) / 2.4) : 0;
    var L = 62, wob = function (x) { return Math.sin(x * 0.045 + 1) * 3 + Math.sin(x * 0.11) * 2 + (bleed ? Math.sin(x * 0.19 + t) * 7 * bleed + Math.sin(x * 0.07) * 6 * bleed : 0); };
    s += '<rect x="' + L + '" y="8" width="' + (W - L - 8) + '" height="' + (Ht - 16) + '" fill="#FBF8F1"/>';
    s += '<rect x="' + L + '" y="' + base + '" width="' + (W - L - 8) + '" height="' + (Ht - 8 - base) + '" fill="#702F40"/>';
    s += '<rect x="' + L + '" y="' + (base - 24) + '" width="' + (W - L - 8) + '" height="24" fill="#B87A72"/>';
    var p = 'M' + L + ' ' + (base - 24); for (var x = L; x <= W - 8; x += 7) p += 'L' + x + ' ' + r1(top + wob(x)); p += 'L' + (W - 8) + ' ' + (base - 24) + 'Z';
    s += '<path d="' + p + '" fill="#E3BDB4"/>';
    var n = 9;
    for (var i = 0; i < n; i++) {
      var gx = L + 44 + i * (W - L - 88) / (n - 1), a = [], b = [], amp = 2 + 9 * sec, wd = 4.5 + 5 * sec, y0 = top + wob(gx), y1 = base - 9;
      for (var j = 0; j <= 26; j++) { var u = j / 26, y = y0 + (y1 - y0) * u, k = gx + Math.sin(u * (10 + 9 * sec) + i) * amp * (u < 0.1 ? u * 10 : 1) * (1 - u * 0.3); a.push(r1(k - wd / 2 * (1 + 0.35 * sec * Math.sin(u * 30 + i))) + ' ' + r1(y)); b.unshift(r1(k + wd / 2 * (1 + 0.35 * sec * Math.sin(u * 30 + i + 1))) + ' ' + r1(y)); }
      s += '<path d="M' + a.join('L') + 'L' + b.join('L') + 'Z" fill="#FBF8F1" stroke="#702F40" stroke-width="1.3"/>';
      if (i < n - 1) { // spiral arteries
        var ax = gx + (W - L - 88) / (n - 1) / 2, q = 'M' + r1(ax) + ' ' + (base + 6), hgt = (base + 6 - top) * (0.45 + 0.38 * ease((t - 5) / 14));
        for (j = 1; j <= 34; j++) { u = j / 34; q += 'L' + r1(ax + Math.sin(u * (12 + 12 * sec)) * (2 + 5 * sec) * Math.min(1, u * 3)) + ' ' + r1(base + 6 - u * hgt); }
        s += '<path d="' + q + '" fill="none" stroke="#8C2F4B" stroke-width="2.6" stroke-linecap="round"/>';
      }
    }
    if (bleed > 0.02) for (i = 0; i < 15; i++) { var fx = L + 30 + (i * 73.7) % (W - L - 70), fy = top - 14 - (i * 37) % 84 - 10 * bleed; s += '<path transform="translate(' + r1(fx) + ' ' + r1(fy) + ') rotate(' + (i * 47) % 360 + ')" d="M-9 -4C-3 -10 8 -7 10 0C8 7 -5 8 -10 3Z" fill="' + (i % 3 ? '#B0525F' : '#E3BDB4') + '" opacity="' + r1(0.9 * bleed) + '"/>'; }
    for (i = 0; i <= 12; i += 4) { y = base - i * scale; s += '<line x1="' + (L - 10) + '" x2="' + L + '" y1="' + y + '" y2="' + y + '" stroke="#252A2A"/><text x="' + (L - 14) + '" y="' + (y + 7) + '" text-anchor="end" font-size="21" class="f-num">' + i + '</text>'; }
    s += '<text transform="translate(16 ' + (base - 90) + ') rotate(-90)" text-anchor="middle" font-size="19" class="f-lab">mm (approx.)</text>';
    if (o.labels !== false) {
      s += '<text x="' + (W - 18) + '" y="30" text-anchor="end" font-size="21" class="f-lab f-halo">Inside of the uterus</text><text x="' + (W - 18) + '" y="' + (base + 28) + '" text-anchor="end" font-size="21" class="f-lab" fill="#F3EDE2" style="fill:#F3EDE2">Muscle wall</text>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + Ht + '" class="fig-svg" role="img" aria-label="Illustrative cross-section of the uterine lining, about ' + Math.round(th) + ' millimeters thick at this point in the cycle' + (bleed > 0.1 ? ', with the upper layer shedding' : sec > 0.4 ? ', with coiled glands' : '') + '.">' + s + '</svg>';
  }

  /* ---------- ovary ---------- */
  function ring(cx, cy, r, n, amp, k) { var p = ''; for (var i = 0; i < n; i++) { var a = i / n * TAU, q = r * (1 + amp * Math.sin(a * k)); p += (i ? 'L' : 'M') + r1(cx + q * Math.cos(a)) + ' ' + r1(cy + q * Math.sin(a)); } return p + 'Z'; }
  function ovary(t) {
    var W = 640, Ht = 340, s = '<rect x="0" y="8" width="640" height="324" fill="#FBF8F1"/>', lab = '', i;
    s += '<path d="M60 205C40 178 78 158 110 150C140 92 235 62 340 70C450 78 520 122 520 180C520 250 420 296 300 292C200 290 130 262 112 226C94 222 70 220 60 205Z" fill="#E9DDCB" stroke="#702F40" stroke-width="2.4"/>';
    s += '<path d="M180 190C205 140 300 126 370 146C425 164 418 214 360 232C290 250 190 240 180 190Z" fill="#D8A59D" opacity=".45"/>';
    for (i = 0; i < 30; i++) { var a = i / 30 * TAU, rx = 178 - (i % 3) * 13, ry = 92 - (i % 3) * 9; s += '<circle cx="' + r1(312 + rx * Math.cos(a)) + '" cy="' + r1(181 + ry * Math.sin(a)) + '" r="3.4" fill="#702F40" opacity=".55"/>'; }
    var fade = t < 6 ? 1 : 1 - ease((t - 6) / 4), grow = 6 + 7 * ease((t - 1) / 5);
    [[190, 120], [250, 246], [330, 258], [240, 104]].forEach(function (c, i) { if (fade > 0.03) s += '<g opacity="' + r1(fade) + '"><circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + r1(grow - i) + '" fill="#F3EDE2" stroke="#3F7A35" stroke-width="2"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="2.6" fill="#702F40"/></g>'; });
    var cx = 418, cy = 146, note = '';
    if (t < 14) {
      var R = 8 + 50 * ease((t - 3) / 10.6);
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r1(R) + '" fill="#B7C7A7" stroke="#3F7A35" stroke-width="2.4"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r1(R * 0.74) + '" fill="#F3EDE2" stroke="#3F7A35" stroke-width="1" stroke-dasharray="1 4"/><circle cx="' + r1(cx + R * 0.42) + '" cy="' + r1(cy - R * 0.38) + '" r="' + r1(Math.min(7, R * 0.3)) + '" fill="#702F40"/>';
      note = t < 7 ? 'Several follicles start to grow' : 'One follicle takes the lead'; lab = [cx, cy - R, t < 7 ? 'Follicles' : 'Dominant follicle'];
    } else if (t < 15.4) {
      s += '<path d="M' + (cx - 40) + ' ' + (cy + 22) + 'C' + (cx - 52) + ' ' + (cy - 20) + ' ' + (cx - 18) + ' ' + (cy - 44) + ' ' + (cx + 12) + ' ' + (cy - 42) + 'L' + (cx + 24) + ' ' + (cy - 18) + 'L' + (cx + 44) + ' ' + (cy - 22) + 'C' + (cx + 52) + ' ' + (cy + 14) + ' ' + (cx + 20) + ' ' + (cy + 44) + ' ' + (cx - 40) + ' ' + (cy + 22) + 'Z" fill="#B7C7A7" stroke="#3F7A35" stroke-width="2.4"/>';
      var u = clamp((t - 14) / 1.4, 0, 1), ex = cx + 62 + 50 * u, ey = cy - 62 - 26 * u;
      s += '<circle cx="' + r1(ex) + '" cy="' + r1(ey) + '" r="17" fill="#B7C7A7" opacity=".8"/><circle cx="' + r1(ex) + '" cy="' + r1(ey) + '" r="8" fill="#702F40"/>';
      note = 'The follicle opens and releases an egg'; lab = [ex, ey - 17, 'Egg'];
    } else {
      var g = ease((t - 15.4) / 5), d = ease((t - 24.5) / 4.5), Rl = lerp(lerp(26, 50, g), 17, d);
      s += '<path d="' + ring(cx, cy, Rl, 90, 0.07, 11) + '" fill="' + (d > 0.6 ? '#E8D9B5' : '#E2B65E') + '" stroke="#8A5A12" stroke-width="2.2"/><path d="' + ring(cx, cy, Rl * 0.5, 60, 0.12, 7) + '" fill="#F3EDE2" stroke="#8A5A12" stroke-width="1.2"/>';
      note = d > 0.4 ? 'The corpus luteum shrinks away' : 'The empty follicle becomes the corpus luteum'; lab = [cx, cy - Rl, 'Corpus luteum'];
    }
    s += '<path d="M' + r1(lab[0]) + ' ' + r1(lab[1] - 2) + 'V' + Math.min(44, lab[1] - 10) + '" stroke="#252A2A" fill="none"/><text x="' + r1(lab[0]) + '" y="' + Math.min(38, lab[1] - 14) + '" text-anchor="' + (lab[0] > 500 ? 'middle' : 'middle') + '" font-size="23" class="f-lab f-strong">' + lab[2] + '</text>';
    s += '<text x="16" y="322" font-size="21" class="f-lab">Ovary, cut through to show the inside</text>';
    return '<svg viewBox="0 0 640 340" class="fig-svg" role="img" aria-label="Illustration of an ovary at this point in the cycle. ' + note + '.">' + s + '</svg>';
  }

  /* ---------- cycle dial ---------- */
  function dial(o) {
    var len = o.len, day = o.day, C = 300, R = 238, s = '', sp = phaseSpans(len), ph = phaseOf(day, len);
    var col = { menstruation: '#D8A59D', follicular: '#B7C7A7', ovulation: '#F3EDE2', luteal: '#D9D3EB' };
    var A = function (d) { return (d - 1) / len * TAU - Math.PI / 2; }, pt = function (a, r) { return r1(C + r * Math.cos(a)) + ' ' + r1(C + r * Math.sin(a)); };
    // lining thickness, drawn as a radial landscape
    var out = '', inn = '', base = 128;
    for (var i = 0; i <= 168; i++) { var d = 1 + i / 168 * len; out += (i ? 'L' : 'M') + pt(A(d), base + thickness(toRef(d, len)) * 5.4); }
    for (i = 168; i >= 0; i--) inn += 'L' + pt(A(1 + i / 168 * len), base);
    s += '<path d="' + out + inn + 'Z" fill="#8C3D50"/>';
    for (var k = 1; k <= 5; k++) { var ln = ''; for (i = 0; i <= 168; i++) { d = 1 + i / 168 * len; var h = thickness(toRef(d, len)) * 5.4; ln += (i ? 'L' : 'M') + pt(A(d), base + h * k / 6); } s += '<path d="' + ln + '" fill="none" stroke="#D8A59D" stroke-opacity=".5"/>'; }
    Object.keys(sp).forEach(function (k) {
      var a = A(sp[k][0]) + 0.012, b = A(sp[k][1]) - 0.012, big = b - a > Math.PI ? 1 : 0, w = k === ph ? 34 : 20, r = R + (k === ph ? 7 : 0);
      s += '<path class="dial-arc" data-phase="' + k + '" d="M' + pt(a, r) + 'A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + pt(b, r) + '" fill="none" stroke="' + col[k] + '" stroke-width="' + w + '" opacity="' + (k === ph ? 1 : 0.62) + '"/>';
    });
    for (d = 1; d <= len; d++) { var a = A(d + 0.5), on = Math.floor(day) === d; if (d === 1 || d % 7 === 0 || on) s += '<text x="' + r1(C + 282 * Math.cos(a)) + '" y="' + r1(C + 282 * Math.sin(a) + 6) + '" text-anchor="middle" font-size="17" class="d-num' + (on ? ' on' : '') + '">' + d + '</text>'; else s += '<circle cx="' + r1(C + 282 * Math.cos(a)) + '" cy="' + r1(C + 282 * Math.sin(a)) + '" r="1.8" fill="#F3EDE2" opacity=".55"/>'; }
    var ha = A(day + 0.5);
    s += '<line x1="' + pt(ha, 122).replace(' ', '" y1="') + '" x2="' + pt(ha, 256).replace(' ', '" y2="') + '" stroke="#F3EDE2" stroke-width="2"/><circle cx="' + pt(ha, R + 4).replace(' ', '" cy="') + '" r="17" fill="#702F40" stroke="#F3EDE2" stroke-width="4"/>';
    s += '<circle cx="300" cy="300" r="118" fill="#252A2A"/>';
    return s;
  }

  root.MENSE_FIG = { HORMONES: HORMONES, level: H, toRef: toRef, phaseOf: phaseOf, phaseSpans: phaseSpans, ovulationDay: ovulationDay, thickness: thickness, hormoneChart: hormoneChart, lining: lining, ovary: ovary, dial: dial };
})(typeof window !== 'undefined' ? window : globalThis);
