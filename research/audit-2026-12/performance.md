# Paattu performance and offline audit

Date: 2026-12-02. Repo: A:\AUXO\Github\paattu (read-only audit, nothing edited).
Build run in a copy (a temp folder), so the repo was not touched. `.secrets.env` was not opened; the copy has no secrets, so sync was off.
Benchmark script: `.claude/skills/paattu-performance/scripts/bench.cjs` (loads core + art, evals src/js 01..06 in a Node vm, times the real functions).
Times are Node on this Windows desktop. A mid-range Android phone is typically 4 to 6 times slower on JS, so multiply by that for "on phone" guesses. Those guesses are marked ESTIMATE.

## Baseline (measured)

| File | Raw | gzip -9 | brotli |
|---|---|---|---|
| index.html (shell + 42 KB inline CSS + 5 KB sprite) | 49,611 | 12,117 | 10,605 |
| app.<hash>.js | 86,295 | 28,019 | 24,742 |
| core.<hash>.json (2,312 songs) | 573,975 | 109,876 | 90,630 |
| art.<hash>.json (2,555 ids) | 286,335 | 74,699 | 65,255 |
| details.<hash>.json (lazy) | 321,401 | 61,964 | 53,493 |
| sw.js | 1,514 | 771 | |
| Paattu.html (single file) | 1,030,344 | 213,282 | |

- Critical path to first render: index 12 KB + core 110 KB + app 28 KB = about 150 KB gzipped. Art (75 KB) loads in idle time, details (62 KB) on first song card.
- Precache at SW install: all five = about 285 KB gzipped.
- The README numbers are stale: it says core 56 KB, app 15 KB, shell 5 KB, details 30 KB. Real values are about double. Fix the README or drop the numbers.
- GitHub Pages serves gzip only, and sends `Cache-Control: max-age=600` on every file (checked with curl on admin-auxo.github.io/paattu: `Content-Encoding: gzip`, `max-age=600`, even when brotli was offered). Brotli would save about 17 to 18% but is not available.
- Parse costs are small: JSON.parse core 7 ms, expand to objects 6 ms, art 1.5 ms, details 3 ms. Heap after load 26 MB. Data size is not the problem. Main-thread rendering is.

## Findings, ranked by impact

### 1. Home render blocks the main thread for about 425 ms, twice at startup (MEASURED)

- Where: `app/src/js/04-home.js:23` (`pick4`), called from `04-home.js:17` (loved artists), `:21` (collections), `:101` (packs).
- Evidence (cold memo, 2,312 visible songs):
  - `pick4` over all songs: 346 ms. `packsRaw()`: 143 ms. `homeView()` cold: 426 ms. Warm: 53 ms.
  - Cause: `.sort((a,b)=>rank(a)-rank(b))` calls `jit()` (which calls `hash()`, a char-by-char loop) twice per comparison (once for each side). That is about 26k comparisons x 2 hashes for one big list, repeated for about 25 collections and 9 packs.
  - Patched in the benchmark only (jit cached per id in a Map, single pass keeping the best 4): `pick4` 0.56 ms, `homeView` cold 22.5 ms, warm 11.3 ms. That is 19 times faster cold and 5 times faster warm.
- It happens twice at startup: `memoKey()` (`02-state.js:38`) includes `Object.keys(ART).length`. When `loadArt()` finishes (`03-render.js:4`) the art count changes, the memo is stale, and `render()` rebuilds everything again.
- ESTIMATE on phone: 1.5 to 2.5 s of frozen UI at launch, again about 1 s a second later when art arrives. This is the biggest INP/startup problem.
- Fix:
  1. Cache `jit(id)` per song (compute once in a Map or a field at load). `DAY` is constant per session.
  2. Replace sort-then-slice with one pass that keeps the best 4.
  3. Put `ART` readiness in the memo key as a boolean (`artReady`), not the key count. Better: do not re-render home when art arrives; call `paintArt()` only (covers already show a letter placeholder), and accept that mosaic picks stay as first chosen.
- Also at `04-home.js:5` `suggest()` plus `buildQueue(so)` run on every home render (7 ms; fine, but memoise by `st.who|hour`).

### 2. Cover images: no lazy loading, all fetched at once, opaque responses cached (MEASURED sizes, ESTIMATED effect)

