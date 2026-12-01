import fs from 'fs';
import crypto from 'crypto';

const W = process.argv[2];
const OUT = process.argv[3];
const cf = t => `${W}/cache/${crypto.createHash('md5').update(t).digest('hex')}.json`;

async function fetchPages(titles) {
  const need = titles.filter(t => !fs.existsSync(cf(t)));
  for (let i = 0; i < need.length; i += 20) {
    const ts = need.slice(i, i + 20);
    const u = 'https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&format=json&titles=' + encodeURIComponent(ts.join('|'));
    const d = await (await fetch(u, { headers: { 'User-Agent': 'songdata-research/1.0' } })).json();
    const q = d.query, m = {};
    for (const n of [...(q.normalized || []), ...(q.redirects || [])]) m[n.from] = n.to;
    const pages = Object.fromEntries(Object.values(q.pages).map(p => [p.title, p]));
    for (const t of ts) {
      let x = t; for (let k = 0; k < 3; k++) x = m[x] || x;
      const p = pages[x];
      if (!p) continue;
      fs.writeFileSync(cf(t), JSON.stringify({ req: t, title: p.title, missing: 'missing' in p, url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')), text: p.revisions ? p.revisions[0].slots.main['*'] : '' }));
    }
    await new Promise(r => setTimeout(r, 1500));
  }
}
const get = t => fs.existsSync(cf(t)) ? JSON.parse(fs.readFileSync(cf(t), 'utf8')) : null;

const clean = s => s == null ? null : s
  .replace(/<ref[^>]*?\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '')
  .replace(/\{\{(?:nowrap|small|lang|transliteration|transl)\|(?:[a-z-]+\|)?([^{}]*?)\}\}/gi, '$1')
  .replace(/\{\{(?:hlist|ubl|plainlist|unbulleted list|flatlist)\s*\|?/gi, '').replace(/\{\{[^{}]*\}\}/g, '')
  .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<br\s*\/?>/gi, ', ')
  .replace(/\n\s*\*\s*/g, ', ').replace(/\}\}/g, '').replace(/\s+/g, ' ').replace(/^[\s,*|]+|[\s,*|]+$/g, '');

const key = s => (s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '')
  .replace(/zh/g, 'l').replace(/(aa|ah)/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([kgtdbpcj])h/g, '$1').replace(/(.)\1+/g, '$1').replace(/w/g, 'v').replace(/[td]/g, 't').replace(/[kg]/g, 'k').replace(/[bp]/g, 'p').replace(/e$/, 'a');

function infobox(t) {
  const o = {};
  for (const f of ['director', 'starring', 'music', 'released', 'producer', 'label', 'artist']) {
    const m = t.match(new RegExp('\\|\\s*' + f + '\\s*=\\s*([\\s\\S]*?)(?=\\n\\s*\\|\\s*[\\w ]+\\s*=|\\n\\}\\})', 'i'));
    if (m) o[f] = clean(m[1]);
  }
  const y = (t.match(/\|\s*released\s*=[^\n]*?(19[3-9]\d|20[0-2]\d)/i) || t.match(/film date\|(\d{4})/i) || [])[1];
  o.year = y ? +y : null;
  return o;
}

function tracks(t) {
  const out = [];
  for (const m of t.matchAll(/\{\{\s*Track ?listing([\s\S]*?)\n\}\}/gi)) {
    const b = m[1];
    const defaults = {};
    for (const f of ['extra_column', 'all_lyrics', 'all_music', 'all_writing']) { const x = b.match(new RegExp('\\|\\s*' + f + '\\s*=\\s*([^\\n]*)')); if (x) defaults[f] = clean(x[1]); }
    const nums = [...new Set([...b.matchAll(/\|\s*title(\d+)\s*=/g)].map(x => +x[1]))].sort((a, b) => a - b);
    for (const n of nums) {
      const g = f => { const x = b.match(new RegExp('\\|\\s*' + f + n + '\\s*=\\s*([^\\n]*)')); return x ? clean(x[1]) : null; };
      out.push({ title: g('title'), singers: g('extra'), lyricist: g('lyrics') || defaults.all_lyrics || defaults.all_writing || null, note: g('note') });
    }
  }
  for (const m of t.matchAll(/\{\|[^\n]*\n([\s\S]*?)\n\|\}/g)) {
    const b = m[1];
    const hm = b.match(/^([\s\S]*?)\n\|-/);
    if (!hm || !/!.*(song|title|track)/i.test(hm[1])) continue;
    const hdr = hm[1].split(/!!|\n!|^!/).map(x => clean(x.replace(/^[^|]*\|(?!\|)/, ''))?.toLowerCase()).filter(Boolean);
    const col = re => hdr.findIndex(h => re.test(h));
    const ci = { title: col(/song|title|track/), singers: col(/singer|artist|vocal|performer/), lyricist: col(/lyric|writer/) };
    for (const r of b.split(/\n\|-[^\n]*/).slice(1)) {
      const cells = r.replace(/^\s*\n?/, '').split(/\|\||\n\|(?!-)|\n!|!!/).map(c => clean(c.replace(/^\s*[|!]/, '').replace(/^[^|\[\]{}]*?style=[^|]*\|/, '')));
      const c = cells.filter(x => x !== null && x !== '');
      const num = /^\d+\.?$/.test(c[0] || '') ? 1 : 0;
      const at = i => i >= 0 ? (c[i + num - (hdr[0] && /^(no|#|s\.? ?no|sl)/.test(hdr[0]) ? 1 : 0)] ?? null) : null;
      out.push({ title: at(ci.title), singers: at(ci.singers), lyricist: at(ci.lyricist), raw: c.join(' | ').slice(0, 200) });
    }
  }
  return out.filter(x => x.title);
}

function match(list, song, hint) {
  const ks = key(song), kh = key(hint);
  let best = null, bs = 0;
  for (const tr of list) {
    const kt = key(tr.title.replace(/"/g, ''));
    let s = 0;
    if (kt === ks) s = 3; else if (kt.includes(ks) || ks.includes(kt) && kt.length > 4) s = 2; else if (kh.length > 3 && kt.includes(kh)) s = 1;
    if (s > bs) { bs = s; best = tr; }
  }
  return best ? { ...best, score: bs } : null;
}

const pool = fs.readFileSync(`${W}/pool.txt`, 'utf8').split('\n').map(l => l.trim()).filter(Boolean).map(l => l.split('|'));
const first = pool.map(([s, h, wt]) => { const o = get(wt); return { s, h, wt, o, tr: o && !o.missing ? match(tracks(o.text), s, h) : null }; });
const extra = [...new Set(first.filter(x => !x.tr && x.o && !x.o.missing).map(x => x.o.title.replace(/ \((\d{4} )?(Indian )?film\)$/, '') + ' (soundtrack)'))];
await fetchPages(extra);
const seen = new Set(), rows = [];
for (const x of first) {
  const k = key(x.s) + '|' + x.wt;
  if (seen.has(k)) continue; seen.add(k);
  const base = x.o && !x.o.missing ? x.o : null;
  let tr = x.tr, src2 = null;
  if (!tr && base) {
    const st = get(base.title.replace(/ \((\d{4} )?(Indian )?film\)$/, '') + ' (soundtrack)');
    if (st && !st.missing) { tr = match(tracks(st.text), x.s, x.h); if (tr) src2 = st.url; }
  }
  const ib = base ? infobox(base.text) : {};
  rows.push({ title: x.s, wiki: x.wt, page: base?.title || null, src: base?.url || null, src2, year: ib.year, director: ib.director || null, starring: ib.starring || null, music: ib.music || null, track: tr ? { title: tr.title, singers: tr.singers, lyricist: tr.lyricist, score: tr.score } : null });
}
fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
console.log('rows', rows.length, 'page', rows.filter(r => r.page).length, 'track', rows.filter(r => r.track).length, 'track-strong', rows.filter(r => r.track?.score >= 2).length, 'singers', rows.filter(r => r.track?.singers).length);
