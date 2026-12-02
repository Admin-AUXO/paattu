let nowQ=null;
function homeView(){
  const vis=visible().length;
  const occs=OCC.filter(o=>o.who.includes(st.who));
  const rec=st.recent.map(id=>OCC.find(o=>o.id===id)).filter(Boolean).slice(0,3);
  const sg=suggest(),so=sg&&OCC.find(o=>o.id===sg.id),nq=so?buildQueue(so,[],{},rng(hash(so.id+'|'+DAY+'|'+st.who))):[],top=nq.slice(0,4);nowQ=so?{id:so.id,q:nq}:null;
  return `<div class="bar"><div class="brand"><h1>Paattu</h1><span class="mini-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div><span style="display:flex;gap:8px;align-items:center"><button class="ib press" data-gosearch aria-label="Search songs">${ic('i-search')}</button><span class="pill num"><b>${vis}</b> songs</span></span></div>${hiddenNote()}
  <div class="seg" role="group" aria-label="Who's with you" style="margin-top:8px">${Object.entries(WHO).map(([k,v])=>`<button class="press" aria-pressed="${st.who===k}" data-who="${k}">${v}</button>`).join('')}</div>
  ${so&&top.length?`<section class="now" style="--h:${hueOf(top[0])}">
    <div class="mosaic" aria-hidden="true">${top.map(s=>cover(s)).join('')}</div>
    <div class="nowtxt"><span class="eyebrowless">${esc(sg.why)}</span><b>${so.n}</b><span class="muted num" style="font-size:12px">${base(so).length} songs · energy ${so.e[0]}–${so.e[1]}</span></div>
    <div class="nowacts"><button class="btn main press" data-occ="${so.id}">Start</button><a class="ib go press" href="${openUrl(top[0])}" target="_blank" rel="noopener" data-open="${top[0].id}" aria-label="Play ${esc(top[0].title)} now">${ic('i-play')}</a></div>
  </section>`:''}
  ${(()=>{const ids=[...played].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([id])=>SONG_BY_ID.get(id)).filter(s=>s&&!hideReason(s)).slice(0,8);return ids.length?`<div class="lbl">Played recently</div><div class="shelf rec">${ids.map(s=>`<button class="coll press" data-quick="${s.id}" aria-label="Play ${esc(s.title)} again">${cover(s,'cv big')}<b>${esc(s.title)}</b><span class="muted">${esc(s.singers[0]||'')}</span></button>`).join('')}</div>`:''})()}
  ${packsRow()}
  <div class="lbl">Pick a setting</div>
  <div class="grid">${occs.map(o=>{const n=base(o).length;return `<button class="tile press${n?'':' dim'}" data-occ="${o.id}" style="--h:${WHOHUE[st.who]}"><span class="ic">${ic('s-'+o.id)}</span><b>${o.n}</b><span class="meta">${arcSvg(o.arc)}<span class="num">${n}</span></span></button>`}).join('')}</div>
  ${(S.loves||[]).length?`<div class="lbl">Your artists</div><div class="shelf">${S.loves.map(n=>{const ss=visible().filter(s=>s.singers.includes(n)||s.md.includes(n));if(!ss.length)return '';const four=pick4(ss,new Set());const r=ss.some(s=>s.md.includes(n))?'md':'singers';return `<button class="coll press" data-facet="${r}" data-fv="${esc(n)}">${ART['@'+n]?`<span class="mosaic sm solo" aria-hidden="true">${avi(n,'solo')}</span>`:`<span class="mosaic sm" aria-hidden="true">${four.map(s=>cover(s)).join('')}</span>`}<b>${esc(n)}</b><span class="muted num">${ss.length} songs</span></button>`}).join('')}</div>`:''}
  <div class="lbl">Start from a mood</div>
  <div class="chips wrap">${count(visible(),s=>s.mood).map(([m,n])=>`<button class="chip press" data-facet="mood" data-fv="${m}" style="--h:${MOODS[m][1]}"><span class="dot"></span>${MOODS[m][0]}<span class="n">${n}</span></button>`).join('')}</div>
  <div class="lbl">Collections</div>
  <div class="shelf">${memo('coll',()=>{const used=new Set();return count(visible(),s=>s.tags).filter(([t])=>TAGS[t]).map(([t,n])=>{const four=pick4(visible().filter(s=>s.tags.includes(t)),used);return `<button class="coll press" data-facet="tag" data-fv="${t}"><span class="mosaic sm" aria-hidden="true">${four.map(s=>cover(s)).join('')}</span><b>${TAGS[t]}</b><span class="muted num">${n} songs</span></button>`}).join('')})}</div>`;
}
const rank4=s=>(ART[s.id]?0:1e6)+jit(s.id);
function top4(list,skip){const b=[];for(const s of list){if(skip(s))continue;const r=rank4(s);let i=b.length;while(i>0&&b[i-1][0]>r)i--;if(i<4){b.splice(i,0,[r,s]);if(b.length>4)b.pop()}}return b.map(x=>x[1])}
function pick4(list,used){const fresh=top4(list,s=>used.has(s.id));if(fresh.length<4){const f=new Set(fresh);fresh.push(...top4(list,s=>f.has(s)).slice(0,4-fresh.length))}fresh.forEach(s=>used.add(s.id));return fresh}
function suggest(){
  const d=new Date(),h=d.getHours(),wk=d.getDay()===0||d.getDay()===6,day=d.toLocaleDateString('en-GB',{weekday:'long'});
  const part=h<5?'Late night':h<11?'Morning':h<16?'Afternoon':h<20?'Evening':'Night';
  const R={
    me:h<5||h>=22?'sleep':h<10?(wk?'morning':'train'):h<17?'focus':h<20?'bike':'night-drive',
    her:h>=21||h<4?'gf-intimate':h<11?'rain':h<18?'gf-drive':'gf-drive',
    friends:h<17?'highway':h<20?'drinks-early':h<23?'drinks-peak':'drinks-late',
    family:h<11?(wk?'morning':'temple'):h<18?'parents':'party'
  };
  const id=R[st.who];const o=OCC.find(x=>x.id===id);
  if(!o||!base(o).length){const alt=OCC.filter(x=>x.who.includes(st.who)).find(x=>base(x).length);return alt?{id:alt.id,why:`${day} ${part.toLowerCase()}`}:null}
  return {id,why:`${day} ${part.toLowerCase()}`};
}

