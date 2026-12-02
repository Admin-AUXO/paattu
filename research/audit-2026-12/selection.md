# Paattu selection audit

Repo: A:\AUXO\Github\paattu. Scripts: `.claude/skills/paattu-selection/scripts/sim-selection.mjs` and `sim-search.mjs`. The sim loads the real `01-data.js` and `02-state.js` through `vm` with a seeded RNG, so numbers come from the shipped code. Data: 2312 songs, all visible with default settings.

## 1. How it works today

**Visibility** (`02-state.js:19-31`). `hideReason(s)` applies the Settings exclusions (song, language, collection, sound, era, year range, unverified, person by role). `visible()` is cached in `visCache`, cleared at the top of every `render()` (`03-render.js:28`).

**Pool** (`base`, `02-state.js:43`). Visible songs whose `scenes` intersect the setting's `sc`, minus devotional songs in SACRED settings when `S.sacred`. Scenes are fixed at build time by `FIT` in `data/merge.mjs:174-196`, max 3 per song (`:225`).

**Filters** (`filtered`, `:44`). `st.f` is AND across facets and OR inside multi-select (sound, language). Mood matches `mood` or `mood2`. Energy: "As set" applies no filter. Calmer/Livelier hard-filters to `[e0+shift, e1+shift]`.

**Score** (`score`, `:54`). `.35 + .25*eFit + .1 (song's first scene equals the setting's first scene) + .12*sing/5 (if o.sing) + .1*familiar/5 (if o.fam) + .04 chart/award + .12 loved artist + .14*jit(id) - .4 if played`. `eFit` falls linearly outside `o.e`, reaching 0 at 3 steps away. `jit = hash(id+DAY)`: one constant per song for the whole day (DAY is the UTC date at page load).

**Queue** (`buildQueue`, `:69`).
1. Rank the filtered pool. Drop played songs unless every song in the filtered pool is played.
2. Keep the top 24.
3. Draw songs one by one with weight `exp(-rank/6)`, times 0.08 if the film is already used, times 0.4 if the lead singer is already used. Stop at 5 or when the bag is empty.
4. Order the 5 by the setting's arc. Slot k targets `arc[round(k*(len-1)/4)]`. Greedy: each slot takes the remaining song closest in energy.

**Swap** (`:86`). Rank again, exclude queue and played, drop films already in the queue (soft: falls back if empty), pick uniformly from the top 8. No arc awareness, no memory of the swapped-out song.

**History.** `played` is one global Set of ids, written only by `markPlayed` (Play tap or swipe right, `08-events.js:13`). Persisted to localStorage `paattu.played`, synced wholesale (`payload()`), cleared only by the Settings button (`08-events.js:71`). No per-setting history, no timestamps, no decay. Swap and "New five" never write to it.

**Queue state** (`st.queue`) is memory only. It is rebuilt when empty or when any member left the filtered list (`occView`). Every filter, mood, energy, reset, hide and sync event sets `st.queue=[]`. After Play, the other 4 are kept and the queue is rebuilt with them as `keep`.

**Counts.** `countsFor(o,k,f)` (`04-home.js:42`) sets `st.f[k]=null`, runs `filtered`, tallies. A chip is disabled if its count is 0 and it is not selected. For multi-select facets (sound, language) the number is "songs if this facet were unset", not the gain from adding the value. `blocking(o)` (`:48`) removes each active filter alone and offers the one that restores the most songs. The energy segment has no counts.

**Search** (`06-browse.js:40-56`). `key()` (`02-state.js:32`) lowercases, strips diacritics and non-alphanumerics, then maps `zh>l, aa/ah>a, ee>i, oo>u, Xh>X (k g t d b p c j), doubled letters>single, w>v, t/d>t, k/g>k, b/p>p`. Every query token must be a substring of the title key (score 4-6), film key (2.5) or people key (1.5). Under 8 hits, Fuse.js runs on raw (un-normalised) text with threshold .34, if the CDN loaded. Names also match at 1 edit (`nameHit`, tokens of 4+ chars). Loved artists add .4.

## 2. Simulation numbers (50 builds per setting, no plays, seeded)

"top5/top10" = share of all picks that came from the 5 or 10 highest-ranked songs of that setting. "loved" = picks by the 5 default loved artists vs their share of the pool. "slot err" = mean absolute gap between slot energy and the arc target.

