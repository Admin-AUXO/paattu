---
name: paattu-performance
description: Use when changing Paattu (A:\AUXO\Github\paattu) code that affects startup, rendering, lists, search, images, the service worker, caching, data files or build output. Gives size budgets, measuring commands and rules for phone performance and offline behaviour.
---

# Paattu performance rules

Paattu is a phone PWA on GitHub Pages. Vanilla JS, no framework. Target: a mid-range Android phone, often offline.
Read `app/build.mjs` (service worker is generated there) and `app/src/js/*.js` before you change anything.

## Baseline (2026-12-02, 2,312 songs)

Gzipped sizes from `node app/build.mjs`:

- index.html 12 KB (49 KB raw, 42 KB of it inline CSS)
- app.js 28 KB (86 KB raw)
- core.json 110 KB (574 KB raw)
- art.json 75 KB (286 KB raw)
- details.json 62 KB (321 KB raw, fetched at first song card)
- Paattu.html (single file) 213 KB

First render needs index + core + app = about 150 KB gzipped.

Timings on desktop Node (`scripts/bench.cjs`). A phone is about 4 to 6 times slower:

- `homeView()` cold: 425 ms before the pick4 fix, target under 30 ms.
- `ranked()` biggest setting: 6 ms. `filtered()`: 0.2 ms. `tuneSheet()`: 10 ms.
- Browse search per keystroke: 58 to 84 ms before the key() cache, target under 20 ms.

## Budgets

- Critical path gzipped: under 200 KB. Say why if you add more.
- app.js gzipped: under 40 KB. No new runtime libraries. Fuse is the only one, and it should be inlined.
- core.json: add a column only if the list or filters need it. Everything else goes in details.json.
- No single JS task over 50 ms on a phone. Over 16 ms on desktop Node is a warning sign.
- Any list on screen: at most 60 rows in the DOM on first paint. Append more on scroll.
- Images on one screen: only those in or near the viewport are requested.
- Image cache cap: 900 entries, all CORS (not opaque).

## Measure (run all before saying done)

1. Build in a copy so the repo stays clean and `.secrets.env` is not read:
   `S=<scratchpad>; mkdir -p $S/bld/data && cp -r app $S/bld/ && rm -rf $S/bld/app/dist && cp data/songs.json data/art.json data/people.json $S/bld/data/ && (cd $S/bld && node app/build.mjs)`
2. Sizes: gzip every file in `$S/bld/app/dist` with Node zlib (`zlib.gzipSync(buf,{level:9}).length`). Compare with the baseline above.
3. Timing: `node .claude/skills/paattu-performance/scripts/bench.cjs $S/bld` (or with no argument after `node app/build.mjs` in the repo, since `app/dist` is git-ignored). It loads core and art from `app/dist`, runs `01..06` in a vm and times `visible`, `filtered`, `ranked`, `buildQueue`, `homeView`, `occView`, `tuneSheet` and `browseView` with search and facets. It times the real source files, so keep it that way.
4. Browser check (needed for anything about layout, images or the service worker): `node app/serve.mjs`, open `http://localhost:5178/dist/`, DevTools Performance with 4x CPU slowdown and Slow 4G. Look at long tasks and the Network image count on home, a big facet (Romantic) and a search.
5. Offline check: load once, go offline in DevTools, reload, open a song card, search a word. Then rebuild, reload twice, confirm the new version takes over.
6. State clearly what you measured and what you only estimated.

## Rendering rules

