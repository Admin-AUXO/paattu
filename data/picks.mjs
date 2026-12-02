import fs from 'fs';
import { fetchPages, get, infobox, tracks, match, filmName, key } from './wiki.mjs';
import { findTrack } from './itunes.mjs';

const IN = process.argv[2] || 'picks.txt';
const lines = fs.readFileSync(IN, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
const ovr = s => Object.fromEntries((s || '').split(';').filter(Boolean).map(x => { const k = x.indexOf('='); return [x.slice(0, k).trim(), x.slice(k + 1).trim()]; }));
const stPage = p => filmName(p) + ' (soundtrack)';

const items = lines.map(l => {
  const f = l.split('|');
  if (f[0] === 'fix') return { fix: true, id: f[1], page: f[2], title: f[3], o: ovr(f[4]) };
  const [lang, title, page, moods, energy, scenes, sing, fam, vocal, hero, heroine, ov] = f;
  return { lang, title, page, moods, energy, scenes, sing, fam, vocal, hero, heroine, o: ovr(ov) };
});
await fetchPages(items.map(i => i.page).filter(p => p && p !== '-'));
const disamb = t => /may refer to|\{\{\s*(disambiguation|disambig|dab|song disambiguation|hndis)\b/i.test((t || '').slice(0, 4000));
const cands = [];
for (const i of items) { const b = i.page && i.page !== '-' ? get(i.page) : null; if (b && !b.missing && disamb(b.text)) { const c = [...b.text.matchAll(/\[\[([^\]|#]+\((?:[^)]*\b(?:song|single)\b[^)]*)\))/g)].map(m => m[1]).filter(c => key(c.replace(/ \([^)]*\)$/, '')) === key(i.o.track || i.title)).slice(0, 8); i._c = c; cands.push(...c); } }
await fetchPages(cands);
for (const i of items) if (i._c) { const best = i._c.map(c => get(c)).filter(x => x && !x.missing).sort((a, b) => b.text.length - a.text.length)[0]; i.page = best ? best.title : (/film/i.test(i.page) ? '-' : i.page); if (!best) i.page = '-'; }
await fetchPages(items.filter(i => i.page && i.page !== '-' && !(get(i.page)?.text && match(tracks(get(i.page).text), i.o.track || i.title))).map(i => stPage(get(i.page)?.title || i.page)));

const rows = [], fixes = [], log = [];
for (const it of items) {
  const base = it.page && it.page !== '-' ? get(it.page) : null;
  let tr = null, src = base && !base.missing ? base.url : null, src2 = null;
  if (base && !base.missing) tr = match(tracks(base.text), it.o.track || it.title);
  if (!tr && base && !base.missing) {
    const st = get(stPage(base.title));
    if (st && !st.missing) { tr = match(tracks(st.text), it.o.track || it.title); if (tr) { src2 = src; src = st.url; } }
  }
  if (tr && tr.score < 2) tr = null;
  const ib = base && !base.missing ? infobox(base.text) : {};
  if (tr && !tr.singers && ib.artist && key(filmName(base.title)) === key(it.title)) tr = { ...tr, singers: ib.artist, lyricist: tr.lyricist || ib.writer || null };
  if (!tr && ib.artist && key(filmName(base.title).replace(/ \(.*?song\)$/i, '')) === key(it.title)) tr = { title: it.title, singers: ib.artist, lyricist: ib.writer || null, music: null, score: 3 };
  if (it.fix) {
    if (tr?.singers) { fixes.push({ id: it.id, field: 'singers', value: tr.singers, src }); if (tr.lyricist) fixes.push({ id: it.id, field: 'lyricist', value: tr.lyricist, src }); log.push(`fix ok ${it.id}: ${tr.singers}`); }
    else if (it.o.singers) { fixes.push({ id: it.id, field: 'singers', value: it.o.singers, src: null }, { id: it.id, field: 'check', value: 'partial', src: null }); log.push(`fix partial ${it.id}`); }
    else { const c = await findTrack({ title: it.title, film: base && !base.missing ? filmName(base.title) : null }); if (c) { fixes.push({ id: it.id, field: 'singers', value: c.singers, src: c.apple }, { id: it.id, field: 'check', value: 'catalogue', src: null }); log.push(`fix cat ${it.id}: ${c.singers}`); continue; } log.push(`fix MISS ${it.id}`); }
    if (false) log.push(`fix MISS ${it.id} (${base ? (base.missing ? 'page missing' : 'no track') : 'no page'})`);
    continue;
  }
  let singers = it.o.singers || tr?.singers || null, cat = null;
  if (!singers && (it.vocal !== 'none' || it.o.artist)) { const western = ['English', 'World'].includes(it.lang); cat = await findTrack({ title: it.o.track || it.title, film: it.o.film || (!western && base && !base.missing ? filmName(base.title) : null), lang: it.lang, artist: it.o.artist || (western ? (ib.artist || '').split(/[,&]| and | feat/)[0].trim() || null : null), year: +it.o.year || ib.year || null }); if (cat) singers = cat.singers; }
  const verified = !!(tr && tr.singers && !it.o.singers);
  let unver = false;
  if (!singers && it.vocal !== 'none') { singers = it.o.artist ? it.o.artist.split(/[;,]/).map(x => x.trim()).filter(Boolean) : []; unver = true; log.push(`UNVER ${it.lang} ${it.title} (${base ? (base.missing ? 'page missing' : 'no track') : 'no page'})`); }
  const md = it.o.md || tr?.music || (ib.music || ib.composer || '').replace(/^Original songs:,?\s*|Songs:\s*|,?\s*(Score|Background score):.*$/gi, '') || null;
  if (cat && Array.isArray(singers) && md && it.vocal !== 'none') { const mk = key(md); const kept = singers.filter(n => !mk.includes(key(n)) && !key(it.o.lyricist || '').includes(key(n))); if (kept.length) singers = kept; }
  rows.push({
    title: it.title, title_native: it.o.native || null, lang: it.lang, group: it.o.group || null,
    film: it.o.film || (base && !base.missing && it.o.album !== 'none' ? filmName(base.title) : null),
    year: +it.o.year || ib.year || cat?.year || null, apple: cat?.apple || null, ms: cat?.ms || null, singers, md, lyricist: it.o.lyricist || (tr?.lyricist && !/=|^\d/.test(tr.lyricist) ? tr.lyricist : null),
    hero: it.hero ? it.hero.split(';').map(x => x.trim()) : null, heroine: it.heroine ? it.heroine.split(';').map(x => x.trim()) : null,
    director: it.o.director || (ib.director || '').replace(/\{\{.*$|<.*$/, '').trim() || null,
    moods: it.moods.split(','), energy: +it.energy, scenes: it.scenes.split(','), sing: +it.sing, familiar: +it.fam, vocal: it.vocal,
    oneoff_type: it.o.oneoff || null, oneoff_reason: it.o.oneoff ? (it.o.why || null) : null, tags: it.o.tags ? it.o.tags.split(',').map(x => x.trim()).filter(Boolean) : [], why: it.o.why || null, genre: it.o.genre || null, deity: it.o.deity || null, work_id: it.o.work || null,
    src: cat ? cat.apple : src, src2: cat ? src : src2, check: it.o.check || (unver ? 'unverified' : verified ? 'verified' : cat ? 'catalogue' : 'partial'), notes: it.o.note || (unver ? 'Not matched on Wikipedia or Apple Music; credits come from the pick list.' : verified ? null : cat ? `Singers and year from the Apple Music catalogue (album: ${cat.album}).` : 'Some credits not found on the fetched page.')
  });
  log.push(`${verified ? 'ok  ' : cat ? 'cat ' : 'part'} ${it.lang} ${it.title} :: ${singers}${tr ? '' : ' (no track row)'}`);
}
const base = IN.replace(/\.txt$/, '');
fs.writeFileSync(`raw/songs-${base}.json`, JSON.stringify(rows, null, 1));
fs.writeFileSync(`raw/fixes-${base}.json`, JSON.stringify(fixes, null, 1));
fs.writeFileSync(`${base}-log.txt`, log.join('\n'));
console.log(`rows ${rows.length} verified ${rows.filter(r => r.check === 'verified').length} fixes ${fixes.length} unchecked ${log.filter(l => l.startsWith('UNVER')).length}`);