- Where: `03-render.js:5` (`paintArt`), `build.mjs:73` (SW image handler).
- What happens: `paintArt` creates `new Image()` for every `.cv` and `.av` in the rendered view and sets `src` at once. There is no `loading="lazy"`, no viewport check. Rows below the fold are skipped by `content-visibility:auto` for paint, but their images still download.
  - Home: 139 `.cv` elements. Facet list "Romantic": 807 rows = 807 image requests. Occ view: 120 rows (`04-home.js:71` slices to 120). Browse lists have no row cap (`06-browse.js:38`).
  - Every `render()` rebuilds `#app` and creates the Image objects again for each cover (browser HTTP cache or SW cache answers, but the work and decode still repeat).
- Image source split (MEASURED from art.json): iTunes 384, YouTube 893, Wikipedia 868, none 167.
- 3a. Wikipedia covers are full-size originals. All 891 wiki cover entries end in `thumbnail_unscaled` and point at `upload.wikimedia.org/wikipedia/en/<hash>/<file>`. Sample (curl): 8.7 KB, 104 KB (Ghajini poster), 52 KB, 7.7 KB for tiles shown at 40 px. Two of six sampled requests returned HTTP 429 (rate limited). Wikimedia now also rejects non-standard thumbnail widths (a 100px request returned 400; 120px returned 200). Fix: build `…/wikipedia/en/thumb/<h>/<file>/120px-<file>` (standard widths: 20, 40, 60, 120, 250, 330, 500, 960). Sample 120px thumbs: 8 to 12 KB, versus up to 104 KB. For the `.lg` card use 250px. Ask for each size only through the art step (`data/art-wiki.mjs`), store a flag, not the full URL, to keep art.json small (avg wiki URL is 113 chars; 891 x 113 = 100 KB raw).
- 3b. iTunes sizes are right but could be tighter. Code asks 120 px for tiles (40 px CSS, 3x) and 300 px for `.lg`/`lgv`. Sample sizes: 100px 4 to 7 KB, 120px 5 to 9 KB, 300px 19 to 46 KB, 600px 63 to 180 KB. Keep 120 for tiles; use 200 or 250 for the 84 px song-card cover (3x = 252) rather than 300 if bytes matter; never 600.
- 3c. YouTube uses `mqdefault.jpg` (320x180, true 16:9, no bars): 14 to 19 KB. `default.jpg` is 120x90 with baked-in black bars (3.8 to 4.4 KB); `hqdefault` is 480x360 with bars (26 to 40 KB). mqdefault is the right pick for object-fit cover; it is about 2x the bytes of an iTunes 120 tile. Acceptable. 893 covers use it, so a scrolled 120-row list of YT covers is about 2 MB. Lazy loading matters most here.
- 3d. Opaque cache entries. `new Image()` without `crossOrigin` makes no-cors requests, so the SW caches opaque responses (`build.mjs:73` allows `x.type==='opaque'`). In Chromium each opaque entry is padded to about 7 MB of quota. With a cap of 900 that is up to about 6 GB counted against the origin (Chrome allows up to 60% of disk per origin, so it works until a low-storage phone is full; then `cache.put` rejects with QuotaExceededError and, because the put is not awaited, silently stops caching). All three image hosts send `Access-Control-Allow-Origin: *` (checked with curl for mzstatic, ytimg, upload.wikimedia.org). So `im.crossOrigin='anonymous'` gives real, correctly sized cache entries.
- Also: opaque 404/429 responses are cached too (`x.ok||x.type==='opaque'`), so one rate-limited Wikimedia reply can be stored as the cover forever (cache-first, `m||n`). With CORS enabled, `x.ok` is checkable and errors are not stored.
- Fix list:
  1. `paintArt`: only start images for elements in or near the viewport. Use one `IntersectionObserver` (rootMargin 300px) and `im.crossOrigin='anonymous'`, `im.decoding='async'`; or render real `<img loading="lazy" decoding="async" width height crossorigin>` inside the cover markup.
  2. Cap lists (see finding 4).
  3. Re-use: do not re-create Image objects for covers already painted. Keep a Set of ids with a loaded URL and apply the class directly.
  4. Wikipedia thumbs as above.
  5. `--art` blur layer: `.cv.has-art::before` (`02-components.css:21`) does `filter:blur(14px)` on every cover. On 120 rows that is 120 blur layers. Remove it for list rows (keep for the large card), or drop to a flat colour.

### 3. Search re-renders the whole Browse view on every keystroke, and does uncached work per keystroke (MEASURED)

