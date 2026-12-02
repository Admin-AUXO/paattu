import {fileURLToPath} from 'url';import fs from 'fs';import vm from 'vm';
const R=fileURLToPath(new URL('../../../../',import.meta.url));
const songs=JSON.parse(fs.readFileSync(R+'data/songs.json','utf8'));
let seed=12345;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const store={};
const ctx={window:{__SONGS:songs},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},ART:{},sync:{touch(){}},Math:Object.create(Math),console};
ctx.Math.random=rnd;
vm.createContext(ctx);
const src=fs.readFileSync(R+'app/src/js/01-data.js','utf8')+'\n'+fs.readFileSync(R+'app/src/js/02-state.js','utf8');
const probe=`
globalThis.api={Played,OCC,WHO,base,filtered,ranked,buildQueue,swap,score,loved,st,S,get played(){return played},set played(v){played=v},visible,sanitize,hideReason,SONGS};
`;
vm.runInContext(src+probe,ctx);
const A=ctx.api;const {OCC,WHO,base,ranked,buildQueue,st}=A;
const pct=(a,b)=>b?(100*a/b).toFixed(0)+'%':'-';
const out=[];const P=(...x)=>{const l=x.join(' ');out.push(l);console.log(l)};
const arcT=(arc,k)=>arc[Math.min(arc.length-1,Math.round(k*(arc.length-1)/4))];
P('settings fixed: loves=',A.S.loves.join(', '),'| songs',songs.length,'| visible',A.visible().length);
P('');
P('setting|who|pool|films|top-lang mix|pool<5?|energy dist pool 1..5|arc|slot MAE|dup-film queues/50|distinct songs/50 builds|cov of pool|top5 share of picks|top10 share|loved in Q vs pool|top-lang share Q vs pool');
const rows=[];
for(const o of OCC){
  const pool=base(o);st.f={};
  const films=new Set(pool.map(s=>s.film).filter(Boolean)).size;
  const lc={};pool.forEach(s=>lc[s.lang]=(lc[s.lang]||0)+1);
  const lm=Object.entries(lc).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([l,n])=>l.slice(0,3)+pct(n,pool.length)).join(' ');
  const ed=[1,2,3,4,5].map(e=>pool.filter(s=>(s.energy??3)===e).length);
  const rk=ranked(o).map(x=>x.s.id);const top5=new Set(rk.slice(0,5)),top10=new Set(rk.slice(0,10));
  const freq={};let dup=0,mae=0,maeN=0,picks=0,t5=0,t10=0,lovedQ=0,langQ={};
  for(let i=0;i<50;i++){
    const q=buildQueue(o,[]);
    if(new Set(q.map(s=>s.film).filter(Boolean)).size<q.filter(s=>s.film).length)dup++;
    q.forEach((s,k)=>{freq[s.id]=(freq[s.id]||0)+1;picks++;if(top5.has(s.id))t5++;if(top10.has(s.id))t10++;if(A.loved(s))lovedQ++;langQ[s.lang]=(langQ[s.lang]||0)+1;mae+=Math.abs((s.energy??3)-arcT(o.arc,k));maeN++});
  }
  const topLang=Object.entries(lc).sort((a,b)=>b[1]-a[1])[0];
  const lovedPool=pool.filter(A.loved).length;
  const row={id:o.id,who:o.who.join('/'),pool:pool.length,films};
  rows.push(row);
  P([o.id,o.who.join('/'),pool.length,films,lm,pool.length<5?'THIN':pool.length<24?'<24':'',ed.join('/'),o.arc.join(''),(mae/maeN).toFixed(2),dup,Object.keys(freq).length,pct(Object.keys(freq).length,pool.length),pct(t5,picks),pct(t10,picks),pct(lovedQ,picks)+' vs '+pct(lovedPool,pool.length),pct(langQ[topLang[0]]||0,picks)+' vs '+pct(topLang[1],pool.length)+' '+topLang[0].slice(0,3)].join(' | '));
}
P('');P('=== Queue always-play-through: play all 5 each time, count queues until pool used, short queues, and repeats (no reset in between) ===');
for(const o of OCC){
  const pool=base(o);if(!pool.length)continue;
  A.played=new A.Played();st.f={};const seen=new Set();let n=0,short=[],rep=0,resetAt=null;
  for(let i=0;i<Math.ceil(pool.length/5)+4&&i<80;i++){
    const q=buildQueue(o,[]);n++;
    if(q.length<5)short.push(q.length);
    for(const s of q){if(seen.has(s.id)&&resetAt==null)resetAt=n;seen.add(s.id);A.played.add(s.id)}
    if(resetAt!=null&&n>resetAt+1)break;
  }
  P(o.id,'pool',pool.length,'queues',n,'short queues',JSON.stringify(short),'first repeat at queue',resetAt,'unique heard',seen.size);
}
A.played=new A.Played();
P('');P('=== Energy window extremes: filtered counts per shift ===');
for(const o of OCC){
  const c=[];for(const sh of [undefined,'calmer','livelier']){st.f={energy:sh};c.push(sh||'set',A.filtered(o).length)}
  const pool=base(o);const out0=pool.filter(s=>(s.energy??3)<o.e[0]||(s.energy??3)>o.e[1]).length;
  P(o.id,'e',o.e.join('-'),c.join(' '),'| pool songs outside set window (still shown "As set"):',out0,pct(out0,pool.length));
}
st.f={};
P('');P('=== Score spread: how much of top-24 is determined by each term (mean over pools) ===');
{
  let shareLove=0,n=0;for(const o of OCC){const r=ranked(o).slice(0,24);if(!r.length)continue;shareLove+=r.filter(x=>A.loved(x.s)).length/r.length;n++}
  P('avg share of loved artists in top-24:',(100*shareLove/n).toFixed(0)+'% ; loved share of all visible:',pct(A.visible().filter(A.loved).length,A.visible().length));
}
P('');P('=== Day-to-day stability of top-24 (jitter keyed on date) ===');
P('(jitter amplitude .14 vs loved .12, eFit .25 => top set changes slowly; see ranks)');
P('');P('=== Era sanitize bug ===');
P('sanitize({eras:["1990s","Before 1950"]}).eras =',JSON.stringify(A.sanitize({eras:['1990s','Before 1950']}).eras));
P('');P('=== Swap after pool exhausted ===');
{const o=OCC.find(x=>x.id==='gym');const pool=base(o);A.played=new A.Played(pool.map(s=>[s.id,Date.now()]));st.occ='gym';st.f={};st.queue=buildQueue(o,[]);const before=st.queue.map(s=>s.id).join();A.swap(0);P('gym pool',pool.length,'all played; queue built',st.queue.length,'; swap changed queue:',before!==st.queue.map(s=>s.id).join());}
{const o=OCC.find(x=>x.id==='gym');const pool=base(o);A.played=new A.Played(pool.slice(0,pool.length-3).map(s=>[s.id,Date.now()]));st.f={};const q=buildQueue(o,[]);P('gym with only 3 unplayed -> queue length',q.length,'(pool',pool.length,')')}
{const o=OCC.find(x=>x.id==='gym');A.played=new A.Played();st.occ='gym';st.f={};st.queue=buildQueue(o,[]);const seenSw=new Set();let back=0;const orig=st.queue[0].id;for(let i=0;i<40;i++){A.swap(0);if(st.queue[0].id===orig)back++}P('swap slot0 40 times: original song returned',back,'times; slot energy after swaps varies (swap ignores arc)')}
{const o=OCC.find(x=>x.id==='gym');A.played=new A.Played();st.f={};const t=new Set();let first=null,same=0;for(let i=0;i<50;i++){const q=buildQueue(o,[]);const id=q.map(s=>s.id).sort().join();if(id===first)same++;first??=id;}P('gym: identical 5-set as the first build across 50 builds:',same)}

