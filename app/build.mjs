import fs from 'fs';
import crypto from 'crypto';
import zlib from 'zlib';

const here = new URL('.', import.meta.url);
const songs = JSON.parse(fs.readFileSync(new URL('../data/songs.json', here), 'utf8'));
const part = p => fs.readFileSync(new URL('src/' + p, here), 'utf8');
const bundle = dir => fs.readdirSync(new URL(`src/${dir}/`, here)).sort().map(f => part(`${dir}/${f}`)).join('');
const src = `${part('head.html')}<style>
${bundle('css')}</style>

${part('sprite.svg')}
${part('body.html')}
<script>
${bundle('js')}</script>
`;

const env = { ...process.env };
const sec = new URL('../.secrets.env', here);
if (!env.PUBLIC_SUPABASE_URL && fs.existsSync(sec))
  for (const l of fs.readFileSync(sec, 'utf8').split('\n')) { const i = l.indexOf('='); if (i > 0 && l.startsWith('PUBLIC_')) env[l.slice(0, i)] = l.slice(i + 1).trim(); }

const F = ['id', 'title', 'lang', 'kind', 'film', 'year', 'era', 'singers', 'md', 'lyricists', 'heroes', 'heroines', 'director', 'mood', 'mood2', 'vibe', 'energy', 'scenes', 'sing', 'familiar', 'vocal', 'tags', 'check'];
const ARR = new Set(['singers', 'md', 'lyricists', 'heroes', 'heroines', 'scenes', 'tags']);
const core = { f: F, r: songs.map(s => F.map(k => ARR.has(k) ? (s[k] || []) : (s[k] ?? null))) };
const details = Object.fromEntries(songs.map(s => [s.id, Object.fromEntries(Object.entries({ src: (s.src || [])[0], why: s.why, note: s.note, langNote: s.langNote, more: s.more }).filter(([, v]) => v))]));
const expand = `const __ex=d=>d.r.map(a=>{const o={};d.f.forEach((k,i)=>o[k]=a[i]);return o});`;

const cut = src.lastIndexOf('<script>');
const head = src.slice(0, cut), main = src.slice(cut + 8, src.lastIndexOf('</script>'));
const js = s => JSON.stringify(s).replace(/</g, '\\u003c');

fs.writeFileSync(new URL('Paattu.html', here), head + `<script>${expand}window.__SONGS=__ex(${js(core)});window.__DETAILS=${js(details)};</script>\n<script>${main}</script>\n`);

const dist = new URL('dist/', here);
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
const h = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
const put = (name, body) => { fs.writeFileSync(new URL(name, dist), body); return name; };
const coreTxt = JSON.stringify(core), detTxt = JSON.stringify(details);
const coreF = put(`core.${h(coreTxt)}.json`, coreTxt);
const artPath = new URL('../data/art.json', here);
const artObj = fs.existsSync(artPath) ? JSON.parse(fs.readFileSync(artPath, 'utf8')) : {};
const pplPath = new URL('../data/people.json', here);
const pplObj = fs.existsSync(pplPath) ? JSON.parse(fs.readFileSync(pplPath, 'utf8')) : {};
const used = new Set(songs.flatMap(s => [...s.singers, ...s.md, ...s.heroes, ...s.heroines, ...(s.director ? [s.director] : [])]));
const artTxt = JSON.stringify({ ...Object.fromEntries(Object.entries(artObj).filter(([id]) => songs.some(s => s.id === id))), ...Object.fromEntries(Object.entries(pplObj).filter(([n, v]) => v && used.has(n)).map(([n, v]) => ['@' + n, v])) });
const artF = put(`art.${h(artTxt)}.json`, artTxt);
const detF = put(`details.${h(detTxt)}.json`, detTxt);
const appF = put(`app.${h(main)}.js`, main);
const sb = env.PUBLIC_SUPABASE_URL && env.PUBLIC_SUPABASE_ANON_KEY ? { url: env.PUBLIC_SUPABASE_URL, key: env.PUBLIC_SUPABASE_ANON_KEY } : {};
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#16183a"/><circle cx="256" cy="256" r="150" fill="none" stroke="#f2a93b" stroke-width="28"/><circle cx="256" cy="256" r="46" fill="#f2a93b"/><path d="M256 106v-40" stroke="#f2a93b" stroke-width="28" stroke-linecap="round"/></svg>`;
put('icon.svg', icon);
put('manifest.webmanifest', JSON.stringify({ name: 'Paattu', short_name: 'Paattu', start_url: './', scope: './', display: 'standalone', background_color: '#0d0f22', theme_color: '#0d0f22', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }] }));
const shell = head
  .replace('<meta name="claude:viewport-fit-sides" content="cover">', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg"><meta name="theme-color" content="#0d0f22"><link rel="apple-touch-icon" href="icon.svg">')
  + `<link rel="preload" href="${coreF}" as="fetch" crossorigin><link rel="preload" href="${appF}" as="script">
<script>${expand}window.__SB=${js(sb)};window.__DETAILS_URL=${js(detF)};window.__ART_URL=${js(artF)};
fetch(${js(coreF)}).then(r=>r.json()).then(d=>{window.__SONGS=__ex(d);const s=document.createElement('script');s.src=${js(appF)};document.body.appendChild(s)}).catch(()=>{document.getElementById('app').textContent='Could not load the song list. Check your connection and reload.'});
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js'));</script>\n`;
put('index.html', shell);
const ver = h(coreF + appF + detF + shell);
put('sw.js', `const C='paattu-${ver}';const PRE=['./','index.html',${js(appF)},${js(coreF)},'manifest.webmanifest','icon.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(PRE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put('index.html',c));return r}).catch(()=>caches.match('index.html')));return}
e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r})))});`);
put('.nojekyll', '');

const gz = f => (zlib.gzipSync(fs.readFileSync(new URL(f, dist))).length / 1024).toFixed(0) + 'KB';
console.log(`built ${songs.length} songs | sync ${sb.url ? 'on' : 'off'} | gzip: shell ${gz('index.html')}, app ${gz(appF)}, core ${gz(coreF)}, details ${gz(detF)} (lazy)`);
