const SCHEMA=2;
function sanitize(o){
  const r=Object.assign({},DEFAULTS,o&&typeof o==='object'?o:{});
  for(const k of ['langs','kinds','vibes','eras','people','songs','loves'])if(!Array.isArray(r[k]))r[k]=JSON.parse(JSON.stringify(DEFAULTS[k]));
  r.people=r.people.filter(p=>p&&typeof p.n==='string');r.eras=r.eras.filter(e=>/^(d{4}s|Before 1950)$/.test(e));
  for(const k of ['keepUndated','hideUnverified','sacred','oneoffTag'])r[k]=!!r[k];
  r.yearMin=Math.min(YMAX,Math.max(YMIN,+r.yearMin||YMIN));r.yearMax=Math.max(r.yearMin,Math.min(YMAX,+r.yearMax||YMAX));
  if(!PLAYERS[r.player])r.player='spotify';
  r.v=SCHEMA;return r;
}
let S = sanitize(store.get('settings',{}));
const save = ()=>{store.set('settings',S);sync.touch()};
let played = new Set(store.get('played',[]));
const st = {sf:{},tab:'pick',who:store.get('who','me'),occ:null,f:{},q:'',pq:'',facet:null,now:store.get('now',null),queue:[],fresh:-1,recent:store.get('recent',[]),open:store.get('openSecs',['langs'])};

