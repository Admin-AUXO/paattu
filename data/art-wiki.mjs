import fs from 'fs';

const OUT = new URL('./art.json', import.meta.url);
const songs = JSON.parse(fs.readFileSync(new URL('./songs.json', import.meta.url), 'utf8'));
const art = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const sleep = ms => new Promise(r => setTimeout(r, ms));

const titleOf = u => { const m = String(u).match(/wikipedia\.org\/wiki\/([^?#]+)/); return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : null; };
const want = songs.filter(s => !art[s.id]);
const titles = new Set();
for (const s of want) for (const u of s.src || []) { const t = titleOf(u); if (t) titles.add(t); }
const list = [...titles];
console.log('songs without art', want.length, '| wikipedia pages to ask', list.length);

const thumb = new Map();
for (let i = 0; i < list.length; i += 40) {
  const batch = list.slice(i, i + 40);
  const url = 'https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=300&pilicense=any&redirects=1&format=json&titles=' + encodeURIComponent(batch.join('|'));
  let j = null;
  for (let k = 0; k < 5 && !j; k++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': 'songdata-research/1.0' } }); if (r.ok) j = await r.json(); } catch {}
    if (!j) await sleep(4000 * (k + 1));
  }
  if (!j?.query) { console.log('failed batch', i); continue; }
  const map = {};
  for (const n of [...(j.query.normalized || []), ...(j.query.redirects || [])]) map[n.from] = n.to;
  const pages = Object.fromEntries(Object.values(j.query.pages).map(p => [p.title, p]));
  for (const t of batch) { let x = t; for (let k = 0; k < 3; k++) x = map[x] || x; const p = pages[x]; if (p?.thumbnail?.source) thumb.set(t, p.thumbnail.source); }
  await sleep(1200);
}

let got = 0;
for (const s of want) {
  for (const u of s.src || []) {
    const t = titleOf(u), src = t && thumb.get(t);
    if (src && /upload\.wikimedia\.org\/wikipedia\//.test(src)) { art[s.id] = 'w:' + src.split('upload.wikimedia.org/wikipedia/')[1]; got++; break; }
  }
}
fs.writeFileSync(OUT, JSON.stringify(art));
console.log('added from Wikipedia', got, '| total with art', Object.keys(art).length, 'of', songs.length);
