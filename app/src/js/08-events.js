function renderHandoff(){
  const h=document.getElementById('handoff');
  const s=st.now&&SONGS.find(x=>x.id===st.now);
  if(!s||hideReason(s)){h.hidden=true;return}
  h.hidden=false;
  h.innerHTML=`<div>${cover(s)}<button class="nm" data-song="${s.id}">${esc(s.title)}<small>Last played · ${esc(s.singers[0]||'')}</small></button><a class="ib go press" href="${openUrl(s)}" target="_blank" rel="noopener" aria-label="Open ${esc(s.title)} in ${PLAYERS[S.player].n}">${ic('i-play')}</a></div>`;
}
let ignorePop=0,sheetOpener=null,sheetTimer=0;
const layerEl=()=>document.getElementById('layer');
const sheetUp=()=>document.querySelector('.sheet:not(.closing)');
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const pageInert=on=>document.querySelectorAll('#app,#dock,#handoff,nav.tabs').forEach(n=>{n.inert=on});
const openerSel=el=>{if(!el||el===document.body)return null;if(el.id)return '#'+CSS.escape(el.id);const a=el.getAttributeNames().find(n=>n.startsWith('data-'));return a?`[${a}="${CSS.escape(el.getAttribute(a))}"]`:null};
function wipeLayer(){clearTimeout(sheetTimer);sheetTimer=0;layerEl().innerHTML='';pageInert(false)}
function restoreOpener(){const s=sheetOpener;sheetOpener=null;if(!s)return;const el=document.querySelector(s);if(el)el.focus({preventScroll:true})}
function dismissSheet(){
  const L=layerEl(),sh=L.querySelector('.sheet:not(.closing)');if(!sh)return;
  pageInert(false);restoreOpener();
  if(sh.style.transform||reduced()){wipeLayer();return}
  sh.classList.add('closing');L.querySelector('.bg')?.classList.add('closing');sheetTimer=setTimeout(wipeLayer,180);
}
new MutationObserver(()=>{
  const sh=sheetUp();if(!sh)return;
  const h=sh.querySelector('h2');
  if(h){if(h.id!=='sheet-title'){h.id='sheet-title';h.tabIndex=-1}sh.setAttribute('aria-labelledby','sheet-title');sh.removeAttribute('aria-label')}
  else{sh.removeAttribute('aria-labelledby');sh.setAttribute('aria-label','Details')}
  if(!sh.contains(document.activeElement))(h||sh).focus({preventScroll:true});
}).observe(layerEl(),{childList:true,subtree:true});
function openSheet(html,kind=''){queueMicrotask(()=>paintArt(layerEl()));const had=!!sheetUp();if(!had)sheetOpener=openerSel(document.activeElement);clearTimeout(sheetTimer);layerEl().innerHTML=`<div class="bg" data-close></div><div class="sheet" role="dialog" aria-modal="true" tabindex="-1" data-kind="${kind}">${html}</div>`;pageInert(true);if(!had)history.pushState({v:'sheet'},'')}
const closeSheet=(silent)=>{if(!sheetUp())return;dismissSheet();if(history.state&&history.state.v==='sheet'){if(silent)history.replaceState({v:st.facet?'facet':st.occ?'occ':'home'},'');else{ignorePop++;history.back()}}};
function go(v){history.pushState({v},'')}
window.addEventListener('popstate',()=>{if(ignorePop){ignorePop--;return}if(sheetUp()){dismissSheet();return}if(st.facet){st.facet=null;render();return}if(st.occ){st.occ=null;render()}});
function markPlayed(id){st.now=id;played.add(id);savePlayed();store.set('now',id);sync.touch()}
let pend=null;
function launch(s,done){window.open(openUrl(s),'_blank','noopener');pend={id:s.id,t:Date.now(),done}}
function commitPlay(){const p=pend;pend=null;if(!p||Date.now()-p.t>6000)return;markPlayed(p.id);p.done&&p.done();render()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)commitPlay();else if(pend&&Date.now()-pend.t>6000)pend=null});
addEventListener('pagehide',commitPlay);
const inOcc=()=>st.tab==='pick'&&!!st.occ;
function DL_set(k,v){const o=st.dl||(st.dl={m:'',l:'',e:''});o[k]=o[k]===v?'':v}
const toggleIn=(arr,v)=>arr.includes(v)?arr.filter(x=>x!==v):[...arr,v];