- Never sort or filter 2,000+ songs with a comparator that hashes, parses or builds strings. Precompute per song once (jitter, search keys, name keys) and reuse.
- Cache `key()` results per string. Cache `jit(id)` per id.
- Do not rebuild `#app` for a change that touches one block. Update the block (queue, list, results).
- `render()` must not clear `visCache` unless settings or songs changed.
- Memo keys must not include things that change once at startup (art count). Use a flag.
- Search input: debounce 80 to 120 ms, never replace the input element, update only the results container. Do not break IME typing (Tamil, Hindi).
- Lists: render a first chunk, append the next on scroll or tap. Keep `content-visibility:auto` and `contain-intrinsic-size:auto 64px` on rows.
- Entry animations only on the first rows. No per-row animation delay beyond 12 rows.
- Pointer listeners stay `{passive:true}`. No scroll listeners. Use IntersectionObserver for lazy work.
- No `backdrop-filter` or `filter:blur` on repeated rows. One on a fixed bar is acceptable.
- Heavy work in a handler: yield (`scheduler.yield()` if present, else `setTimeout 0`) between chunks.

## Image rules

- Request the smallest size that is 2 to 3 times the CSS size.
  - iTunes tiles (40 px): `120x120bb.jpg`. Song card (84 px): `250x250bb.jpg` at most. Never `600x600bb`.
  - YouTube: `mqdefault.jpg` (320x180, no bars). Not `default` or `hqdefault` (4:3 with black bars). `maxresdefault` may not exist.
  - Wikipedia covers: standard thumbnail widths only (20, 40, 60, 120, 250, 330, 500, 960). Use `/wikipedia/<wiki>/thumb/<h>/<file>/120px-<file>`. Never store the `thumbnail_unscaled` original. A non-standard width gets HTTP 400, and rapid requests get 429.
- Start an image only when it is near the viewport. Set `crossOrigin='anonymous'` and `decoding='async'`. Give the box a fixed size or `aspect-ratio`.
- Do not create an Image again for a cover that already loaded.
- Do not cache a response unless `res.ok`. Never cache a 429 as a cover.
- Every cover needs a fallback (letter tile). It must look fine with no network.

## Service worker and cache rules

- The SW is generated in `app/build.mjs`. Its version is a hash of the shell, app, core, details and art names. Any change to those files must change the version. Never hand-edit a version string.
- Hashed files: cache-first from the versioned precache. Never serve `index.html` cache-first without a refresh path.
- Put every cache write inside `e.waitUntil(...)`.
- Check `res.ok` (or status 0 only if you must keep opaque) before `cache.put`. Do not overwrite the cached `index.html` with an error page.
- Keep fonts in their own cache. Trimming images must never evict fonts or the shell.
- Trim image cache deterministically (counter), not by `Math.random()`.
- Old precache is deleted in `activate`. A page that is still open may ask for old hashed files. Make those lazy fetches fail quietly.
- Offline must work for: the shell, list, filters, song cards, own search. Fuzzy search may degrade, but must not break own search.
- Call `navigator.storage.persist()` once after the first good load (silent on installed Chrome, ignored where unsupported). Wrap in try/catch.
- Test updates: build, load, change one song, rebuild, reload twice. The new data must appear and the old cache must be gone.

## Hosting facts

- GitHub Pages: gzip only, `Cache-Control: max-age=600`, no custom headers. Do not plan around brotli, `immutable` or a `_headers` file.
- The SW is what makes assets effectively immutable on the phone.
- Third-party scripts need `integrity` (cdnjs publishes SRI) and `crossorigin`. Prefer inlining.

## Data rules

- `core.json` stays columnar (`{f:[...], r:[[...]]}`). Strings repeated 2,000 times belong in a lookup table.
- Art ids store a compact code (`y:<id>`, `w:<path>`, iTunes path). No query strings in stored URLs.
- A new field used only in the song card goes in details.json, not core.json.
- After a data change run `node data/songs.mjs build` (this builds the app too), then the measure steps.

## Do not

- Do not add a framework, a virtual-list library, or a bundler for performance. Small targeted fixes first.
- Do not add code comments. Explain in README.
- Do not put numbers in the README that you did not measure. Update the size lines when they change.
- Do not read `.secrets.env` to build. The build reads only `PUBLIC_*` lines and works without the file.
- Do not commit or push unless Ajay asks.
- Do not claim phone speed from desktop numbers. Say "estimated on phone" or test on a device or with CPU throttling.
- Do not lazy-load or animate something that must be visible at first paint (the "Now" card on home).
