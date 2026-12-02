const SEC = {
  langs:{label:'Languages',keys:['langs']},
  time:{label:'Years and eras',keys:['yearMin','yearMax','keepUndated','eras']},
  sounds:{label:'Sounds',keys:['vibes']},
  kinds:{label:'Collections',keys:['kinds','sacred']},
  faiths:{label:'Faiths',keys:['faiths']},
  people:{label:'Artists',keys:['people','loves']},
  hidden:{label:'Hidden songs',keys:['songs']},
  play:{label:'Playback',keys:['player']},
  quality:{label:'Credit checks',keys:['hideUnverified','oneoffTag']}
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const secMod=id=>!!SEC[id]&&SEC[id].keys.some(k=>!same(S[k],DEFAULTS[k]));
function resetKeys(keys,label){
  const snap=JSON.stringify(S);
  for(const k of keys)S[k]=JSON.parse(JSON.stringify(DEFAULTS[k]));
  save();render();
  toast(`${label} reset`,()=>{S=JSON.parse(snap);save();render()});
}
const sameSet=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
const only=(...ls)=>{const off=()=>LANGS.filter(l=>!ls.includes(l));return [()=>sameSet(S.langs,off()),on=>{S.langs=on?[]:off()}]};
const PRESETS = [
  ['tamil','Tamil only','Language',...only('Tamil')],
  ['south','South Indian','Language',...only('Tamil','Telugu','Malayalam')],
  ['tamil-en','Tamil + English','Language',...only('Tamil','English')],
  ['hindi-en','Hindi + English','Language',...only('Hindi','English')],
  ['2000s','2000 onwards','Time',()=>S.yearMin===2000&&S.yearMax===YMAX,on=>{S.yearMin=on?YMIN:2000;S.yearMax=YMAX}],
  ['2015','2015 onwards','Time',()=>S.yearMin===2015&&S.yearMax===YMAX,on=>{S.yearMin=on?YMIN:2015;S.yearMax=YMAX}],
  ['classics','Up to 1999','Time',()=>S.yearMax===1999&&S.yearMin===YMIN,on=>{S.yearMax=on?YMAX:1999;S.yearMin=YMIN}],
  ['nodev','No devotional','Content',()=>S.kinds.includes('devotional'),on=>{S.kinds=on?S.kinds.filter(k=>k!=='devotional'):[...S.kinds,'devotional']}],
  ['nochant','Songs with vocals','Content',()=>S.kinds.includes('instrumental')&&S.kinds.includes('devotional'),on=>{S.kinds=on?S.kinds.filter(k=>k!=='instrumental'&&k!=='devotional'):[...new Set([...S.kinds,'instrumental','devotional'])]}],
  ['checked','Checked credits only','Content',()=>S.hideUnverified,on=>{S.hideUnverified=!on}]
];
function settingsView(){
  const vis=visible();
  const reasons=count(SONGS,s=>hideReason(s));
  const eras=count(SONGS,s=>s.era).sort((a,b)=>(parseInt(a[0])||0)-(parseInt(b[0])||0));
  const byLang=LANGS.map(l=>[l,SONGS.filter(s=>s.lang===l).length,vis.filter(s=>s.lang===l).length]).filter(x=>x[1]);
  const pct=y=>((y-YMIN)/(YMAX-YMIN)*100).toFixed(2)+'%';
  const RSN={langs:['language'],time:['era','year'],sounds:['sound'],kinds:['collection'],faiths:['faith'],people:['person'],hidden:['song'],quality:['unchecked']};
  const hbObj=Object.fromEntries(count(SONGS,s=>hideReason(s)));
  const imp=id=>(RSN[id]||[]).reduce((a,r)=>a+(hbObj[r]||0),0);
  const KW={langs:'language tamil hindi english telugu malayalam arabic',time:'year era decade old new 2000s 90s',sounds:'sound genre vibe edm rock melody dance rap',faiths:'faith religion hindu islam muslim christian sikh buddhist jain devotional prayer',kinds:'collection film pop devotional score album',people:'artist singer composer actor hero lyricist director people love hide',hidden:'hidden songs',play:'player spotify youtube music playback app',sync:'sync backup code device',quality:'quality unverified credits unchecked'};
  const ssq=(st.ss||'').trim().toLowerCase();
  const sec=(id,title,summary,body)=>ssq&&!(title+' '+(KW[id]||'')).toLowerCase().includes(ssq)?'':`<div class="secw${secMod(id)?' mod':''}"><details class="sec" data-sec="${id}"${st.open.includes(id)||ssq?' open':''}><summary>${title}${secMod(id)?'<i class="moddot" title="Changed from default"></i>':''}<span class="v">${imp(id)?`<span class="imp">hides ${imp(id)}</span>`:summary}${ic('i-chev')}</span></summary><div class="in">${body}</div></details>${secMod(id)?`<button class="rs press" data-secreset="${id}" aria-label="Reset ${SEC[id].label}">Reset</button>`:''}</div>`;
  const togg=(attr,list,on)=>`<div class="toggles">${list.map(([k,l,n,sub])=>n?`<button class="tg press" ${attr}="${esc(k)}" aria-pressed="${!on.includes(k)}"><span class="l">${l}<small>${sub||n+' songs'}</small></span><span class="sw-ui"></span></button>`:'').join('')}</div>`;
  const opt=(id,label,on,desc)=>`<button class="opt" data-opt="${id}" aria-pressed="${!!on}"><span class="l">${label}${desc?`<small>${desc}</small>`:''}</span><span class="sw-ui"></span></button>`;
  const ph=st.pq.trim().length>1?(()=>{const q=key(st.pq);const m=new Map();for(const s of SONGS)for(const [r,n] of people(s))if(key(n).includes(q)){const k=n;const e=m.get(k)||{n,roles:new Set(),c:0};e.roles.add(r);e.c++;m.set(k,e)}return [...m.values()].sort((a,b)=>b.c-a.c).slice(0,6)})():[];
  const FAITHN=Object.keys(FAITHS).map(k=>[k,SONGS.filter(s=>s.faith===k).length]).filter(x=>x[1]);
  const langOn=byLang.filter(([l])=>!S.langs.includes(l)).length;
  return `<div class="bar"><h1>Settings</h1><span class="pill num"><b>${vis.length}</b> of ${SONGS.length} on</span></div>
  <div class="sumcard" style="margin-top:8px">
    <div class="bar"><div><span class="big num">${vis.length}</span> <span class="muted">songs on</span></div>${reasons.length?`<button class="btn press" id="reset">Show everything</button>`:''}</div>
    <div class="stack" role="img" aria-label="Songs on by language">${byLang.map(([l,n,v])=>`<i style="--h:${LHUE[l]};flex:${v} 0 0"></i>`).join('')}<i class="off" style="flex:${SONGS.length-vis.length} 0 0"></i></div>
    <div class="legend">${byLang.filter(x=>x[2]).map(([l,n,v])=>`<span style="--h:${LHUE[l]}"><i></i>${l} ${v}</span>`).join('')}</div>
    ${reasons.length?`<div class="chips wrap" style="margin-top:9px">${reasons.map(([r,n])=>`<span class="chip" style="min-height:26px;font-size:12px">${n} hidden by ${r}</span>`).join('')}</div>`:''}
  </div>
  <label class="search" style="margin-top:8px">${ic('i-search')}<input id="ss" type="search" placeholder="Find a setting: year, artist, player" value="${esc(st.ss||'')}" autocomplete="off" aria-label="Find a setting"></label>
  <div class="presets pg">${['Language','Time','Content'].map(g=>`<div class="pgrp"><span>${g}</span><div class="prow">${PRESETS.filter(p=>p[2]===g).map(([id,l,,is])=>`<button class="chip press" data-preset="${id}" aria-pressed="${is()}">${is()?ic('i-check','i ck'):''}${l}</button>`).join('')}</div></div>`).join('')}</div>
  <div id="res"><div class="panel">
  ${sec('langs','Languages',`${langOn} of ${byLang.length} on`,togg('data-hlang',byLang.map(([l,n,v])=>[l,lgi(l)+l,n,`${n} songs`]),S.langs))}
  ${sec('time','Years and eras',`${S.yearMin}–${S.yearMax}${S.eras.length?`, ${S.eras.length} eras off`:''}`,`
    <div class="years num"><span id="ya">${S.yearMin}</span><span id="yb">${S.yearMax}</span></div>
    <div class="dual" style="--a:${pct(S.yearMin)};--b:${pct(S.yearMax)}"><span class="track"></span><span class="fill"></span><input type="range" id="ymin" min="${YMIN}" max="${YMAX}" value="${S.yearMin}" aria-label="From year"><input type="range" id="ymax" min="${YMIN}" max="${YMAX}" value="${S.yearMax}" aria-label="To year"></div>
    ${opt('undated','Keep songs with no year',S.keepUndated)}
    <div class="lbl" style="margin:4px 0 0">Eras</div>
    ${togg('data-hera',eras.map(([e,n])=>[e,esc(e),n]),S.eras)}`)}
  ${sec('sounds','Sounds',`${Object.keys(VIBES).filter(k=>SONGS.some(s=>s.vibe===k)&&!S.vibes.includes(k)).length} on`,togg('data-hvibe',Object.entries(VIBES).map(([k,l])=>[k,l,SONGS.filter(s=>s.vibe===k).length]),S.vibes))}
  ${sec('kinds','Collections',`${Object.keys(KINDS).length-S.kinds.length} on`,togg('data-hkind',Object.entries(KINDS).map(([k,l])=>[k,l,SONGS.filter(s=>s.kind===k).length]),S.kinds)+opt('sacred','Keep devotional songs out of parties',S.sacred,'Applies to first round, full swing, last call, house party, bonfire, getaway, beach, gym and low light'))}
  ${FAITHN.length?sec('faiths','Faiths',`${FAITHN.filter(([k])=>!S.faiths.includes(k)).length} of ${FAITHN.length} on`,togg('data-hfaith',FAITHN.map(([k,n])=>[k,flab(k),n,`${n} devotional songs`]),S.faiths)):''}
  ${sec('people','Artists and people',`${(S.loves||[]).length} loved · ${S.people.length} hidden`,`
    <label class="search">${ic('i-search')}<input id="pq" placeholder="Find a singer, composer or actor" value="${esc(st.pq)}" autocomplete="off" aria-label="Find a person"></label>
    <div id="pres">${ph.map(p=>`<div class="person-hit"><span>${esc(p.n)}<small>${[...p.roles].map(r=>ROLES[r]).join(', ')} · ${p.c} songs</small></span><span style="display:flex;gap:6px"><button class="btn press" data-love="${esc(p.n)}" aria-pressed="${(S.loves||[]).includes(p.n)}">${(S.loves||[]).includes(p.n)?'Loved':'Love'}</button><button class="btn press" data-hidep="any" data-hv="${esc(p.n)}">Hide</button></span></div>`).join('')}</div>
    ${(S.loves||[]).length?`<div class="lbl" style="margin:4px 0 0">Artists you love, ranked higher</div><div class="chips wrap">${S.loves.map(n=>`<button class="chip press" aria-pressed="true" data-love="${esc(n)}" style="--h:36">${esc(n)}${ic('i-x')}</button>`).join('')}</div>`:''}
    ${S.people.length?`<div class="lbl" style="margin:4px 0 0">Hidden</div><div class="chips wrap">${S.people.map((p,i)=>`<button class="chip press" data-unp="${i}" aria-label="Show ${esc(p.n)} again">${esc(p.n)}${ic('i-x')}</button>`).join('')}</div>`:''}`)}
  ${sec('hidden','Hidden songs',S.songs.length?`${S.songs.length} hidden`:'None',S.songs.length?`<div class="chips wrap">${S.songs.map(id=>SONGS.find(s=>s.id===id)).filter(Boolean).map(s=>`<button class="chip press" data-unsong="${s.id}">${esc(s.title)}${ic('i-x')}</button>`).join('')}</div>`:'<p class="muted" style="margin:0;font-size:13px">Open a song and tap Hide song.</p>')}
  </div>
  <div class="panel">
  ${sec('play','Playback',PLAYERS[S.player].n,`<div class="seg">${Object.entries(PLAYERS).map(([k,p])=>`<button class="press" data-player="${k}" aria-pressed="${S.player===k}">${p.n}</button>`).join('')}</div>
    <button class="btn press" id="clearplayed">Clear play history (${played.size})</button>`)}
  ${sec('sync','Sync',sync.on?(sync.space?({idle:'Ready',saving:'Saving',ok:'Up to date',error:'Offline'}[sync.state]):'Off'):'Hosted site only',syncBody())}
  ${sec('quality','Credit checks',S.hideUnverified?'Checked only':'All songs',opt('unver','Hide songs with unchecked credits',S.hideUnverified,`${SONGS.filter(s=>s.check==='unverified').length} songs`)+opt('oneofftag','Mark one-off hits in lists',S.oneoffTag))}
  </div></div>`;
}
function hiddenNote(){
  const n=SONGS.length-visible().length;if(!n)return '';
  const why=count(SONGS,s=>hideReason(s)).map(([r])=>r).slice(0,3).join(', ');
  return `<button class="hnote press" data-tab="settings">${ic('i-sliders')}<span>Settings hide <b class="num">${n}</b> songs (${why})</span>${ic('i-chev')}</button>`;
}

document.addEventListener('click',e=>{const t=e.target.closest('[data-hfaith]');if(t){S.faiths=toggleIn(S.faiths,t.dataset.hfaith);save();render();return}const o=e.target.closest('[data-occ]');if(o){const k='f.'+o.dataset.occ,f=store.get(k,{});if(f.qf){delete f.qf;store.set(k,f)}}});
