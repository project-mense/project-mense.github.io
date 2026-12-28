/* MENSE. — turns the words in /content into the pages of the site.   Run: node tools/build.mjs
   It runs by itself on GitHub after every save in the editor. Needs Node.js 20 or later, nothing else.
   A mistake in one file never stops the rest: the problem is listed in editor-check.html instead. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { esc, slug, link, inline, table, blocks } from './markdown.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = f => path.join(ROOT, f), read = f => fs.readFileSync(at(f), 'utf8'), has = f => fs.existsSync(at(f));
const write = (f, s) => { if (has(f) && read(f) === s) return; fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), s); };
const SECT = { explore: ['Explore', 'explore'], health: ['Health', 'health'], picture: ['The Bigger Picture', 'bigger-picture'], stories: ['Stories', 'stories'] };
const notes = [], note = (where, what) => { if (!notes.some(n => n[0] === where && n[1] === what)) { notes.push([where, what]); console.warn(`  ! ${where}: ${what}`); } };
const json = (f, back) => { try { return JSON.parse(read(f)); } catch (e) { note(f, 'This file could not be read, so the page was left as it was.'); return back; } };
const list = x => Array.isArray(x) ? x.filter(i => i !== null && i !== '') : [], str = x => typeof x === 'string' ? x.trim() : x == null ? '' : String(x);
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const day = d => { const m = str(d).match(/^(\d{4})-(\d\d)-(\d\d)/); return m && +m[2] >= 1 && +m[2] <= 12 ? [m[0], `${MONTHS[m[2] - 1]} ${+m[3]}, ${m[1]}`] : null; };
const rooted = (h, root) => h.replace(/(href|src)="(?!https?:|#|mailto:|tel:|data:|\/)([^"]*)"/g, (_, a, u) => `${a}="${root}${u}"`);
const words = h => h.replace(/<(svg|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => /\w/.test(w)).length;

/* ---------- which pages exist ---------- */
const html = []; (function walk(d) { for (const e of fs.readdirSync(at(d), { withFileTypes: true })) { if (e.name.startsWith('.') || ['tools', 'content', 'node_modules', '_site'].includes(e.name)) continue; const p = path.posix.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.html')) html.push(p); } })('');
const madeFrom = Object.fromEntries(html.map(f => [f, (read(f).match(/<meta name="made-from" content="([^"]+)"/) || [])[1]]));
const fixed = html.filter(f => !madeFrom[f] && f !== 'editor-check.html');           // pages with their own layout
const pages = {};
for (const [sec, [, dir]] of Object.entries(SECT)) for (const f of has('content/' + dir) ? fs.readdirSync(at('content/' + dir)).filter(f => f.endsWith('.json')).sort() : []) {
  const src = `content/${dir}/${f}`, name = slug(f.slice(0, -5)), url = `${dir}/${name}.html`, a = json(src, null);
  if (!a || typeof a !== 'object') { if (madeFrom[url]) fixed.push(url); continue; }
  if (!name || fixed.includes(url)) { note(src, `The address ${url} is already used by another page. Give this page a different file name.`); continue; }
  if (pages[url]) { note(src, `Two pages have the address ${url}. Only the first is shown.`); continue; }
  if (!str(a.title)) { note(src, 'This page has no title, so it is not shown yet.'); continue; }
  pages[url] = { ...a, src, url, sec, title: str(a.title), shown: a.show !== false };
}
for (const f of html) if (madeFrom[f] && !fixed.includes(f) && !pages[f]?.shown) fs.unlinkSync(at(f)); // hidden or deleted: only pages this tool made
const live = u => fixed.includes(u) || pages[u]?.shown;
const linker = where => u => {
  const [, file, rest] = u.match(/^([^?#]*)(.*)$/); if (!file) return u;
  for (const f of [file, file + '.html', file.replace(/\/?$/, '/index.html')]) if (live(f)) return f + rest;
  if (file.startsWith('assets/') && has(decodeURI(file))) return u;
  note(where, `The link to “${u}” does not lead to a page on this site, so it is shown as plain text.`); return null;
};
const picture = (u, where) => { u = str(u).replace(/^(\.{0,2}\/)+/, ''); if (!u) return ''; if (!has(u)) { note(where, `The photo ${u} was not found.`); return ''; } return u.split('/').map(p => encodeURIComponent(p)).join('/'); };

/* ---------- articles ---------- */
const LOOK = { uncertain: ['note uncertain', 'What is still uncertain.'], care: ['note care', ''], plain: ['note', ''] };
function body(a) {
  const toc = [], used = new Set(['main', 'key', 'refs-h', 'rel', 'q', 'main-nav']), refs = list(a.references).filter(r => str(r.text));
  const ctx = { refs: refs.length, warn: w => note(a.src, w), link: linker(a.src),
    heading: t => { let id = slug(t) || 'section', n = 2; const b = id; while (used.has(id)) id = `${b}-${n++}`; used.add(id); const h = inline(t, ctx); toc.push([id, h.replace(/<sup[\s\S]*?<\/sup>|<\/?a\b[^>]*>/g, '')]); return `<h2 id="${id}">${h}</h2>\n`; },
    photo: (u, alt, cap) => { const p = picture(u, a.src); if (!p) return ''; if (!str(alt)) note(a.src, `The photo ${str(u)} has no description. People who cannot see it need one.`); return `<figure class="fig photo"><img src="${p}" alt="${esc(str(alt))}" loading="lazy">${str(cap) ? `<figcaption>${inline(cap, ctx)}</figcaption>` : ''}</figure>\n`; } };
  let o = '';
  for (const s of list(a.sections)) {
    if (s.type === 'text') o += (str(s.heading) ? ctx.heading(s.heading) : '') + blocks(s.body, ctx);
    else if (s.type === 'definition' && str(s.term)) o += `<aside class="term" aria-label="Definition"><div><dfn>${inline(s.term, ctx)}</dfn>${inline(s.meaning, ctx)}</div></aside>\n`;
    else if (s.type === 'note' && str(s.body)) { const [c, lead] = LOOK[s.style] || LOOK.plain, h = blocks(s.body, ctx).trim(); o += `<div class="${c}">${lead ? h.replace(/^<p>/, `<p><strong>${lead}</strong> `) : h}</div>\n`; }
    else if (s.type === 'diagram') { const f = `tools/diagrams/${slug(s.diagram)}.html`; if (!has(f)) { note(a.src, 'A diagram has not been chosen from the list.'); continue; } o += `<figure class="fig wide"><div class="fig-frame">${read(f).trim()}</div><figcaption>${inline(s.caption, ctx)}</figcaption></figure>\n`; }
    else if (s.type === 'photo') o += ctx.photo(s.image, s.alt, s.caption);
    else if (s.type === 'table') o += table(s.table, s.caption, ctx);
  }
  return { o, toc, refs, ctx };
}
for (const a of Object.values(pages)) if (a.shown) { a.made = body(a); a.min = Math.max(1, Math.round(words(a.made.o) / 170)); if (!a.made.o) note(a.src, 'This page has no text yet.'); }
const home = read('index.html'), part = n => home.match(new RegExp(`<!-- ${n}:start -->[\\s\\S]*?<!-- ${n}:end -->`))[0];
const card = u => { const p = pages[u]; return `<li><a href="${u}"><span class="t">${inline(p.title)}</span><span class="d">${inline(p.description)}</span><span class="m">${p.min} min read</span></a></li>`; };
const known = {}; for (const f of fixed) for (const m of read(f).matchAll(/<li><a href="([^"]+)"><span class="t">([\s\S]*?)<\/span><span class="d">([\s\S]*?)<\/span><span class="m">([\s\S]*?)<\/span><\/a><\/li>/g)) known[path.posix.join(path.posix.dirname(f), m[1])] ??= m.slice(2, 5);
for (const f of has('content/other-pages') ? fs.readdirSync(at('content/other-pages')).filter(f => f.endsWith('.json')) : []) { const d = json('content/other-pages/' + f, null); if (d && str(d.card_title)) known[d.file] = [inline(d.card_title), inline(d.card_text), 'Open']; }
function article(a) {
  const { o, toc, refs, ctx } = a.made, [name, dir] = SECT[a.sec], root = '../', short = inline(str(a.short_title) || a.title), upd = day(a.updated), rev = str(a.reviewed_by), health = a.health_information !== false;
  if (!upd) note(a.src, 'The “last updated” date is missing.');
  if (rev && !day(a.reviewed_on)) note(a.src, 'A reviewer is named, but the review date is missing.');
  const art = picture(a.photo, a.src), draw = `assets/illustrations/${slug(a.illustration)}.svg`, plate = art || (has(draw) ? draw : `assets/illustrations/${a.sec}-hub.svg`);
  if (art && !str(a.photo_alt)) note(a.src, 'The main photo has no description. People who cannot see it need one.');
  let rel = [...new Set(list(a.related).map(u => (str(u).match(/(?:explore|learn|health|bigger-picture|stories|about)\/[\w-]*/) || [str(u).replace(/^(\.{0,2}\/)+/, '')])[0]).map(u => /\.html$/.test(u) ? u : u.replace(/\/$/, '') + '.html'))].filter(u => { if (live(u) && u !== a.url) return true; note(a.src, `The related page “${u}” was not found.`); return false; });
  if (!rel.length) rel = Object.keys(pages).filter(u => pages[u].shown && pages[u].sec === a.sec && u !== a.url).slice(0, 3);
  const relHtml = rel.map(u => pages[u] ? card(u) : known[u] ? `<li><a href="${u}"><span class="t">${known[u][0]}</span><span class="d">${known[u][1]}</span><span class="m">${known[u][2]}</span></a></li>` : `<li><a href="${u}"><span class="t">${(read(u).match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, u])[1]}</span><span class="d">${(read(u).match(/<meta name="description" content="([^"]*)"/) || [, ''])[1]}</span><span class="m">Open</span></a></li>`).join('');
  const keys = list(a.takeaways).map(k => `<li>${inline(k, ctx)}</li>`).join('');
  const refHtml = refs.map((r, i) => { const u = link(str(r.link), { warn: ctx.warn }); return `<li id="ref-${i + 1}">${inline(r.text)}${u && /^https?:/.test(u) ? ` <a href="${esc(u)}" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 70))}</a>` : ''}</li>`; }).join('');
  if (!refs.length) note(a.src, 'This page has no sources. Every fact on MENSE. needs one.');
  const title = esc(`${a.title} | MENSE.`), desc = esc(str(a.description) || str(a.intro));
  const main = `<div class="art-head">
<nav class="crumbs wrap" aria-label="Breadcrumb"><ol><li><a href="index.html">Home</a></li><li><a href="${dir}/index.html">${name}</a></li><li aria-current="page">${short}</li></ol></nav>
<div class="wrap grid"><div class="art-title"><h1>${inline(a.title)}</h1><p class="lead">${inline(a.intro, ctx)}</p></div><div class="art-plate"><img src="${plate}" alt="${art ? esc(str(a.photo_alt)) : ''}" width="800" height="800"></div></div>
</div>
<div class="wrap"><dl class="art-meta"><div><dt>Section</dt><dd>${name}</dd></div><div><dt>Reading time</dt><dd>${a.min} minute${a.min === 1 ? '' : 's'}</dd></div>${!health ? '' : `<div><dt>Medical review</dt><dd>${rev ? `Reviewed by ${inline(rev)}${day(a.reviewed_on) ? ', ' + day(a.reviewed_on)[1] : ''}.` : 'Not yet reviewed by a clinician.'} <a href="about/editorial-standards.html#medical-review-policy">What this means</a></dd></div>`}${upd ? `<div><dt>Updated</dt><dd><time datetime="${upd[0]}">${upd[1]}</time></dd></div>` : ''}</dl></div>
<div class="wrap art-body">
${toc.length ? `<nav class="toc" aria-label="On this page"><h2>On this page</h2><ol>${toc.map(([i, t]) => `<li><a href="#${i}">${t}</a></li>`).join('')}</ol></nav>` : '<div></div>'}
<div class="prose">
${o}</div>
</div>
${keys ? `<section class="takeaways" aria-labelledby="key"><div class="wrap"><h2 id="key">Key takeaways</h2><ul>${keys}</ul></div></section>\n` : ''}${refHtml || health ? `<section class="refs" aria-labelledby="refs-h"><div class="wrap"><h2 id="refs-h">Sources and references</h2><div>${refHtml ? `<ol>${refHtml}</ol>` : '<p>No sources have been added to this page yet.</p>'}${health ? `<p class="disclaimer"><strong>Medical disclaimer.</strong> MENSE. provides general education. It is not a medical provider, and nothing here replaces advice from a qualified health professional. If something about your cycle worries you, <a href="health/seeking-care.html">here is how to seek care</a>.</p>` : ''}</div></div></section>\n` : ''}${relHtml ? `<section class="related" aria-labelledby="rel"><div class="wrap"><h2 id="rel">Keep exploring</h2><ul class="index-list">${relHtml}</ul></div></section>` : ''}`;
  const head = part('header').replace(/ aria-current="\w+"/g, '').replace(`<a href="${dir}/index.html">`, `<a href="${dir}/index.html" aria-current="true">`);
  write(a.url, rooted(`<!DOCTYPE html>
<html lang="en-US" class="no-js" data-root="${root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
${str(a.search_words) ? `<meta name="search-terms" content="${esc(str(a.search_words))}">\n` : ''}<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:type" content="article">
<meta property="og:image" content="${(home.match(/property="og:image" content="([^"]+)"/) || [, 'assets/brand/social-card.png'])[1]}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#702F40">
<meta name="made-from" content="${a.src}">
<link rel="icon" href="assets/brand/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/brand/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="assets/brand/apple-touch-icon.png">
<link rel="preload" href="assets/fonts/dm-serif-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/style.css">
<link rel="stylesheet" href="css/components.css">
</head>
<body class="sec-${a.sec}">
<a class="skip" href="#main">Skip to content</a>
${head}
<main id="main">
${main}
</main>
${part('footer')}
<script src="js/main.js" defer></script>
</body>
</html>
`, root));
}
for (const a of Object.values(pages)) if (a.shown) try { article(a); } catch (e) { note(a.src, 'This page could not be made: ' + e.message); }

/* ---------- words on every other page (elements marked data-edit) ---------- */
const edited = {};
if (has('content/other-pages')) for (const f of fs.readdirSync(at('content/other-pages')).filter(f => f.endsWith('.json'))) {
  const src = 'content/other-pages/' + f, d = json(src, null); if (!d || !fixed.includes(d.file)) { if (d) note(src, `The page ${d.file} was not found.`); continue; }
  const root = '../'.repeat(d.file.split('/').length - 1), lk = linker(src); let h = read(d.file);
  for (const t of list(d.text)) if (/^\w+$/.test(t.id || '')) {
    if (!str(t.text)) { note(src, `“${str(t.where)}” is empty, so the old words were kept.`); continue; }
    h = h.replace(new RegExp(`(<(\\w+)\\b[^>]* data-edit="${t.id}"[^>]*>)[\\s\\S]*?(</\\2>)`), (_, a, tag, z) => a + rooted(inline(t.text, { breaks: true, refs: (h.match(/<li id="ref-/g) || []).length, warn: w => note(src, w), link: lk }), root) + z);
  }
  if (str(d.description)) h = h.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*"/g, (_, a) => a + esc(str(d.description)) + '"');
  edited[d.file] = h;
}
const get = f => edited[f] ??= read(f), region = (f, name, inner) => { const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`); if (!re.test(get(f))) throw Error(`${f} has no ${name} markers`); edited[f] = get(f).replace(re, (_, a, z) => a + rooted(inner, '../'.repeat(f.split('/').length - 1)) + z); };
const go = (u, where) => link(str(u), { link: linker(where) });

/* ---------- glossary, myths, quiz, laws, people, sources ---------- */
const terms = list(json('content/glossary.json', [])).filter(t => str(t.term) && str(t.meaning)).sort((a, b) => str(a.term).localeCompare(str(b.term), 'en', { sensitivity: 'base' }));
if (terms.length) {
  const by = {}; for (const t of terms) (by[slug(t.term)[0]?.toUpperCase() || '#'] ??= []).push(t); const L = Object.keys(by), ctx = { link: linker('content/glossary.json') };
  region('learn/glossary.html', 'glossary-letters', `<p id="gl-n" role="status">${terms.length} terms</p><nav aria-label="Jump to letter">${L.map(l => `<a href="#gl-${l}">${l}</a>`).join('')}</nav>`);
  region('learn/glossary.html', 'glossary', L.map(l => `<section id="gl-${l}"><h2>${l}</h2><dl>${by[l].map(t => `<div><dt>${inline(t.term, ctx)}</dt><dd>${inline(t.meaning, ctx)}</dd></div>`).join('')}</dl></section>`).join(''));
}
const myths = list(json('content/myths.json', [])).filter(m => str(m.claim) && str(m.explanation));
if (myths.length) region('learn/myth-vs-fact.html', 'myths', myths.map(m => { const u = str(m.link) && go(m.link, 'content/myths.json'), f = m.answer === 'fact'; return `<li data-a="${f ? 1 : 0}"><h2>“${inline(m.claim)}”</h2><div class="mf-act"></div><div class="mf-ans"><p><b>${f ? 'Fact.' : 'Myth.'}</b> ${inline(m.explanation)}${u ? ` <a href="${esc(u)}">Read more</a>` : ''}</p></div></li>`; }).join(''));
const quiz = list(json('content/quiz.json', [])).filter(q => { const ok = str(q.question) && str(q.right) && list(q.wrong).length > 1; if (!ok) note('content/quiz.json', `The question “${str(q.question) || '(blank)'}” needs a right answer and at least two wrong ones.`); return ok; });
if (quiz.length >= 10) write('js/data/quiz-data.js', '/* Made from content/quiz.json. Do not edit by hand.\n   [question, options, index of correct option, explanation, link] */\nwindow.MENSE_QUIZ = ' + JSON.stringify(quiz.map(q => { const o = list(q.wrong).map(str), k = Number.isInteger(q.position) && q.position >= 0 && q.position <= o.length ? q.position : [...str(q.question)].reduce((n, c) => n + c.charCodeAt(0), 0) % (o.length + 1); o.splice(k, 0, str(q.right)); return [str(q.question), o, k, str(q.explanation), go(q.link, 'content/quiz.json') || 'explore/index.html']; }), null, 1).replace(/</g, '\\u003c') + ';\n');
else note('content/quiz.json', 'The quiz needs at least ten complete questions, so the old quiz was kept.');
const ISO = new Set(read('js/data/countries.js').match(/"?[A-Z]{3}"?(?=\s*:)/g)?.map(s => s.replace(/"/g, ''))), law = {};
for (const l of list(json('content/laws.json', []))) { const c = str(l.country).toUpperCase(), u = link(str(l.link), {}); if (!ISO.has(c)) { note('content/laws.json', `“${str(l.country)}” is not a three-letter country code used on the map.`); continue; } if (!str(l.note) || !str(l.source) || !/^https?:/.test(u || '')) { note('content/laws.json', `The note for ${c} needs text, a source name and a source link, so it is not shown.`); continue; } (law[c] ??= []).push([str(l.note), str(l.source), u]); }
if (Object.keys(law).length) write('js/data/policy.js', '/* Made from content/laws.json. Do not edit by hand. ISO3: [[note, source name, source link], ...] */\nwindow.MENSE_POLICY = ' + JSON.stringify(law, null, 1).replace(/</g, '\\u003c') + ';\n');
const people = list(json('content/people.json', [])).filter(p => str(p.name));
if (people.length) {
  // words typed in the editor win; anything saved earlier through the Contributors page is kept
  const old = (() => { try { return new Function('window', read('js/data/team.js') + ';return window.MENSE_TEAM')({}) || {}; } catch { return {}; } })(), team = {};
  region('about/contributors.html', 'people', people.map(p => { const k = slug(str(p.key) || str(p.name)), n = esc(str(p.name)); team[k] = { intro: str(p.intro) || old[k]?.intro || '', photo: (str(p.photo) && picture(p.photo, 'content/people.json')) || old[k]?.photo || '' };
    return `<article class="person" data-key="${k}"><div class="photo"><span aria-hidden="true">${n[0]}</span></div><h2>${n}</h2><p class="role">${esc(str(p.role))}</p><p class="intro">${n.split(' ')[0]} will add an introduction here.</p>
<div class="edit"><label for="i-${k}">Your introduction</label><textarea id="i-${k}" placeholder="Who are you, and why does this project matter to you?"></textarea><div class="row"><label for="p-${k}">Your photo</label><input type="file" id="p-${k}" accept="image/*"><button type="button" class="chip" data-remove hidden>Remove photo</button></div></div></article>`; }).join(''));
  write('js/data/team.js', '/* Contributor introductions and photos. Edit in Pages CMS, or at about/contributors.html on your own computer. */\nwindow.MENSE_TEAM = ' + JSON.stringify(team, null, 2).replace(/</g, '\\u003c') + ';\n');
}

/* every source cited anywhere, grouped */
const GROUPS = [['World Health Organization and UNICEF', /World Health|WHO|UNICEF/], ['United Nations, governments and courts', /United Nations|Government|Ministry|Ministère|Supreme Court|Treasury|Scottish|Scotland|legislation|Food and Drug|World Bank/], ['Clinical organizations', /^NHS|^American College|^ACOG/], ['Journalism, museums and archives', /NPR|BBC|Agence|Reuters|Museum|Popular Science|The Scientist|Scientific American|NASA|University of California|Alliance|Natural Earth/], ['Journals and textbooks', /./]];
const cited = new Map(), cite = (t, u) => { if (t && u && ![...cited.keys()].includes(u)) cited.set(u, t); };
for (const f of fixed) if (f !== 'about/sources.html') for (const m of read(f).matchAll(/<li id="ref-\d+">([\s\S]*?) <a href="([^"]+)"/g)) cite(m[1], m[2]);
for (const a of Object.values(pages)) if (a.shown) for (const r of a.made.refs) { const u = link(str(r.link), {}); if (/^https?:/.test(u || '')) cite(inline(r.text), esc(u)); }
for (const r of list(json('content/more-sources.json', []))) if (/^https?:/.test(str(r.link)) && str(r.text)) cite(inline(r.text), esc(str(r.link)));
const bins = GROUPS.map(() => []); for (const [u, t] of cited) bins[GROUPS.findIndex(g => g[1].test(t))].push([t, u]);
region('about/sources.html', 'sources', GROUPS.map(([g], i) => bins[i].length ? `<section class="src-group"><h2>${g}</h2><ul>${bins[i].sort((a, b) => a[0].localeCompare(b[0])).map(([t, u]) => `<li><a href="${u}" rel="noopener">${t}</a></li>`).join('')}</ul></section>` : '').join(''));
edited['about/sources.html'] = get('about/sources.html').replace(/(<span data-count="sources">)\d+/, `$1${cited.size}`);

/* ---------- section pages: new articles list themselves; titles and reading times stay in step ---------- */
for (const [sec, [name, dir]] of Object.entries(SECT)) {
  const f = `${dir}/index.html`, rest = get(f).replace(/<!-- more:start -->[\s\S]*?<!-- more:end -->/, '');
  const more = Object.keys(pages).filter(u => pages[u].shown && pages[u].sec === sec && !rest.includes(`href="../${u}"`) && !rest.includes(`data-hidden-link="../${u}"`));
  region(f, 'more', more.length ? `<section class="block wrap" aria-labelledby="more-h"><div class="block-head"><h2 id="more-h">More in ${name}</h2></div><ul class="index-list">${more.map(card).join('')}</ul></section>` : '');
}
for (const f of fixed) {
  const dir = path.posix.dirname(f), root = '../'.repeat(f.split('/').length - 1), to = u => path.posix.join(dir, u.split('#')[0]);
  edited[f] = get(f)
    .replace(/<a data-hidden-link="([^"]+)"/g, (m, u) => live(to(u)) ? `<a href="${u}"` : m)
    .replace(/<a href="(?!https?:|#|mailto:|tel:|\/)([^"]+\.html(?:#[^"]*)?)"/g, (m, u) => { if (f === '404.html' || live(to(u))) return m; note(f, `The link to ${to(u)} is switched off, because that page is not shown.`); return `<a data-hidden-link="${u}"`; })
    .replace(/<li><a href="([^"]+)"><span class="t">(?:(?!<\/li>)[\s\S])*?<span class="m">[^<]*<\/span><\/a><\/li>/g, (m, u) => pages[to(u)]?.shown ? rooted(card(to(u)), root) : m)
    .replace(/<a\b[^>]*href="([^"]+)"[^>]*>(?:(?!<\/a>)[\s\S])*<\/a>/g, (m, u) => pages[to(u)]?.shown ? m.replace(/, \d+ min(ute)?s?(?=<)/g, (_, long) => `, ${pages[to(u)].min} min${long ? 'ute' + (pages[to(u)].min === 1 ? '' : 's') : ''}`) : m);
}
const share = (get('index.html').match(/property="og:image" content="(https?:[^"]+)"/) || [])[1]; // set the full address on the home page and every page follows
for (const f of fixed) if (share) edited[f] = get(f).replace(/(property="og:image" content=")[^"]*/, (_, a) => a + share);
for (const [f, h] of Object.entries(edited)) write(f, h);

/* ---------- a page for the editors: what needs attention ---------- */
write('editor-check.html', `<!DOCTYPE html>
<html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="assets/brand/favicon.svg" type="image/svg+xml"><title>Editor check | MENSE.</title><link rel="stylesheet" href="css/style.css"><link rel="stylesheet" href="css/components.css"></head>
<body><main id="main" class="wrap block"><h1 style="font-size:var(--t-title)">Editor check</h1>
<p>For the people who edit MENSE. Everything saved in the editor is on the site, except where a line below says otherwise.</p>
${notes.length ? `<ul>${notes.map(([w, t]) => `<li style="margin:.8rem 0"><strong>${esc((pages[w.replace(/^content\/|\.json$/g, '') + '.html']?.title) || w)}</strong><br>${esc(t)}</li>`).join('')}</ul>` : '<p><strong>Nothing needs attention.</strong></p>'}
<p><a href="index.html">Go to the site</a></p></main></body></html>
`);
console.log(`${Object.values(pages).filter(p => p.shown).length} articles built, ${notes.length} thing${notes.length === 1 ? '' : 's'} to check.`);
await import('./refresh.mjs');
