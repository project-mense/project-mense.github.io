/* MENSE. — turns the text people type in the editor into safe HTML. No dependencies. */
export const esc = s => String(s ?? '').replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slug = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/<[^>]+>|\\/g, '').replace(/[’'?.,:()“”]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ctx: { refs: how many references the page has, link: function that checks an address, warn } */
export function link(u, ctx = {}) {
  u = String(u).trim().replace(/^<|>$/g, '');
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u)) { ctx.warn?.('Unsafe link removed: ' + u.slice(0, 60)); return null; }
  if (/^www\./i.test(u)) return 'https://' + u;
  if (u.startsWith('#')) return u;
  return ctx.link ? ctx.link(u.replace(/^(\.{0,2}\/)+/, '')) : u.replace(/^(\.{0,2}\/)+/, '');
}
export function inline(src, ctx = {}) {
  const keep = [], put = h => '\u0001' + (keep.push(h) - 1) + '\u0002';
  let s = String(src ?? '').replace(/\r/g, '');
  // [1] or [1, 2] points at the numbered references. The editor may save it as \[1\].
  if (ctx.refs !== undefined) s = s.replace(/\\?\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\\?\](?!\()/g, (all, l) => {
    const ok = l.split(',').map(n => +n).filter(n => { const good = n > 0 && n <= ctx.refs; if (!good) ctx.warn?.(`[${n}] is used in the text, but there is no reference number ${n}`); return good; });
    return ok.length ? put(`<sup class="cite">[${ok.map(n => `<a href="#ref-${n}" aria-label="Reference ${n}">${n}</a>`).join(', ')}]</sup>`) : '';
  });
  s = s.replace(/\\([\\`*_{}\[\]()#+\-.!|~<>&$])/g, (_, c) => put(esc(c))).replace(/<br\s*\/?>/gi, () => put('<br>'));
  s = esc(s.replace(/<(https?:\/\/[^>\s]+)>/g, '[$1]($1)'));
  s = s.replace(/\[([^\[\]]+)\]\(\s*([^()\s]+(?:\([^()\s]*\))?)(?:\s+&quot;.*?&quot;)?\s*\)/g, (_, t, u) => { const h = link(u.replace(/&amp;/g, '&').replace(/\u0001(\d+)\u0002/g, (_, i) => keep[i]), ctx); return h === null ? t : put(`<a href="${esc(h)}"${/^https?:/.test(h) ? ' rel="noopener"' : ''}>`) + t + put('</a>'); });
  s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>').replace(/__(?=\S)([\s\S]*?\S)__/g, '<strong>$1</strong>').replace(/\*(?=\S)([^*]*?\S)\*/g, '<em>$1</em>').replace(/(^|[^\w])_(?=\S)([^_]*?\S)_(?!\w)/g, '$1<em>$2</em>').replace(/`([^`]+)`/g, '$1').replace(/~~(.+?)~~/g, '$1');
  s = s.replace(/ {2,}\n/g, '<br>');
  if (ctx.breaks) s = s.replace(/\n/g, '<br>');
  for (let i = 0; i < 3; i++) s = s.replace(/\u0001(\d+)\u0002/g, (_, i) => keep[i]);
  return s.trim();
}
const cells = l => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(x => x.trim().replace(/\\\|/g, '|'));
export function table(src, caption, ctx) {
  const rows = String(src ?? '').trim().split('\n').filter(l => l.includes('|')).map(cells);
  if (!rows.length) return '';
  const head = rows.shift(); if (rows[0]?.every(c => /^:?-+:?$/.test(c))) rows.shift();
  const cap = inline(caption, ctx), plain = cap.replace(/<sup[\s\S]*?<\/sup>|<[^>]+>/g, '');
  return `<div class="table-wrap wide" tabindex="0" role="region" aria-label="${plain || 'Table'}"><table>${cap ? `<caption>${cap}</caption>` : ''}<thead><tr>${head.map(x => `<th scope="col">${inline(x, ctx)}</th>`).join('')}</tr></thead><tbody>${rows.map(w => `<tr>${head.map((_, i) => i ? `<td>${inline(w[i], ctx)}</td>` : `<th scope="row">${inline(w[i], ctx)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>\n`;
}
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
function list(lines, ctx) {
  const base = lines[0].match(ITEM)[1].length, ol = /\d/.test(lines[0].match(ITEM)[2]), items = [];
  for (const l of lines) { const m = l.match(ITEM); if (m && m[1].length <= base + 1) items.push({ t: m[3], sub: [] }); else { const it = items.at(-1); if (it.sub.length || m) it.sub.push(l); else if (l.trim()) it.t += ' ' + l.trim(); } }
  return `<${ol ? 'ol' : 'ul'}>${items.map(i => { const sub = i.sub.filter(x => x.trim()); return `<li>${inline(i.t, ctx)}${sub.length ? (ITEM.test(sub[0]) ? list(sub, ctx) : ' ' + inline(sub.join(' ').trim(), ctx)) : ''}</li>`; }).join('')}</${ol ? 'ol' : 'ul'}>`;
}
/* heading(text) returns the HTML for a main heading, so that the page can list it in "On this page" */
export function blocks(src, ctx) {
  const L = String(src ?? '').replace(/\r/g, '').split('\n'); let o = '', i = 0;
  while (i < L.length) {
    const l = L[i]; let m;
    if (!l.trim() || /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { i++; continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*?)\s*#*$/))) { o += m[1].length < 3 ? ctx.heading(m[2]) : `<h3>${inline(m[2], ctx)}</h3>\n`; i++; continue; }
    if (ITEM.test(l)) { const b = [l], kind = x => { const m = x.match(ITEM); return m && m[1].length <= l.match(ITEM)[1].length + 1 ? /\d/.test(m[2]) : null; }; i++; while (i < L.length) { const next = L[i].trim() ? L[i] : L[i + 1] ?? ''; if (kind(next) !== null && kind(next) !== kind(l)) break;  if (L[i].trim() ? (ITEM.test(L[i]) || /^\s+\S/.test(L[i]) || L[i - 1].trim()) && !/^#{1,6}\s/.test(L[i]) : L[i + 1] !== undefined && (ITEM.test(L[i + 1]) || /^\s{2,}\S/.test(L[i + 1]))) b.push(L[i++]); else break; } o += list(b, ctx) + '\n'; continue; }
    if (l.trim().startsWith('|')) { const b = []; while (i < L.length && L[i].trim().startsWith('|')) b.push(L[i++]); o += table(b.join('\n'), '', ctx); continue; }
    if (l.trim().startsWith('>')) { const b = []; while (i < L.length && L[i].trim().startsWith('>')) b.push(L[i++].replace(/^\s*>\s?/, '')); o += `<div class="note">${blocks(b.join('\n'), ctx).trim()}</div>\n`; continue; }
    if ((m = l.trim().match(/^!\[([^\]]*)\]\(\s*([^\s)]+).*\)$/))) { o += ctx.photo(m[2], m[1], ''); i++; continue; }
    const b = []; while (i < L.length && L[i].trim() && !/^#{1,6}\s/.test(L[i]) && !(b.length && (/^\s*([-*+]|1[.)])\s+/.test(L[i]) || /^\s*[|>]/.test(L[i])))) b.push(L[i++]);
    o += `<p>${inline(b.join('\n'), ctx)}</p>\n`;
  }
  return o;
}
