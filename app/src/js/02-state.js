const SCHEMA=2;
const DAYMS=864e5;
function sanitize(o){
  const r=Object.assign({},DEFAULTS,o&&typeof o==='object'?o:{});
  for(const k of ['langs','kinds','vibes','eras','people','songs','loves','faiths'])if(!Array.isArray(r[k]))r[k]=JSON.parse(JSON.stringify(DEFAULTS[k]));
  r.people=r.people.filter(p=>p&&typeof p.n==='string');r.faiths=r.faiths.filter(k=>FAITHS[k]);r.eras=r.eras.filter(e=>/^(\d{4}s|Before 1950)$/.test(e));
  for(const k of ['keepUndated','hideUnverified','sacred','oneoffTag'])r[k]=!!r[k];
  r.yearMin=Math.min(YMAX,Math.max(YMIN,+r.yearMin||YMIN));r.yearMax=Math.max(r.yearMin,Math.min(YMAX,+r.yearMax||YMAX));
  if(!PLAYERS[r.player])r.player='spotify';
  r.v=SCHEMA;return r;
}
let S = sanitize(store.get('settings',{}));
const save = ()=>{store.set('settings',S);sync.touch()};
class Played extends Map{add(id,t=Date.now()){return this.set(id,t)}}
function normPlayed(raw){
  const m=new Played(),now=Date.now();
  const put=(id,t)=>{t=+t;if(typeof id==='string'&&t>0&&t>(m.get(id)||0))m.set(id,t)};
  if(raw instanceof Set)raw=[...raw];
  if(Array.isArray(raw))raw.forEach((x,i)=>Array.isArray(x)?put(x[0],x[1]):put(x,now-3*DAYMS-(raw.length-i)*6e4));
  else if(raw instanceof Map)raw.forEach((t,id)=>put(id,t));
  else if(raw&&typeof raw==='object')for(const k in raw)put(k,raw[k]);
  return m.size>2000?new Played([...m].sort((a,b)=>b[1]-a[1]).slice(0,2000)):m;
}
let played = normPlayed(store.get('played',{}));
let playedClear = +store.get('playedClear',0)||0;
const playedJSON=()=>Object.fromEntries(played);
const savePlayed=()=>{store.set('played',playedJSON());store.set('playedClear',playedClear)};
function clearPlayed(){played=new Played();playedClear=Date.now();savePlayed()}
function mergePlayed(raw,clearedAt=0){
  playedClear=Math.max(playedClear,+clearedAt||0);
  const m=normPlayed(played);for(const [id,t] of normPlayed(raw))if(t>(m.get(id)||0))m.set(id,t);
  for(const [id,t] of m)if(t<=playedClear)m.delete(id);
  played=normPlayed(m);savePlayed();
}
const recency=id=>{const t=played.get(id);return t?1.2*Math.exp(-Math.max(0,Date.now()-t)/DAYMS/14):0};
const st = {sf:{},tab:'pick',who:store.get('who','me'),occ:null,f:{},q:'',pq:'',facet:null,now:store.get('now',null),queue:[],skip:new Set(),fresh:-1,recent:store.get('recent',[]),open:store.get('openSecs',['langs'])};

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
  if(s.faith&&S.faiths.includes(s.faith))return 'faith';
  if(S.hideUnverified&&s.check==='unverified')return 'unchecked';
  if(people(s).some(([r,n])=>S.people.some(p=>p.n===n&&(p.r==='any'||p.r===r))))return 'person';
  return null;
}
let visCache=null;
const visible = ()=>visCache||(visCache=SONGS.filter(s=>!hideReason(s)));
const SONG_BY_ID = new Map(SONGS.map(s=>[s.id,s]));
const key = s=>(s||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  .replace(/zh/g,'l').replace(/(aa|ah)/g,'a').replace(/ee/g,'i').replace(/oo/g,'u').replace(/([kgtdbpcj])h/g,'$1').replace(/(.)\1+/g,'$1').replace(/w/g,'v').replace(/[td]/g,'t').replace(/[kg]/g,'k').replace(/[bp]/g,'p');
const DAY = (d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate())(new Date());
const lev1=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));return a.length>b.length?a.slice(i+1)===b.slice(i):b.slice(i+1)===a.slice(i)};
const nameHit=(n,k)=>key(n).includes(k)||(k.length>=4&&n.split(/[ .-]+/).some(w=>lev1(key(w),k)));
const memoStore={};
const artReady=()=>{for(const k in ART)return 1;return 0};
const memoKey=()=>visible().length+'|'+artReady()+'|'+JSON.stringify([S.langs,S.kinds,S.vibes,S.eras,S.yearMin,S.yearMax,S.songs,S.people,S.faiths,S.sacred,S.hideUnverified,S.keepUndated,S.oneoffTag]);
const memo=(k,fn)=>{const mk=memoKey(),m=memoStore[k];if(m&&m.k===mk)return m.v;const v=fn();memoStore[k]={k:mk,v};return v};
const hash = s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const jitC = new Map();
const jit = id=>{let v=jitC.get(id);if(v===undefined){v=hash(id+DAY)/4294967295;jitC.set(id,v)}return v};
const rng = seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}};

