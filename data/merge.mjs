import fs from 'fs';

const R = 'raw';
const load = f => JSON.parse(fs.readFileSync(`${R}/${f}`, 'utf8'));
const aliases = JSON.parse(fs.readFileSync('aliases.json', 'utf8'));
const CUR = JSON.parse(fs.readFileSync('curation.json', 'utf8'));
const BANDS = [...new Set(CUR.bands)].sort((a, b) => b.length - a.length);
const alias = Object.fromEntries(Object.entries(aliases.people).flatMap(([c, vs]) => vs.map(v => [v.toLowerCase(), c])));

const MOOD = { love: 'romance', party: 'dance', power: 'mass', romantic: 'romance', peaceful: 'calm', pumped: 'mass', nostalgic: 'nostalgia', relaxed: 'calm', chill: 'calm' };
const MOODS = ['romance', 'longing', 'heartbreak', 'happy', 'dance', 'mass', 'calm', 'nostalgia', 'night', 'reflective', 'family', 'friends', 'devotion', 'focus'];
const OCC = { 'late night': ['drive-solo'], rain: ['rain'], drive: ['drive-solo', 'drive-group'], morning: ['morning'], cooking: ['morning'], workout: ['gym'], gathering: ['drinks-early', 'bonfire'], work: ['focus'] };
const SCENES = ['drive-solo', 'drive-group', 'bike', 'train', 'gf-drive', 'gf-intimate', 'gf-missing', 'drinks-early', 'drinks-peak', 'drinks-late', 'bonfire', 'beach', 'house-party', 'rain', 'morning', 'parents', 'gym', 'focus', 'sleep', 'temple', 'meditation'];
const PARTY = ['drinks-early', 'drinks-peak', 'house-party', 'bonfire', 'gf-intimate', 'gym'];

const key = s => (s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^\p{L}\p{N}]/gu, '')
  .replace(/zh/g, 'l').replace(/(aa|ah)/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([kgtdbpcj])h/g, '$1').replace(/(.)\1+/g, '$1').replace(/w/g, 'v').replace(/[td]/g, 't').replace(/[kg]/g, 'k').replace(/[bp]/g, 'p').replace(/[ae]$/, '');
