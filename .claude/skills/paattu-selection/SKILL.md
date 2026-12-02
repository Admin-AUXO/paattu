---
name: paattu-selection
description: Rules for changing how the Paattu song chooser picks, ranks, filters, counts and searches songs. Use when editing queue building, swap, scoring, play history, mood/energy/Filters-sheet logic, filter counts, Settings exclusions, PACKS, setting-fit rules in data/merge.mjs, or Browse search (Fuse, Tanglish key). Not for visual or CSS work.
---

# Paattu selection rules

Repo: `A:\AUXO\Github\paattu`. Plain JS, no framework. `app/src/js/*.js` are concatenated into one script by `app/build.mjs`, so every top-level name is global. No code comments in this repo; explain in README.

## Where each piece lives

| Piece | File and symbol |
|---|---|
| Defaults and loved artists | `01-data.js` `DEFAULTS`, `LOVE0` |
| Settings load and repair | `02-state.js` `sanitize`, `S` |
| Exclusions | `02-state.js` `hideReason`, `visible` (cached in `visCache`, cleared in `render()`) |
| Setting definitions (who, scenes, energy window `e`, `arc`, `sing`, `fam`) | `01-data.js` `OCC`, `SACRED` |
| Packs | `01-data.js` `PACKS` (tests over song fields; hidden under 12 songs, `04-home.js packsRaw`) |
| Pool, filters, score, queue, swap | `02-state.js` `base`, `filtered`, `score`, `ranked`, `buildQueue`, `swap` |
| Play history | `02-state.js` `played` (Set), `08-events.js` `markPlayed`, sync `payload/applyRemote` |
| Filter counts, blocking filter, chips | `04-home.js` `countsFor`, `chips`, `blocking`, `tuneSheet`, `dockView` |
| Browse search | `06-browse.js` (token match, Fuse, `nameHit`), `02-state.js` `key`, `lev1` |
| Setting-fit rules (`FIT`), max 3 scenes, mood/sound assignment | `data/merge.mjs` (`FIT` near line 174, cap near 225) |
| Song data | `data/songs.json`; app gets the subset `F` in `app/build.mjs` |

## Invariants that must hold

Queue and ranking
1. A queue has `min(5, pool)` songs. It is never shorter because songs were played.
2. No two songs from the same film in one queue when 5 distinct films exist (null film is exempt). Prefer same-lead-singer spacing too.
3. No song repeats until the filtered pool is used up. Use a soft, decaying penalty or an explicit reset; never leave the user with an empty or short queue.
4. Every song in the pool can appear over time. Do not cut the sampling set to a small top-N without a recency or exploration mechanism.
5. The queue follows the setting's arc: slot k targets `arc[round(k*(len-1)/4)]`. Swapping a slot must respect that slot's target.
6. A queue member always passes the current filters and Settings exclusions. Anything hidden (song, person, language) leaves the queue and Home immediately.
7. Swap works whenever the pool has any song outside the queue, including after the played set is exhausted.
8. Home suggestions must not depend on filters of another setting (`st.f` is per setting).

Filters and counts
9. Counts are computed with every other active filter applied and this facet removed. A zero-count option is disabled unless selected. For OR facets (sound, language) the number must be labelled so it cannot mislead.
10. "As set" and Calmer/Livelier use one effective energy window for filter, score and arc target.
11. When the list is empty, `blocking()` names the single filter that restores the most songs, and one tap removes it.
12. Changing a filter, mood, energy or Settings clears or revalidates `st.queue`; stale songs never stay on screen.

Settings
13. Every exclusion in `hideReason` has a matching control in `07-settings.js` and survives `sanitize` (reload, sync pull). Test the round trip: `sanitize(JSON.parse(JSON.stringify(S)))` must equal `S`.
14. Devotional songs stay out of `SACRED` settings when `S.sacred`.
15. `yearMin/yearMax` and `keepUndated` behave identically on Home, Browse and queues (all use `visible()`).

Data and setting-fit
16. A song has at most 3 scenes, chosen by best fit, not by file order. `river` obeys the same cap.
17. `FIT` rules stay honest to the README (gym needs energy 4+ and party, pumped or happy; focus instrumental only; temple devotional only). Change the README table when a rule changes.
18. A pack test only reads fields that exist in `data/songs.json`. A pack under 12 songs disappears: check sizes after any data change.