- Where: `08-events.js:79-81` (input handler calls `render()` then `refocus`), `06-browse.js:40-56`, `02-state.js:32,36` (`key`, `nameHit`).
- Evidence: `browseView()` with search "kadhal" 84 ms, "ar rahman" 58 ms (landing 21 ms). The people loop at `06-browse.js:52` calls `nameHit(n,k)` which calls `key(n)` (an 11-step regex chain) for about 8 names per song, about 18k `key()` calls per keystroke, never cached. Song haystacks are cached (`s._h`) but names are not.
- Also every keystroke replaces `#app`, so the search input is destroyed and recreated (then refocused). On Android this can flicker the keyboard, drop IME composition (important for Tamil/Hindi typing), and costs a layout of the whole page.
- ESTIMATE on phone: 250 to 500 ms per keypress. That is poor INP (target under 200 ms; web.dev "good").
- Fix:
  1. Memoise `key()` per distinct string (Map). The name set is only about 2.5k strings. This alone should cut the cost by 80% or more.
  2. Build a prebuilt name index once (key -> {name, roles, count}) instead of scanning all songs per keystroke.
  3. Debounce input 80 to 120 ms and update only the results container (`#res`), not the input and not `#app`.
  4. Do not use `Fuse` until the own search has under 8 hits (already the case) and build the Fuse index lazily during idle time, not on the first fuzzy keystroke (`06-browse.js:49` builds `new Fuse(vis, …)` inside the render).
  5. Cap rendering of results at 60 (already).

### 4. Unbounded lists: facet/browse views render every row (MEASURED)

- Where: `06-browse.js:38` (`list.map(songRow)`), `listNow()` `08-events.js:77`. Also `06-browse.js:18` table has a 120-row cap with "Show all" (then up to 2,312 rows).
- Evidence: facet "Romantic" = 807 rows, 774 KB of HTML, 1,087 bytes per row. Building the string 24 ms (Node). The browser then has to parse 774 KB, style 807 rows with 6 to 8 nodes each and a staggered `rise` animation on each row (`02-components.css:76`; only the first 260 ms of delay is capped, but every row gets an animation object). ESTIMATE on phone: 300 to 800 ms for the tap that opens a big facet. Largest facets (Tamil, language, mood) have more than 800.
- `content-visibility:auto; contain-intrinsic-size:auto 64px` is already on `.list .sw` (`02-components.css:145`). Good (web.dev says it skips rendering of off-screen content; baseline since Sept 2024) but it does not save HTML parsing, DOM node count, or the image fetches above.
- Fix, simplest first:
  1. Render in chunks: first 60 rows, then an `IntersectionObserver` sentinel (or a "Show 60 more" button) appends the next chunk with `insertAdjacentHTML` (no full re-render). Tamil/English facets then cost about 60 rows to open.
  2. Apply the animation only to the first 12 rows (`.sw:nth-child(-n+12)`), none after. Today row 800 has `animation-delay: 260ms` and runs too.
  3. Full virtualisation is not needed at this size if (1) is done.

### 5. Service worker: image cache trim evicts fonts first, writes are not tied to the SW lifetime, one stale-index race (MEASURED from code)

- Where: `build.mjs:64-76`.
- 5a. Fonts and images share one `paattu-img` cache, trimmed oldest-first to 900 (`trim`, `:68`). Fonts (googleapis CSS + gstatic woff2) are written first, so they are the first to be deleted when 900 images accumulate. After that, offline use falls back to system fonts (a layout shift too). Fix: put fonts in a separate cache (`paattu-font`, no trim), or exempt hosts `fonts.*` in `trim`.
- 5b. `c.put(...)` and the navigation `caches.open(C).then(y=>y.put('index.html',c))` are fire-and-forget. The browser may stop the SW before they finish. Fix: `e.waitUntil(...)` around the put (and the trim).
- 5c. Navigation handler (`:75`) is stale-while-revalidate for `index.html`: it serves the cached shell and overwrites the cached `index.html` with whatever the network returned, including a 404/500 (no `x.ok` check). If the new `index.html` arrives before the new SW has installed its cache, the cached shell can name hashed files (`core.<new>.json`) that only exist on the network. Offline right then = "Could not load the song list". Fix: only put when `x.ok`; keep `index.html` in the versioned cache `C` only via the install step; do the revalidate by checking the new sw.js (the browser already does) instead of overwriting.
- 5d. `skipWaiting()` + `clients.claim()` + deleting old caches on activate (`:66-67`): an open old page that lazily fetches `details.<oldhash>.json` after a deploy will miss both cache and server (old file removed from Pages). `loadDetails` swallows the error (`01-data.js:3`), the sheet just has no notes. Low impact for a personal app. Fix if wanted: keep the previous version's cache until next activate, or reload the page on `controllerchange`.
- 5e. Trim is probabilistic: `Math.random()<.04` per image fetch (`:73`). It works on average, but the cap can be exceeded a lot during a burst (a 807-row facet adds 807 entries before the first trim). Fix: trim once per N puts using a counter in the SW, or trim in `waitUntil` after each put batch.
- 5f. Fuse.js is not cached by the SW (cdnjs is not in `IMGHOST`), so fuzzy search is gone offline even if it was used before; own-search still works. README says "works offline; search improves when online". Fix: add `cdnjs.cloudflare.com` to the runtime cache, or inline Fuse (24 KB raw, 7.4 KB gzipped) into the build. Inline removes a third-party fetch, a CDN dependency and an SRI question.
- 5g. Good as is: precache of the hashed shell, JS and JSON in a versioned cache; old caches deleted on activate; hashed names; image cache cross-version; navigation works offline; `skipWaiting`.
- No storage persistence is requested anywhere (grep for `storage.persist` finds nothing). Add `navigator.storage.persist()` after first successful load (see research). Chrome grants it silently for installed PWAs; Safari treats home-screen web apps as exempt from the 7-day eviction.

