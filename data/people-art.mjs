import fs from 'fs';

const OUT = new URL('./people.json', import.meta.url);
const songs = JSON.parse(fs.readFileSync(new URL('./songs.json', import.meta.url), 'utf8'));
const aliases = fs.existsSync(new URL('./aliases.json', import.meta.url)) ? JSON.parse(fs.readFileSync(new URL('./aliases.json', import.meta.url), 'utf8')) : {};
const have = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIN = +(process.argv.find(a => a.startsWith('--min='))?.slice(6) || 2);

const count = new Map();
for (const s of songs) {
  for (const n of new Set([...s.singers, ...s.md, ...s.heroes, ...s.heroines, ...(s.director ? [s.director] : [])])) {
    if (n) count.set(n, (count.get(n) || 0) + 1);
  }
}
const names = [...count].filter(([n, c]) => c >= MIN && !(n in have)).sort((a, b) => b[1] - a[1]).map(x => x[0]);
console.log('people to look up', names.length);

const ROLE = /singer|composer|actor|actress|musician|playback|director|rapper|lyricist|songwriter|producer|vocalist|filmmaker|band|dj|poet|instrumentalist|record/i;
const FIX = { Vijay: 'Joseph Vijay', Trisha: 'Trisha Krishnan', Hariharan: 'Hariharan (singer)', Surya: 'Suriya', Dhanush: 'Dhanush', 'Sid Sriram': 'Sid Sriram', Rajinikanth: 'Rajinikanth', 'Prabhas': 'Prabhas', 'Siddharth': 'Siddharth (actor)', 'Jayam Ravi': 'Jayam Ravi', 'Shruti Haasan': 'Shruti Haasan', 'Vidyasagar': 'Vidyasagar (composer)', 'Harris Jayaraj': 'Harris Jayaraj', 'Karthi': 'Karthi' };
const query = n => FIX[n] || (aliases[n] || n).replace(/\./g, '. ').replace(/\s+/g, ' ').trim();

for (let i = 0; i < names.length; i += 40) {
  const batch = names.slice(i, i + 40);
  const q = batch.map(query);
  const url = 'https://en.wikipedia.org/w/api.php?action=query&prop=pageimages|description&piprop=thumbnail&pithumbsize=200&pilicense=any&redirects=1&format=json&titles=' + encodeURIComponent(q.join('|'));
  let j = null;
  for (let k = 0; k < 5 && !j; k++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': 'songdata-research/1.0' } }); if (r.ok) j = await r.json(); } catch {}
    if (!j) await sleep(3000 * (k + 1));
  }
  if (!j?.query) { console.log('failed batch', i); continue; }
  const map = {};
  for (const n of [...(j.query.normalized || []), ...(j.query.redirects || [])]) map[n.from] = n.to;
  const pages = Object.fromEntries(Object.values(j.query.pages).map(p => [p.title, p]));
  batch.forEach((n, x) => {
    let t = q[x];
    for (let k = 0; k < 3; k++) t = map[t] || t;
    const p = pages[t];
    const src = p?.thumbnail?.source;
    have[n] = src && ROLE.test(p.description || '') ? 'w:' + src.split('/wikipedia/').slice(1).join('/wikipedia/') : null;
  });
  await sleep(1000);
}
fs.writeFileSync(OUT, JSON.stringify(have));
const ok = Object.values(have).filter(Boolean).length;
console.log('with image', ok, 'of', Object.keys(have).length);
