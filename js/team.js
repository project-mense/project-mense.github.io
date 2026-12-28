/* MENSE. — contributors page. Shows js/data/team.js, and offers edit boxes on your own computer (or with ?edit). */
(function () {
  'use strict';
  var box = document.getElementById('team'); if (!box) return;
  var T = JSON.parse(JSON.stringify(window.MENSE_TEAM || {})), KEY = 'mense-team-draft', msg = document.getElementById('save-msg');
  var local = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname), edit = (local || /[?&]edit\b/.test(location.search)) && !/[?&]preview\b/.test(location.search);
  if (edit) { try { var d = JSON.parse(localStorage.getItem(KEY)); if (d) Object.keys(d).forEach(function (k) { T[k] = d[k]; }); } catch (e) { /* no draft */ } }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(T)); return true; } catch (e) { return false; } }
  [].forEach.call(box.querySelectorAll('.person'), function (p) {
    var k = p.dataset.key, me = T[k] = T[k] || { intro: '', photo: '' }, frame = p.querySelector('.photo'), name = p.querySelector('h2').textContent;
    function pic() { var o = frame.querySelector('img'); if (o) o.remove(); if (me.photo) { var i = new Image(); i.alt = 'Portrait of ' + name; i.src = /^data:/.test(me.photo) ? me.photo : '../' + me.photo; frame.appendChild(i); } }
    pic(); if (me.intro) p.querySelector('.intro').textContent = me.intro;
    if (!edit) return;
    var ta = p.querySelector('textarea'), f = p.querySelector('input[type=file]'), rm = p.querySelector('[data-remove]'); ta.value = me.intro; rm.hidden = !me.photo;
    ta.addEventListener('input', function () { me.intro = ta.value; msg.textContent = keep() ? 'Draft kept in this browser. It is not on the site yet.' : 'This browser cannot keep a draft. Save before you close the page.'; });
    f.addEventListener('change', function () {
      if (!f.files[0]) return; var img = new Image(), url = URL.createObjectURL(f.files[0]);
      img.onload = function () { var s = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); me.photo = c.toDataURL('image/jpeg', 0.84); URL.revokeObjectURL(url); pic(); rm.hidden = false; msg.textContent = 'Photo added for ' + name + '.' + (keep() ? '' : ' Save before you close the page.'); };
      img.onerror = function () { msg.textContent = 'That file could not be opened as a picture. Try a JPG or PNG.'; }; img.src = url;
    });
    rm.addEventListener('click', function () { me.photo = ''; f.value = ''; pic(); rm.hidden = true; keep(); msg.textContent = 'Photo removed.'; });
  });
  if (!edit) return;
  document.getElementById('team-page').classList.add('editing');
  document.getElementById('save').addEventListener('click', function () {
    var js = '/* Contributor introductions and photos. Edit at about/contributors.html on your own computer. */\nwindow.MENSE_TEAM = ' + JSON.stringify(T, null, 2).replace(/</g, '\\u003c') + ';\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })); a.download = 'team.js'; a.click();
    msg.textContent = 'team.js has been downloaded. Move it into the js/data folder and choose Replace.';
  });
})();