### 6. Fuse.js from cdnjs has no SRI and loads late (MEASURED)

- Where: `08-events.js:73`, `06-browse.js:49`.
- It loads on first focus of the search box (`:74`), so the first fuzzy search waits for the network (about 7.4 KB gzipped). No `integrity` attribute. cdnjs publishes SRI: `sha512-GrJ4P9yra6dftp5O0eaKFKS4ch1FYn1xR/VCHQIMJO1LNqcKhjkAkAETHYoE81Ffh3BjCJMWA/AZSYP521jxFA==` for `fuse.js/7.0.0/fuse.min.js` (from api.cdnjs.com, checked 2026-12-02). cdnjs sends `Access-Control-Allow-Origin: *`, so `s.crossOrigin='anonymous'; s.integrity='sha512-…'` works.
- Fix: inline Fuse into the bundle (best: works offline, no CDN, one request fewer) or add `integrity` + `crossOrigin` and cache it in the SW. Add a `<link rel="preload">` only if you want it earlier; do not preload it on every launch for a rarely used feature.

### 7. Render model: every action rebuilds `#app.innerHTML` (MEASURED string cost, ESTIMATED browser cost)

- Where: `03-render.js:27` (`render()`), `08-events.js` almost every handler.
- Evidence: occ view with the largest setting is 121 KB of HTML (`occView` 15 ms to build in Node, 120 rows, plus 2 KB dock, and the Filters sheet 16 KB, 9.7 ms). `render()` also resets `visCache` (`:28`), so `visible()` (2.6 ms) is recomputed on every render, and `paintArt` runs 3 times over app, layer and handoff.
- Taps like Swap, "New five", energy shift or a mood chip re-render the whole page, restart the 120 `rise` animations, rebuild every cover and all the Image objects. ESTIMATE on phone: 100 to 250 ms per tap (INP "needs improvement" at the top end).
- Fix, in order of value:
  1. Skip the 120-row "All that fit" list when only the queue changes (Swap, New five): update just `.queue`.
  2. Keep `visCache` until `S` or `SONGS` changes (invalidate in `save()` and in `applyRemote`), not on every render.
  3. Render the "All that fit" list lazily (first 30, then more on scroll), see finding 4.
  4. Mood chips/dock: `countsFor` runs per facet: 0.76 ms per call, 2.4 ms for the dock. Fine.
- Filter counts are cheap and need no change: `filtered()` 0.19 ms, `ranked()` 5.9 ms (largest setting, 954 songs, the `score()` calls `loved()` and `jit()` per song), `buildQueue` 5.9 ms, `tuneSheet` 9.7 ms. Cache `jit(id)` here too (same Map as finding 1) and `loved()` per song per `S.loves` version, and `ranked()` falls to about 1 ms.

### 8. Fonts (ESTIMATED effect, MEASURED structure)