| setting | pool | films | top language, pool > queues | loved, queues vs pool | top5 / top10 | distinct songs in 50 builds | slot err |
|---|---|---|---|---|---|---|---|
| night-drive | 954 | 436 | Tamil 31% > 83% | 100% vs 19% | 46 / 76 | 23 | 0.18 |
| highway | 558 | 241 | Tamil 33% > 83% | 88% vs 20% | 49 / 77 | 24 | 0.17 |
| bike | 100 | 64 | Tamil 47% > 92% | 85% vs 23% | 44 / 77 | 22 | 0.38 |
| train | 215 | 145 | Tamil 52% > 97% | 92% vs 19% | 50 / 78 | 24 | 0.61 |
| gf-drive | 362 | 219 | Tamil 34% > 79% | 100% vs 20% | 50 / 79 | 23 | 0.16 |
| gf-intimate | 190 | 133 | Tamil 37% > 84% | 100% vs 26% | 48 / 76 | 24 | 0.60 |
| gf-missing | 112 | 76 | Tamil 39% > 88% | 96% vs 29% | 43 / 79 | 23 | 0.16 |
| drinks-early | 125 | **35** | English 46% > 34% | 49% vs 7% | 50 / 78 | 22 | 0.50 |
| drinks-peak | 304 | 140 | Tamil 35% > 81% | 73% vs 20% | 49 / 81 | 24 | 0.25 |
| drinks-late | 180 | 88 | **English 53% > 10%** | 68% vs 16% | 49 / 74 | 22 | 0.10 |
| bonfire | 138 | 86 | Tamil 49% > 84% | 80% vs 24% | 50 / 75 | 23 | **0.76** |
| party | 450 | 209 | **English 32% > 0%** | 100% vs 19% | 46 / 74 | 22 | 0.36 |
| parents | 114 | 91 | Tamil 46% > 70% | 97% vs 30% | 49 / 76 | 22 | 0.62 |
| rain | 167 | 121 | Tamil 46% > 87% | 100% vs 31% | 48 / 76 | 22 | 0.03 |
| morning | 205 | 153 | Tamil 45% > 77% | 99% vs 24% | 47 / 78 | 22 | 0.31 |
| temple | **38** | **24** | Tamil 50% > 58% | 59% vs 21% | 45 / 75 | 22 | 0.62 |
| gym | 289 | 133 | Tamil 36% > 90% | 100% vs 24% | 46 / 70 | 22 | 0.28 |
| focus | **66** | 50 | Instrumental 100% | 32% vs 6% | 46 / 78 | 23 | 0.24 |
| sleep | 85 | 60 | Instrumental 33% > 15% | 69% vs 20% | 44 / 72 | 24 | 0.30 |
| beach | **51** | **25** | English 55% > 28% | 41% vs 12% | 50 / 78 | 23 | 0.44 |
| river | 663 | 386 | Tamil 33% > 72% | 100% vs 22% | 49 / 80 | 23 | 0.42 |

