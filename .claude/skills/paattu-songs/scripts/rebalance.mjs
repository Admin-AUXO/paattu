import fs from 'fs';
import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../../../../data/', import.meta.url));
const H = D + 'raw/cache-spotify/';
const a = JSON.parse(fs.readFileSync(D + 'songs.json', 'utf8'));
const sk = t => (t || '').toLowerCase().normalize('NFKD').replace(/\(.*?\)|\[.*?\]/g, ' ').split(/ - | – /)[0].replace(/[^a-z]/g, '').replace(/zh/g, 'l').replace(/(.)\1+/g, '$1').replace(/(?!^)[aeiouyh]/g, '');
const POP = Object.fromEntries(fs.readFileSync(H + 'pop.txt', 'utf8').trim().split(',').map(x => { const [k, n] = x.split(':'); return [k, +n]; }));
const newPop = new Set();
for (const f of fs.readdirSync(D + 'raw').filter(f => /^songs-picks-pop-/.test(f))) for (const r of JSON.parse(fs.readFileSync(D + 'raw/' + f, 'utf8'))) newPop.add(sk(r.title) + '|' + r.lang);
const SC = new Set(['score', 'tv', 'game', 'anime', 'fifa12']);
const B = s => s.kind === 'devotional' ? 'calm' : s.tags.some(t => SC.has(t)) ? 'unique' : (s.kind === 'instrumental' || s.lang === 'Instrumental') ? 'calm' : s.lang === 'Tamil' ? 'tamil' : s.lang === 'English' ? 'english' : (s.lang === 'Hindi' || s.lang === 'Urdu/Punjabi') ? 'hindi' : (s.lang === 'Telugu' || s.lang === 'Malayalam') ? 'teml' : 'intl';
const T = { tamil: 600, english: 600, hindi: 480, teml: 240, intl: 240, calm: 120, unique: 120 };
const has = (s, n) => s.singers.includes(n) || s.md.includes(n);
const score = s => {
  const p = POP[sk(s.title)] || (newPop.has(sk(s.title) + '|' + s.lang) ? 4 : 0);
  let v = 2 * Math.min(p, 12) + (s.familiar || 3) + (s.check === 'verified' || s.check === 'catalogue' ? 1 : 0) - (s.check === 'unverified' ? 1 : 0);
  const y = s.year || 0, b = B(s);
  if (b === 'tamil') { v += y >= 2010 ? 3 : y >= 2000 ? 1 : -3; if (has(s, 'Ilaiyaraaja')) v += 5; if (s.singers.includes('K. J. Yesudas')) v += 4; if (['A. R. Rahman', 'Yuvan Shankar Raja', 'Anirudh Ravichander'].some(n => s.md.includes(n))) v += 5; }
  if (b === 'hindi' && y >= 2015) v += 2;
  if (b === 'teml' && y >= 2018) v += 2;
  if (b === 'intl' && y >= 2015) v += 1;
  return v;
};
const rm = [], why = {};
const prot = s => s.tags.includes('fav') || has(s, 'Ilaiyaraaja') || s.singers.includes('K. J. Yesudas') || (['calm', 'unique'].includes(B(s)) && ['A. R. Rahman', 'Yuvan Shankar Raja', 'Anirudh Ravichander'].some(n => has(s, n)));
const drop = (s, r) => { if (prot(s)) return; rm.push({ id: s.id, title: s.title, why: 'rebalance: ' + r }); why[r] = (why[r] || 0) + 1; };
const by = {};
for (const s of a) (by[B(s)] ||= []).push(s);
for (const s of by.hindi.filter(s => s.year && s.year < 2000).sort((x, y) => score(y) - score(x)).slice(15)) drop(s, 'hindi pre-2000');
for (const s of by.teml.filter(s => s.year && s.year < 2010).sort((x, y) => score(y) - score(x)).filter((s, i) => !(s.singers.includes('K. J. Yesudas') && i < 40)).slice(0)) drop(s, 'te/ml pre-2010');
for (const s of by.english.filter(s => s.year && s.year < 1980)) if (!(s.tags.some(t => ['reggae', 'stoner', 'trippy', 'jazz', 'cult'].includes(t)))) drop(s, 'english pre-1980');
for (const s of by.intl.filter(s => s.year && s.year < 2000)) if (!(POP[sk(s.title)] >= 2)) drop(s, 'intl pre-2000');
const gone = new Set(rm.map(r => r.id));
const decTarget = { 1980: 0.15, 1990: 0.2, 2000: 0.25, 2010: 0.25, 2020: 0.15 };
for (const [b, list] of Object.entries(by)) {
  let left = list.filter(s => !gone.has(s.id));
  const keepAll = left.filter(s => prot(s) || (b === 'unique' && s.tags.includes('fifa12')));
  if (b === 'english') {
    const keep = new Set();
    for (const [d, f] of Object.entries(decTarget)) { const q = Math.round(T.english * f); left.filter(s => s.year && Math.floor(s.year / 10) * 10 === +d).sort((x, y) => score(y) - score(x)).slice(0, q).forEach(s => keep.add(s.id)); }
    const rest = left.filter(s => !keep.has(s.id)).sort((x, y) => score(y) - score(x));
    for (const s of rest.slice(0, Math.max(0, T.english - keep.size))) keep.add(s.id);
    for (const s of left) if (!keep.has(s.id)) drop(s, 'english over quota');
    continue;
  }
  const ranked = left.filter(s => !keepAll.includes(s)).sort((x, y) => score(y) - score(x));
  for (const s of ranked.slice(Math.max(0, T[b] - keepAll.length))) drop(s, b + ' over target');
}
const after = {}; for (const s of a) if (!rm.find(r => r.id === s.id)) after[B(s)] = (after[B(s)] || 0) + 1;
console.log('remove', rm.length, why);
console.log('after', after, Object.values(after).reduce((x, y) => x + y, 0));
fs.writeFileSync(H + 'rebalance-remove.json', JSON.stringify(rm, null, 1));
const show = b => rm.filter(r => r.why.startsWith('rebalance: ' + b)).slice(0, 12).map(r => r.title).join(', ');
console.log('sample tamil:', show('tamil')); console.log('sample teml:', show('te/ml')); console.log('sample hindi:', show('hindi'));
const kept = a.filter(s => B(s) === 'tamil' && !rm.find(r => r.id === s.id)); const dec = {}; kept.forEach(s => { const d = s.year ? Math.floor(s.year / 10) * 10 : '?'; dec[d] = (dec[d] || 0) + 1 }); console.log('tamil kept by decade', dec, 'ilaiyaraaja kept', kept.filter(s => has(s, 'Ilaiyaraaja')).length);
