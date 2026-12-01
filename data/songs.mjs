import fs from 'fs';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const here = fileURLToPath(new URL('.', import.meta.url));
const run = (script, ...args) => execFileSync(process.execPath, [script, ...args], { cwd: here, stdio: 'inherit' });
const [cmd, arg] = process.argv.slice(2);
const lists = () => fs.readdirSync(here).filter(f => /^picks.*\.txt$/.test(f) && !f.endsWith('-log.txt')).sort();
const load = () => JSON.parse(fs.readFileSync(here + 'songs.json', 'utf8'));
const by = (a, f) => Object.entries(a.reduce((m, s) => ([].concat(f(s) ?? 'none').forEach(v => m[v] = (m[v] || 0) + 1), m), {})).sort((x, y) => y[1] - x[1]);

const commands = {
  add() {
    const files = !arg || arg === 'all' ? lists() : [arg];
    for (const f of files) { console.log(`\n# ${f}`); run('picks.mjs', f); }
    commands.build();
  },
  build() {
    run('merge.mjs');
    run('../app/build.mjs');
  },
  check() {
    const a = load();
    run('inspect-songs.mjs');
    const gaps = a.filter(s => s.lang !== 'Instrumental' && !s.singers.length);
    console.log(`\nno singer: ${gaps.length}`, gaps.slice(0, 20).map(s => s.title).join(', '));
    const drops = lists().flatMap(f => fs.existsSync(here + f.replace('.txt', '-log.txt')) ? fs.readFileSync(here + f.replace('.txt', '-log.txt'), 'utf8').split('\n').filter(l => l.startsWith('DROP')) : []);
    console.log(`dropped picks: ${drops.length}`);
  },
  gaps() {
    const [lang = 'Tamil', from = '2000', min = '15'] = process.argv.slice(3);
    const a = load().filter(s => s.lang === lang && (s.year || 0) >= +from);
    console.log(`${lang} from ${from}: ${a.length} songs. Under ${min} are thin:`);
    const MO = ['romantic', 'longing', 'heartbreak', 'happy', 'party', 'pumped', 'peaceful', 'nostalgic', 'reflective', 'devotional'];
    const SO = ['melody', 'indie', 'dance', 'anthem', 'folk', 'gaana', 'rap', 'sufi', 'edm', 'trippy', 'chill', 'jazz', 'reggae', 'instrumental'];
    const SC = ['drive-solo', 'drive-group', 'bike', 'train', 'gf-drive', 'gf-intimate', 'gf-missing', 'drinks-early', 'drinks-peak', 'drinks-late', 'bonfire', 'beach', 'house-party', 'rain', 'morning', 'parents', 'gym', 'focus', 'sleep', 'temple'];
    const cnt = (list, f) => list.map(v => [v, a.filter(s => f(s, v)).length]);
    for (const [label, list, f] of [['mood', MO, (s, v) => s.mood === v || s.mood2 === v], ['sound', SO, (s, v) => s.vibe === v], ['setting', SC, (s, v) => s.scenes.includes(v)]])
      console.log(`${label}: ${cnt(list, f).sort((x, y) => x[1] - y[1]).map(([v, n]) => `${n < +min ? '!' : ''}${v} ${n}`).join(', ')}`);
  },
  stats() {
    const a = load();
    console.log(`${a.length} songs`);
    for (const [k, f] of [['language', s => s.lang], ['check', s => s.check], ['mood', s => s.mood], ['sound', s => s.vibe], ['collection', s => s.tags], ['decade', s => s.decade]])
      console.log(`${k}: ${by(a, f).map(([v, n]) => `${v} ${n}`).join(', ')}`);
    const sc = by(a, s => s.scenes);
    console.log(`settings: ${sc.map(([v, n]) => `${v} ${n}`).join(', ')}`);
  }
};
(commands[cmd] || (() => console.log('usage: node songs.mjs add [list.txt|all] | build | check | stats | gaps [language] [from year] [min]')))();
