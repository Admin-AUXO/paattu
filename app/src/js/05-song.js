function facetMatch(s,r,v){
  if(r==='mood')return s.mood===v||s.mood2===v;
  if(r==='vibe')return s.vibe===v;
  if(r==='tag')return s.tags.includes(v);
  if(r==='era')return s.era===v;
  if(r==='kind')return s.kind===v;
  if(r==='lang')return s.lang===v;
  if(r==='director')return s.director===v;
  if(r==='film')return s.film===v;
  if(r==='combo'){const [m,x]=v.split('|');return (s.mood===m||s.mood2===m)&&s.vibe===x}
  if(r==='langera'){const [l,e]=v.split('|');return s.lang===l&&s.era===e}
  if(r==='pack')return PACKS[v].test(s);
  if(r==='dial'){const [m,l,e]=v.split('|');return (!m||s.mood===m||s.mood2===m)&&(!l||s.lang===l)&&(!e||s.era===e)}
  return (s[r]||[]).includes(v);
}
function keepGoing(s){
  const vis=visible(),c=(r,v)=>vis.filter(x=>x.id!==s.id&&facetMatch(x,r,v)).length;
  const out=[],add=(r,v,l,pri)=>{const n=c(r,v);if(n>=1&&!out.some(o=>o.r===r&&o.v===v))out.push({r,v,l,n,pri})};
  if(s.singers[0])add('singers',s.singers[0],`More by ${s.singers[0]}`,1);
  if(s.film&&s.kind==='film')add('film',s.film,`From ${s.film}`,2);
  if(s.heroes[0])add('heroes',s.heroes[0],`${s.heroes[0]} songs`,3);
  if(s.md[0]&&s.md[0]!==s.singers[0])add('md',s.md[0],`${s.md[0]}'s music`,4);
  if(MOODS[s.mood]&&VIBES[s.vibe])add('combo',`${s.mood}|${s.vibe}`,`${MOODS[s.mood][0]} ${VIBES[s.vibe].toLowerCase()}`,5);
  if(s.era&&s.lang)add('langera',`${s.lang}|${s.era}`,`${s.lang} · ${s.era}`,6);
  const t=s.tags.find(x=>TAGS[x]&&!['one-off'].includes(x)&&TAGS[x]!==VIBES[s.vibe]);if(t)add('tag',t,TAGS[t],7);
  return out.filter(o=>o.n>=2||o.pri<=2).sort((a,b)=>a.pri-b.pri).slice(0,6);
}
const APPIC={spotify:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="#1ed760"/><path d="M12 18c8-2.4 17-1.8 24 2.2M13.5 25c6.6-1.8 14-1.2 19.5 2M15 31.5c5.2-1.4 10.6-1 15 1.4" fill="none" stroke="#06210f" stroke-width="3.2" stroke-linecap="round"/></svg>'),ytm:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="#ff2d2d"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M20.5 17.5v13l11-6.5z" fill="#fff"/></svg>')};
function songSheet(id){
  const s=SONGS.find(x=>x.id===id), D=DET(s);
  const h=hueOf(s),h2=(h+40+hash(s.id)%50)%360;
  const nm=(r,arr)=>arr.map(n=>`<button class="link" data-facet="${r}" data-fv="${esc(n)}">${esc(n)}</button>`).join('<span class="cm">, </span>');
  const cr=[['Singers','singers',s.singers],['Music','md',s.md],['Lyrics','lyricists',s.lyricists],['On screen','heroes',[...s.heroes,...s.heroines]],['Director','director',s.director?[s.director]:[]]].filter(([,,a])=>a.length);
  const chk={catalogue:['ok','Credits from Apple Music'],verified:['ok','Credits checked'],partial:['part','Some credits unchecked'],unverified:['part','Credits unchecked']}[s.check]||['part','Unknown'];
  const EN=['','Very calm','Calm','Medium','Lively','Intense'][s.energy]||'';
  const film=s.film&&s.film!==s.title?s.film:'';
  const gf=OCC.filter(o=>o.sc.some(x=>s.scenes.includes(x))&&s.energy>=o.e[0]-1&&s.energy<=o.e[1]+1).slice(0,5);
  const sim=visible().filter(x=>x.id!==s.id&&x.lang===s.lang&&(x.mood===s.mood||x.mood2===s.mood)&&x.vibe===s.vibe).sort((a,b)=>Math.abs(a.energy-s.energy)-Math.abs(b.energy-s.energy)||(b.familiar||0)-(a.familiar||0)).slice(0,3);
  const kg=keepGoing(s),tg=s.tags.filter(t=>TAGS[t]&&TAGS[t]!==VIBES[s.vibe]);
  return `<div class="grab"></div>
  <div class="sc" style="--h:${h};--h2:${h2}">
    <div class="sc-top">${cover(s,'cv lg')}<div class="sc-t">
      <h2 class="sc-title">${esc(s.title)}</h2>
      <p class="sc-film">${esc(film||s.singers[0]||'')}</p>
      <div class="sc-meta">${s.year?`<span>${s.year}</span><i></i>`:''}<span>${esc(s.lang)}${D.langNote?` · ${esc(D.langNote)}`:''}</span></div>
      <div class="sc-fp"><dl class="sc-facts">
        <div><dt>Mood</dt><dd>${MOODS[s.mood]?`<span style="color:hsl(${MOODS[s.mood][1]} 85% var(--tintL))">${MOODS[s.mood][0]}</span>`:''}${s.mood2&&MOODS[s.mood2]?`<small>+ ${MOODS[s.mood2][0]}</small>`:''}</dd></div>
        <div><dt>Sound</dt><dd>${VIBES[s.vibe]||'—'}</dd></div>
        <div><dt>Energy</dt><dd>${ebar(s.energy)}<small>${EN}</small></dd></div>
      </dl>
      <div class="players">${Object.entries(PLAYERS).map(([k,p])=>`<a class="pl ${p.c} press${k===S.player?' pref':''}" style="background-image:url('${APPIC[k]}')" href="${linkFor(k,s)}" target="_blank" rel="noopener" data-open="${s.id}" aria-label="Play on ${p.n}" title="${p.n}"><span>${p.n}</span></a>`).join('')}</div></div></div></div>
    ${tg.length?`<div class="chips tg2">${tg.map(t=>`<button class="tag press" style="--h:${TAGHUE[t]??36}" data-facet="tag" data-fv="${t}"><i></i>${TAGS[t]}</button>`).join('')}</div>`:''}
    ${cr.length?`<div class="cgrid">${cr.map(([l,r,a])=>`<div class="cr"><span class="k">${l}</span><span class="v">${nm(r,a)}${D.more&&D.more[r]?`<button class="more" data-more aria-expanded="false">+${D.more[r].length} more</button><span class="rest" hidden>${D.more[r].map(n=>`<span class="cm">, </span><span>${esc(n)}</span>`).join('')}</span>`:''}</span></div>`).join('')}</div>`:''}
    ${D.why?`<p class="why">${esc(D.why)}</p>`:''}${D.note?`<p class="why">${esc(D.note)}</p>`:''}
    ${kg.length?`<div class="lbl" style="margin:12px 0 6px">Keep going</div><div class="chips">${kg.map(o=>`<button class="chip press" data-facet="${o.r}" data-fv="${esc(o.v)}">${esc(o.l)}<span class="n">${o.n+1}</span></button>`).join('')}</div>`:''}
    ${gf.length?`<div class="lbl" style="margin:12px 0 6px">Great for</div><div class="chips">${gf.map(o=>`<button class="chip press" data-occ="${o.id}">${esc(o.n)}</button>`).join('')}</div>`:''}
    ${sim.length?`<div class="lbl" style="margin:14px 0 4px">More like this</div><div class="list sim">${sim.map((x,i)=>songRow(x,i)).join('')}</div>`:''}
    <div class="sc-foot"><span class="badge ${chk[0]}">${ic('i-shield')}${chk[1]}</span>${D.src?`<a class="link" href="${esc(D.src)}" target="_blank" rel="noopener">Source</a>`:''}<span class="sp"></span><button class="btn ghost press" data-hidesong="${s.id}">${ic('i-x')}Hide song</button>${s.singers[0]?`<button class="btn ghost press" data-hidep="singers" data-hv="${esc(s.singers[0])}">${ic('i-x')}Hide singer</button>`:''}</div>
  </div>`;
}