document.addEventListener('toggle',e=>{const d=e.target;if(d.matches?.('details[data-sec]')){st.open=d.open?[...new Set([...st.open,d.dataset.sec])]:st.open.filter(x=>x!==d.dataset.sec);store.set('openSecs',st.open)}},true);
document.addEventListener('click',e=>{
  if(e.target.classList?.contains('bg')&&e.target.hasAttribute('data-close')){closeSheet();return}
  const t=e.target.closest('button,a');if(!t)return;
  const d=t.dataset;
  if('more' in d){const rest=t.nextElementSibling;const open=rest.hidden;rest.hidden=!open;t.setAttribute('aria-expanded',String(open));t.style.display=open?'none':'';return}
  if('gosearch' in d){closeSheet(true);st.tab='browse';st.facet=null;render();scrollTo(0,0);setTimeout(()=>{const i=document.getElementById('q');i&&i.focus()},30);return}
  if('qclear' in d){st.q='';const i=document.getElementById('q');if(i){i.value='';i.focus()}patchView('q');return}
  if(d.rsearch){st.q=d.rsearch;render();return}
  if('rsclear' in d){store.set('rs',[]);render();return}
  if(d.tab){const was=st.facet||st.occ;closeSheet(true);st.tab=d.tab;st.facet=null;if(d.tab!=='pick'&&st.occ&&history.state&&history.state.v==='occ'){}render();scrollTo(0,0);saveLast();return}
  if(d.who){st.who=d.who;store.set('who',d.who);render();return}
  if(d.occ){st.occ=d.occ;st.f=store.get('f.'+d.occ,{});st.queue=[];st.recent=[d.occ,...st.recent.filter(x=>x!==d.occ)].slice(0,4);store.set('recent',st.recent);go('occ');render();scrollTo(0,0);saveLast();return}
  if('home' in d){if(history.state&&history.state.v==='occ'){history.back()}else{st.occ=null;render()}saveLast();return}
  if(d.fk){if(d.multi){st.f[d.fk]=toggleIn(st.f[d.fk]||[],d.fv)}else st.f[d.fk]=d.fv&&st.f[d.fk]!==d.fv?d.fv:null;st.queue=[];render();return}
  if(d.rm){const v=st.f[d.rm];st.f[d.rm]=Array.isArray(v)?v.filter(x=>x!==d.fv):null;st.queue=[];render();return}
  if('resetf' in d){st.f={};st.queue=[];render();return}
  if(d.energy!=null){st.f.energy=d.energy||null;st.queue=[];render();return}
  if('tune' in d){openSheet(tuneSheet(),'tune');return}
  if('requeue' in d){st.queue=[];render();return}
  if(d.swap!=null){swap(+d.swap);render();return}
  if('close' in d){closeSheet();return}
  if(d.open){const id=d.open;pend={id,t:Date.now(),done:()=>{if(st.occ){const o=OCC.find(x=>x.id===st.occ);st.queue=st.queue.filter(s=>s.id!==id);st.queue=buildQueue(o,st.queue)}}};closeSheet();return}
  if(d.song){const id=d.song;openSheet(songSheet(id));sheetUp().dataset.song=id;loadDetails().then(()=>{const sh=sheetUp();if(sh&&sh.dataset.song===id){sh.innerHTML=songSheet(id);paintArt(sh)}});return}
  if(d.sf){st.sf[d.sf]=st.sf[d.sf]===d.fv?null:d.fv;render();return}
  if(d.sort){st.sf.sort=d.sort;render();return}
  if('sfclear' in d){st.sf={sort:st.sf.sort};render();return}
  if('playlist' in d||'shufflelist' in d){const l=listNow();if(!l.length)return;const s='shufflelist' in d?l[Math.floor(Math.random()*l.length)]:l[0];launch(s);toast(`Opening ${s.title}`);return}
  if(d.quick){launch(SONGS.find(x=>x.id===d.quick));return}
  if(d.facet){const sheetOpen=!!sheetUp();if(sheetOpen){wipeLayer();sheetOpener=null;history.replaceState({v:'facet'},'')}else go('facet');st.tab='browse';if(!st.facet||st.facet[0]!==d.facet||st.facet[1]!==d.fv)st.sf={};st.facet=[d.facet,d.fv];render();scrollTo(0,0);return}
  if('unfacet' in d){if(history.state&&history.state.v==='facet'){history.back()}else{st.facet=null;render()}return}
  if(d.hidesong){S.songs.push(d.hidesong);if(st.now===d.hidesong)st.now=null;save();closeSheet();st.queue=[];render();toast('Song hidden',()=>{S.songs=S.songs.filter(x=>x!==d.hidesong);save();render()});return}
  if(d.hidep){S.people.push({r:d.hidep,n:d.hv});save();closeSheet();st.facet=null;st.queue=[];st.pq='';render();toast(`${d.hv} hidden`,()=>{S.people=S.people.filter(p=>p.n!==d.hv);save();render()});return}
  if(d.hlang){S.langs=toggleIn(S.langs,d.hlang);save();render();return}
  if(d.hera){S.eras=toggleIn(S.eras,d.hera);save();render();return}
  if(d.hkind){S.kinds=toggleIn(S.kinds,d.hkind);save();render();return}
  if(d.hvibe){S.vibes=toggleIn(S.vibes,d.hvibe);save();render();return}
  if(d.secreset){e.preventDefault();resetKeys(SEC[d.secreset].keys,SEC[d.secreset].label);return}
  if(d.fclear){e.preventDefault();st.f[d.fclear]=null;st.queue=[];render();return}
  if(d.table!==undefined){st.table=d.table==='1';st.tall=0;render();window.scrollTo(0,0);return}
  if(d.psort){if((st.ps||'n')===d.psort)st.pd=-(st.pd||(d.psort==='n'?-1:1));else{st.ps=d.psort;st.pd=d.psort==='n'||d.psort==='peak'?-1:1}render();return}
  if(d.tsort){if(st.ts===d.tsort)st.td=-(st.td===undefined?-1:st.td);else{st.ts=d.tsort;st.td=d.tsort==='year'||d.tsort==='energy'?-1:1}render();return}
  if(d.tall){st.tall=1;render();return}
  if(d.dl){const [k,v]=d.dl.split('|');DL_set(k,v);render();return}
  if(d.dialgo){st.facet=['dial',[st.dl.m,st.dl.l,st.dl.e].join('|')];st.sf={};render();window.scrollTo(0,0);return}
  if(d.allpeople!==undefined){const a=document.getElementById('allb');a.open=true;document.querySelector('.pseg')?.scrollIntoView({block:'center'});return}
  if(d.bp){st.bp=d.bp;st.bpall=0;render();return}
  if(d.bpall){st.bpall=st.bpall?0:1;render();return}
  if(d.preset){const p=PRESETS.find(x=>x[0]===d.preset);p[4](p[3]());save();render();return}
  if(d.opt){const m={undated:'keepUndated',sacred:'sacred',unver:'hideUnverified',oneofftag:'oneoffTag'};S[m[d.opt]]=!S[m[d.opt]];save();render();return}
  if(d.unp!=null){S.people.splice(+d.unp,1);save();render();return}
  if(d.unsong){S.songs=S.songs.filter(x=>x!==d.unsong);save();render();return}
  if(d.love){S.loves=toggleIn(S.loves||[],d.love);save();render();return}
  if(d.player){S.player=d.player;save();render();return}
  if(t.id==='reset'){resetKeys(Object.keys(SEC).filter(k=>k!=='play').flatMap(k=>SEC[k].keys),'Settings');return}
  if(t.id==='clearplayed'){clearPlayed();render();toast('Play history cleared');return}
});
function ensureFuse(){if(window.Fuse||window.__fuseP)return;window.__fuseP=1;const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/fuse.js/7.0.0/fuse.min.js';s.crossOrigin='anonymous';s.integrity='sha512-GrJ4P9yra6dftp5O0eaKFKS4ch1FYn1xR/VCHQIMJO1LNqcKhjkAkAETHYoE81Ffh3BjCJMWA/AZSYP521jxFA==';s.async=true;s.onload=()=>{if(st.q)live('q')};document.head.appendChild(s)}
document.addEventListener('focusin',e=>{if(e.target.id==='q')ensureFuse()});
let _last=null;function saveLast(){store.set('last',{tab:st.tab,occ:st.occ})}
function restoreLast(){const l=store.get('last',null);if(!l)return;if(l.occ&&OCC.some(o=>o.id===l.occ)&&base(OCC.find(o=>o.id===l.occ)).length){st.tab='pick';st.occ=l.occ;st.f=store.get('f.'+l.occ,{});history.replaceState({v:'home'},'');go('occ')}else if(l.tab)st.tab=l.tab}
function listNow(){const F=st.sf,[r,v]=st.facet,fq=F.q?key(F.q):'';return visible().filter(s=>facetMatch(s,r,v)&&facetPass(s,F,'',fq)).sort(SORTS[F.sort||'best'])}
function refocus(id){const n=document.getElementById(id);if(n){const v=n.value.length;n.focus();n.setSelectionRange(v,v)}}
const LIVE={q:['res','cq'],tq:['res','cnt'],sq:['res','fchips','cnt'],ss:['res'],pq:['pres']};
const LIVE_SET={q:v=>{st.q=v},tq:v=>{st.tq=v;st.tall=0},ss:v=>{st.ss=v},sq:v=>{st.sf.q=v},pq:v=>{st.pq=v}};
let liveT=0,comp=false;
function patchView(id){
  const app=document.getElementById('app'),t=document.createElement('template'),all=app.querySelector('#allb'),was=all&&all.open;
  t.innerHTML=(id==='ss'||id==='pq'?settingsView:browseView)();
  let hit=0;
  for(const k of LIVE[id]){const a=app.querySelector('#'+k),b=t.content.querySelector('#'+k);if(a&&b){a.replaceWith(b);hit++}}
  if(!hit){render();refocus(id);return}
  const nb=app.querySelector('#allb');if(nb&&was)nb.open=true;
  paintArt(app);
}
const live=id=>{clearTimeout(liveT);liveT=setTimeout(()=>{if(!comp)patchView(id)},100)};
document.addEventListener('compositionstart',e=>{if(LIVE[e.target.id])comp=true});
document.addEventListener('compositionend',e=>{const id=e.target.id;if(!LIVE[id])return;comp=false;LIVE_SET[id](e.target.value);live(id)});
document.addEventListener('input',e=>{
  const t=e.target;
  if(LIVE_SET[t.id]){LIVE_SET[t.id](t.value);if(t.id==='q')ensureFuse();if(!e.isComposing&&!comp)live(t.id);return}
  if(t.id==='ymin'||t.id==='ymax'){
    const a0=document.getElementById('ymin'),b0=document.getElementById('ymax');
    let a=+a0.value,b=+b0.value;if(a>b){if(t.id==='ymin')a0.value=a=b;else b0.value=b=a}
    const box=t.closest('.dual'),pct=y=>((y-YMIN)/(YMAX-YMIN)*100)+'%';box.style.setProperty('--a',pct(a));box.style.setProperty('--b',pct(b));
    document.getElementById('ya').textContent=a;document.getElementById('yb').textContent=b;
  }
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='ymin'||t.id==='ymax'){S.yearMin=+document.getElementById('ymin').value;S.yearMax=+document.getElementById('ymax').value;save();render()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();if(e.key==='Enter'&&e.target.id==='q'&&st.q.trim().length>1){const rs=[st.q.trim(),...store.get('rs',[]).filter(x=>x!==st.q.trim())].slice(0,6);store.set('rs',rs);e.target.blur()}});
document.addEventListener('visibilitychange',()=>document.body.classList.toggle('paused',document.hidden));
const dockEl=document.getElementById('dock');
new ResizeObserver(()=>{const h=dockEl.offsetHeight;if(h)document.documentElement.style.setProperty('--dock-h',h+'px')}).observe(dockEl);

const buzz=()=>{try{navigator.vibrate&&navigator.vibrate(10)}catch(e){}};
let suppressClick=false;
document.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false}},true);
function toast(msg,undo){
  document.querySelector('.toast')?.remove();
  const el=document.createElement('div');el.className='toast';el.setAttribute('role','status');
  el.innerHTML=`<span>${esc(msg)}</span>${undo?'<button>Undo</button>':''}`;
  if(undo)el.querySelector('button').onclick=()=>{undo();el.remove()};
  document.body.appendChild(el);setTimeout(()=>el.remove(),4000);
}
function playNext(id){
  const o=OCC.find(x=>x.id===st.occ);const s=SONGS.find(x=>x.id===id);if(!o||!s)return;
  const before=st.queue.slice();
  st.queue=[st.queue[0],s,...st.queue.slice(1).filter(x=>x.id!==id)].filter(Boolean).slice(0,5);st.fresh=1;
  render();toast(`${s.title} plays next`,()=>{st.queue=before;render()});
}
let g=null;
document.addEventListener('pointerdown',e=>{
  if(e.button>0)return;
  const row=e.target.closest('.sw>.song,.sw>.qi');
  const sheet=e.target.closest('.sheet');
  if(sheet&&(e.target.closest('.grab')||sheet.scrollTop<=0)&&!e.target.closest('button,a,input,select,summary')){g={kind:'sheet',el:sheet,x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId,axis:null,dy:0};return}
  if(!row||e.clientX<20||e.clientX>innerWidth-20)return;
  if(!row.classList.contains('qi'))row.parentElement.dataset.r=inOcc()?'Play next':'Play';
  g={kind:'row',el:row,wrap:row.parentElement,x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId,axis:null,dx:0};
  g.lp=setTimeout(()=>{if(g&&!g.axis){const id=row.dataset.song||row.querySelector('[data-song]')?.dataset.song;if(id){buzz();suppressClick=true;openSheet(songSheet(id))}g=null}},500);
},{passive:true});
document.addEventListener('pointermove',e=>{
  if(!g||e.pointerId!==g.id)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.axis){
    if(Math.hypot(dx,dy)<8)return;
    clearTimeout(g.lp);
    if(g.kind==='row'&&Math.abs(dx)>1.5*Math.abs(dy)){g.axis='x';try{g.el.setPointerCapture(g.id)}catch(_){}}
    else if(g.kind==='sheet'&&dy>0&&Math.abs(dy)>1.5*Math.abs(dx)){g.axis='y'}
    else{g=null;return}
  }
  if(g.axis==='x'){
    const isQ=g.el.classList.contains('qi');
    let v=dx;if(!isQ&&v<0)v=v/4;
    const w=g.el.offsetWidth,lim=w*.6;if(Math.abs(v)>lim)v=Math.sign(v)*(lim+(Math.abs(v)-lim)/4);
    g.dx=dx;g.el.classList.add('dragging');g.el.style.transform=`translateX(${v}px)`;
    g.wrap.classList.toggle('r',dx>0);g.wrap.classList.toggle('l',dx<0&&isQ);
  }else if(g.axis==='y'){g.dy=dy;g.el.classList.add('dragging');g.el.style.transform=`translateY(${dy}px)`}
},{passive:true});
function endGesture(e,cancel){
  if(!g||(e&&e.pointerId!==g.id))return;
  clearTimeout(g.lp);
  const cur=g;g=null;
  if(!cur.axis)return;
  suppressClick=true;setTimeout(()=>{suppressClick=false},0);
  const el=cur.el;el.classList.remove('dragging');el.classList.add('settle');
  const dt=Math.max(1,(e?e.timeStamp:cur.t)-cur.t);
  if(cur.axis==='y'){const h=el.offsetHeight;const go=!cancel&&(cur.dy>h*.3||cur.dy/dt>.6);if(go){el.style.transform=`translateY(${h}px)`;buzz();setTimeout(closeSheet,180)}else el.style.transform='';return}
  const w=el.offsetWidth,dx=cur.dx,fast=Math.abs(dx)/dt>=.5&&Math.abs(dx)>=24;
  const commit=!cancel&&(Math.abs(dx)>=Math.max(72,w*.35)||fast);
  el.style.transform='';
  setTimeout(()=>{cur.wrap.classList.remove('r','l');el.classList.remove('settle')},200);
  if(!commit)return;
  buzz();store.set('hinted',true);
  if(el.classList.contains('qi')){
    const i=+el.dataset.qi,s=st.queue[i];
    if(dx>0&&s){launch(s,()=>{const o=OCC.find(x=>x.id===st.occ);st.queue=buildQueue(o,st.queue.filter(x=>x.id!==s.id))})}
    else if(dx<0){swap(i);render()}
  }else if(dx>0){
    const id=el.dataset.song;
    if(inOcc())playNext(id);else launch(SONGS.find(x=>x.id===id))
  }
}
document.addEventListener('pointerup',e=>endGesture(e,false));
document.addEventListener('pointercancel',e=>endGesture(e,true));
document.addEventListener('click',e=>{if(e.target.closest('[data-hinted]')){store.set('hinted',true);render()}});

