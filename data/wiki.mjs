import fs from 'fs';
import crypto from 'crypto';

const DIR = new URL('./raw/cache/', import.meta.url);
fs.mkdirSync(DIR, { recursive: true });
const cf = t => new URL(crypto.createHash('md5').update(t).digest('hex') + '.json', DIR);
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function fetchPages(titles) {
  const need = [...new Set(titles)].filter(t => t && !fs.existsSync(cf(t)));
  for (let i = 0; i < need.length; i += 20) {
    const ts = need.slice(i, i + 20);
    const u = 'https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&format=json&maxlag=5&titles=' + encodeURIComponent(ts.join('|'));
    let d = null;
    for (let k = 0; k < 6 && !d; k++) {
      try {
        const r = await fetch(u, { headers: { 'User-Agent': 'songdata-research/1.0' } });
        if (r.ok) { const j = await r.json(); if (j.query) d = j; }
      } catch {}
      if (!d) await sleep(5000 * (k + 1));
    }
    if (!d) { console.error('FAILED batch', ts.join(' | ')); continue; }
    const q = d.query, m = {};
    for (const n of [...(q.normalized || []), ...(q.redirects || [])]) m[n.from] = n.to;
    const pages = Object.fromEntries(Object.values(q.pages).map(p => [p.title, p]));
    for (const t of ts) {
      let x = t; for (let k = 0; k < 3; k++) x = m[x] || x;
      const p = pages[x];
      if (!p) continue;
      fs.writeFileSync(cf(t), JSON.stringify({ req: t, title: p.title, missing: 'missing' in p, url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')), text: p.revisions ? p.revisions[0].slots.main['*'] : '' }));
    }
    await sleep(2500);
  }
}
export const get = t => fs.existsSync(cf(t)) ? JSON.parse(fs.readFileSync(cf(t), 'utf8')) : null;

export const clean = s => s == null ? null : s
  .replace(/<ref[^>]*?\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\{\{(?:nowrap|small|lang|transliteration|transl|nobold)\|(?:[a-z-]+\|)?([^{}]*?)\}\}/gi, '$1')
  .replace(/\{\{(?:hlist|ubl|plainlist|unbulleted list|flatlist)\s*\|?/gi, '').replace(/\{\{[^{}]*\}\}/g, '')
  .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<br\s*\/?>/gi, ', ')
  .replace(/\n\s*\*\s*/g, ', ').replace(/\}\}/g, '').replace(/\s+/g, ' ').replace(/^[\s,*|]+|[\s,*|]+$/g, '');

export const key = s => (s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '')
  .replace(/zh/g, 'l').replace(/(aa|ah)/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([kgtdbpcjs])h/g, '$1').replace(/(.)\1+/g, '$1').replace(/w/g, 'v').replace(/[td]/g, 't').replace(/[kg]/g, 'k').replace(/[bp]/g, 'p').replace(/y/g, 'i').replace(/[ae]$/, '');

export function infobox(t) {
  const o = {};
  for (const f of ['director', 'starring', 'music', 'released', 'artist', 'composer', 'lyricist', 'writer', 'label']) {
    const m = t.match(new RegExp('\\|\\s*' + f + '\\s*=\\s*([\\s\\S]*?)(?=\\n\\s*\\|\\s*[\\w ]+\\s*=|\\n\\}\\})', 'i'));
    if (m) o[f] = clean(m[1]);
  }
  const y = (t.match(/\|\s*released\s*=[^\n]*?(1[89]\d\d|20[0-2]\d)/i) || t.match(/film date\|(\d{4})/i) || [])[1];
  o.year = y ? +y : null;
  return o;
}

export function tracks(t) {
  const out = [];
  for (const m of t.matchAll(/\{\{\s*Track ?list(?:ing)?\s*\n([\s\S]*?)\n\}\}/gi)) {
    const b = m[1];
    const def = {};
    for (const f of ['all_lyrics', 'all_music', 'all_writing']) { const x = b.match(new RegExp('\\|\\s*' + f + '\\s*=\\s*((?:\\[\\[[^\\]]*\\]\\]|\\{\\{[^}]*\\}\\}|[^\\n|])*)')); if (x) def[f] = clean(x[1]); }
    const nums = [...new Set([...b.matchAll(/\|\s*title(\d+)\s*=/g)].map(x => +x[1]))].sort((a, b) => a - b);
    for (const n of nums) {
      const g = f => { const x = b.match(new RegExp('\\|\\s*' + f + n + '\\s*=\\s*((?:\\[\\[[^\\]]*\\]\\]|\\{\\{[^}]*\\}\\}|[^\\n|])*)')); return x ? clean(x[1]) : null; };
      out.push({ title: g('title'), singers: g('extra'), lyricist: g('lyrics') || g('writer') || def.all_lyrics || def.all_writing || null, music: g('music') || def.all_music || null });
    }
  }
  for (const m of t.matchAll(/\{\|[^\n]*\n([\s\S]*?)\n\|\}/g)) {
    const b = m[1];
    const hm = b.match(/^([\s\S]*?)\n\|-/);
    if (!hm || !/!.*(song|title|track)/i.test(hm[1])) continue;
    const hdr = hm[1].split(/!!|\n!|^!/).map(x => clean(x.replace(/^[^|]*\|(?!\|)/, ''))?.toLowerCase()).filter(Boolean);
    const col = re => hdr.findIndex(h => re.test(h));
    const ci = { title: col(/song|title|track/), singers: col(/singer|artist|vocal|performer/), lyricist: col(/lyric|writer/) };
    const lead = hdr[0] && /^(no|#|s\.? ?no|sl|sr)/.test(hdr[0]) ? 1 : 0;
    for (const r of b.split(/\n\|-[^\n]*/).slice(1)) {
      const c = r.replace(/^\s*\n?/, '').split(/\|\||\n\|(?!-)|\n!|!!/).map(x => clean(x.replace(/^\s*[|!]/, '').replace(/^[^|\[\]{}]*?style=[^|]*\|/, ''))).filter(x => x);
      const num = /^\d+\.?$/.test(c[0] || '') ? 1 : 0;
      const at = i => i >= 0 ? (c[i + num - lead] ?? null) : null;
      out.push({ title: at(ci.title), singers: at(ci.singers), lyricist: at(ci.lyricist) });
    }
  }
  for (const m of t.matchAll(/^#\s*"?([^"\n]{2,60})"?\s*[–—-]\s*([^\n]{3,160})$/gm)) out.push({ title: clean(m[1]), singers: clean(m[2].replace(/\(.*?\)/g, '')), lyricist: null });
  return out.filter(x => x.title && !/^\d+:\d+$/.test(x.title));
}

export function match(list, song) {
  const ks = key(song);
  let best = null, bs = 0;
  for (const tr of list) {
    const kt = key(tr.title.replace(/"/g, ''));
    if (!kt) continue;
    let s = 0;
    if (kt === ks) s = 3; else if ((kt.includes(ks) && ks.length > 3) || (ks.includes(kt) && kt.length > 4)) s = 2;
    if (s > bs) { bs = s; best = tr; }
  }
  if (best && best.singers && /^[\d:. ]+$/.test(best.singers)) best = { ...best, singers: null };
  return best ? { ...best, score: bs } : null;
}

export const filmName = t => (t || '').replace(/ \((?:[^()]*\s)?song\)$/i, '').replace(/ \((\d{4} )?(Indian |Tamil |Telugu |Malayalam |Hindi )?(film|soundtrack|album)\)$/, '').replace(/ \(soundtrack\)$/, '');
