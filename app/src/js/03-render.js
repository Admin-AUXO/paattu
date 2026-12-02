const hueOf = s=>MOODS[s.mood]?.[1]??220;
const ART = window.__ART||{};
const artUrl = (id,px)=>{const a=ART[id];return a.startsWith('s:')?'https://i.scdn.co/image/ab67616d0000'+(px<=64?'4851':'1e02')+a.slice(2):a.startsWith('y:')?'https://i.ytimg.com/vi/'+a.slice(2)+'/'+'mqdefault'+'.jpg':a.startsWith('w:')?'https://upload.wikimedia.org/wikipedia/'+a.slice(2):'https://is1-ssl.mzstatic.com/image/thumb/'+a+'/'+px+'x'+px+'bb.jpg'};
function loadArt(){if(!window.__ART_URL||window.__artP)return;window.__artP=1;const go=()=>fetch(window.__ART_URL).then(r=>r.json()).then(d=>{Object.assign(ART,d);if(st.tab==='pick'&&!st.occ&&!document.querySelector('.sheet'))render();else paintArt()}).catch(()=>{});window.requestIdleCallback?requestIdleCallback(go,{timeout:1200}):setTimeout(go,300)}
function paintArt(root=document){if(!root)return;root.querySelectorAll('.cv[data-id]:not(.has-art),.av[data-id]:not(.has-art)').forEach(el=>{const id=el.dataset.id;if(!ART[id])return;const px=el.classList.contains('lg')||el.classList.contains('lgv')?300:120;const im=new Image();im.alt='';im.decoding='async';const src=artUrl(id,px);im.onload=()=>{el.style.setProperty('--art','url("'+src+'")');el.classList.add('has-art');if(ART[id].startsWith('y:'))el.classList.add('yt');el.appendChild(im)};im.src=src})}
const cover = (s,cls='cv')=>{const h=hueOf(s),h2=(h+40+hash(s.id)%50)%360;return `<span class="${cls}" data-id="${s.id}" style="--h:${h};--h2:${h2};--pat:${PAT[s.vibe]||'none'}" aria-hidden="true"><span>${esc((s.title.match(/[A-Za-z0-9]/)||['♪'])[0].toUpperCase())}</span></span>`};
const moodTag = m=>m&&MOODS[m]?`<span class="chip" style="--h:${MOODS[m][1]};min-height:28px" aria-pressed="true"><span class="dot"></span>${MOODS[m][0]}</span>`:'';
const ebar = e=>`<span class="ebar" role="img" aria-label="energy ${e} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=e?'on':''}" style="height:${3+i*1.6}px"></i>`).join('')}</span>`;
const arcSvg = a=>'<span class="arc" aria-hidden="true">'+a.map(v=>`<i style="height:${v*2.3+1}px"></i>`).join('')+'</span>';
const q4 = s=>[s.title,s.film&&s.kind==='film'?s.film:s.singers[0]].filter(Boolean).join(' ');
const linkFor = (k,s)=>PLAYERS[k].u(q4(s));
const openUrl = s=>linkFor(S.player,s);
function badges(s){
  const b=[];
  for(const [t,l,hot] of [['fifa12','FIFA 12',1],['score','Score',1],['chart','Chart #1',1],['award','Award',1],['cult','Cult',1],['viral','Viral',1],['stoner','Stoner',0],['hero-best','Hero best',0],['artist-best','Artist best',0],['one-off','One-off',0],['hit','Hit',0]])
    if(s.tags.includes(t)&&(t!=='one-off'||S.oneoffTag))b.push([l,hot]);
  return b.slice(0,1).map(([l,h])=>`<span class="bd${h?' hot':''}">${l}</span>`).join('');
}
const subOf = s=>[MOODS[s.mood]?.[0],VIBES[s.vibe],s.singers[0]||s.md[0],s.year].filter(Boolean).join(' · ');
const subHtml = s=>[MOODS[s.mood]?.[0],VIBES[s.vibe],s.singers[0]||s.md[0],s.year].filter(Boolean).map((x,i)=>'<span'+(i===3?' class="num"':'')+'>'+esc(String(x))+'</span>').join('<i class="pp"></i>');
function songRow(s,i=0){
  return `<div class="sw" data-r="Play next" style="--i:${i}"><button class="song${played.has(s.id)?' played':''}" data-song="${s.id}">${cover(s)}<span class="t">${esc(s.title)}</span><span class="r"><span class="lang" title="${esc(s.lang)}">${LSHORT[s.lang]||esc(s.lang)}</span>${badges(s)||ebar(s.energy)}</span><span class="s">${subHtml(s)}</span></button><button class="qp press" data-quick="${s.id}" aria-label="Play ${esc(s.title)} on ${PLAYERS[S.player].n}">${ic('i-play')}</button></div>`;
}

let lastView='';
const SCROLLERS='.shelf,.pseg,.prow,.chips';
function render(){
  visCache=null;
  document.querySelectorAll('nav.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===st.tab?'page':'false'));
  const inOcc=st.tab==='pick'&&st.occ;
  const app=document.getElementById('app');
  const vk=[st.tab,st.occ,st.facet,st.table].join('|'),ui=vk===lastView?{d:[...app.querySelectorAll('details')].map(x=>x.open),s:[...app.querySelectorAll(SCROLLERS)].map(x=>x.scrollLeft)}:null;
  lastView=vk;
  app.innerHTML = st.tab==='pick'?(st.occ?occView():homeView()):st.tab==='browse'?browseView():settingsView();
  if(ui){app.querySelectorAll('details').forEach((x,i)=>{if(!x.dataset.sec&&ui.d[i]!==undefined)x.open=ui.d[i]});app.querySelectorAll(SCROLLERS).forEach((x,i)=>{if(ui.s[i])x.scrollLeft=ui.s[i]})}
  const dk=document.getElementById('dock');
  dk.hidden=!inOcc;dk.innerHTML=inOcc?dockView():'';
  app.style.paddingBottom=inOcc?'calc(160px + env(safe-area-inset-bottom,0px))':'';
  if(inOcc||(st.tab==='pick'&&played.size))document.getElementById('handoff').hidden=true;else renderHandoff();
  const sh=document.querySelector('.sheet[data-kind="tune"]');
  if(sh&&inOcc){const y=sh.scrollTop,open=[...sh.querySelectorAll('details')].map(x=>x.open);sh.innerHTML=tuneSheet();sh.querySelectorAll('details').forEach((x,i)=>{if(open[i]!=null)x.open=open[i]});sh.scrollTop=y}
  if(inOcc)store.set('f.'+st.occ,Object.fromEntries(Object.entries(st.f).filter(([,v])=>v&&(!Array.isArray(v)||v.length))));
  paintArt(app);paintArt(document.getElementById('layer'));paintArt(document.getElementById('handoff'));
  document.body.style.setProperty('--aura',inOcc?dominantHue(OCC.find(x=>x.id===st.occ)):WHOHUE[st.who]);
  st.fresh=-1;
}
function dominantHue(o){const c=count(filtered(o),s=>s.mood);return c.length?MOODS[c[0][0]][1]:220}