- Where: `app/src/head.html:5-7`.
- Three Google Fonts families (Inter 4 weights, Plus Jakarta Sans 2, Newsreader italic 2) loaded with the `media=print` swap trick. That is non-blocking (good) and `display=swap`. But it costs 2 extra origins on the first visit (preconnect is declared) and about 8 font files. The SW caches them (cache-first), subject to the trim bug above.
- Fix options: (a) keep, fix 5a; (b) self-host two woff2 subsets (Inter variable, one display weight) in `app/src/fonts` and cache them with the precache list. (b) removes both third-party origins and makes first offline launch correct. Only worth doing if offline-first launch matters.

### 9. Small items

- Details JSON (`details.<hash>.json`, 62 KB gz) is fetched whole the first time a song card opens (`01-data.js:3`); fine. It is also precached, so after install it is free. The "lazy" claim in the README is therefore only true on the first visit.
- Art JSON 75 KB gz is precached AND fetched with `requestIdleCallback` (`03-render.js:4`); with precache the fetch is a cache hit. Fine. `people.json` entries are stored as full Wikipedia URLs with `?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail`; strip the query (about 70 chars x 418 people = 29 KB raw; gzips well, small gain).
- `.cv.has-art::before` blur + `.now::after` shimmer + `backdrop-filter:blur(16px)` on the tab bar and dock (`03-shell.css:1`, `02-components.css:127`) cost GPU on low-end phones. Dropping the dock blur is the cheapest of these (static background colour instead). ESTIMATE only, measure on a device.
- `songRow` calls `SONGS.find` in several event paths (`08-events.js:44, 165`) and in the home "Played recently" (`04-home.js:13`: up to 8 finds of 2,312). Use a `Map` by id (built once). Negligible alone, but free.
- Touch listeners: `pointerdown` and `pointermove` use `{passive:true}` (`08-events.js:125,143`). Good. `touch-action:pan-y` on sheets. No scroll listeners. No timers beyond toast and sync debounce.
- Fixed list of timers/observers: none leaking. `visibilitychange` pauses the CSS animations (`:98`). Good.
- Memory: 26 MB JS heap after load in Node (2,312 song objects, art map, details when loaded). Not a problem. The real memory cost is DOM + decoded images in huge lists (finding 4).
- `index.html` embeds 42 KB of CSS and the 5 KB sprite and is revalidated on every navigation (SWR). Fine because it gzips to 12 KB; splitting CSS into a hashed file would let it be cached once but adds a request. Not worth it.

## What is already good

- Hashed, immutable data and script names, a versioned precache, old caches deleted on activate.
- Core data in columnar form (`{f:[...], r:[[...]]}`), details and art split off. Parse costs are tiny.
- Passive pointer listeners, `content-visibility:auto` on list rows, `prefers-reduced-motion` support, animation pause when hidden, font swap without blocking.
- Preloads for core JSON and app JS in the shell.
- The own-search path avoids Fuse for most queries.
- Filter counts, ranking and queue building are fast (under 10 ms each for the biggest setting).

## Suggested order of work (value / effort)

1. Cache `jit()` per id and rewrite `pick4` (10 lines, saves about 400 ms at startup, twice).
2. Stop the second full home render when art arrives (memoKey).
3. Lazy image start (IntersectionObserver) + `crossOrigin` + Wikipedia 120px thumbs (check `data/art-wiki.mjs`).
4. Chunked list rendering for facet and browse lists; limit animations to the first rows.
5. Memoise `key()`; split search results from the input; debounce.
6. SW: separate font cache, `waitUntil`, `x.ok` guard on navigation, cache Fuse or inline it.
7. `navigator.storage.persist()`.
8. Update README sizes.

## How I measured

- Build: `node app/build.mjs` in a copy; sizes via Node zlib (gzip level 9, brotli default).
- Timing: `node .claude/skills/paattu-performance/scripts/bench.cjs [build-root]` (20 timed runs after 1 warm-up each; Node vm; real 01..06 source files; stubs for DOM and localStorage). It times logic and HTML string building only. It does not measure browser parse, layout, paint or image decode. No device or Chrome profile was run, so all phone numbers are estimates.
- Network: curl HEAD/GET on image hosts and on the live site (status, size, CORS and cache headers).

## Research notes (sources)

Service worker strategy
- Cache-first for hashed/versioned assets, network-first or stale-while-revalidate for HTML; navigation preload; ExpirationPlugin-style caps; cache only status 0/200 with intent: https://progressivewebapps.com/caching/strategies/ , https://web.dev/codelabs/pwa-training/pwa2-working_with_workbox , https://tappwa.com/blog/service-worker-caching-strategies . Paattu already follows the "hashed assets cache-first, shell SWR" pattern; the fixes above are about `waitUntil`, response checks and cache separation.