const FLABEL = {mood:'Mood',vibe:'Sound',langs:'Language',energy:'Energy',era:'Era',md:'Music director',singers:'Singer',heroes:'Hero',vocal:'Voice',tag:'Collection',deep:'Deep cuts',faith:'Faith',qf:'Quick filter'};
const VOCAL = {male:'Male',female:'Female',duet:'Duet',group:'Group',none:'No vocals'};
function fval(k,v){return k==='mood'?MOODS[v][0]:k==='vibe'?VIBES[v]:k==='tag'?TAGS[v]:k==='vocal'?VOCAL[v]:k==='deep'?'Deep cuts':k==='faith'?flab(v):k==='qf'?QF[v][0]:k==='energy'?(v==='calmer'?'Calmer':'Livelier'):v}
function activeList(){const out=[];for(const [k,v] of Object.entries(st.f)){if(!v||(Array.isArray(v)&&!v.length))continue;for(const x of [].concat(v))out.push([k,x])}return out}
function countsFor(o,k,f){const save=st.f[k];st.f[k]=null;const n=filtered(o);st.f[k]=save;return new Map(count(n,f))}
function chips(o,k,all,f,lab,multi){
  const c=countsFor(o,k,f),cur=st.f[k];
  return all.map(v=>{const n=c.get(v)||0,on=multi?(cur||[]).includes(v):cur===v;
    return `<button class="chip press" aria-pressed="${on}" ${!n&&!on?'disabled':''} data-fk="${k}" data-fv="${esc(v)}"${multi?' data-multi="1"':''}${k==='mood'?` style="--h:${MOODS[v][1]}"`:''}>${on?ic('i-check','i ck'):k==='mood'?'<span class="dot"></span>':''}${lab(v)}<span class="n">${n}</span></button>`}).join('');
}
const qfFor=o=>(QFSET[o.id]||[]).filter(id=>id!=='soft'||(o.e[0]<=2&&o.e[1]>2));
function qfCount(o,id){const save=st.f.qf,cur=save||[];st.f.qf=cur.includes(id)?cur:[...cur,id];const n=filtered(o).length;st.f.qf=save;return n}
const faithsIn=o=>{const b=base(o);return Object.keys(FAITHS).filter(k=>b.some(s=>s.faith===k))};
function quickRow(o){
  const fk=o.id==='temple'?faithsIn(o):[],ids=qfFor(o),cur=st.f.qf||[];
  const fc=fk.length>1?chips(o,'faith',fk,s=>s.faith,flab,true):'';
  const qc=ids.map(id=>{const on=cur.includes(id),n=qfCount(o,id);return `<button class="chip press" aria-pressed="${on}" ${!n&&!on?'disabled':''} data-fk="qf" data-fv="${id}" data-multi="1">${on?ic('i-check','i ck'):''}${QF[id][0]}<span class="n">${n}</span></button>`}).join('');
  return fc||qc?`<div class="chips qrow" role="group" aria-label="Quick filters">${fc}${qc}</div>`:'';
}
function blocking(o){let best=null;for(const [k,v] of activeList()){const save=st.f[k];st.f[k]=Array.isArray(save)?save.filter(x=>x!==v):null;const n=filtered(o).length;st.f[k]=save;if(!best||n>best[2])best=[k,v,n]}return best}
function wave(o,fl){
  const N=26,a=o.arc,c=count(fl,s=>s.mood).slice(0,3).map(x=>MOODS[x[0]][1]);if(!c.length)c.push(220);
  return `<div class="wave" aria-hidden="true">${Array.from({length:N},(_,k)=>{const p=k/(N-1)*(a.length-1),j=Math.floor(p),f=p-j,v=a[j]+(a[Math.min(j+1,a.length-1)]-a[j])*f;const h=c[Math.floor(k/N*c.length)];return `<i style="--v:${Math.round(14+v*9+((hash(o.id+k)%7)-3))}px;--h:${h};--k:${k}"></i>`}).join('')}</div>`;
}
function occView(){
  const o=OCC.find(x=>x.id===st.occ);
  const b=base(o), fl=filtered(o);
  if(!st.queue.length||st.queue.some(s=>!fl.includes(s))){let keep=st.queue.filter(s=>fl.includes(s));if(!st.queue.length){st.skip=new Set();if(nowQ&&nowQ.id===o.id)keep=nowQ.q.filter(s=>fl.includes(s));nowQ=null}st.queue=buildQueue(o,keep)}
  const act=activeList();
  const blk=!fl.length&&act.length?blocking(o):null;
  const langs=count(fl,s=>s.lang).slice(0,3).map(([l])=>LSHORT[l]).join(' · ');
  return `<section class="hero">${wave(o,fl)}
    <div class="row1"><button class="back press" data-home>${ic('i-back')}All settings</button><span class="pill num"><b>${fl.length}</b>${fl.length<b.length?` of ${b.length}`:''} songs</span></div>
    <h2>${o.n}</h2>
    <div class="facts"><span>Energy ${o.e[0]}–${o.e[1]}</span>${langs?`<span>· ${langs}</span>`:''}${o.sing?'<span>· singalong</span>':''}</div>
  </section>${hiddenNote()}
  ${act.length?`<div class="applied" aria-label="Applied filters">${act.map(([k,v])=>`<button class="chip press" aria-pressed="true" data-rm="${k}" data-fv="${esc(v)}"${k==='mood'?` style="--h:${MOODS[v][1]}"`:''} aria-label="Remove ${esc(FLABEL[k])} ${esc(fval(k,v))}">${esc(fval(k,v))}${ic('i-x')}</button>`).join('')}<button class="chip press" data-resetf>Clear all</button></div>`:''}
  ${st.queue.length?`<section class="queue" aria-label="Up next"><div class="qhead"><h3><span class="mini-eq" aria-hidden="true"><i></i><i></i><i></i></span>Up next</h3><button class="chip press" data-requeue>${ic('i-swap')}New five</button></div>
  ${store.get('hinted',false)?'':`<div class="qtip">${ic('i-swipe')}Swipe right to play, left to swap, hold for details<button data-hinted aria-label="Dismiss tip">${ic('i-x')}</button></div>`}
  ${st.queue.map((s,i)=>`<div class="sw" data-r="Play" data-l="Swap"><div class="qi${i===0?' first':''}${st.fresh===i?' fresh':''}" data-qi="${i}" style="--h:${hueOf(s)}"><span class="n">${i+1}</span>${cover(s)}<button class="body" data-song="${s.id}"><span class="t">${esc(s.title)}</span><span class="s">${subHtml(s)}</span></button><span class="acts"><button class="ib press" data-swap="${i}" aria-label="Swap ${esc(s.title)}">${ic('i-swap')}</button><a class="ib go press" href="${openUrl(s)}" target="_blank" rel="noopener" data-open="${s.id}" aria-label="Play ${esc(s.title)} on ${PLAYERS[S.player].n}">${ic('i-play')}</a></span></div></div>`).join('')}</section>`
  :`<div class="empty">No song fits all of these filters.${blk?`<button class="btn press" data-rm="${blk[0]}" data-fv="${esc(blk[1])}">Remove ${esc(fval(blk[0],blk[1]))} to see ${blk[2]} songs</button>`:''}</div>`}
  <div class="listhead"><h3>All that fit</h3><span class="muted num" style="font-size:12.5px">${fl.length} songs, best first</span></div>
  <div class="list">${ranked(o).slice(0,120).map((x,i)=>songRow(x.s,i)).join('')}</div>`;
}
function dockView(){
  const o=OCC.find(x=>x.id===st.occ);
  const n=activeList().filter(([k])=>k!=='mood'&&k!=='energy'&&k!=='qf'&&!(o.id==='temple'&&k==='faith')).length;
  return `<div><div class="chips" role="group" aria-label="Mood">${chips(o,'mood',Object.keys(MOODS).filter(m=>base(o).some(s=>s.mood===m||s.mood2===m)),s=>[s.mood,s.mood2],v=>MOODS[v][0],false)}</div>
  ${quickRow(o)}
  <div class="line"><button class="fbtn press" data-tune>${ic('i-filter')}Filters${n?`<span class="c">${n}</span>`:''}</button><div class="seg" role="group" aria-label="Energy">${[['calmer','Calmer'],['','As set'],['livelier','Livelier']].map(([k,v])=>`<button class="press" aria-pressed="${(st.f.energy||'')===k}" data-energy="${k}">${v}</button>`).join('')}</div></div></div>`;
}
function tuneSheet(){
  const o=OCC.find(x=>x.id===st.occ);const b0=base(o);
  const sec=(label,k,all,f,lab,multi,open)=>{if(!all.length)return '';const cur=st.f[k];const sel=[].concat(cur||[]).filter(Boolean);
    return `<div class="secw${sel.length?' mod':''}"><details class="sec"${open||sel.length?' open':''}><summary>${label}<span class="v">${sel.length?esc(sel.map(v=>fval(k,v)).join(', ')):'Any'}${ic('i-chev')}</span></summary><div class="in"><div class="chips wrap">${chips(o,k,all,f,lab,multi)}</div></div></details>${sel.length?`<button class="rs press" data-fclear="${k}" aria-label="Clear ${label}">Clear</button>`:''}</div>`};
  const top=(k,f,max=14)=>{const c=[...countsFor(o,k,f)].slice(0,max).map(x=>x[0]);const cur=st.f[k];if(cur&&!c.includes(cur))c.unshift(cur);return c};
  const n=filtered(o).length;
  return `<div class="grab"></div><div class="bar"><h2>Filters</h2><span class="pill num"><b>${n}</b> songs</span></div>
  <div class="setnote"><span>${SONGS.length-visible().length?`Settings already hide <b class="num">${SONGS.length-visible().length}</b> songs everywhere. These filters are just for now.`:'These filters are just for now. Settings hide songs everywhere.'}</span><button data-tab="settings">Change</button></div>
  ${sec('Sound','vibe',Object.keys(VIBES).filter(v=>!S.vibes.includes(v)&&b0.some(s=>s.vibe===v)),s=>s.vibe,v=>VIBES[v],true,true)}
  ${sec('Language','langs',LANGS.filter(l=>!S.langs.includes(l)&&b0.some(s=>s.lang===l)),s=>s.lang,v=>v,true,true)}
  ${sec('Collection','tag',Object.keys(TAGS).filter(v=>b0.some(s=>s.tags.includes(v))),s=>s.tags,v=>TAGS[v],false,false)}
  ${faithsIn(o).length>1?sec('Faith','faith',faithsIn(o),s=>s.faith,flab,true,o.id==='temple'):''}
  ${sec('Voice','vocal',Object.keys(VOCAL).filter(v=>b0.some(s=>s.vocal===v)),s=>s.vocal,v=>VOCAL[v],false)}
  ${sec('Era','era',top('era',s=>s.era,20),s=>s.era,v=>esc(v),false)}
  ${sec('Music director','md',top('md',s=>s.md),s=>s.md,v=>esc(v),false)}
  ${sec('Singer','singers',top('singers',s=>s.singers),s=>s.singers,v=>esc(v),false)}
  ${sec('Hero on screen','heroes',top('heroes',s=>s.heroes),s=>s.heroes,v=>esc(v),false)}
  <details class="sec"><summary>Familiarity<span class="v">${st.f.deep?'Deep cuts':'Any'}${ic('i-chev')}</span></summary><div class="in"><button class="opt" data-fk="deep" data-fv="1" aria-pressed="${!!st.f.deep}"><span class="l">Deep cuts only<small>Leave out the songs everyone knows</small></span><span class="sw-ui"></span></button></div></details>
  <div class="foot"><button class="btn press" data-resetf>Reset</button><button class="btn main press" data-close>Show ${n} songs</button></div>`;
}


const packsRow=()=>memo('packs',packsRaw);
function packsRaw(){const vis=visible();return '<div class="packs">'+Object.entries(PACKS).map(([k,p])=>{const l=vis.filter(p.test);if(l.length<12)return '';const four=pick4(l,new Set());return `<button class="pack press" style="--h:${p.h}" data-facet="pack" data-fv="${k}"><span class="pcov" aria-hidden="true">${four.slice(0,3).map(s=>cover(s)).join('')}</span><b>${p.n}</b><span>${p.sub}</span><em class="num">${l.length}</em></button>`}).join('')+'</div>'}