Reading it:
- **Every build draws from about 22-24 songs.** In a 954-song pool that is 2% coverage per session until songs are played. The top 10 songs take 70-81% of all picks and the top 5 take about 48%.
- **Loved-artist bias dominates.** Loved artists are 19% of visible songs but 72% of the average top-24, and 100% of queue picks in 7 settings. With `loves=[]` the top-24 of `party` goes from 22 Tamil to 10 English plus Telugu, Hindi, Tamil and World. English is effectively unreachable in `party`, `drinks-late` and `gym`.
- **The daily jitter does nothing.** Top-24 overlap between two consecutive days is 23-24 of 24 in all 8 settings tested. "Fresh every day" is false. Freshness comes only from the played penalty and the random draw inside the 24.
- **Thin pools:** `temple` 38 songs (24 films), `beach` 51 (25 films), `focus` 66 (all instrumental), `sleep` 85. Few films: `drinks-early` has 125 songs from 35 films. Energy-lopsided: `gf-intimate` has 9 songs at energy 1 and 181 at 2, `sleep` 25 and 60, `drinks-peak` 155/149 at energy 4/5 only, `gym` 118/171.
- **Arc fit.** Selection ignores the arc (step 3 uses rank only; step 4 only orders). Mean slot error is above 0.5 for `bonfire`, `parents`, `train`, `temple`, `gf-intimate`, `drinks-early`.
- **No-repeat tail.** Playing every queue to the end, the first repeat appears right after the pool is used up (gym: queue 59 for 289 songs). Good. But the last queue before the reset is short (1-4 songs) in 10 of 21 settings (temple 3, beach 1, focus 1, gym 4, parents 4, drinks-peak 4, bonfire 3, gf-drive 2, gf-missing 2, rain 2).
- **Swap after exhaustion.** Gym with every song played: `buildQueue` returns 5, `swap(0)` changes nothing. With only 3 unplayed songs left the queue has 3.
- **As set is not enforced.** 16% of the `night-drive` pool (156 songs) and 12% of `parents` lie outside the setting's window and can still be drawn.
- **Same-film rule is soft.** Duplicate-film queues appeared within 50 builds in 6 settings (gf-missing 2, train 1, party 1, temple 1, beach 1), against the README's "no two songs from the same film".
- **Setting cap.** 167 songs carry more than 3 scenes because `river` is appended after the cap (`merge.mjs:228`). The cap keeps the first 3 in source order, not the best 3 (`:225`).
- **Packs.** stoner 140, rap 133, throwback 125, heartbreak 118, workout 443 (too broad), couple 173, chill 111, fresh 168, reels 153. No test throws. `reels` matches the `reels` tag (120 songs) or `viral`, both limited to the last five years.

## 3. Bugs and risks, ranked

| # | Where | Problem | Fix |
|---|---|---|---|
| 1 | `02-state.js:5` | The era regex `/^(d{4}s\|Before 1950)$/` lacks a backslash (`d`, not `\d`) and matches the literal "dddds". `sanitize` strips every era except "Before 1950" on each load and each sync pull. Era exclusions in Settings last only until reload. Verified: `sanitize({eras:["1990s","Before 1950"]}).eras` returns `["Before 1950"]`. | `\d{4}s`. One character. |
| 2 | `02-state.js:54-64`, `:69-73` | The loved bonus (+.12) plus a top-24 cut make the pool almost all loved artists. Other languages are cut. | Treat loves as a soft prior (weight x1.3-1.5), cap loved songs at 2 of 5 and any one language at 3 of 5 unless the pool lacks alternatives. |
| 3 | `02-state.js:34,41,69-73` | Top-24 only, weights `exp(-i/6)` (rank 0 = 1.0, rank 23 = 0.02; the top 6 hold about 63% of the mass), jitter constant per day. Same songs lead every session. | Sample without replacement from the whole pool with Efraimidis-Spirakis keys `u^(1/w)`, `w = exp(score/T)`, T about .08. Seed jitter per session. |
| 4 | `02-state.js:86-96` swap | (a) No-op when all played. (b) Ignores the arc, so a swapped-in song can be energy 1 in a peak slot. (c) Uniform pick over top 8. (d) Swapped-out song is not remembered and can return. (e) No lead-singer check. | One shared `candidates(o, exclude)` helper for queue and swap. Score by `weight * armFit(slot)`. Keep a per-session `skipped` set. |
| 5 | `02-state.js:69-72` | Reset only when every filtered song is played, so before that the queue shrinks to 1-4 songs. The reset is judged on the filtered list but history is global: narrowing to one mood looks fresh yet clears nothing. | Use a time-decayed penalty instead of a hard drop, and top up from the least recently played so the queue is always min(5, pool). |
| 6 | `02-state.js:12`, `08-events.js:13,176,189`, `04-home.js:13` | `played` is an unbounded Set with no timestamps and no decay, shared by all settings. "Played recently" uses insertion order, so replaying an old id does not move it up. Sync overwrites the set wholesale, so two devices lose each other's plays. | Store `{id: lastPlayedMs, n}`; merge by max on sync; penalty `0.4*exp(-days/14)`; cap near 2000 entries. |
| 7 | `04-home.js:6`, `08-events.js:29` | The home suggestion runs `buildQueue(so)`, which calls `filtered()` on the global `st.f`. That still holds the filters of the setting you just left, so the card can show a filtered pool or vanish. The mosaic is re-randomised on every render, including each Who toggle. | Pass an explicit filter object to `filtered/ranked`, or clear `st.f` on Home. Seed the home pick by day, hour and setting. |
| 8 | `02-state.js:44-58` | "As set" has no energy filter. Calmer/Livelier hard-filter, but `score` still uses the unshifted `o.e`, and arc targets are absolute. Calmer on sleep leaves 25 songs, on gf-intimate 9. No counts on the energy segment. | Compute an effective `{e:[lo,hi]}` once and use it for filter, score and arc offset. Show counts on the three buttons. |
| 9 | `02-state.js:75` | Same film is a x0.08 weight and same lead singer x0.4, not constraints. Small pools break the README promise. | Hard rule first, relax only if fewer than 5 remain (or MMR, section 4). |
| 10 | `08-events.js:38,161` | After each Play the 4 kept songs are re-sorted against the arc from slot 0. The queue reshuffles and the arc restarts instead of advancing. | Keep kept songs in order; append the new one at the tail, targeting the next arc position. |
| 11 | `02-state.js:34` | `DAY` is `toISOString()` (UTC): flips at 05:30 IST and is fixed at page load for an open PWA. | Local date, or a per-session seed. |
| 12 | `merge.mjs:225,228` | `.slice(0,3)` keeps the first 3 scenes in source order, not the best by fit. `river` is pushed after the cap (167 songs have 4). The `+.1` term compares `scenes[0]`, so it rewards source order. | Rank scenes by fit before capping, cap after `river`, replace the `+.1` term with a fit measure. |
| 13 | `06-browse.js:46-50`, `02-state.js:32` | Tanglish gaps, below. | Below. |
| 14 | `04-home.js:42` | OR-facet counts (sound, language) show "if this facet were off". After picking Tamil the Hindi chip shows Hindi alone, but tapping gives Tamil plus Hindi. | Show "+N" for OR facets, or the union count. |
| 15 | `01-data.js` PACKS | `workout` (443) includes any energy-5 dance, anthem, edm or rap song. `reels` is fine (120 songs carry the tag). | Tighten workout to the gym scene or (energy 5 and tempo fast). |