Opaque responses and quota
- Chrome pads each opaque cached response to about 7 MB of quota; use CORS responses for anything cached; cap the count. One developer saw about 18 GB counted for 2,500 images, and about 80 MB after adding `crossorigin`: https://mmazzarolo.com/blog/2024-11-06-service-workers-and-cors/ , https://medium.com/team-rockstars-it/about-opaque-responses-4b441a45ea0f , https://progressivewebapps.com/caching/storage-quotas/

Storage and persistence
- Chromium: `persist()` is granted silently for installed apps, high engagement or bookmarks; origin quota up to 60% of disk; LRU eviction skips persistent origins. Safari: 7-day cap on script-writable storage after no interaction, not applied to home-screen web apps; Safari 17+ gives browser apps up to 60% of disk per origin; `persist()` since Safari 15.2: https://web.dev/articles/storage-for-the-web , https://www.browser-storage.com/browser-storage-fundamentals-quotas/storage-quotas-eviction-policies/ios-safari-7-day-storage-eviction-workaround/ , https://instantpwa.com/blog/pwa-storage-quota-limits . Note: several of these are third-party blogs; web.dev's storage article is old (Safari details may have moved). Paattu keeps settings in localStorage plus Supabase sync, so eviction costs only the cache, not the data.

INP and long lists
- Break up tasks over 50 ms; `scheduler.yield()` (Chromium 129+, Firefox 142+, not Safari) with a `setTimeout` fallback; case study: 963 ms to 481 ms mobile INP after yielding: https://web.dev/articles/optimize-long-tasks , https://kurtextrem.de/posts/improve-inp
- `content-visibility:auto` with `contain-intrinsic-size:auto <height>` is Baseline since Sept 2024 and is the "middle ground" before virtualisation; it does not remove HTML parse, DOM size or image requests: https://web.dev/articles/content-visibility , https://web.dev/blog/css-content-visibility-baseline

Images
- Lazy-load below-the-fold images, add `decoding="async"` and width/height or aspect-ratio; never lazy-load the LCP image: https://web.dev/articles/optimize-lcp , https://web.dev/articles/fetch-priority , https://webperfclinic.com/article/native-lazy-loading-images-iframes-lcp-2026
- Wikimedia: only standard thumbnail widths (20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840) are allowed on direct requests; others are rejected; rate limits apply (the blog post reports a 429 after about 5 quick requests; I saw 429 on 2 of 6 originals and 1 of 4 thumbs): https://www.mediawiki.org/wiki/Common_thumbnail_sizes , https://phabricator.wikimedia.org/T414805 , https://dev.to/casper_tran_59c6a8b1e1f3d/wikimedia-thumbnails-now-thumbwikimediaorg-a-fixed-list-of-widths-and-webp-only-for-some-45am
- YouTube: `default` 120x90 (4:3, black bars), `mqdefault` 320x180 (16:9, no bars), `hqdefault` 480x360 (4:3, bars), `sddefault` 640x480, `maxresdefault` 1280x720 (16:9, not always present); a missing size returns a small grey placeholder, not 404: https://thumbnailsgrabber.com/youtube-thumbnail-url-guide , https://1of10.com/blog/youtube-thumbnail-downloader/ . My own byte check: default 3.8 to 4.4 KB, mqdefault 14 to 19 KB, hqdefault 26 to 40 KB.
- iTunes: size is part of the URL (`<w>x<h>bb.jpg`). My byte check on three covers: 100px 4 to 7 KB, 120px 5 to 9 KB, 300px 19 to 46 KB, 600px 63 to 180 KB. No official doc found; it is the common community-known pattern and the host replied 200 for all four.

Hosting
- GitHub Pages: gzip only (no brotli), `Cache-Control: max-age=600`, no custom headers; workaround is a CDN in front (Cloudflare) or another host: https://speedvitals.com/blog/github-pages-vs-cloudflare/ , https://github.com/12fdk/home-stories.12f.dk/issues/76 . Confirmed by curl on the live site. Because of the 10-minute max-age on Pages, hashed file names matter less than the SW does: the SW is what makes the files effectively immutable on a device.
- cdnjs SRI: the hash for fuse.js 7.0.0 `fuse.min.js` is published by `https://api.cdnjs.com/libraries/fuse.js/7.0.0?fields=sri` (value in finding 6); cdnjs sends CORS `*` and `immutable` caching. (A web search did not return an SRI-specific article; this is from the API and response headers.)
