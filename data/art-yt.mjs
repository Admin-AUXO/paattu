import fs from 'fs';

const OUT = new URL('./art.json', import.meta.url);
const songs = JSON.parse(fs.readFileSync(new URL('./songs.json', import.meta.url), 'utf8'));
const art = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const saveArt = () => { const cur = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {}; for (const k of Object.keys(cur)) if (!(k in art)) art[k] = cur[k]; for (const k of Object.keys(art)) if (!(k in cur)) cur[k] = art[k]; fs.writeFileSync(OUT, JSON.stringify(cur)); };
const limit = +(process.argv.find(a => a.startsWith('--limit='))?.slice(8) || 100000);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => (s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

const find = (o, k, out = []) => { if (o && typeof o === 'object') { if (k in o) out.push(o[k]); for (const v of Object.values(o)) find(v, k, out); } return out; };

async function search(q) {
  const r = await fetch('https://www.youtube.com/results?hl=en&gl=IN&search_query=' + encodeURIComponent(q), {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'Accept-Language': 'en-IN,en;q=0.9', Cookie: 'CONSENT=YES+1; SOCS=CAI' }
  });
  if (!r.ok) throw new Error('http ' + r.status);
  const html = await r.text();
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) return [];
  return find(JSON.parse(m[1]), 'videoRenderer').map(v => ({
    id: v.videoId, title: v.title?.runs?.map(x => x.text).join('') || '', owner: v.ownerText?.runs?.[0]?.text || '',
    len: (v.lengthText?.simpleText || '0:0').split(':').reduce((a, x) => a * 60 + +x, 0)
  }));
}

const score = (s, v) => {
  const t = norm(s.title), vt = norm(v.title), vo = norm(v.owner), a = norm(s.singers[0] || s.md[0] || '');
  let sc = 0;
  if (vt.includes(t)) sc += 4; else if (t.split(' ').filter(w => w.length > 2).every(w => vt.includes(w))) sc += 2; else return -1;
  if (a && (vt.includes(a) || vo.includes(a))) sc += 3;
  if (/topic$/.test(vo)) sc += 3;
  if (/official|audio|video song|lyric/.test(vt)) sc += 1;
  if (/\b(reaction|cover|karaoke|status|whatsapp|remix|slowed|reverb|8d|live|dance|tutorial|piano|guitar)\b/.test(vt) && !/\b(remix|live|cover)\b/.test(norm(s.title))) sc -= 6;
  if (v.len < 60 || v.len > 600) sc -= 3;
  return sc;
};const MISS = new URL('./art-yt-miss.json', import.meta.url);
const missed = new Set(fs.existsSync(MISS) ? JSON.parse(fs.readFileSync(MISS, 'utf8')) : []);
const workers = +(process.argv.find(a => a.startsWith('--workers='))?.slice(10) || 6);
const loose = process.argv.includes("--loose");
const todo = songs.filter(s => !art[s.id] && (loose || !missed.has(s.id))).slice(0, limit);
console.log('songs without art', todo.length, 'workers', workers);
let ok = 0, miss = 0, done = 0, next = 0, errs = 0;
const flush = () => {
  saveArt();
  fs.writeFileSync(MISS, JSON.stringify([...missed]));
  console.log(done, 'ok', ok, 'miss', miss, 'err', errs);
};
async function worker() {
  while (next < todo.length) {
    const s = todo[next++];
    try {
      const q = [s.title, s.singers[0] || s.md[0] || '', s.film && s.kind === 'film' ? s.film : ''].join(' ').replace(/\s+/g, ' ').trim();
      const vs = (await search(q)).slice(0, 8).map(v => [score(s, v), v]).filter(x => x[0] >= (loose ? 4 : 5)).sort((a, b) => b[0] - a[0]);
      if (vs[0]) {
        art[s.id] = 'y:' + vs[0][1].id;
        ok++;
        fs.appendFileSync('art-yt.log', [s.title, s.singers[0] || '', vs[0][1].title, vs[0][1].owner, vs[0][0]].join(' | ') + '\n');
      } else {
        missed.add(s.id);
        miss++;
      }
    } catch (e) {
      errs++;
      s._t = (s._t || 0) + 1;
      if (s._t < 3) todo.push(s);
      await sleep(3000 * s._t);
    }
    if (++done % 25 === 0) flush();
    await sleep(350);
  }
}
await Promise.all(Array.from({ length: workers }, worker));
flush();
console.log('done ok', ok, 'miss', miss);