const SB=window.__SB||{};
const T=x=>x?Date.parse(x):0;
const sync={
  on:!!(SB.url&&SB.key),space:store.get('space',null),stamp:store.get('stamp',null),state:'idle',timer:null,last:null,
  payload(){return {settings:S,played:playedJSON(),playedClear,recent:st.recent,who:st.who}},
  touch(){this.stamp=new Date().toISOString();store.set('stamp',this.stamp);if(!this.on||!this.space)return;clearTimeout(this.timer);this.timer=setTimeout(()=>this.push(),1500)},
  async rpc(fn,body){const r=await fetch(SB.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+SB.key,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error(String(r.status));return r.json()},
  async push(){if(!this.space)return;try{this.state='saving';paintSync();await this.rpc('paattu_put',{p_space:this.space,p_data:this.payload(),p_updated:this.stamp||new Date().toISOString()});this.state='ok';this.last=Date.now()}catch(e){this.state='error'}paintSync()},
  async pull(){if(!this.on||!this.space)return;try{const r=await this.rpc('paattu_get',{p_space:this.space});const row=r[0];
    if(row&&T(row.updated_at)>T(this.stamp)){applyRemote(row.data);this.stamp=row.updated_at;store.set('stamp',this.stamp);this.state='ok';this.last=Date.now();render();return}
    if(!row||T(row.updated_at)<T(this.stamp))await this.push();else{this.state='ok';this.last=Date.now()}}catch(e){this.state='error'}paintSync()},
  start(){this.space=Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>b.toString(16).padStart(2,'0')).join('');store.set('space',this.space);this.touch();this.push()},
  link(code){code=(code||'').trim().toLowerCase();if(!/^[0-9a-f]{32,80}$/.test(code)){toast('That code looks wrong. Copy it again from your other device.');return}this.space=code;store.set('space',code);this.stamp=null;store.set('stamp',null);this.pull()},
  stop(){this.space=null;store.set('space',null);this.state='idle';render()}
};
function applyRemote(d){
  if(d.settings&&!(d.settings.v>SCHEMA)){S=sanitize(d.settings);store.set('settings',S)}
  if(d.played)mergePlayed(d.played,d.playedClear)
  if(Array.isArray(d.recent)){st.recent=d.recent;store.set('recent',d.recent)}
  st.queue=[];
}
function paintSync(){if(st.tab==='settings'&&!document.querySelector('.sheet')){const y=scrollY;render();scrollTo(0,y)}}
function syncBody(){
  if(!sync.on)return `<p class="muted" style="margin:0;font-size:13px">Sync works on the hosted site. This copy keeps everything on this device.</p>`;
  if(!sync.space)return `<p class="muted" style="margin:0;font-size:13px">Keep your settings, hidden songs and play history the same on all your devices.</p>
  <button class="btn main press" id="syncstart">Turn on sync</button>
  <label class="search"><input id="synccode" placeholder="Paste a code from your other device" autocomplete="off" aria-label="Sync code"><button class="btn press" id="synclink">Link</button></label>`;
  return `<p class="muted" style="margin:0;font-size:13px">Paste this code on your other device. Anyone with this code can see your settings.</p>
  <label class="search"><input id="mycode" readonly value="${sync.space}" style="font-family:ui-monospace,monospace;font-size:12px" aria-label="Your sync code"></label>
  <div class="actions" style="margin:0"><button class="btn press" id="synccopy">Copy code</button><button class="btn press" id="syncnow">Sync now</button><button class="btn ghost press" id="syncstop">Stop syncing</button></div>`;
}
document.addEventListener('click',e=>{
  const id=e.target.closest('button')?.id;if(!id)return;
  if(id==='syncstart')sync.start();
  if(id==='synclink')sync.link(document.getElementById('synccode').value);
  if(id==='syncnow')sync.pull();
  if(id==='syncstop')sync.stop();
  if(id==='synccopy'){const v=sync.space;(navigator.clipboard?.writeText(v)||Promise.reject()).then(()=>toast('Code copied')).catch(()=>{const i=document.getElementById('mycode');i.select();toast('Select and copy the code')})}
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync.pull()});
sync.pull();
restoreLast();
render();
loadArt();