Search
19. The same `key()` normaliser is used for the query and for every indexed string. Any change is tested against a pair list (below).
20. Search never throws offline (Fuse is optional).

## Pitfalls seen in this repo

- A regex written without a backslash (`d{4}s`) silently wiped every saved era filter. After editing regexes in `sanitize`, run the round-trip test.
- `filtered()` reads global `st.f`. Any code that calls `buildQueue`, `ranked` or `base` outside the current setting must save and restore or pass its own filters.
- `score` has a per-day constant jitter (`jit`); it does not make queues different from day to day. The loved bonus and the top-24 cut can leave a language or artist group out entirely. Check language mix and loved share after any scoring change.
- `played` is global and unbounded, synced wholesale. A change to its shape needs a migration in `applyRemote` and `sanitize`.
- `swap` and `buildQueue` are separate code paths. A change to candidate selection must land in both.
- Counts for `era`, `md`, `singers`, `heroes` are top-N lists (`top()` in `tuneSheet`); a selected value outside the top N is prepended.
- `merge.mjs` scene cap and fit rules change pool sizes. Re-run the simulation after every `node songs.mjs build`.

## How to test: simulate, do not eyeball

Two scripts ship with this skill. Run them from the repo root; they print to stdout and change nothing:

```bash
node .claude/skills/paattu-selection/scripts/sim-selection.mjs
node .claude/skills/paattu-selection/scripts/sim-search.mjs
```

`sim-selection` gives one row per setting (pool, films, language mix, energy spread, slot error, duplicate-film queues, coverage, top-5 and top-10 share, loved share, top-language share) plus a play-through. `sim-search` tests `key()` spelling pairs and pack sizes. Extend them rather than writing new ones. Do not edit app code to make it testable.

How they work, and what to add:

1. Load the real code in a `vm` context: stub `window.__SONGS` (from `data/songs.json`), `localStorage` (in-memory), `ART={}`, `sync={touch(){}}`, and a seeded `Math.random`. Run `01-data.js` + `02-state.js`, then a probe line that exports `OCC, base, filtered, ranked, buildQueue, swap, st, S, played, sanitize` onto `globalThis`. Add `04-home.js` if you need `countsFor`/`blocking`. Do not copy functions; copying drifts.
2. Per setting (all `OCC`), 50 `buildQueue(o,[])` runs with `st.f={}`:
   - pool size, distinct films, language mix, energy histogram;
   - distinct songs seen, share of picks from the top 5 and top 10, loved-artist share vs pool share, top language share vs pool share;
   - slot energy error against `arc`;
   - duplicate-film queues (must be 0 when there are 5+ films).
3. Play-through: call `played.add` for all 5 each round until the pool is used. Check every queue has `min(5,pool)` songs, no repeat before exhaustion, and that `swap(0)` still works after exhaustion.
4. Filters: for each setting and each facet, `countsFor` equals `filtered().length` after selecting the option. Calmer and Livelier counts do not exceed the pool. Zero-count options are disabled.
5. Settings round trip: set each exclusion, `sanitize(JSON.parse(JSON.stringify(S)))`, compare.
6. Search: assert pairs share a `key()` (vaanam/vanam, azhagu/alagu, mazhai/malai, pattu/paattu, kadhal/kaadhal, pudhu/puthu) and that known negatives stay different. Add new pairs when you change `key()`.
7. Compare before and after numbers in one table. A scoring change is accepted only if: queue length always `min(5,pool)`, duplicate-film queues 0, top-10 share of picks falls, no language that is at least 15% of a pool falls to 0% of picks, loved share stays above its pool share but below 70%.

Reference numbers today (default settings, 2312 songs): top-10 songs take 70-81% of picks; loved artists are 19% of songs and about 100% of queue picks in large pools; English is 0% of `party` picks; two consecutive days share 23-24 of 24 top songs. Treat these as the baseline to beat.

## Before you say done

- Run the simulation script and report the before and after table.
- Run `node app/build.mjs` (from the repo root) and open `app/Paattu.html` or the dist build in the browser pane. Open one setting, press Swap and New five, apply a filter that empties the list and use the blocking-filter button, hide a person in Settings and reload.
- State what you did not test (sync between two devices, offline Fuse).
- Do not commit or push unless asked. Keep the repo on `main`.
