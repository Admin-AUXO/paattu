import fs from 'fs';
import { key } from './wiki.mjs';

const a = JSON.parse(fs.readFileSync(new URL('./songs.json', import.meta.url), 'utf8'));
const lev = (x, y) => { let p = [...Array(y.length + 1).keys()]; for (let i = 1; i <= x.length; i++) { const c = [i]; for (let j = 1; j <= y.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] !== y[j - 1])); p = c; } return p[y.length]; };
const roles = new Map();
for (const s of a) for (const r of ['singers', 'md', 'lyricists', 'heroes', 'heroines']) for (const n of s[r]) roles.set(n, (roles.get(n) || new Set()).add(r));
const names = [...roles.keys()], near = [];
for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
  const x = key(names[i].replace(/\b[a-z]{1,2}\.\s*/gi, '')), y = key(names[j].replace(/\b[a-z]{1,2}\.\s*/gi, ''));
  if (x.length > 4 && (x === y || lev(x, y) <= (x.length > 9 ? 2 : 1)) && [...roles.get(names[i])].some(r => roles.get(names[j]).has(r))) near.push(`${names[i]} | ${names[j]}`);
}
console.log(`people ${names.length}; same-role near matches (add real ones to aliases.json):`);
console.log(near.map(x => '  ' + x).join('\n') || '  none');
const t = new Map();
for (const s of a) { const k = key(s.title); t.set(k, [...(t.get(k) || []), s]); }
const coll = [...t.values()].filter(v => v.length > 1 && new Set(v.map(s => s.lang)).size === 1);
console.log(`\nsame title, same language (check they are different songs): ${coll.length}`);
console.log(coll.slice(0, 25).map(v => '  ' + v.map(s => `${s.title} / ${s.film} / ${s.year}`).join('  ||  ')).join('\n'));