**Tanglish (`key()`, tested in `sim-search.mjs`).**
- Works: vaanam/vanam, azhagu/alagu, mazhai/malai, kadhal/kaadhal, pudhu/puthu, pattu/paattu, thendral/tendral, nenjukkul/nenjukul.
- Misses (different keys): yennai/ennai (leading y), shivakarthikeyan/sivakarthikeyan (sh/s), sinna/chinna (ch/s), rehman/rahman (e/a), jesudas/yesudas (j/y), vijai/vijay (ai/ay), shri/sri, ishk/ishq (k/q), fir/phir (f/ph), kaatru/kaathu (tr), talapathi/thalapathy (final i/y).
- False merges: t/d, k/g, b/p collapse makes "bad" equal "pat". With substring matching and a 2-char minimum, short queries match large sets.
- Fuse (the only title typo tolerance) runs on the raw text, only when under 8 hits, only if the CDN loaded. Offline there is none. `lev1` covers names only.
- Fixes: add sh/ch/s, ph>f, q>k, word-initial y dropped, ai/ay/ei, final i/y, tr/ndr/nr, rr>r. Precompute normalised keys at build time and feed the same key to Fuse (`getFn`) so typo tolerance and Tanglish combine. Require 3+ chars for substring on people and film, rank prefix matches higher.

## 4. Improvements, with research