const slug = s => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const notes = [];
function people(v, role, row) {
  if (v == null || v === '') return [];
  const out = [];
  for (let raw of [].concat(v)) {
    raw = String(raw).replace(/\[\[(?:[^|\]]*\|)?/g, '').replace(/\]\]/g, '').replace(/^\s*\w+="[^"]*"\s*\|\s*/, '').replace(/<small>.*$/i, '').replace(/<[^>]*>?/g, '').trim();
    if (/^(traditional|attributed)/i.test(raw)) { row.trad = raw; continue; }
    if (/\(.*,.*\)/.test(raw) && /-/.test(raw)) raw = raw.replace(/\s*\(.*\)/, '');
    const keep = [];
    for (const b of BANDS) if (raw.toLowerCase().includes(b.toLowerCase())) { raw = raw.replace(new RegExp(b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), `§${keep.length}§`); keep.push(b); }
    for (let p of raw.split(/\s*(?:,|;|\||&|\band\b|\/|\bfeaturing\b|\bfeat\.|\bft\.)\s*(?![^()]*\))/i).map(x => x.replace(/§(\d+)§/g, (m, i) => keep[+i]))) {
      p = p.replace(/\s*\((?:tamil|telugu|hindi|humming|rap|arr\..*?|.*version.*?)\)/gi, '').replace(/^(?:feat\.?|ft\.?)\s*/i, '').trim();
      if (!p || /^(chorus|group|others?|and others|various|.*\bchorus\b.*|unknown)$/i.test(p)) continue;
      if (/^\d+:\d+$/.test(p) || /=/.test(p) || /^[("']|\bwrote\b|\bwritten\b|\bbased\b/i.test(p) || p.length > 45) continue;
      p = alias[p.toLowerCase()] || p;
      if (!out.includes(p)) out.push(p);
    }
  }
  return out;
}

const eraOf = (lang, y) => y ? (y < 1950 ? 'Before 1950' : `${Math.floor(y / 10) * 10}s`) : null;
const decade = y => y ? `${Math.floor(y / 10) * 10}s` : null;

function langOf(s) {
  const l = s.lang || '';
  if (/instrumental/i.test(l) || s.group === 'instrumental' || s.vocal === 'none') return { lang: 'Instrumental', sub: l.replace(/instrumental\s*\(?|\)/gi, '').trim() || null };
  if (/arabic/i.test(l)) return { lang: 'Arabic', sub: l };
  if (/urdu|punjabi|sindhi|persian/i.test(l)) return { lang: 'Urdu/Punjabi', sub: l };
  if (/international/i.test(l)) return { lang: 'World', sub: s.language || null };
  if (/sinhala|french|spanish|korean|marathi|awadhi/i.test(l)) return { lang: /marathi|awadhi/i.test(l) ? 'Hindi' : 'World', sub: l };
  return { lang: l, sub: null };
}

function norm(s, origin) {
  const row = {};
  const { lang, sub } = langOf(s);
  const moods = [...new Set([].concat(s.moods || []).map(m => MOOD[m] || m).filter(m => MOODS.includes(m)))];
  if (s.group === 'devotional' && !moods.includes('devotion')) moods.push('devotion');
  let scenes = [...new Set([...(s.scenes || []), ...(s.occasions || []).flatMap(o => OCC[o] || [])])].filter(x => SCENES.includes(x));
  const energy = s.energy ?? null;
  const kind = s.group === 'devotional' ? 'devotional' : s.group === 'arabic' ? 'arabic' : lang === 'Instrumental' ? 'instrumental' : s.oneoff_type === 'indie-single' || (!s.film && !s.hero && ['Tamil', 'Telugu', 'Malayalam', 'Hindi'].includes(lang)) ? 'indie' : ['English', 'World'].includes(lang) ? 'pop' : 'film';
  Object.assign(row, {
    id: '', title: s.title.replace(/\s*\((tamil|telugu|hindi)\)$/i, ''), native: s.title_native || null, lang, langNote: sub,
    kind, film: s.film || null, year: s.year || null,
    singers: people(s.singers, 'singer', row), md: people(s.md, 'md', row), lyricists: people(s.lyricist, 'lyricist', row),
    heroes: people(s.hero, 'hero', row), heroines: people(s.heroine, 'heroine', row), director: people(s.director, 'director', row)[0] || null,
    moods, energy, tempo: s.tempo || (energy == null ? null : energy <= 2 ? 'slow' : energy === 3 ? 'mid' : 'fast'),
    scenes, avoid: [...new Set(s.avoid || [])], sing: s.sing ?? null, familiar: s.familiar ?? null,
    vocal: s.vocal || null, oneoff: s.oneoff_type ? (/viral|obscure/.test(s.oneoff_type) && /thin|likely|unclear/i.test(s.oneoff_reason || '') ? 'likely' : 'yes') : null,
    apple: s.apple || null, ms: s.ms || null, work: s.work_id || null, tags: [...new Set([...(s.tags || []), ...(s.oneoff_type ? ['one-off'] : [])])], why: s.why || null, deity: s.deity || null, genre: s.genre || null,
    check: s.check || (s.unverified ? 'unverified' : 'verified'), src: [s.src, s.src2].filter(Boolean).flatMap(x => String(x).split(' + ')), note: [s.notes, s.recording_note, s.oneoff_reason].filter(Boolean).join(' ') || null, origin
  });
  if (row.trad) { row.note = [row.trad, row.note].filter(Boolean).join(' '); delete row.trad; }
  if (s.group === 'devotional' || moods.includes('devotion')) row.avoid = [...new Set([...row.avoid, ...PARTY])];
  if (moods.includes('heartbreak')) row.avoid = [...new Set([...row.avoid, 'gf-drive', 'gf-intimate'])];
  if (energy >= 4) row.avoid = [...new Set([...row.avoid, 'sleep', 'gf-intimate', 'meditation', 'focus'])];
  if (energy != null && energy <= 1) row.avoid = [...new Set([...row.avoid, 'drinks-peak', 'house-party', 'gym'])];
  row.scenes = row.scenes.filter(x => !row.avoid.includes(x));
  row.era = eraOf(lang, row.year);
  row.decade = decade(row.year);
  return row;
}

const rows = [];
for (const s of load('songs.json')) rows.push(norm(s, 'seed'));
for (const s of load('songs-scenes.json')) rows.push(norm(s, 'scenes'));
for (const s of load('songs-special.json')) rows.push(norm(s, 'special'));
for (const f of fs.readdirSync(R).filter(f => /^songs-.*.json$/.test(f) && !['songs-scenes.json', 'songs-special.json'].includes(f)).sort()) {
  if (!fs.existsSync(`${R}/${f}`)) { console.log('missing', f); continue; }
  for (const s of load(f)) if (s && s.title) rows.push(norm(s, f.replace(/^songs-|\.json$/g, '')));
}

const ext = load('tamil-extract.json');
for (const line of fs.readFileSync('tamil-tags.txt', 'utf8').split(/\r?\n/).filter(Boolean)) {
  const [i, moods, energy, scenes, sing, fam, vocal, hero, heroine, ov] = line.split('|');
  const e = ext[+i];
  const o = Object.fromEntries((ov || '').split(';').filter(Boolean).map(x => { const k = x.indexOf('='); return [x.slice(0, k), x.slice(k + 1)]; }));
  const tr = e.track || {};
  const s = {
    title: e.title, lang: 'Tamil', film: (e.page || '').replace(/ \((\d{4} )?(Indian )?film\)$/, '').replace(/^'/, '') || null,
    year: +o.year || e.year, singers: o.singers ?? tr.singers, md: o.md || (e.music || '').replace(/^Original songs:,?\s*|Songs:\s*|,?\s*Score:.*$/g, '') || null,
    lyricist: 'lyricist' in o ? (o.lyricist || null) : (tr.lyricist && !/=|^\d|except/.test(tr.lyricist) ? tr.lyricist : null),
    hero: hero ? hero.split('; ') : null, heroine: heroine ? heroine.split('; ') : null,
    director: o.director || (e.director || '').replace(/\{\{.*$|<.*$/, '').trim() || null,
    moods: moods.split(','), energy: +energy, scenes: scenes.split(','), sing: +sing, familiar: +fam, vocal,
    src: e.src2 || e.src, src2: e.src2 ? e.src : null, check: o.check || null
  };
  rows.push(norm(s, 'tamil'));
}

const filmKey = r => key(aliases.films[r.film] || r.film || '');
const groups = new Map();
for (const r of rows) {
  const western = ['English', 'World'].includes(r.lang) && r.kind !== 'devotional' && r.kind !== 'instrumental';
  const k = key(aliases.titles[r.title] || r.title) + '|' + (western ? r.lang : r.kind === 'devotional' || r.kind === 'instrumental' ? (r.singers[0] || '') + r.year : filmKey(r));
  groups.set(k, [...(groups.get(k) || []), r]);
}
{
  const lev = (x, y) => { let p = [...Array(y.length + 1).keys()]; for (let i = 1; i <= x.length; i++) { const c = [i]; for (let j = 1; j <= y.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] !== y[j - 1])); p = c; } return p[y.length]; };
  const close = (a, b) => a === b || (Math.min(a.length, b.length) >= 7 && lev(a, b) <= 2) || (Math.min(a.length, b.length) >= 5 && (a.startsWith(b) || b.startsWith(a)));
  const buckets = new Map();
  for (const [k, g] of groups) { const f = filmKey(g[0]); if (!f || g[0].kind === 'devotional') continue; const b = g[0].lang + '|' + f; buckets.set(b, [...(buckets.get(b) || []), k]); }
  for (const ks of buckets.values()) for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const a = ks[i], b = ks[j];
    if (!groups.has(a) || !groups.has(b)) continue;
    if (close(a.split('|')[0], b.split('|')[0])) { groups.set(a, [...groups.get(a), ...groups.get(b)]); groups.delete(b); }
  }
}
const fill = (a, b) => {
  for (const [k, v] of Object.entries(b)) {
    if (Array.isArray(v)) a[k] = k === 'moods' || k === 'scenes' || k === 'avoid' || k === 'src' || k === 'tags' ? [...new Set([...(a[k] || []), ...v])] : (a[k]?.length ? a[k] : v);
    else if (a[k] == null || a[k] === '') a[k] = v;
  }
  return a;
};
const out = [], merged = [];
for (const g of groups.values()) {
  const rank = x => (x.check === 'verified' ? 1000 : 0) + Object.values(x).filter(v => v != null && (!Array.isArray(v) || v.length)).length;
  g.sort((x, y) => rank(y) - rank(x));
  const r = g.slice(1).reduce(fill, { ...g[0] });
  r.scenes = r.scenes.filter(x => !r.avoid.includes(x));
  if (g.length > 1) merged.push(`${r.title} (${r.film}) ← ${g.map(x => x.origin).join(' + ')}`);
  out.push(r);
}
for (const r of out) for (const f of ['film']) if (aliases.films[r[f]]) r[f] = aliases.films[r[f]];
const used = new Set();
for (const r of out) {
  let id = slug(`${r.title}-${r.film || r.singers[0] || r.lang}`).slice(0, 48);
  while (used.has(id)) id += '-2';
  used.add(id); r.id = id; delete r.origin;
}
const curLog = [];
{
  const hit = (r, m) => m.id ? r.id === m.id : key(r.title) === key(m.title) && (!m.lang || r.lang === m.lang);
  for (const m of CUR.remove) { const i = out.findIndex(r => hit(r, m)); if (i < 0) { curLog.push(`remove: no match ${m.title}`); continue; } while (out.findIndex(r => hit(r, m)) >= 0) out.splice(out.findIndex(r => hit(r, m)), 1); curLog.push(`removed ${m.title} (${m.why})`); }
  for (const m of CUR.fix) { const rs = out.filter(r => hit(r, m)); if (!rs.length) { curLog.push(`fix: no match ${m.title}`); continue; } for (const r of rs) Object.assign(r, m.set); curLog.push(`fixed ${m.title}`); }
}
const fixLog = [];
{
  const byId = Object.fromEntries(out.map(r => [r.id, r]));
  const LIST = { singers: 'singers', md: 'md', lyricist: 'lyricists', lyricists: 'lyricists', hero: 'heroes', heroes: 'heroes', heroine: 'heroines', heroines: 'heroines' };
  for (const f of fs.readdirSync(R).filter(f => /^fixes.*.json$/.test(f)).sort().flatMap(f => load(f))) {
    const r = byId[f.id];
    if (!r) { fixLog.push(`no row ${f.id}`); continue; }
    if (LIST[f.field]) r[LIST[f.field]] = people(f.value, f.field, r);
    else if (f.field === 'year') { r.year = +f.value || null; r.era = eraOf(r.lang, r.year); r.decade = decade(r.year); }
    else if (['check', 'director', 'film', 'note'].includes(f.field)) r[f.field] = f.value;
    else { fixLog.push(`skip field ${f.field} on ${f.id}`); continue; }
    if (f.src && !r.src.includes(f.src)) r.src.push(f.src);
    fixLog.push(`fixed ${f.id} ${f.field}`);
  }
}
const MOODMAP = { romance: 'romantic', longing: 'longing', heartbreak: 'heartbreak', happy: 'happy', dance: 'party', mass: 'pumped', calm: 'peaceful', nostalgia: 'nostalgic', reflective: 'reflective', devotion: 'devotional', focus: 'peaceful', night: null, family: null, friends: null };
const FIT = {
  'gym': r => r.energy >= 4 && ['pumped', 'party', 'happy'].includes(r.mood),
  'bike': r => r.energy >= 3 && !['heartbreak', 'devotional'].includes(r.mood),
  'drinks-peak': r => r.energy >= 4 && ['party', 'pumped', 'happy'].includes(r.mood),
  'house-party': r => r.energy >= 3 && ['party', 'pumped', 'happy'].includes(r.mood),
  'drinks-early': r => r.energy >= 2 && r.energy <= 4 && r.mood !== 'devotional',
  'drinks-late': r => r.energy <= 3 && ['longing', 'heartbreak', 'nostalgic', 'reflective', 'romantic'].includes(r.mood),
  'bonfire': r => r.energy >= 2 && r.energy <= 4 && (r.sing ?? 3) >= 3 && r.mood !== 'devotional' && r.vibe !== 'dance',
  'gf-intimate': r => r.energy <= 2 && ['romantic', 'peaceful', 'longing'].includes(r.mood),
  'gf-drive': r => r.energy >= 2 && ['romantic', 'happy', 'peaceful'].includes(r.mood),
  'gf-missing': r => r.energy <= 3 && ['longing', 'heartbreak', 'romantic'].includes(r.mood),
  'drive-solo': r => r.energy >= 2 && r.energy <= 4 && r.mood !== 'devotional',
  'drive-group': r => r.energy >= 3 && (r.sing ?? 3) >= 3 && !['heartbreak', 'devotional'].includes(r.mood),
  'train': r => r.energy <= 3 && r.mood !== 'party',
  'beach': r => r.energy >= 2 && r.energy <= 4 && r.mood !== 'devotional',
  'rain': r => r.energy <= 3 && ['romantic', 'longing', 'peaceful', 'nostalgic', 'happy'].includes(r.mood),
  'morning': r => r.energy >= 2 && ['happy', 'peaceful', 'devotional', 'nostalgic', 'romantic'].includes(r.mood),
  'parents': r => !['heartbreak', 'party'].includes(r.mood) || r.year < 1995,
  'temple': r => r.mood === 'devotional' || r.kind === 'devotional',
  'meditation': r => r.energy <= 2 && (r.kind === 'devotional' || r.kind === 'instrumental'),
  'focus': r => r.kind === 'instrumental' && r.energy <= 4,
  'sleep': r => r.energy <= 2 && ['peaceful', 'romantic', 'longing', 'devotional'].includes(r.mood)
};
const VIBE = r => {
  const g = (r.genre || '') + ' ' + (r.note || '');
  const GT = { edm: 'edm', indie: 'indie', trippy: 'trippy', reggae: 'reggae', jazz: 'jazz', lofi: 'chill', afro: 'afro', latin: 'latin', synthwave: 'synthwave' };
  for (const [tg, v] of Object.entries(GT)) if (r.tags.includes(tg)) return v;
  if (r.tags.includes('rap')) return 'rap';
  if (r.kind === 'instrumental') return /classical|raga|hindustani|carnatic|baroque|sonata|symphony|concerto|ballet|serenade|nocturne/i.test(g + r.title) ? 'classical' : 'instrumental';
  if (r.kind === 'devotional' || /stotra|mantra|bhajan|aarti|chalisa|kavasam|suprabhatam|sahasranama/i.test(g)) return 'chant';
  if (/qawwali|sufi|ghazal|nasheed/i.test(g)) return 'sufi';
  if (/gaana/i.test(g)) return 'gaana';
  if (/folk|naattupura|kuthu|mappila/i.test(g)) return 'folk';
  if (r.mood === 'party' || (r.energy >= 4 && r.moods.includes('dance'))) return 'dance';
  if (r.mood === 'pumped') return 'anthem';
  if (['English', 'World'].includes(r.lang)) return r.energy >= 4 ? 'dance' : 'pop';
  return 'melody';
};
const SHAPE = {
  'gym': [5, ['pumped', 'party', 'happy']], 'bike': [4, []], 'drinks-peak': [5, ['party', 'pumped', 'happy']], 'house-party': [4, ['party', 'pumped', 'happy']],
  'drinks-early': [3, []], 'drinks-late': [2, ['longing', 'heartbreak', 'nostalgic', 'reflective', 'romantic']], 'bonfire': [3, []],
  'gf-intimate': [1.5, ['romantic', 'peaceful', 'longing']], 'gf-drive': [3, ['romantic', 'happy', 'peaceful']], 'gf-missing': [2, ['longing', 'heartbreak', 'romantic']],
  'drive-solo': [3, []], 'drive-group': [4, []], 'train': [2, []], 'beach': [3, []], 'rain': [2, ['romantic', 'longing', 'peaceful', 'nostalgic', 'happy']],
  'morning': [3, ['happy', 'peaceful', 'devotional', 'nostalgic', 'romantic']], 'parents': [3, []], 'temple': [3, ['devotional']], 'meditation': [1, []],
  'focus': [3, []], 'sleep': [1, ['peaceful', 'romantic', 'longing', 'devotional']], 'river': [2, ['peaceful', 'romantic', 'nostalgic', 'reflective', 'longing']]
};
const sceneFit = (r, x, picked) => {
  const [ideal, ms] = SHAPE[x] || [3, []];
  const ef = 1 - Math.min(2, Math.abs((r.energy ?? 3) - ideal)) / 2;
  const i = ms.indexOf(r.mood), j = ms.indexOf(r.mood2);
  const mf = !ms.length ? .5 : i >= 0 ? 1 - i / ms.length : j >= 0 ? .5 * (1 - j / ms.length) : 0;
  return (picked ? 1 : 0) + ef + mf;
};
const shapeLog = { scenesDropped: 0, scenesBefore: 0 };
for (const r of out) {
  const raw = r.moods.slice();
  r.theme = raw.includes('family') ? 'family' : raw.includes('friends') ? 'friendship' : null;
  let ms = [...new Set(raw.map(m => MOODMAP[m]).filter(Boolean))];
  if (!ms.length) ms = [raw.includes('night') ? 'romantic' : raw.includes('friends') ? 'happy' : 'peaceful'];
  if (r.kind === 'devotional') ms = ['devotional', ...ms.filter(m => m !== 'devotional')];
  r.mood = ms[0];
  r.mood2 = ms.find((m, i) => i > 0 && !(m === 'party' && r.mood === 'pumped') && !(m === 'pumped' && r.mood === 'party')) || null;
  r.moods = [r.mood, r.mood2].filter(Boolean);
  r.energy = r.energy ?? 3;
  r.vibe = VIBE(r);
  shapeLog.scenesBefore += r.scenes.length;
  const ok = r.scenes.filter(x => !r.avoid.includes(x) && (FIT[x] ? FIT[x](r) : true));
  const fb = ['drinks-late', 'drive-solo', 'gf-missing', 'sleep', 'parents', 'rain', 'morning', 'temple', 'focus', 'drive-group', 'house-party'].filter(x => !r.avoid.includes(x) && FIT[x](r)).slice(0, 1);
  const cand = new Set(ok.length ? ok : fb);
  if (r.kind !== 'devotional' && ['peaceful', 'romantic', 'nostalgic', 'reflective', 'longing'].includes(r.mood) && ((r.energy ?? 3) <= 2 && ['melody', 'chill', 'jazz', 'indie', 'instrumental', 'classical', 'sufi', 'trippy', 'reggae', 'pop', 'folk'].includes(r.vibe) || (r.energy ?? 3) === 3 && ['chill', 'reggae', 'jazz', 'trippy'].includes(r.vibe))) cand.add('river');
  const kept = [...cand].map((x, i) => [x, sceneFit(r, x, ok.includes(x)), i]).sort((p, q) => q[1] - p[1] || p[2] - q[2]).slice(0, 3).map(x => x[0]);
  shapeLog.scenesDropped += r.scenes.length - kept.filter(x => r.scenes.includes(x)).length;
  r.scenes = kept;
}
const FAITH = [
  ['sikh', /guru nanak|waheguru|gurbani|shabad|gurudwara|mool mantar|ik onkar|ek onkar|\blaavan\b|\bsikh/i],
  ['buddhist', /\bbuddh|dhamma|\bbodhi/i],
  ['jain', /\bjain|navkar|namokar/i],
  ['christian', /jesus|yeshu|\bchrist\b|\bhymn|worship|hallelujah|halleluyah|gospel|\bchurch/i],
  ['muslim', /allah|prophet|nasheed|\bnaat\b|qawwali|tala'?a al-?badru|\bmaula|\bmawla|khwaja|tajdar|nizamuddin|ya rasul|salawat|\bsallim|\bsufi\b|\bnabi\b/i],
  ['hindu', /murugan|ayyappa|\bshiva|\bsiva\b|sivoham|krishna|\brama\b|raama|ganesh|ganapati|vinayag|\bdevi\b|amman|lakshmi|durga|vishnu|venkatesw|perumal|hanuman|sai baba|mookambika|\bsurya\b|stotr|mantra|bhajan|suprabhatam|chalisa|kavasam|aarti|sahasranama|sabarimal|saranam|\bnamah|guruvayur|govinda|narayana|\bom\b|\bram\b|\bsiya\b|janani|\bhari|pooja|\bpuja\b|nadanam|thalli maata/i]
];
const faithOf = r => {
  if (r.kind !== 'devotional' && r.mood !== 'devotional' && r.mood2 !== 'devotional') return null;
  const hit = t => { const m = FAITH.find(([, re]) => re.test(t)); return m ? m[0] : null; };
  return hit(String(r.deity || '')) || hit([r.title, r.genre, r.note].filter(Boolean).join(' '));
};
for (const r of out) r.faith = faithOf(r);
for (const r of out) if (r.faith && !r.scenes.includes('temple') && !r.avoid.includes('temple')) r.scenes = [...r.scenes.slice(0, 2), 'temple'];
const CAP = { singers: 4, md: 2, lyricists: 3 };
const JUNK = /^(except|all tracks|various|n\/a)|\bexcept\b|\ball tracks\b|, \d+ songs?|^\W|^\d+$/i;
const NAMEFIX = { 'M. M. Keeravani.': 'M. M. Keeravani', 'Hema chandra': 'Hemachandra', 'SIMHA': 'Simha', 'DIVINE': 'Divine', 'the Wailers': 'The Wailers', 'Shankar Ehsaan Loy': 'Shankar-Ehsaan-Loy', 'Roop Kumar Rathod': 'Roopkumar Rathod', 'Vijaynarain': 'Vijay Narain', 'Sam C S': 'Sam C. S.', 'OfRo': 'ofRO' };
const tidyName = n => {
  const c = n.replace(/([a-z])([A-Z][a-z]+ [A-Z])/g, '$1|$2').split('|')[0].replace(/\s*\([^)]*\)\s*$/, '').replace(/[\u2013\u2014]/g, '-').replace(/[\u2018\u2019"]/g, "'").replace(/\b([A-Z])\.\s*(?=[A-Z])/g, '$1. ').replace(/\s+/g, ' ').trim();
  return NAMEFIX[c] || c;
};
const tidyFilm = (r) => {
  let f = (r.film || '').replace(/\s*\((?:[^()]*\b(?:album|composition|soundtrack|film|song|single)\b[^()]*)\)\s*$/i, '').trim();
  if (!f) return null;
  const kf = key(f);
  if (kf === key(r.title)) return r.kind === 'film' ? f : null;
  if (r.singers.some(x => kf === key(x) || (key(x).length > 3 && kf.includes(key(x))))) return null;
  return f;
};
for (const r of out) {
  r.more = {};
  for (const role of ['singers', 'md', 'lyricists']) {
    let a = (r[role] || []).map(tidyName).filter(n => n && !JUNK.test(n) && n.length <= 40);
    a = a.filter((n, i) => a.indexOf(n) === i);
    if (a.length > CAP[role]) { r.more[role] = a.slice(CAP[role]); a = a.slice(0, CAP[role]); }
    r[role] = a;
  }
  if (r.director) r.director = tidyName(r.director);
  r.film = tidyFilm(r);
  if (!Object.keys(r.more).length) delete r.more;
}
for (const r of out) {
  const t = new Set(r.tags || []);
  if (((r.sing ?? 0) >= 5 && (r.familiar ?? 0) >= 4 || (r.sing ?? 0) >= 4 && (r.familiar ?? 0) >= 5) && r.kind !== 'instrumental' && r.kind !== 'devotional') t.add('singalong');
  if ((r.familiar ?? 3) <= 2 && r.kind !== 'devotional') t.add('deep');
  if (r.vocal === 'duet') t.add('duet');
  if (r.year && r.year <= 1999 && (r.familiar ?? 0) >= 4 && ['film', 'pop'].includes(r.kind)) t.add('throwback');
  if (r.year && r.year >= 2024) t.add('fresh');
  r.tags = [...t];
}
const FROM = { Tamil: 1980, English: 1980, World: 1980, Hindi: 1990, Malayalam: 1990, Telugu: 1990, 'Urdu/Punjabi': 1990 };
const fromFilm = r => r.kind === 'film' || (r.kind === 'devotional' && r.film && (r.director || (r.src || []).some(u => /_film\)|\(film\)|soundtrack/i.test(decodeURIComponent(u)))));
const tooOld = r => {
  if (!r.year || r.tags.some(x => ['jazz', 'reggae', 'trippy', 'fifa12', 'score'].includes(x))) return false;
  if (['English', 'World'].includes(r.lang)) return r.year < FROM[r.lang];
  if (fromFilm(r)) return r.year < (r.lang === 'Tamil' ? 1980 : 1990);
  return !['devotional', 'arabic', 'instrumental'].includes(r.kind) && FROM[r.lang] && r.year < FROM[r.lang];
};
const oldDropped = out.filter(tooOld);
for (const r of oldDropped) out.splice(out.indexOf(r), 1);
console.log('dropped as older than the cut-off', oldDropped.length);
const LORD =['Tamil', 'Telugu', 'Malayalam', 'Hindi', 'Urdu/Punjabi', 'English', 'Arabic', 'World', 'Sanskrit', 'Instrumental'];
out.sort((a, b) => LORD.indexOf(a.lang) - LORD.indexOf(b.lang) || (a.year || 0) - (b.year || 0));
{ const seen = new Set(); for (let i = out.length - 1; i >= 0; i--) { const k = key(out[i].title) + '|' + key(out[i].singers[0] || ''); if (seen.has(k)) out.splice(i, 1); else seen.add(k); } }
fs.writeFileSync('songs.json', JSON.stringify(out, null, 1));
fs.writeFileSync('merge-report.txt', [`in ${rows.length} out ${out.length}`, '', '## merged duplicates', ...merged, '', '## fixes', ...fixLog, '', '## curation', ...curLog].join('\n'));
const by = k => Object.entries(out.reduce((m, r) => ([].concat(r[k] ?? 'none').forEach(v => m[v] = (m[v] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`in ${rows.length} out ${out.length} merged ${merged.length}`);
for (const k of ['lang', 'kind', 'check', 'mood', 'mood2', 'vibe', 'theme', 'scenes', 'oneoff']) console.log(k, '|', by(k));
console.log('scenes before', shapeLog.scenesBefore, 'dropped as poor fit', shapeLog.scenesDropped, 'songs with no setting', out.filter(r => !r.scenes.length).length);
