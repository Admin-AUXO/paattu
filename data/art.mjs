import fs from 'fs';
import crypto from 'crypto';
import { key } from './wiki.mjs';
import { findTrack } from './itunes.mjs';

const net = process.argv.includes('--net');
const OUT = new URL('./art.json', import.meta.url);
const songs = JSON.parse(fs.readFileSync(new URL('./songs.json', import.meta.url), 'utf8'));
const art = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const saveArt = () => { const cur = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {}; for (const k of Object.keys(cur)) if (!(k in art)) art[k] = cur[k]; for (const k of Object.keys(art)) if (!(k in cur)) cur[k] = art[k]; fs.writeFileSync(OUT, JSON.stringify(cur)); };
const bare = s => (s || '').replace(/\s*[\[(].*?[\])]\s*/g, ' ').trim();
const slim = u => u && u.replace(/^https:\/\/is\d-ssl\.mzstatic\.com\/image\/thumb\//, '').replace(/\/\d+x\d+bb\.jpg$/, '');

const dir = new URL('./raw/cache-itunes/', import.meta.url);
const pool = [];
for (const f of fs.readdirSync(dir)) { try { for (const x of JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'))) if (x.artworkUrl100) pool.push(x); } catch {} }
const idx = new Map();
for (const x of pool) { const k = key(bare(x.trackName)); idx.set(k, [...(idx.get(k) || []), x]); }

let fromCache = 0;
for (const s of songs) {
  if (art[s.id]) continue;
  const c = idx.get(key(bare(s.title)));
  if (!c) continue;
  const sk = key(s.singers[0] || ''), kf = key(bare(s.film || ''));
  const m = c.find(x => (kf && key(bare(x.collectionName)).includes(kf)) || (sk && key(x.artistName).includes(sk)));
  if (m) { art[s.id] = slim(m.artworkUrl100); fromCache++; }
}
saveArt();
console.log(`art from cache ${fromCache}, total ${Object.keys(art).length} of ${songs.length}`);

if (net) {
  const todo = songs.filter(s => !art[s.id] && !['devotional', 'instrumental'].includes(s.kind) || (!art[s.id] && s.tags.includes('score')));
  console.log('looking up', todo.length);
  let n = 0;
  for (const s of todo) {
    const r = await findTrack({ title: s.title, film: s.kind === 'film' ? s.film : null, lang: s.lang, artist: s.singers[0] || null, year: s.year });
    if (r && r.art) art[s.id] = slim(r.art);
    if (++n % 20 === 0) { saveArt(); console.log(n, 'of', todo.length, 'art', Object.keys(art).length); }
  }
  saveArt();
  console.log('done', Object.keys(art).length);
}
