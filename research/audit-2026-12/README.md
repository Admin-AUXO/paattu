# Paattu audit, December 2026

Four audits of the repo as of commit `e2b6ec6` (2,312 songs). Each has the evidence, file and line, fix and sources:

- [performance.md](performance.md): startup, rendering, images, service worker, sizes
- [design-features.md](design-features.md): UI, accessibility, layout at 360 px, feature gaps, roadmap
- [selection.md](selection.md): queue building, ranking, filters, counts, search, with simulation numbers
- [database.md](database.md): songs.json health, pipeline, free metadata sources

Rules that came out of the audits now live in project skills under `.claude/skills/`: `paattu-performance`, `paattu-design`, `paattu-selection` and `paattu-songs`. Each one ships its own measuring script.

## Fix first (small, high value)

1. **Era settings are wiped on every reload.** `app/src/js/02-state.js:5` has `/^(d{4}s|Before 1950)$/` with the backslash missing. Two audits found it independently.
2. **Home takes about 425 ms on desktop** (an estimated 1.5 to 2.5 s on a phone). `pick4` hashes the song id inside a sort comparator. Cache `jit` per id and choose the top 4 in one pass: measured at 22 ms.
3. **Home builds twice at startup.** `memoKey` includes the art entry count.
4. **Covers are never lazy.** Wikipedia covers are full-size originals: use 120px thumbnails, load images near the viewport only, and set `crossOrigin='anonymous'` so the cache doesn't fill with 7 MB-padded opaque entries.
5. **Search rebuilds the whole view on every keystroke.** This can break Tamil and Hindi keyboard input. Debounce it, update only the results, and cache `key()`.
6. **Digit-led artist names are deleted.** The `JUNK` regex at `data/merge.mjs:231` removes 2Pac, 50 Cent and 24kGoldn, so those songs have no singer.
7. **CRLF in `data/tamil-tags.txt`.** A rebuild on Windows writes `check: "partial\r"` on 8 rows. Split on `/\r?\n/`.
8. **`listNow` has no `pack` case.** Pack lists are empty, and "Play 5" plays one song.

## Fix next (selection quality)

- **The five artists you love dominate.** They are 19% of songs but about 72% of the top 24 picks, and 100% of queue picks in 7 settings. English is 0% of `party` picks although it is 32% of that pool.
- **Queues barely change.** Two days running share 23 to 24 of the top 24 songs, and each session sees about 2% of a big pool. Use weighted sampling without replacement, a time-decayed recency penalty, and per-queue caps on language and loved artists.
- **Queues get short.** A queue drops to 1 to 4 songs before the played pool resets, in 10 of 21 settings. Swap is a separate, weaker path that ignores the energy arc.
- **Play history.** `played` is one global set with no timestamps, and sync overwrites it rather than merging.
- **Settings capped in file order.** The 3-setting cap keeps the first three listed, not the best fits, and `river` is added after the cap, so 167 songs have 4.

## Fix next (design)

- **Tap targets.** Chips, icon buttons, the back button and tags measure 26 to 38 px. They need 44 px or more.
- **Sheets.** They need dialog semantics, focus handling, `inert` on the page behind, and an exit animation.
- **Light theme.** Tinted text uses a fixed lightness, so pack titles and eyebrows vanish in light mode.
- **First screen at 360 px.** "Pick a setting" sits below the fold.

## Data

- **Unverified rows:** 40% of rows, 60% of Hindi and 81% of Urdu/Punjabi.
- **Missing composer:** 43% of film songs.
- **No year:** 384 songs, so the cut-off never applies to them.
- **Ids:** they depend on title, film and file order. 38 cover entries are already orphaned.
- **Free sources worth adding:**
  - Deezer (keyless; gives BPM and ISRC)
  - MusicBrainz (1 request a second)
  - Wikidata SPARQL (composers)

  Spotify audio features are closed to new apps.

## README is stale

The README still says:

- five players (the app has two)
- build sizes of half the real ones (core is 110 KB gzipped, not 56 KB)
- "Reset all" (the app says "Clear all")
- a "recent settings" row on home that isn't built
- the old `A:\Trip Plan\Song-Chooser` rebuild path

## Not checked

- No real phone: swipe feel, haptics and player deep links are untested.
- Sync between two devices was not tested.
- Most web sources came from search summaries; the audits flag which ones.

## Done since the audit (2 Dec 2026)

- **Library rebuilt to the target mix:** 2,369 songs, of which 600 are Tamil, 575 English, 478 Hindi, 239 Telugu and Malayalam, 240 international, 120 calm and devotional, and 120 scores and themes.
  - 750 removals in all: 38 weak or duplicate songs, 41 earlier hand removals, and the rest from the rebalance.
  - About 800 new songs, mostly from Spotify playlist popularity.
- **Spotify research:** 214 searches and about 13,300 playlist tracks.
  - The popularity signal now drives which songs are kept.
  - 1,232 covers now come from Spotify, and the composer-as-singer credits are fixed on 77 songs.
- **Categorisation review:** Sonnet reviewers covered every song, giving 374 mood, scene, tag, language, kind and year fixes and 43 credit fixes.
- **Missing details:**
  - Composer missing on film songs: 575 → about 270.
  - Year missing: 384 → about 130.
- **Bugs fixed:**
  - merge kept dropping artists that start with a digit.
  - the CRLF `partial\r` values.
  - `picks.mjs` matched the wrong song on pages with a disambiguation hatnote (12 rows were wrong, including Thriller credited as "1999").
  - curation entries can now match by `id`.
- **Still open:**
  - the app code findings above (era regex, home speed, lazy covers, search, selection bias)
  - a faster cover pass for the songs left on YouTube, Wikipedia or with no cover
