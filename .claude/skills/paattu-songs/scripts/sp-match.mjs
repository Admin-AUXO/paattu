import fs from 'fs';
import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../../../../data/', import.meta.url));
const H = D + 'raw/cache-spotify/';
const a = JSON.parse(fs.readFileSync(D + 'songs.json', 'utf8'));
const agg = JSON.parse(fs.readFileSync(H + 'sp-agg.json', 'utf8'));
const sk = t => (t || '').toLowerCase().normalize('NFKD').replace(/\(.*?\)|\[.*?\]/g, ' ').split(/ - | – /)[0].replace(/[^a-z]/g, '').replace(/zh/g, 'l').replace(/(.)\1+/g, '$1').replace(/(?!^)[aeiouyh]/g, '');
const nm = t => (t || '').toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
const idx = {};
for (const [id, x] of Object.entries(agg)) (idx[sk(x.t)] ||= []).push({ id, ...x });
const out = {}; let hit = 0, amb = 0;
for (const s of a) {
  const c = idx[sk(s.title)]; if (!c) continue;
  const names = [...s.singers, ...s.md].map(n => nm(n.split(' ').pop())).filter(x => x.length > 2);
  const film = nm(s.film || '').slice(0, 6);
  const good = c.filter(x => (film && nm(x.al).includes(film)) || names.some(n => nm(x.a).includes(n)));
  const pick = good.sort((p, q) => q.n - p.n)[0];
  if (!pick) { amb++; continue; }
  out[s.id] = { tid: pick.id, a: pick.a, al: pick.al, n: pick.n };
  hit++;
}
fs.writeFileSync(H + 'sp-match.json', JSON.stringify(out));
const byLang = {}; for (const s of a) { const L = byLang[s.lang] ||= [0, 0]; L[1]++; if (out[s.id]) L[0]++; }
console.log('matched', hit, 'title-only (rejected)', amb, 'of', a.length); console.log(JSON.stringify(byLang));
