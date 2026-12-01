import fs from 'fs';
import crypto from 'crypto';
import { key } from './wiki.mjs';

const DIR = new URL('./raw/cache-itunes/', import.meta.url);
fs.mkdirSync(DIR, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;

async function search(term) {
  const f = new URL(crypto.createHash('md5').update(term).digest('hex') + '.json', DIR);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  if (process.env.NOITUNES) return [];
  const wait = 3500 - (Date.now() - last);
  if (wait > 0) await sleep(wait);
  last = Date.now();
  const u = 'https://itunes.apple.com/search?country=IN&media=music&entity=song&limit=15&term=' + encodeURIComponent(term);
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'songdata-research/1.0' } });
      if (r.ok) { const j = await r.json(); fs.writeFileSync(f, JSON.stringify(j.results || [])); return j.results || []; }
    } catch {}
    await sleep(8000 * (k + 1));
  }
  return [];
}

const VERSION = /\b(cover|remix|version|live|reprise|lofi|lo-fi|instrumental|background|karaoke|unplugged|slowed|reverb|mashup|recreated|sad|female|male|bgm|theme|edit|acoustic|reprised)\b/i;
const bare = s => (s || '').replace(/\s*[\[(].*?[\])]\s*/g, ' ').replace(/\s*-\s*(single|ep)$/i, '').trim();

const GENRE = { Tamil: /tamil/i, Telugu: /telugu/i, Malayalam: /malayalam|regional/i, Hindi: /bollywood|hindi|punjabi/i, 'Urdu/Punjabi': /punjabi|bollywood|urdu/i };
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
export async function findTrack({ title, film, lang, artist, year }) {
  if (!film && !artist && !GENRE[lang]) return null;
  const terms = [[title, film].filter(Boolean).join(' '), [title, artist].filter(Boolean).join(' '), title].filter((t, i, a) => t && a.indexOf(t) === i);
  const kt = key(bare(title)), kf = key(bare(film || ''));
  for (const term of terms) {
    const res = await search(term);
    let best = null, bs = 0;
    for (const x of res) {
      if (VERSION.test(x.trackName) && !VERSION.test(title)) continue;
      const tk = key(bare(x.trackName));
      const near = tk !== kt && Math.min(tk.length, kt.length) >= 6 && lev(tk, kt) <= (kt.length > 9 ? 2 : 1);
      if (!(tk === kt || near || (tk.startsWith(kt) && kt.length > 4) || (kt.startsWith(tk) && tk.length > 5))) continue;
      const album = x.collectionName || '';
      let s = tk === kt ? 3 : 2;
      if (GENRE[lang] && GENRE[lang].test(x.primaryGenreName || '')) s += 3;
      if (kf && key(bare(album)).includes(kf)) s += 3;
      if (kf && key(album).includes(kf)) s += 1;
      if (/original motion picture soundtrack|from "/i.test(album)) s += 1;
      if (artist && key(x.artistName).includes(key(artist.split(/[,&]/)[0]))) s += 3;
      if (lang && film && !key(album).includes(kf) && !/from "/i.test(x.trackName + album)) s -= 2;
      const ry = x.releaseDate ? +x.releaseDate.slice(0, 4) : null;
      if (year && ry && Math.abs(ry - year) > 2) s -= 4;
      if (s > bs) { bs = s; best = x; }
    }
    const need = film ? 5 : artist ? 5 : 3;
    if (best && bs >= need) return {
      singers: best.artistName.split(/\s*(?:,|&)\s*/).filter(Boolean),
      album: bare(best.collectionName), year: best.releaseDate ? +best.releaseDate.slice(0, 4) : null,
      ms: best.trackTimeMillis || null, apple: best.trackViewUrl ? best.trackViewUrl.split('?')[0] + '?i=' + best.trackId : null,
      genre: best.primaryGenreName || null, art: best.artworkUrl100 || null, score: bs
    };
  }
  return null;
}
