import fs from 'fs';
import { fileURLToPath } from 'url';
const D = fileURLToPath(new URL('../../../../data/', import.meta.url));
const H = D + 'raw/cache-spotify/';
const m = JSON.parse(fs.readFileSync(H + 'sp-match.json', 'utf8'));
const OUT = H + 'sp-covers.json';
const got = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const ids = Object.keys(m).filter(id => !got[id]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, fail = 0;
async function one(id) {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch('https://open.spotify.com/oembed?url=https://open.spotify.com/track/' + m[id].tid);
      if (r.status === 429) { await sleep(5000 * (k + 1)); continue; }
      if (!r.ok) { fail++; return; }
      const j = await r.json();
      const u = j.thumbnail_url || '';
      const s = u.split('/image/')[1];
      if (s && s.startsWith('ab67616d')) got[id] = s.slice(16); else fail++;
      return;
    } catch { await sleep(2000); }
  }
  fail++;
}
for (let i = 0; i < ids.length; i += 4) {
  await Promise.all(ids.slice(i, i + 4).map(one));
  n += 4;
  if (n % 200 === 0) { fs.writeFileSync(OUT, JSON.stringify(got)); console.log(n, Object.keys(got).length, 'fail', fail); }
  await sleep(250);
}
fs.writeFileSync(OUT, JSON.stringify(got));
console.log('done', Object.keys(got).length, 'fail', fail);
