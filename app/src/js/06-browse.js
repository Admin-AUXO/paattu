const KC=new Map();
const kc=s=>{let v=KC.get(s);if(v===undefined){v=key(s);KC.set(s,v)}return v};
const nameHit2=(n,k)=>kc(n).includes(k)||(k.length>=4&&n.split(/[ .-]+/).some(w=>lev1(kc(w),k)));
const fqKey=s=>s._fq||(s._fq=key(s.title+s.film+s.singers.join()));
const tqKey=s=>s._tq||(s._tq=key(s.title+' '+(s.film||'')+' '+s.singers.join(' ')+' '+s.md.join(' ')));
const SORTS={best:(a,b)=>(loved(b)-loved(a))||((b.familiar??3)-(a.familiar??3))||(b.year||0)-(a.year||0),new:(a,b)=>(b.year||0)-(a.year||0),old:(a,b)=>(a.year||0)-(b.year||0),az:(a,b)=>a.title.localeCompare(b.title),calm:(a,b)=>(a.energy??3)-(b.energy??3),lively:(a,b)=>(b.energy??3)-(a.energy??3)};
const facetPass=(s,F,skip,fq)=>(skip==='mood'||!F.mood||s.mood===F.mood||s.mood2===F.mood)&&(skip==='lang'||!F.lang||s.lang===F.lang)&&(skip==='vibe'||!F.vibe||s.vibe===F.vibe)&&(skip==='faith'||!F.faith||s.faith===F.faith)&&(!F.q||fqKey(s).includes(fq));
const TCOLS=[['title','Song',s=>s.title.toLowerCase()],['singer','Singer',s=>(s.singers[0]||'~').toLowerCase()],['md','Composer',s=>(s.md[0]||'~').toLowerCase()],['year','Year',s=>s.year||0],['lang','Lang',s=>s.lang],['mood','Mood',s=>s.mood||''],['energy','Energy',s=>s.energy||0]];
function tableView(){
  const vis=visible(),q=key(st.tq||'');
  let rows=q?vis.filter(s=>tqKey(s).includes(q)):vis.slice();
  const col=TCOLS.find(c=>c[0]===st.ts)||TCOLS[3],dir=st.td===undefined?-1:st.td;
  rows.sort((a,b)=>{const x=col[2](a),y=col[2](b);return (x>y?1:x<y?-1:0)*dir||a.title.localeCompare(b.title)});
  const lim=st.tall?rows.length:120;
  const dec=count(vis,s=>s.year?Math.floor(s.year/10)*10:null).filter(([d])=>d>=1950).sort((a,b)=>a[0]-b[0]),dm=Math.max(...dec.map(d=>d[1]),1);
  const md=count(vis,s=>s.md).slice(0,5),mm=Math.max(...md.map(x=>x[1]),1);
  const mo=count(vis,s=>s.mood).filter(([m])=>MOODS[m]);
  const sh=(c)=>`<th><button data-tsort="${c[0]}" class="${c[0]===col[0]?'on':''}">${c[1]}${c[0]===col[0]?(dir>0?' ▲':' ▼'):''}</button></th>`;
  return `<div class="bar"><button class="back press" data-table="0">${ic('i-back')}Browse</button><span class="pill num" id="cnt"><b>${rows.length}</b> songs</span></div>
  <h1 style="margin:6px 0 4px">Library table</h1>
  <div class="ins"><div class="card"><div class="lbl">By decade</div><div class="hist">${dec.map(([d,n])=>`<button class="hb press" data-facet="era" data-fv="${d}s" style="--v:${n/dm}"><i></i><b>'${String(d).slice(2)}s</b><span class="num">${n}</span></button>`).join('')}</div></div>
  <div class="card"><div class="lbl">Top composers</div>${md.map(([n,c])=>`<button class="hr press" data-facet="md" data-fv="${esc(n)}" style="--v:${c/mm}"><span>${esc(n)}</span><i></i><b class="num">${c}</b></button>`).join('')}</div>
  <div class="card"><div class="lbl">Mood mix</div><div class="mix">${mo.map(([m,c])=>`<i title="${MOODS[m][0]} ${c}" style="--h:${MOODS[m][1]};flex:${c}"></i>`).join('')}</div><div class="legend">${mo.slice(0,5).map(([m,c])=>`<span style="--h:${MOODS[m][1]}"><i></i>${MOODS[m][0]} ${c}</span>`).join('')}</div></div></div>
  <label class="search" style="margin:10px 0">${ic('i-search')}<input id="tq" type="search" placeholder="Filter the table" value="${esc(st.tq||'')}" autocomplete="off" aria-label="Filter table"></label>
  <div id="res"><div class="tblw"><table class="tbl"><thead><tr>${TCOLS.map(sh).join('')}</tr></thead><tbody>${rows.slice(0,lim).map(s=>`<tr><td class="t"><button class="tl" data-song="${s.id}">${esc(s.title)}</button></td><td>${esc(s.singers[0]||'')}</td><td>${esc(s.md[0]||'')}</td><td class="num">${s.year||''}</td><td>${LSHORT[s.lang]||esc(s.lang)}</td><td style="color:hsl(${MOODS[s.mood]?MOODS[s.mood][1]:0} 85% var(--tintL))">${MOODS[s.mood]?MOODS[s.mood][0]:''}</td><td>${ebar(s.energy)}</td></tr>`).join('')}</tbody></table></div>
  ${rows.length>lim?`<button class="btn press" data-tall="1" style="width:100%;margin-top:10px">Show all ${rows.length}</button>`:''}</div>`;
}
function browseView(){
  if(st.table&&!st.facet)return tableView();
  const vis=visible();
  if(st.facet){
    const [r,v]=st.facet,F=st.sf;
    const all=vis.filter(s=>facetMatch(s,r,v));
    const fq=F.q?key(F.q):'',pass=(s,skip)=>facetPass(s,F,skip,fq);
    let list=all.filter(s=>pass(s));
        list=list.sort(SORTS[F.sort||'best']);
    const title=r==='mood'?MOODS[v][0]:r==='vibe'?VIBES[v]:r==='tag'?TAGS[v]:r==='kind'?KINDS[v]:r==='combo'?(()=>{const [m,x]=v.split('|');return MOODS[m][0]+' '+VIBES[x].toLowerCase()})():r==='langera'?v.replace('|',' · '):r==='pack'?PACKS[v].n:r==='dial'?v.split('|').map((x,i)=>i===0&&MOODS[x]?MOODS[x][0]:x).filter(Boolean).join(' · ')||'Everything':v;
    const opts=(k,f,lab)=>{const m=new Map(count(all.filter(s=>pass(s,k)),f));return [...m].slice(0,12).map(([x,n])=>`<button class="chip press" aria-pressed="${F[k]===x}" data-sf="${k}" data-fv="${esc(x)}"${k==='mood'?` style="--h:${MOODS[x][1]}"`:''}>${lab(x)}<span class="n">${n}</span></button>`).join('')};
    const isDev=(r==='mood'||r==='kind')&&v==='devotional',nF=['mood','lang','vibe','faith'].filter(k=>F[k]).length;
    return `<section class="hero" style="--h:${r==='mood'?MOODS[v][1]:220}"><div class="row1"><button class="back press" data-unfacet>${ic('i-back')}Back</button><span class="pill num" id="cnt"><b>${list.length}</b>${list.length<all.length?` of ${all.length}`:''} songs</span></div><div class="hh">${r in ROLES?`${avi(v,'lgv')}`:''}<div style="min-width:0"><h2>${esc(title)}</h2>${r in ROLES?`<span class="role">${ROLES[r]}</span>`:''}</div></div>${(()=>{const ys=all.map(s=>s.year).filter(Boolean),tl=count(all,s=>s.lang)[0],tm=count(all,s=>s.mood).filter(([m])=>MOODS[m])[0],ae=all.reduce((a,s)=>a+(s.energy||3),0)/(all.length||1);const it=[ys.length?[Math.min(...ys)+'–'+Math.max(...ys),'Years']:null,tl?[tl[0],'Mostly']:null,tm?[MOODS[tm[0]][0],'Mood']:null,['●'.repeat(Math.round(ae))+'○'.repeat(5-Math.round(ae)),'Energy']].filter(Boolean);return `<div class="hstat">${it.map(([a,b])=>`<div><b>${esc(a)}</b><span>${b}</span></div>`).join('')}</div>`})()}<div class="facts"><button class="btn main sm press" data-playlist>${ic('i-play')}Play first</button><button class="chip press" data-shufflelist>${ic('i-swap')}Shuffle</button>${r in ROLES?`<button class="chip press" data-hidep="${r}" data-hv="${esc(v)}" aria-label="Hide ${esc(v)}" style="margin-left:auto">${ic('i-x')}Hide</button>`:''}</div></section>
    <div class="sticky-f"><label class="search">${ic('i-search')}<input id="sq" placeholder="Search in ${esc(title)}" value="${esc(F.q||'')}" autocomplete="off" aria-label="Search in this list"></label>
    <div class="fcol" id="fchips"><div class="chips">${opts('mood',s=>[s.mood,s.mood2],x=>MOODS[x][0])}${opts('lang',s=>s.lang,x=>x)}${opts('vibe',s=>s.vibe,x=>VIBES[x]||x)}</div>${isDev?`<div class="chips" role="group" aria-label="Faith">${opts('faith',s=>s.faith,flab)}</div>`:''}
    <div class="chips"><span class="muted" style="font-size:12px;align-self:center">Sort</span>${[['best','Best'],['new','Newest'],['old','Oldest'],['az','A to Z'],['calm','Calmest'],['lively','Liveliest']].map(([k,l])=>`<button class="chip press" aria-pressed="${(F.sort||'best')===k}" data-sort="${k}">${l}</button>`).join('')}${nF||F.q?`<button class="chip press" data-sfclear>Clear</button>`:''}</div></div></div>
    <div class="list" id="res">${list.length?list.map((s,i)=>songRow(s,i)).join(''):'<div class="empty">Nothing matches. Clear a filter to see more.</div>'}</div>`;
  }
  const toks=st.q.trim().split(/\s+/).map(key).filter(x=>x.length>0);
  const rs=store.get('rs',[]);
  let res='';
  if(toks.join('').length>1){
    const hay=s=>s._h||(s._h={t:key(s.title),f:key(s.film||''),p:key([...s.singers,...s.md,...s.heroes,...s.heroines,...s.lyricists,s.director||''].join(' '))});
    const own=[];
    for(const s of vis){const h=hay(s);let ok=true,sc=0;for(const k of toks){if(h.t===k)sc+=6;else if(h.t.startsWith(k))sc+=5;else if(h.t.includes(k))sc+=4;else if(h.f.includes(k))sc+=2.5;else if(h.p.includes(k))sc+=1.5;else{ok=false;break}}if(ok)own.push([s,sc+(loved(s)?.4:0)])}
    own.sort((a,b)=>b[1]-a[1]);
    const seen=new Set(own.map(x=>x[0].id));
    if(own.length<8){ensureFuse();if(window.Fuse){if(!window._fuse||window._fuseN!==vis.length){window._fuse=new Fuse(vis,{keys:[{name:'title',weight:3},{name:'film',weight:1.5},'singers','md','heroes','lyricists'],threshold:.34,ignoreLocation:true});window._fuseN=vis.length}
      for(const r of window._fuse.search(st.q,{limit:30}))if(!seen.has(r.item.id)){own.push([r.item,.5]);seen.add(r.item.id)}}}
    const ppl=new Map(),films=new Map();
    for(const s of vis){for(const [r,n] of people(s)){if(toks.every(k=>nameHit2(n,k))){const e=ppl.get(n)||{n,c:0,r:{}};e.c++;e.r[r]=(e.r[r]||0)+1;ppl.set(n,e)}}if(s.film&&toks.every(k=>hay(s).f.includes(k)))films.set(s.film,(films.get(s.film)||0)+1)}
    const pl=[...ppl.values()].sort((a,b)=>b.c-a.c).slice(0,6),fl=[...films].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const roleOf=e=>Object.entries(e.r).sort((a,b)=>b[1]-a[1])[0][0];
    res=(pl.length||fl.length?`<div class="lbl">Artists and films</div><div class="chips">${pl.map(e=>`<button class="chip press" data-facet="${roleOf(e)}" data-fv="${esc(e.n)}">${esc(e.n)}<span class="n">${ROLES[roleOf(e)]} · ${e.c}</span></button>`).join('')}${fl.map(([n,c])=>`<button class="chip press" data-facet="film" data-fv="${esc(n)}">${esc(n)}<span class="n">Film · ${c}</span></button>`).join('')}</div>`:'')+`<div class="lbl">${own.length} song${own.length===1?'':'s'}</div><div class="list">${own.slice(0,60).map(([s],i)=>songRow(s,i)).join('')||'<div class="empty">No match for "'+esc(st.q)+'". Try fewer words, a film name, or a singer.</div>'}</div>`;
  }
  const fw=(label,r,f,lab,max,hue)=>{const c=count(vis,f).slice(0,max);if(r==='era')c.sort((a,b)=>(parseInt(a[0])||0)-(parseInt(b[0])||0));return c.length?`<div class="facet"><div class="lbl">${label}</div><div class="chips wrap">${c.map(([v,n])=>`<button class="chip press" data-facet="${r}" data-fv="${esc(v)}"${hue?` style="--h:${hue(v)}"`:''}>${hue?'<span class="dot"></span>':''}${lab(v)}<span class="n">${n}</span></button>`).join('')}</div></div>`:''};
  const DL=st.dl||(st.dl={m:'',l:'',e:''});
  const dm=s=>(!DL.m||s.mood===DL.m||s.mood2===DL.m)&&(!DL.l||s.lang===DL.l)&&(!DL.e||s.era===DL.e);
  const dialCard=()=>{const mo=count(vis,s=>s.mood).filter(([m])=>MOODS[m]).slice(0,6),lg=count(vis,s=>s.lang).slice(0,5),er=count(vis,s=>s.era).sort((a,b)=>(parseInt(a[0])||0)-(parseInt(b[0])||0)).slice(-5);const n=vis.filter(dm).length;
    const ch=(k,v,l,h)=>`<button class="chip press dl" data-dl="${k}|${esc(v)}" aria-pressed="${DL[k]===v}"${h!==undefined?` style="--h:${h}"`:''}>${l}</button>`;
    return `<section class="dial"><div class="dq">I want something</div><div class="chips wrap">${mo.map(([m])=>ch('m',m,MOODS[m][0],MOODS[m][1])).join('')}</div><div class="dq">in</div><div class="chips wrap">${lg.map(([l])=>ch('l',l,lgi(l)+esc(l))).join('')}</div><div class="dq">from</div><div class="chips wrap">${er.map(([e])=>ch('e',e,e)).join('')}</div><button class="btn main press dgo" data-dialgo="1" ${n?'':'disabled'}>Show ${n} song${n===1?'':'s'}</button></section>`};
  const bento=()=>{const mo=count(vis,s=>s.mood).filter(([m])=>MOODS[m]),lg=count(vis,s=>s.lang),er=count(vis,s=>s.era).sort((a,b)=>(parseInt(a[0])||0)-(parseInt(b[0])||0)),em=Math.max(...er.map(x=>x[1]),1);const cm=count(vis,s=>s.md).slice(0,5);
    const mt=(x,cls)=>x?`<button class="bt ${cls} press" style="--h:${MOODS[x[0]][1]}" data-facet="mood" data-fv="${x[0]}"><b>${MOODS[x[0]][0]}</b><span class="num">${x[1]} songs</span></button>`:'';
    return `<div class="bento"><div class="bgrid">${mt(mo[0],'big')}${mt(mo[1],'')}${mt(mo[2],'')}</div>
    <div class="bt wide"><div class="mix">${lg.map(([l,c])=>`<i style="--h:${LHUE[l]??200};flex:${c}"></i>`).join('')}</div><div class="chips wrap" style="margin-top:8px">${lg.slice(0,4).map(([l,c])=>`<button class="chip press" data-facet="lang" data-fv="${esc(l)}">${lgi(l)}${esc(l)}<span class="n">${c}</span></button>`).join('')}</div></div>
    <div class="bt wide"><div class="lbl" style="margin:0 0 6px">Era</div><div class="hist" style="height:78px">${er.map(([e,n])=>`<button class="hb press" data-facet="era" data-fv="${esc(e)}" style="--v:${n/em}"><i></i><b>${esc(String(e).replace(/^Before 19([0-9][0-9])$/,'<$1').replace(/^[0-9][0-9]([0-9][0-9])s$/,"'$1s"))}</b></button>`).join('')}</div></div>
    <button class="bt wide row press" data-allpeople><span class="pstack">${cm.map(([n])=>`${avi(n)}`).join('')}</span><span><b>People</b><small>Composers, singers, heroes</small></span>${ic('i-chev')}</button></div>`};
  const moodTiles=()=>{const c=count(vis,s=>s.mood).filter(([v])=>MOODS[v]);return c.length?`<div class="facet"><div class="lbl">Mood</div><div class="mtiles">${c.map(([v,n])=>`<button class="mtile press" style="--h:${MOODS[v][1]}" data-facet="mood" data-fv="${v}"><b>${MOODS[v][0]}</b><span class="num">${n}</span></button>`).join('')}</div></div>`:''};
  const PR=[['md','Composers','md'],['singers','Singers','singers'],['heroes','Heroes','heroes'],['heroines','Heroines','heroines'],['lyricists','Lyricists','lyricists'],['director','Directors','director']];
  const PCOLS=[['name','Name'],['n','Songs'],['top','Best known'],['peak','Peak']];
  const peopleBlock=()=>{
    const cur=PR.find(p=>p[0]===st.bp)||PR[0],m=new Map();
    for(const s of vis)for(const n of (cur[0]==='director'?(s.director?[s.director]:[]):s[cur[2]])){const e=m.get(n)||{n,c:0,d:new Map(),best:null};e.c++;if(s.year){const d=Math.floor(s.year/10)*10;e.d.set(d,(e.d.get(d)||0)+1)}const w=(s.familiar||0)*10+(s.sing||0);if(!e.best||w>e.w){e.best=s;e.w=w}m.set(n,e)}
        const rows=[...m.values()].map(e=>({n:e.n,c:e.c,top:e.best,peak:[...e.d].sort((p,q)=>q[1]-p[1])[0]?.[0]||0}));
    const ps=st.ps||'n',pd=st.pd||(ps==='n'?-1:1),val={name:r=>r.n.toLowerCase(),n:r=>r.c,top:r=>r.top?.title.toLowerCase()||'',peak:r=>r.peak}[ps];
    rows.sort((x,y)=>((val(x)>val(y))-(val(x)<val(y)))*pd||y.c-x.c);
    const shown=rows.slice(0,st.bpall?120:15),mx=Math.max(...rows.map(r=>r.c),1);
    const th=([k,l])=>`<th><button data-psort="${k}" class="${k===ps?'on':''}">${l}${k===ps?(pd>0?' ▲':' ▼'):''}</button></th>`;
    return `<div class="facet"><div class="lbl">People</div><div class="seg pseg">${PR.map(p=>`<button class="press" data-bp="${p[0]}" aria-pressed="${p[0]===cur[0]}">${p[1]}</button>`).join('')}</div>
    <div class="tblw ptbl"><table class="tbl"><thead><tr>${PCOLS.map(th).join('')}</tr></thead><tbody>${shown.map(r=>`<tr><td class="t"><button class="tl pn" data-facet="${cur[0]}" data-fv="${esc(r.n)}">${avi(r.n)}<span>${esc(r.n)}</span></button></td><td><i class="sbar" style="--v:${r.c/mx}" title="${r.c} songs" role="img" aria-label="${r.c} songs"></i></td><td>${r.top?`<button class="tl" data-song="${r.top.id}">${esc(r.top.title)}</button>`:''}</td><td class="num">${r.peak?(r.peak+'s').replace(/^[0-9][0-9]/,"'"):''}</td></tr>`).join('')}</tbody></table></div>
    ${rows.length>15?`<button class="btn press" data-bpall="1" style="width:100%;margin-top:8px">${st.bpall?'Show fewer':'Show all '+rows.length}</button>`:''}</div>`};
  const fs=(label,r,f,lab=v=>esc(v),max=16,hue)=>{const c=count(vis,f).slice(0,max);return c.length?`<div class="facet"><div class="lbl">${label}</div><div class="chips">${c.map(([v,n])=>`<button class="chip press" data-facet="${r}" data-fv="${esc(v)}"${hue?` style="--h:${hue(v)}"`:''}>${hue?'<span class="dot"></span>':''}${lab(v)}<span class="n">${n}</span></button>`).join('')}</div></div>`:''};
  return `<div class="bar"><h1>Browse</h1><span style="display:flex;gap:8px;align-items:center"><button class="chip press" data-table="1">Table</button><span class="pill num"><b>${vis.length}</b> songs</span></span></div>${hiddenNote()}
  <label class="search" style="margin-top:8px">${ic('i-search')}<input id="q" type="search" enterkeyhint="search" placeholder="Song, film, singer or composer" value="${esc(st.q)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Search songs"><button class="clr" id="cq" data-qclear aria-label="Clear search"${st.q?'':' hidden'}>${ic('i-x')}</button></label>
  <div id="res">${!st.q&&rs.length?`<div class="lbl">Recent searches</div><div class="chips">${rs.map(x=>`<button class="chip press" data-rsearch="${esc(x)}">${ic('i-search')}${esc(x)}</button>`).join('')}<button class="chip press" data-rsclear>Clear</button></div>`:''}
  ${res||`${dialCard()}${bento()}<details class="allb" id="allb"><summary>Browse everything</summary>${moodTiles()}${fw('Sound','vibe',s=>s.vibe,v=>VIBES[v]||v,12)}${fw('Collections','tag',s=>s.tags.filter(x=>!VIBES[x]),v=>TAGS[v]||v,14)}${fw('Language','lang',s=>s.lang,v=>lgi(v)+esc(v),10)}${fw('Era','era',s=>s.era,v=>v,8)}${peopleBlock()}</details>`}</div>`;
}