const esc = s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ic = (id,cls='i')=>`<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const people = s=>[...s.singers.map(n=>['singers',n]),...s.md.map(n=>['md',n]),...s.lyricists.map(n=>['lyricists',n]),...s.heroes.map(n=>['heroes',n]),...s.heroines.map(n=>['heroines',n]),...(s.director?[['director',s.director]]:[])];
function hideReason(s){
  if(S.songs.includes(s.id))return 'song';
  if(S.langs.includes(s.lang))return 'language';
  if(S.kinds.includes(s.kind))return 'collection';
  if(S.vibes.includes(s.vibe))return 'sound';
  if(s.era&&S.eras.includes(s.era))return 'era';
  if(s.year?((s.year<S.yearMin&&!(S.yearMin<=YMIN&&s.year<YMIN))||s.year>S.yearMax):!S.keepUndated)return 'year';
  if(S.hideUnverified&&s.check==='unverified')return 'unchecked';
  if(people(s).some(([r,n])=>S.people.some(p=>p.n===n&&(p.r==='any'||p.r===r))))return 'person';
  return null;
}
let visCache=null;
const visible = ()=>visCache||(visCache=SONGS.filter(s=>!hideReason(s)));
const key = s=>(s||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  .replace(/zh/g,'l').replace(/(aa|ah)/g,'a').replace(/ee/g,'i').replace(/oo/g,'u').replace(/([kgtdbpcj])h/g,'$1').replace(/(.)\1+/g,'$1').replace(/w/g,'v').replace(/[td]/g,'t').replace(/[kg]/g,'k').replace(/[bp]/g,'p');
const DAY = new Date().toISOString().slice(0,10);
const lev1=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));return a.length>b.length?a.slice(i+1)===b.slice(i):b.slice(i+1)===a.slice(i)};
const nameHit=(n,k)=>key(n).includes(k)||(k.length>=4&&n.split(/[ .-]+/).some(w=>lev1(key(w),k)));
const memoStore={};
const memoKey=()=>visible().length+'|'+Object.keys(ART).length+'|'+JSON.stringify([S.langs,S.kinds,S.vibes,S.eras,S.yearMin,S.yearMax,S.songs,S.people,S.sacred,S.hideUnverified,S.keepUndated,S.oneoffTag]);
const memo=(k,fn)=>{const mk=memoKey(),m=memoStore[k];if(m&&m.k===mk)return m.v;const v=fn();memoStore[k]={k:mk,v};return v};
const hash = s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const jit = id=>hash(id+DAY)/4294967295;

function base(o){return visible().filter(s=>o.sc.some(x=>s.scenes.includes(x))&&!(S.sacred&&SACRED.includes(o.id)&&s.kind==='devotional'))}
function filtered(o){
  const f=st.f, shift=f.energy==='calmer'?-1:f.energy==='livelier'?1:0;
  const lo=o.e[0]+shift, hi=o.e[1]+shift;
  return base(o).filter(s=>
    (!f.mood||s.mood===f.mood||s.mood2===f.mood)&&(!f.vibe||!f.vibe.length||f.vibe.includes(s.vibe))&&
    (!f.langs||!f.langs.length||f.langs.includes(s.lang))&&
    (!shift||(s.energy>=lo&&s.energy<=hi))&&
    (!f.era||s.era===f.era)&&(!f.md||s.md.includes(f.md))&&(!f.singers||s.singers.includes(f.singers))&&(!f.heroes||s.heroes.includes(f.heroes))&&
    (!f.vocal||s.vocal===f.vocal)&&(!f.tag||s.tags.includes(f.tag))&&(!f.deep||(s.familiar??3)<=3));
}
function score(s,o){
  const e=s.energy??3, eFit=e<o.e[0]?1-(o.e[0]-e)/3:e>o.e[1]?1-(e-o.e[1])/3:1;
  let sc=.35+.25*Math.max(0,eFit)+(o.sc[0]===s.scenes[0]?.1:0);
  if(o.sing)sc+=.12*((s.sing??3)/5);
  if(o.fam)sc+=.1*((s.familiar??3)/5);
  if(s.tags.includes('chart')||s.tags.includes('award'))sc+=.04;
  if(loved(s))sc+=.12;
  sc+=.14*jit(s.id);
  if(played.has(s.id))sc-=.4;
  return sc;
}
const loved = s=>(S.loves||[]).some(n=>s.singers.includes(n)||s.md.includes(n));
const ranked = o=>filtered(o).map(s=>({s,sc:score(s,o)})).sort((a,b)=>b.sc-a.sc);
const count = (arr,f)=>{const m=new Map();for(const x of arr)for(const v of [].concat(f(x)??[]))if(v)m.set(v,(m.get(v)||0)+1);return [...m].sort((a,b)=>b[1]-a[1])};

function buildQueue(o,keep=[]){
  const all=ranked(o);
  const r=all.filter(x=>!played.has(x.s.id)||all.every(y=>played.has(y.s.id)));
  const pool=r.slice(0,24).map(x=>x.s);
  const out=keep.filter(Boolean);
  const films=new Set(out.map(s=>s.film).filter(Boolean)), lead=new Set(out.map(s=>s.singers[0]));
  const bag=pool.filter(s=>!out.includes(s));
  while(out.length<5&&bag.length){
    const w=bag.map((s,i)=>Math.exp(-i/6)*((films.has(s.film)&&s.film)?.08:1)*(lead.has(s.singers[0])?.4:1));
    let t=Math.random()*w.reduce((a,b)=>a+b,0),i=0;while((t-=w[i])>0&&i<w.length-1)i++;
    const s=bag.splice(i,1)[0];out.push(s);if(s.film)films.add(s.film);lead.add(s.singers[0]);
  }
  const arc=o.arc, tgt=k=>arc[Math.min(arc.length-1,Math.round(k*(arc.length-1)/4))];
  const rest=[...out], seq=[];
  for(let k=0;k<out.length;k++){rest.sort((a,b)=>Math.abs((a.energy??3)-tgt(k))-Math.abs((b.energy??3)-tgt(k)));seq.push(rest.shift())}
  return seq;
}
function swap(i){
  const o=OCC.find(x=>x.id===st.occ);
  const cur=st.queue, inQ=new Set(cur.map(s=>s.id));
  const r=ranked(o).map(x=>x.s).filter(s=>!inQ.has(s.id)&&!played.has(s.id));
  const films=new Set(cur.filter((_,j)=>j!==i).map(s=>s.film).filter(Boolean));
  const pick=r.slice(0,20).filter(s=>!films.has(s.film));
  const src=pick.length?pick:r;
  const n=src[Math.floor(Math.random()*Math.min(8,src.length))];
  if(n){st.queue=cur.map((s,j)=>j===i?n:s);st.fresh=i}
}