1. **Weighted sampling without replacement over the full pool.** Efraimidis and Spirakis (2006): key `u^(1/w)`, take the 5 largest. One pass, exact, every song has a chance. https://utopia.duth.gr/~pefraimi/research/data/2007EncOfAlg.pdf , https://arxiv.org/pdf/1012.0256 , sample code https://maxhalford.github.io/blog/weighted-sampling-without-replacement/
2. **Recency decay, not a binary played flag.** Spotify's "Fewer Repeats" shuffle (Nov 2025) generates several random orders and keeps the one with the best freshness score, penalising recently played tracks more the earlier they sit; standard shuffle stays pure random. The same idea fits here as a time-decayed penalty. https://engineering.atspotify.com/2025/11/shuffle-making-random-feel-more-human
3. **Spacing for perceived randomness.** Spotify's 2014 balanced shuffle spreads each artist evenly because true random looks clumpy (reported by secondary sources; original post "How to shuffle songs?" by Lukas Polacek, not opened). Apply to film and lead singer within and across consecutive queues. https://www.slashgear.com/1546972/how-to-fix-spotify-shuffle-feature/ , patents https://patents.justia.com/inventor/lukas-polacek
4. **MMR for the 5-slot pick.** Greedy `lambda*relevance - (1-lambda)*maxSim(selected)` with sim = same film 1, same lead singer .6, same language and mood .3, lambda about .7. Replaces the x0.08 and x0.4 constants with one tunable. https://www.semanticscholar.org/paper/The-Use-of-MMR-and-Diversity-Based-Reranking-in-and-Carbonell-Goldstein/fb27d922754a8bfb8dee582f0231f55174fd50e3 , survey (names DPP as the alternative) https://arxiv.org/pdf/2212.14464
5. **Energy arc as a constraint during selection.** DJ practice: open at about 60-70% of peak, build, peak, cool down, with small waves inside; choose by energy first, then key and BPM. Pick slot by slot (best song for the target energy among MMR survivors) so the arc is met, or assign 5 songs to 5 targets by min-cost matching instead of greedy. https://dj.studio/blog/anatomy-great-dj-mix-structure-energy-flow-transition-logic , https://www.setflow.app/blog/dj-set-energy-flow , https://www.openkeyscan.com/energy-level-mixing . Spotify research: sequence-aware playlists have more coherent acoustic flow and 2.73% fewer skips. https://research.atspotify.com/2023/10/exploiting-sequential-music-preferences-via-optimisation-based-sequencing
6. **Explore/exploit with implicit feedback (one user).** Treat each (setting, song) as a bandit arm. Reward: Play +1, Swap-away -1 (weaker for slot 1). Thompson sampling with Beta priors seeded from `loved` and `familiar`, so "artists you love" is a prior that data can override. Spotify's BaRT uses contextual bandits for explore/exploit; a later Spotify paper found uniform exploration drifts too far from taste while exploration around the user's interests works. https://static1.squarespace.com/static/5ae0d0b48ab7227d232c2bea/t/5ba849e3c83025fa56814f45/1537755637453/BartRecSys.pdf , https://arxiv.org/pdf/2509.05460 , LinUCB for music https://arxiv.org/html/1311.6355 . Blog claims about skip thresholds and epsilon-greedy are unverified; do not copy them.
7. **Context-aware framing.** The literature treats activity as a context dimension but finds per-activity taste hard to infer from logs alone, so combine with content and personal priors (what Paattu does with hand-tagged scenes plus loves). Keep feedback per setting, not in one global played set. https://www.researchgate.net/publication/352792887_Context-Aware_Recommender_Systems_in_the_Music_Domain_A_Systematic_Literature_Review , https://studenttheses.uu.nl/handle/20.500.12932/45445 , https://arxiv.org/pdf/1710.03208
8. **Faceted counts.** Show counts, disable zero options, offer a recovery that names the most restrictive filter, keep selected options in place. Paattu already does this; gaps are #14 and #8. https://baymard.com/blog/ecommerce-filter-ui (search summary only, page not opened) , https://www.fernandoux.com/en/wiki/techniques/filters-and-faceted-search/
9. **Tanglish normalisation.** Collapse doubles, accept zh/z/l for ழ, treat th/t, t/T, n/N as ambiguous, normalise nr/ndr, then phonetic key plus edit distance. https://github.com/DeepanBalaji123/tanglish-tamil-translation , https://github.com/Saffiya-7/tanglish-kit , https://en.wikipedia.org/wiki/Tanglish

Research caveat: only the Spotify engineering post was opened in full. The rest are search-result summaries.

### Proposed pipeline (small, testable)
1. `candidates = filtered(o)` with an explicit filter object (no global state).
2. `w_i = exp(score_i/T)`, where score uses time-decayed recency, a per-setting feedback prior, and loves as a prior only.
3. For slot k = 0..4 with target `t_k`: gain = `w_i * armFit(e_i, t_k)`, minus the MMR penalty against chosen songs; draw by E-S keys.
4. Quotas: any one language at most 3 of 5, loved artists at most 2 of 5, unless the pool cannot satisfy them.
5. Always return min(5, pool) songs, topping up from the least recently played.
6. Swap runs steps 2-3 for one slot with the queue as `chosen`.
