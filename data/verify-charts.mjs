import fs from 'fs';
import { fetchPages, get, key } from './wiki.mjs';

const file = process.argv[2];
const LISTS = (process.argv[3] || 'List of Billboard Year-End number-one singles and albums').split(';');
await fetchPages(LISTS);
const listText = LISTS.map(t => get(t)?.text || '').join('\n');
const listKeys = new Set([...listText.matchAll(/"([^"\n]{2,80})"/g)].map(m => key(m[1].replace(/\[\[(?:[^|\]]*\|)?|\]\]/g, ''))));
const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
const log = [];
for (const r of rows) {
  if (!(r.tags || []).includes('chart')) continue;
  const inList = listKeys.has(key(r.title));
  const page = r.src ? Object.values({}).length : 0;
  const own = [r.src, r.src2].filter(Boolean).map(u => decodeURIComponent(u.split('/wiki/')[1] || '').replace(/_/g, ' ')).map(t => get(t)?.text || '').join(' ');
  const onPage = /number[- ]one|No\. ?1\b|year-end|topped the/i.test(own);
  if (inList || onPage) { r.check_chart = inList ? 'year-end list' : 'song page'; log.push(`keep ${r.title} (${r.check_chart})`); }
  else { r.tags = r.tags.filter(t => t !== 'chart'); log.push(`DROP chart tag ${r.title}`); }
}
fs.writeFileSync(file, JSON.stringify(rows, null, 1));
console.log(log.filter(l => l.startsWith('DROP')).join('\n'));
console.log('kept', log.filter(l => l.startsWith('keep')).length, 'dropped', log.filter(l => l.startsWith('DROP')).length);