function base(o){return visible().filter(s=>o.sc.some(x=>s.scenes.includes(x))&&!(S.sacred&&SACRED.includes(o.id)&&s.kind==='devotional'))}
const winOf = (o,f)=>{const sh=f.energy==='calmer'?-1:f.energy==='livelier'?1:0;return [o.e[0]+sh,o.e[1]+sh,sh]};
const arcAt = (o,k,sh)=>Math.min(5,Math.max(1,o.arc[Math.min(o.arc.length-1,Math.round(k*(o.arc.length-1)/4))]+sh));
function filtered(o,f=st.f){
  const [lo,hi]=winOf(o,f);
  return base(o).filter(s=>{const e=s.energy??3;return e>=lo&&e<=hi&&
    (!f.mood||s.mood===f.mood||s.mood2===f.mood)&&(!f.vibe||!f.vibe.length||f.vibe.includes(s.vibe))&&
    (!f.langs||!f.langs.length||f.langs.includes(s.lang))&&
    (!f.era||s.era===f.era)&&(!f.md||s.md.includes(f.md))&&(!f.singers||s.singers.includes(f.singers))&&(!f.heroes||s.heroes.includes(f.heroes))&&
    (!f.vocal||s.vocal===f.vocal)&&(!f.tag||s.tags.includes(f.tag))&&(!f.deep||(s.familiar??3)<=3)&&
    (!f.faith||!f.faith.length||f.faith.includes(s.faith))&&(!f.qf||!f.qf.length||f.qf.every(id=>QF[id]&&QF[id][1](s)))});
}
function score(s,o,f=st.f){
  const [lo,hi]=winOf(o,f), e=s.energy??3, eFit=e<lo?1-(lo-e)/3:e>hi?1-(e-hi)/3:1;
  let sc=.35+.25*Math.max(0,eFit)+(o.sc[0]===s.scenes[0]?.1:0);
  if(o.sing)sc+=.12*((s.sing??3)/5);
  if(o.fam)sc+=.1*((s.familiar??3)/5);
  if(s.tags.includes('chart')||s.tags.includes('award'))sc+=.04;
  if(loved(s))sc+=.12;
  sc+=.14*jit(s.id);
  return sc-recency(s.id);
}
const loved = s=>(S.loves||[]).some(n=>s.singers.includes(n)||s.md.includes(n));
const ranked = (o,f=st.f)=>filtered(o,f).map(s=>({s,sc:score(s,o,f),L:loved(s)})).sort((a,b)=>b.sc-a.sc);
const count = (arr,f)=>{const m=new Map();for(const x of arr)for(const v of [].concat(f(x)??[]))if(v)m.set(v,(m.get(v)||0)+1);return [...m].sort((a,b)=>b[1]-a[1])};

const TEMP=.12;
function drawSlot(cands,o,k,chosen,f,rand,excl){
  const t=arcAt(o,k,winOf(o,f)[2]);
  const films=new Set(chosen.map(s=>s.film).filter(Boolean)),lead=new Set(chosen.map(s=>s.singers[0]).filter(Boolean));
  const lc={};let nl=0,lp=0;for(const s of chosen){lc[s.lang]=(lc[s.lang]||0)+1;if(loved(s))nl++}
  for(const x of cands)if(x.L)lp++;
  const cap=lp*2>=cands.length?5:Math.max(2,Math.ceil(5*lp/cands.length));
  const newFilm=x=>!(x.s.film&&films.has(x.s.film)),langOk=x=>(lc[x.s.lang]||0)<3;
  let list=[];
  for(const ok of [x=>newFilm(x)&&langOk(x)&&(!x.L||nl<cap),x=>newFilm(x)&&langOk(x),newFilm,()=>true]){list=cands.filter(x=>!excl.has(x.s.id)&&ok(x));if(list.length)break}
  if(!list.length)return null;
  const top=list.reduce((m,x)=>Math.max(m,x.sc),-Infinity);
  let best=null,bk=-Infinity;
  for(const x of list){
    const w=Math.exp((x.sc-top)/TEMP)*Math.exp(-1.3*Math.abs((x.s.energy??3)-t))*(x.s.singers[0]&&lead.has(x.s.singers[0])?.4:1);
    const kk=Math.log(1-rand())/w;if(kk>bk){bk=kk;best=x}
  }
  return best;
}
function buildQueue(o,keep=[],f=st.f,rand=Math.random){
  const all=ranked(o,f),out=keep.filter(Boolean).slice(0,5),excl=new Set(out.map(s=>s.id));
  for(let k=out.length;k<Math.min(5,all.length);k++){const x=drawSlot(all,o,k,out,f,rand,excl);if(!x)break;out.push(x.s);excl.add(x.s.id)}
  return out;
}
function swap(i){
  const o=OCC.find(x=>x.id===st.occ),cur=st.queue,out=cur[i];if(!o||!out)return;
  const f=st.f,all=ranked(o,f),chosen=cur.filter((_,j)=>j!==i),inQ=new Set(cur.map(s=>s.id));
  let n=drawSlot(all,o,i,chosen,f,Math.random,new Set([...inQ,...st.skip]));
  if(!n)n=drawSlot(all,o,i,chosen,f,Math.random,inQ);
  if(n){st.skip.add(out.id);st.queue=cur.map((s,j)=>j===i?n.s:s);st.fresh=i}
}
