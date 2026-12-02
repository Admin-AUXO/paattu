window.PT = (() => {
  const sleep = ms => new Promise(z => setTimeout(z, ms));
  const ld = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } };
  const sv = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const go = p => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate', { state: {} })); };
  const rows = () => [...document.querySelectorAll('[data-testid="tracklist-row"]')];
  const rowData = r => {
    const as = [...r.querySelectorAll('a')];
    const t = as.find(a => a.getAttribute('href').startsWith('/track/'));
    if (!t) return null;
    const img = r.querySelector('img[src*="i.scdn.co/image/"]');
    return { id: t.getAttribute('href').slice(7), t: t.textContent.trim(), a: as.filter(a => a.getAttribute('href').startsWith('/artist/')).map(a => a.textContent.trim()), al: (as.find(a => a.getAttribute('href').startsWith('/album/')) || {}).textContent || '', img: img ? img.src.split('/image/')[1] : '' };
  };
  async function playlistsFor(q) {
    const prev = [...document.querySelectorAll('a[href^="/playlist/"]')].slice(0, 3).map(a => a.getAttribute('href')).join();
    go('/search/' + encodeURIComponent(q) + '/playlists');
    let cards = [];
    for (let i = 0; i < 50; i++) { await sleep(200); cards = [...document.querySelectorAll('a[href^="/playlist/"]')]; if (document.title.toLowerCase().includes(q.toLowerCase()) && cards.length >= 4 && cards.slice(0, 3).map(a => a.getAttribute('href')).join() !== prev) break; }
    await sleep(400);
    cards = [...document.querySelectorAll('a[href^="/playlist/"]')].slice(0, 10).map(a => { let c = a; for (let i = 0; i < 6 && c.parentElement; i++) { c = c.parentElement; if (c.textContent.length > a.textContent.length + 3) break } return { h: a.getAttribute('href'), n: a.textContent.trim(), sp: /By Spotify$/.test(c.textContent.trim()) }; });
    const uniq = []; for (const c of cards) if (!uniq.find(x => x.h === c.h)) uniq.push(c);
    return [...uniq.filter(c => c.sp).slice(0, 2), ...uniq.filter(c => !c.sp).slice(0, 1)];
  }
  async function harvest(h, max = 50) {
    const id = h.split('/').pop(); go(h);
    for (let i = 0; i < 40; i++) { await sleep(200); if (location.pathname.endsWith(id) && rows().length && document.title !== PT.lastTitle) break; }
    PT.lastTitle = document.title; await sleep(300);
    const got = new Map(); let stale = 0;
    for (let i = 0; i < 20 && got.size < max && stale < 2; i++) {
      const before = got.size;
      for (const r of rows()) { const d = rowData(r); if (d && !got.has(d.id)) got.set(d.id, d); }
      stale = got.size === before ? stale + 1 : 0;
      const last = rows().at(-1); if (last) last.scrollIntoView({ block: 'start' });
      await sleep(350);
    }
    return [...got.values()].slice(0, max);
  }
  async function runQuery(q) {
    const seen = ld('pt_seen') || {};
    const pls = (await playlistsFor(q)).filter(p => !seen[p.h]); const info = [];
    for (const p of pls) {
      const tr = await harvest(p.h);
      const agg = ld('pt_agg') || {};
      tr.forEach((d, i) => { const x = agg[d.id] || (agg[d.id] = { t: d.t, a: d.a.join(', '), al: d.al, img: d.img, n: 0, sp: 0, best: 999, q: [] }); x.n++; if (p.sp) x.sp++; x.best = Math.min(x.best, i + 1); if (x.q.length < 4 && !x.q.includes(q)) x.q.push(q); });
      sv('pt_agg', agg); seen[p.h] = q; sv('pt_seen', seen);
      info.push((p.sp ? 'S ' : 'U ') + p.n.slice(0, 40) + ':' + tr.length);
    }
    const done = ld('pt_done') || {}; done[q] = info; sv('pt_done', done); return info;
  }
  async function search(qs, key) {
    for (const s of qs) {
      if (window.ptStop) break;
      const v = ld(key) || {}; if (v[s]) continue;
      const prev = (rows()[0] || {}).textContent;
      go('/search/' + encodeURIComponent(s) + '/tracks');
      for (let i = 0; i < 40; i++) { await sleep(200); const r = rows(); if (r.length && r[0].textContent !== prev) break; }
      await sleep(300);
      v[s] = rows().slice(0, 2).map(rowData).filter(Boolean).map(d => [d.t, d.a.join(', '), d.al, d.id, d.img].join('|'));
      sv(key, v);
    }
  }
  const loop = (qs, fn) => { window.ptStop = false; window.ptBusy = true; (async () => { for (const q of qs) { if (window.ptStop) break; if ((ld('pt_done') || {})[q]) continue; try { await fn(q); } catch (e) { } } window.ptBusy = false; })(); return 'started ' + qs.length; };
  function copyButton() {
    let b = document.getElementById('ptclip'); if (b) return b;
    b = document.createElement('button'); b.id = 'ptclip'; b.textContent = 'COPY';
    b.style.cssText = 'position:fixed;left:10px;top:10px;z-index:99999;width:80px;height:40px;background:#f50;color:#fff';
    b.onclick = () => { const t = document.createElement('textarea'); t.value = window.CLIP || ''; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); b.textContent = ok ? 'OK ' + t.value.length : 'FAIL'; };
    document.body.appendChild(b); return b;
  }
  return { ld, sv, go, rows, rowData, playlistsFor, harvest, runQuery, search, harvestAll: qs => loop(qs, runQuery), searchAll: (qs, key) => { window.ptBusy = true; search(qs, key).finally(() => window.ptBusy = false); return 'started'; }, copyButton };
})();