function loadAt(day,loves){
  const RealDate=Date;
  const c={window:{__SONGS:songs},localStorage:{getItem:()=>null,setItem(){}},ART:{},sync:{touch(){}},Math:Object.create(Math),console,
    Date:class extends RealDate{constructor(...a){if(a.length)super(...a);else super(day+'T12:00:00Z')}}};
  c.Math.random=rnd;vm.createContext(c);
  vm.runInContext(src+probe+(loves===false?'S.loves=[];':''),c);return c.api;
}
P('');P('=== Day-to-day top-24 overlap (same setting, 2 dates) and top-24 composition with loves off ===');
const d1=loadAt('2026-12-01'),d2=loadAt('2026-12-02'),nl=loadAt('2026-12-01',false);
for(const id of ['night-drive','gym','drinks-peak','party','drinks-late','river','temple','beach']){
  const o1=d1.OCC.find(x=>x.id===id);d1.st.f={};d2.st.f={};nl.st.f={};
  const a=new Set(d1.ranked(o1).slice(0,24).map(x=>x.s.id)),b=d2.ranked(d2.OCC.find(x=>x.id===id)).slice(0,24).map(x=>x.s.id);
  const ov=b.filter(x=>a.has(x)).length;
  const t=nl.ranked(nl.OCC.find(x=>x.id===id)).slice(0,24);const lg={};t.forEach(x=>lg[x.s.lang]=(lg[x.s.lang]||0)+1);
  const t0=d1.ranked(o1).slice(0,24);const lg0={};t0.forEach(x=>lg0[x.s.lang]=(lg0[x.s.lang]||0)+1);
  P(id,'top24 overlap day1/day2:',ov+'/24','| langs in top24 with loves:',JSON.stringify(lg0),'| without loves:',JSON.stringify(lg));
}
{const a=d1.SONGS;P('songs with scenes>3:',a.filter(s=>s.scenes.length>3).length,'| songs with empty scenes:',a.filter(s=>!s.scenes.length).length)}
