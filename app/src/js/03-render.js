const hueOf = s=>MOODS[s.mood]?.[1]??220;
const ART = window.__ART||{};
const WIDTHS=[20,40,60,120,250,330,500,960];
const wikiUrl=(p,px)=>{p=p.split('?')[0];if(!/\.(jpe?g|png|gif|webp)$/i.test(p))return 'https://upload.wikimedia.org/wikipedia/'+p;const w=WIDTHS.find(x=>x>=px)||960,m=p.match(/^([^/]+)\/thumb\/(.+)\/\d+px-([^/]+)$/);if(m)return 'https://upload.wikimedia.org/wikipedia/'+m[1]+'/thumb/'+m[2]+'/'+w+'px-'+m[3];const q=p.match(/^([^/]+)\/(.+)\/([^/]+)$/);return q?'https://upload.wikimedia.org/wikipedia/'+q[1]+'/thumb/'+q[2]+'/'+q[3]+'/'+w+'px-'+q[3]:'https://upload.wikimedia.org/wikipedia/'+p};
const artUrl = (id,px)=>{const a=ART[id];return a.startsWith('s:')?'https://i.scdn.co/image/ab67616d0000'+(px<=64?'4851':'1e02')+a.slice(2):a.startsWith('y:')?'https://i.ytimg.com/vi/'+a.slice(2)+'/'+'mqdefault'+'.jpg':a.startsWith('w:')?wikiUrl(a.slice(2),px):'https://is1-ssl.mzstatic.com/image/thumb/'+a+'/'+px+'x'+px+'bb.jpg'};
function loadArt(){if(!window.__ART_URL||window.__artP)return;window.__artP=1;const go=()=>fetch(window.__ART_URL).then(r=>r.json()).then(d=>{Object.assign(ART,d);if(st.tab==='pick'&&!st.occ&&!document.querySelector('.sheet'))render();else paintArt()}).catch(()=>{});window.requestIdleCallback?requestIdleCallback(go,{timeout:1200}):setTimeout(go,300)}
const ARTOK=new Set(),ARTBAD=new Set();
const artShow=(el,id,src,im)=>{el.style.setProperty('--art','url("'+src+'")');el.classList.add('has-art');if(ART[id].startsWith('y:'))el.classList.add('yt');if(!im){im=new Image();im.alt='';im.decoding='async';im.crossOrigin='anonymous';im.src=src}el.appendChild(im)};
const artLoad=el=>{if(!el.isConnected||el.classList.contains('has-art'))return;const id=el.dataset.id;if(!ART[id])return;const px=el.classList.contains('lg')||el.classList.contains('lgv')?330:120;const src=artUrl(id,px);if(ARTOK.has(src)){artShow(el,id,src);return}if(ARTBAD.has(src))return;const im=new Image();im.alt='';im.decoding='async';im.crossOrigin='anonymous';im.onload=()=>{ARTOK.add(src);artShow(el,id,src,im)};im.onerror=()=>{ARTBAD.add(src);const a=ART[id];if(a.startsWith('w:')){const o='https://upload.wikimedia.org/wikipedia/'+a.slice(2).split('?')[0];if(o!==src&&!ARTBAD.has(o)){const i2=new Image();i2.alt='';i2.decoding='async';i2.crossOrigin='anonymous';i2.onload=()=>{ARTOK.add(o);el.style.setProperty('--art','url("'+o+'")');el.classList.add('has-art');el.appendChild(i2)};i2.onerror=()=>ARTBAD.add(o);i2.src=o}}};im.src=src};
let artIO=null;
function paintArt(root=document){if(!root)return;if(artIO===null)artIO='IntersectionObserver'in window?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){artIO.unobserve(e.target);artLoad(e.target)}},{rootMargin:'400px'}):0;root.querySelectorAll('.cv[data-id]:not(.has-art),.av[data-id]:not(.has-art)').forEach(el=>{if(!ART[el.dataset.id])return;if(artIO)artIO.observe(el);else artLoad(el)})}
const cover = (s,cls='cv')=>{const h=hueOf(s),h2=(h+40+hash(s.id)%50)%360;return `<span class="${cls}" data-id="${s.id}" style="--h:${h};--h2:${h2};--pat:${PAT[s.vibe]||'none'}" aria-hidden="true"><span>${esc((s.title.match(/[A-Za-z0-9]/)||['♪'])[0].toUpperCase())}</span></span>`};
const moodTag = m=>m&&MOODS[m]?`<span class="chip" style="--h:${MOODS[m][1]};min-height:28px" aria-pressed="true"><span class="dot"></span>${MOODS[m][0]}</span>`:'';
const ebar = e=>`<span class="ebar" role="img" aria-label="energy ${e} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=e?'on':''}" style="height:${3+i*1.6}px"></i>`).join('')}</span>`;
const arcSvg = a=>'<span class="arc" aria-hidden="true">'+a.map(v=>`<i style="height:${v*2.3+1}px"></i>`).join('')+'</span>';
const q4 = s=>[s.title,s.film&&s.kind==='film'?s.film:s.singers[0]].filter(Boolean).join(' ');
const linkFor = (k,s)=>PLAYERS[k].u(q4(s));
const openUrl = s=>linkFor(S.player,s);
function badges(s){
  const b=[];
  for(const [t,l,hot] of [['fifa12','FIFA 12',1],['score','Score',1],['chart','Chart #1',1],['award','Award',1],['cult','Cult',1],['viral','Viral',1],['stoner','Hazy',0],['hero-best','Hero best',0],['artist-best','Artist best',0],['one-off','One-off',0],['hit','Hit',0]])
    if(s.tags.includes(t)&&(t!=='one-off'||S.oneoffTag))b.push([l,hot]);
  return b.slice(0,1).map(([l,h])=>`<span class="bd${h?' hot':''}">${l}</span>`).join('');
}
const subOf = s=>[MOODS[s.mood]?.[0],VIBES[s.vibe],s.singers[0]||s.md[0],s.year].filter(Boolean).join(' · ');
const subHtml = s=>[MOODS[s.mood]?.[0],VIBES[s.vibe],s.singers[0]||s.md[0],s.year].filter(Boolean).map((x,i)=>'<span'+(i===3?' class="num"':'')+'>'+esc(String(x))+'</span>').join('<i class="pp"></i>');
function songRow(s,i=0){
  return `<div class="sw" data-r="Play" style="--i:${i}"><button class="song${played.has(s.id)?' played':''}" data-song="${s.id}">${cover(s)}<span class="t">${esc(s.title)}</span><span class="r"><span class="lang" title="${esc(s.lang)}">${LSHORT[s.lang]||esc(s.lang)}</span>${badges(s)||ebar(s.energy)}</span><span class="s">${subHtml(s)}</span></button><button class="qp press" data-quick="${s.id}" aria-label="Play ${esc(s.title)} on ${PLAYERS[S.player].n}">${ic('i-play')}</button></div>`;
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
  if(inOcc||(st.tab==='pick'&&played.size))document.getElementById('handoff').hidden=true;else renderHandoff();
  const sh=document.querySelector('.sheet[data-kind="tune"]');
  if(sh&&inOcc){const y=sh.scrollTop,open=[...sh.querySelectorAll('details')].map(x=>x.open);sh.innerHTML=tuneSheet();sh.querySelectorAll('details').forEach((x,i)=>{if(open[i]!=null)x.open=open[i]});sh.scrollTop=y}
  if(inOcc)store.set('f.'+st.occ,Object.fromEntries(Object.entries(st.f).filter(([,v])=>v&&(!Array.isArray(v)||v.length))));
  paintArt(app);paintArt(document.getElementById('layer'));paintArt(document.getElementById('handoff'));
  document.body.style.setProperty('--aura',inOcc?dominantHue(OCC.find(x=>x.id===st.occ)):WHOHUE[st.who]);
  st.fresh=-1;
}
function dominantHue(o){const c=count(filtered(o),s=>s.mood);return c.length?MOODS[c[0][0]][1]:220}

