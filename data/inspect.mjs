import fs from 'fs';
const dir=process.argv[2];
const rows=fs.readdirSync(dir).filter(f=>/^songs.*\.json$/.test(f)).flatMap(f=>JSON.parse(fs.readFileSync(`${dir}/${f}`,'utf8')).map(s=>({...s,_f:f})));
const key=s=>(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^\p{L}\p{M}\p{N}]/gu,'');
const phon=s=>key(s).replace(/zh/g,'l').replace(/(aa|ah)/g,'a').replace(/ee/g,'i').replace(/oo/g,'u').replace(/([kgtdbpcj])h/g,'$1').replace(/(.)\1+/g,'$1').replace(/w/g,'v').replace(/[td]/g,'t').replace(/[kg]/g,'k').replace(/[bp]/g,'p');
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]};
const list=v=>v==null?[]:Array.isArray(v)?v:[v];
const near=(label,names)=>{const a=[...names];console.log(`\n## near ${label} (${a.length})`);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const x=phon(a[i]),y=phon(a[j]);const w=a[i].split(/[ .]+/).pop().toLowerCase(),z=a[j].split(/[ .]+/).pop().toLowerCase();if(x===y||lev(x,y)<=(Math.min(x.length,y.length)>7?2:1)||(x.length>4&&y.length>4&&(x.includes(y)||y.includes(x)))||(w===z&&w.length>3&&a[i][0]===a[j][0]))console.log(` ${a[i]}  |  ${a[j]}`)}};
const people=new Map();for(const s of rows)for(const r of['singers','md','lyricist','hero','heroine','director'])for(const n of list(s[r])){if(!people.has(n))people.set(n,new Set());people.get(n).add(r)}
console.log('rows',rows.length,'people',people.size);
near('people',people.keys());near('films',new Set(rows.map(s=>s.film).filter(Boolean)));
console.log('\n## compound or odd names');for(const[n,r]of people)if(/[,&;/(]| and | feat|unknown|various|tradition/i.test(n)||n.length>30)console.log(` ${[...r]}: ${n}`);
console.log('\n## title collisions');const t=new Map();for(const s of rows){const k=phon(s.title);t.set(k,[...(t.get(k)||[]),s])}for(const v of t.values())if(v.length>1)console.log(v.map(s=>` ${s.title} / ${s.film} / ${s.year} / ${s._f}`).join('\n'),'\n');
console.log('\n## film credit conflicts');const f=new Map();for(const s of rows)if(s.film){const k=phon(s.film)+s.lang;f.set(k,[...(f.get(k)||[]),s])}for(const v of f.values())for(const r of['year','md','hero','heroine','director']){const u=new Set(v.map(s=>JSON.stringify(s[r]??null)));if(u.size>1)console.log(` ${v[0].film} ${r}: ${[...u].join(' vs ')}`)}
console.log('\n## field gaps');for(const s of rows){const g=[];for(const r of['title','lang','singers','md','year','moods','energy','src'])if(s[r]==null||(Array.isArray(s[r])&&!s[r].length))g.push(r);if(g.length)console.log(` ${s.id} ${s.title}: ${g}`)}
