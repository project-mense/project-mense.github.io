/* MENSE. — tools/build.mjs runs this for you. On its own:   node tools/refresh.mjs
   1. Copies the header and footer of index.html into every other page (paths are adjusted).
   2. Rebuilds the search index from the pages themselves.
   Needs Node.js 18 or later. The website itself does not need it. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['search.html', '404.html', 'bigger-picture/country.html', 'editor-check.html']);
const files = []; (function walk(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'tools' || e.name === 'content') continue; const p = path.posix.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.html')) files.push(p); } })('');
const part = (h, n) => { const m = h.match(new RegExp(`<!-- ${n}:start -->[\\s\\S]*?<!-- ${n}:end -->`)); return m && m[0]; };
const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), H = part(home, 'header'), F = part(home, 'footer');
const text = s => s.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const index = []; let changed = 0;
for (const f of files.sort()) {
  const full = path.join(ROOT, f), up = '../'.repeat(f.split('/').length - 1); let h = fs.readFileSync(full, 'utf8'); const before = h;
  if (f !== 'index.html') for (const [n, block] of [['header', H], ['footer', F]]) {
    const old = part(h, n); if (f === 'editor-check.html') continue; if (!old || !block) { console.warn('No ' + n + ' markers in ' + f); continue; }
    let b = block.replace(/(href|src)="(?!https?:|#|mailto:|data:|\/)([^"]*)"/g, (_, a, u) => `${a}="${up}${u}"`);
    if (n === 'header') { const cur = old.match(/<a href="([^"]*)" aria-current="(\w+)"/); b = b.replace(/ aria-current="\w+"/g, ''); if (cur) b = b.replace(`<a href="${cur[1]}">`, `<a href="${cur[1]}" aria-current="${cur[2]}">`); }
    h = h.replace(old, () => b);
  }
  if (h !== before) { fs.writeFileSync(full, h); changed++; }
  if (SKIP.has(f)) continue;
  const main = (h.match(/<main[\s\S]*?<\/main>/) || [''])[0].replace(/<section class="(refs|related)"[\s\S]*?<\/section>/g, ' ').replace(/<nav[\s\S]*?<\/nav>/g, ' ');
  const meta = n => text((h.match(new RegExp(`<meta name="${n}" content="([^"]*)"`)) || [, ''])[1]);
  const sec = (h.match(/<body class="sec-(\w+)"/) || [])[1];
  index.push({ u: f, s: { explore: 'Explore', learn: 'Learn', health: 'Health', picture: 'The Bigger Picture', stories: 'Stories', about: 'About' }[sec] || 'Home', t: f === 'index.html' ? 'Home' : text((main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1]), d: meta('description'), k: meta('search-terms'), h: [...main.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/g)].map(m => text(m[1])).join(' '), b: [...new Set(text(main).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3))].join(' '), ...(f === 'index.html' ? { w: .2 } : f.endsWith('/index.html') || sec === 'about' ? { w: .6 } : {}) });
}
fs.writeFileSync(path.join(ROOT, 'js/data/search-index.js'), '/* Made by tools/refresh.mjs. Do not edit by hand. */\nwindow.MENSE_INDEX = ' + JSON.stringify(index) + ';\n');
console.log(`${files.length} pages checked, ${changed} updated, ${index.length} in the search index.`);
