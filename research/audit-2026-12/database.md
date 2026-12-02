# Paattu database and pipeline audit (2 Dec 2026)

Scope: `A:\AUXO\Github\paattu\data`. Read-only. Main script: `.claude/skills/paattu-songs/scripts/db-health.mjs`. A merge re-run was done on a COPY (a temp folder), never in the repo.

## 1. DB health (songs.json, 2,312 rows, 2.42 MB, about 1,073 B per row)

- Language: Tamil 760, English 551, Hindi 438, Telugu 178, Malayalam 159, Instrumental 111, World 48, Urdu/Punjabi 32, Arabic 26, Sanskrit 9.
- Kind: film 1342, pop 599, indie 210, instrumental 111, arabic 29, devotional 21.
- Check: verified 959, unverified 936 (40%), catalogue 271, partial 146.
- Unverified share by language: Urdu/Punjabi 81%, Hindi 60%, Malayalam 56%, World 54%, Telugu 47%, English 38%, Tamil 31%.
- Decade: 2010s 741, 2020s 623, undated 387, 2000s 255, 1990s 147, 1980s 100, older 60 (classical instrumentals, 1950s-70s pop).
- Mood: romantic 695 (30%), party 418, pumped 370, reflective 186, happy 181, peaceful 143, longing 111, heartbreak 91, nostalgic 68, devotional 49. mood2 set on 1,491 rows.
- Sound (vibe): melody 978, dance 347, anthem 261, rap 128, trippy 118, pop 118, instrumental 79, indie 67, edm 40, jazz 26, others small.
- Scenes per row: 1 scene 347, 2 scenes 1040, 3 scenes 758, 4 scenes 167. `river` is 663 rows, the second most common scene.
- Company (via the OCC `who` map in 01-data.js): me 1715, her 1009, friends 1143, family 902.
- Cover coverage: 2,145 of 2,312 (93%). YouTube `y:` 893, Wikipedia `w:` 868, Apple 384, none 167. Of the 167 missing, 147 are unverified (Tamil 61, Malayalam 46, Hindi 25).
- Schema: all rows carry the same keys except `more` (116 rows). No null or wrong types in core fields. Null or empty: year 384, film 736, director 1,621, lyricists 1,487, md 1,434, heroes 1,374, sing/familiar 21, vocal 24, `why` 1,920, `src` 948.
- No duplicate ids. No cut-off violation among dated rows. No `scenes` and `avoid` overlap. No `mood2 == mood`. All scenes valid. Energy always 1-5. Apple links all match the expected shape; `ms` is duration (30 s to 12 min), not an id.
- Distribution skew: energy 3 = 686, 2 = 672, 4 = 585, 5 = 332, 1 = 37. Energy 1 is nearly unused, so "sleep/meditation/gf-intimate" pools are small (74, 14, 190).

## 2. Data-quality issues, ranked

### A. Bugs that silently lose or corrupt data

1. **Artist names starting with a digit are deleted.** `merge.mjs:231` `JUNK` has `|^\d`. Raw rows with `2Pac`, `50 Cent`, `24kGoldn` end with empty singers: `changes-changes`, `candy-shop-50-cent`, `mood-24kgoldn`; `california-love` keeps only Dr. Dre and Roger Troutman. Also loses 21 Questions, Many Men, Dear Mama. Fix: allow `^\d` when the name has letters after it (`/^\d+$/` only). Add aliases for these.
2. **Cut-off is bypassed by undated rows.** `merge.mjs:269` `if (!r.year ...) return false`. 384 rows have no year (327 of them unverified; English 156, Tamil 94, Hindi 77). Example: `rivers-of-babylon-nightflight-to-venus` is Boney M. 1978, outside the English 1980 rule, not exempt (tags reggae). Fix: in `picks.mjs` accept a `year=` override on every unverified pick, and make `songs.mjs check` list undated rows of non-exempt kinds. The pick list already knows the year for most.
3. **`merge.mjs` is not safe to re-run on this Windows checkout.** `tamil-tags.txt` has CRLF; `merge.mjs:94` splits on `\n` only, so `check` becomes `"partial\r"`. On the copy re-run, 8 rows changed (`aasaiya-kaathula-johnny`, `vaaji-vaaji-sivaji`, `snehidhane-alaipayuthey`, ...) and `check` then shows two different "partial" values. Everything else reproduced byte for byte (2312 rows, same ids). Fix: `.split(/\r?\n/)` at line 94; also add `* text eol=lf` to `.gitattributes` (repo has `core.autocrlf=true`).
4. **Silent drops of invalid pick vocabulary.** From `picks-check.mjs` over 2,644 song lines: 104 lines use scenes not in the allowed list (`family`, `calm`, `friends`, `party`, `rain,parents` mix-ups) and 21 use moods not mapped (`devotional`, `sufi`, `motivation`). `merge.mjs:59` and `:57` filter them out with no log. 16 lines use tag `folk` (not a tag). Fix: have `picks.mjs` validate against the lists and print `BAD scene x` into the log, exit non-zero.
5. **`songs.mjs check` cannot report dropped picks.** `songs.mjs:27` counts log lines starting with `DROP`; `picks.mjs` never writes `DROP` (it writes `ok`, `cat`, `part`, `UNVER`, `fix ...`). The report always says 0. README still claims unmatched rows are dropped, but they are kept as unverified.
6. **Chart and award claims without evidence.** Tag counts: chart 63, award 10. 14 chart rows have no `why`: `apt-apt`, `let-it-go-frozen`, `drunk-in-love-drunk-in-love`, `see-you-again-furious-7`, `sunflower-sunflower`, `watermelon-sugar-watermelon-sugar`, `closer-closer`, `just-the-way-you-are-just-the-way-you-are`, `my-heart-will-go-on-titanic`, `i-don-t-want-to-miss-a-thing-armageddon`, `beautiful-things-beautiful-things`, `golden-golden`, `dynamite-dynamite`, `butter-dynamite`. Several are known not to be year-end number ones (Let It Go peaked below number one in the US; APT peaked at 3 on the Hot 100). 6 Hindi chart rows (`saiyaara-saiyaara`, `kaun-tujhe-m-s-dhoni-the-untold-story`, `raataan-lambiyan-shershaah`, `apna-bana-le-bhediya`, `chaleya-jawan`, `pehle-bhi-main-animal`) have `why` set to the SINGER NAME, so no evidence, and README says no Hindi chart list exists. 4 chart rows are unverified yet have a `why` citing Wikipedia (`we-belong-together-english`, `humble-bad-blood`, `anti-hero-rain-on-me`, `empire-state-of-mind-fireflies`). `naatu-naatu-rrr` and `skyfall-skyfall` have award with no `why`. `verify-charts.mjs:15` accepts any page that contains the words "year-end" or "No. 1" anywhere, which is too loose, and it is only run by hand on one file. `viral` 190 tags (139 without `why`), `stoner` 106 (89 without), `cult` 43 (13 without). Fix: make `merge.mjs` strip `chart` and `award` unless `why` starts with a URL or a named list, and rerun verify-charts per list.
7. **ID instability.** `merge.mjs:148-149` builds id = slug(title-film-or-singer) cut at 48 chars; collisions get `-2` in file-read order. 21 ids end in `-2` (`maari-gethu-maari-2`, `come-back-indian-indian-2`), 45 ids are truncated at 48. Any change of film name, alias or file order renames ids. Result: 38 `art.json` keys are orphaned (`gerua-dilwale`, `brown-munde-ap-dhillon`, `wake-me-up-wake-me-up`), and the user's hidden-song ids stored in the phone state and in Supabase break. Fix: keep an `ids.json` map (key -> id) and reuse it, never renumber.
8. **Duplicates that slipped through.** `vaa-vaathi-vaa-g-v-prakash-kumar` and `vaa-vaathi-vaathi` share Apple track id; `uyirey-amaran` and `uyire-amaran` are the same song; `sambo-siva-sambo-naadodigal` is catalogue with no Apple link. Version-like titles in the DB: remix/lofi/unplugged x15 (`naa-ready-lofi-anirudh-ravichander`, `calm-down-remix-trap-remix-guys`), against the "no covers or remixes" rule.
9. **Nonsense strings in credits.** `nbsp` appears in `thooku-durai-viswasam` and `jailer-theme-instrumental-jailer` (HTML entity not decoded in `wiki.mjs clean`). People named `Rahman (actor)` and `Rahman` (rows `kalyana-maalai-pudhu-pudhu-arthangal`, `margazhi-thingal-allava-sangamam`, `varaaga-nadhikkarai-sangamam`; this is Rahman the Malayalam actor, but it sits near A. R. Rahman in search). `Jr.` and `L. V.` stand alone in `gangsta-s-paradise-gangsta-s-paradise` (a `Coolio ft. L.V.` split on ".").

### B. Credits completeness

10. **Film songs with no music director: 575 of 1,342 (43%)**: unverified 462, catalogue 85, verified 27, partial 1. Hindi 225, Tamil 197, Telugu 84, Malayalam 44. Catalogue rows (Apple) never carry a composer, so the composer filter and "artists you love" miss them. Verified examples that should be fixable: `onnum-puriyala-kumki`, `ethir-neechal-ethir-neechal`, `jolly-o-gymkhana-beast`, `halamithi-habibo-beast`. Fix: a `fix|` line using the film page; or have `picks.mjs` fall back to the infobox `music` field when no track row matches (code at `picks.mjs:49` already does for matched pages, but unverified rows skip it).
11. **Singers empty on 54 non-silent rows** (37 film/unverified, 13 pop/unverified, 3 pop/verified incl. the digit-name bug). 92 rows have empty `singers` overall (instrumentals included).
12. Lyricist missing on 791 of 1,342 film rows; heroes missing on 409; director on 662. Acceptable but the "Hero best" and hero filters under-count.
13. **`vocal` out of enum:** `mixed` x11 (`oka-praanam-baahubali-2-the-conclusion`, `whattey-beauty-bheeshma`, `dhak-dhak-uppena`, `ay-pilla-love-story`, `bhoom-bhaddhal-krack`); null x24; `sing`/`familiar` null x21 (`thillana-thillana-muthu`, `dheera-dheera-magadheera`).

### C. People and names

14. Name variants that are separate people but should be one (all verified in the DB): `G. V. Prakash Kumar | GV Prakash Kumar`; `Raj Kiran | Rajkiran`; `Bhuvanachandra | Bhuvana Chandra`; `B. Praak | B Praak`; `Gana Bala | Gaana Bala`; `Gana Muthu | Gaana Muthu`; `Aalap Raju | Aalaap Raju`; `Shakthisree | Sakthisree Gopalan`; `Sahiti | Sahithi Chaganti`; `Girish | Gireesh Puthenchery`; `Kaiffi | Kaifi Khalil`; `S. P. Balasubrahmanyam | S. P. Balasubrahmaniam`; `S. P. B. Charan | S. P. Charan`; `Sai Abhyankar | Sai Abhyankkar` (the Dude/Katchi Sera rows); `David A. Stewart | David Stewart`; `Ku. Karthik | Karthik` (check, may be two people).
15. Trailing dot and case: `Chandrabose.`, `Siva.`, `Ramajogayya Sastry.`, and `the Weeknd`, `the Beatles`, `the Doors`, `the Chainsmokers`, `LINKIN PARK`, `the Killers`, `Beyoncé | Beyonce`. `merge.mjs tidyName` (:234) never strips a trailing "." or fixes case; `aliases.json` has 40 canon names and 61 variants, no band-case entries, and none of the pairs above. "A.R." versus "A. R." is already fixed by the regex in `tidyName`, so those are fine; the problem is spacing without dots (`GV`, `KS`, `SS`).
16. Two near-duplicate people detected by `inspect-songs.mjs` that are NOT the same (do not alias): Saif/Sara/Soha Ali Khan, Udit/Aditya Narayan, S. Shankar/L. Shankar, P./M. Jayachandran, Jamie/Sam Smith. The tool's output needs a human; keep that.
17. 3 of the 40 canon aliases target names absent from the DB (`Viswanathan–Ramamoorthy`, `Bharathiraja`, `N. Lingusamy`): harmless.

### D. Artists you love (singer or music director rows)

| Artist | Rows | Notes |
|---|---|---|
| K. J. Yesudas | 21 (all singer) | Malayalam 12 (1990s 9), Tamil 9 (1980s 5). 0 as music director. Only 21 for the owner's top artist; Malayalam 1990s-2010s and Tamil 1980s-90s duets are thin. Hindi is outside the cut-off. |
| Ilaiyaraaja | 81 (76 md) | 1980s 46, 1990s 17, 2000s 11, 2010s 2, undated 2. 69 familiar >= 4. 4 unverified. Good, but only 2 songs after 2010 and 16 as singer. |
| Yuvan Shankar Raja | 81 | 2000s 31, 2010s 28, 2020s 14, undated 8. 38 of 81 (47%) are unverified. |
| A. R. Rahman | 147 | 1990s 40, 2000s 29, 2010s 48, 2020s 17. 20 unverified. Hindi 18 only. |
| Anirudh Ravichander | 115 | 2020s 70, 2010s 40. 44 unverified. |

Name-variant note: all five appear under the correct canonical string only (alias check clean). Yesudas has a separate son `Vijay Yesudas` (8) which is correct.

### E. Moods and energy

- `heartbreak/longing` at energy 4-5: 13 (`why-this-kolaveri-di-3`, `nadaan-parindey-rockstar`, `rolling-in-the-deep-rolling-in-the-deep`, `faded-faded`, `in-the-end-numb`, `tere-ishk-mein-tere-ishk-mein`). Mostly intentional (anger/heartbreak bangers); leave.
- `anthem` below energy 4: 13 (`veera-thurandhara-kabali`, `karuppu-vellai-vikram-vedha`, `annaatthe-annaatthe-annaatthe`, `fire-song-kanguva`): mood pumped with energy 3 maps to "mass anthem".
- Contradictory pairs (pumped/party with heartbreak, peaceful or devotional): 17 (`aadi-kuththu-mookuthi-amman` mood devotional+party, `dheera-dheera-magadheera`, `deewani-mastani-bajirao-mastani`, `so-high-sidhu-moose-wala`). The "one genuine second mood" rule is mostly held (no `mood2 == mood`).
- 28 rows have mood `devotional` but kind not devotional (`pemmane-aayirathil-oruvan`, `om-sivoham-naan-kadavul`, `khwaja-endan-khwaja-jodhaa-akbar`): fine for film devotionals; the temple scene is limited to kind devotional (20 of 21 have it).
- `tempo` is a pure function of energy except 22 rows, so it adds nothing; it can be dropped from the DB to save bytes.
- Gym below energy 4: 0. Candle-lit or sleep above energy 2: 0. Rules in `FIT` are enforced.

### F. Scenes

- 167 rows have 4 scenes: all are rows where `river` is appended after the 3-scene cap (`merge.mjs:228`). The README says "at most three". Either cap the sum or reword.
- No rows without scenes. All songs average about 2.4 scenes, as the README says.

### G. Links and sources

- Source hosts: en.wikipedia.org 1,473; music.apple.com 297; web.archive.org 39; musicbrainz.org 20; others 5. 696 Wikipedia URLs contain raw `(` `)`, which browsers accept.
- 948 rows have `src: []` (922 unverified, 26 partial): by design.
- Player links are search URLs built from the title, not tied to a source (README says untested on phones). No check that Spotify/YouTube Music search returns the right song.
- Apple links: 294 rows (270 catalogue). 3 Apple art paths are odd-shaped (`apple art odd 3 of 390`), not broken.

### H. Covers, people, art.json

- 38 orphan keys in `art.json` (see issue 7). `art-yt-miss.json` lists 345 ids, of which 168 still have no art; retry with `--loose` only if wanted.
- Every `w:` cover and every people photo carries `?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail`: `art.json` 211,248 B vs 143,532 B without; `people.json` 84,132 B vs 55,865 B without. Strip it in `art-wiki.mjs` and `people-art.mjs`: saves 96 KB raw, loaded on every open.
- 891 `w:` covers are almost all `wikipedia/en/` paths, which are non-free film posters and album covers, hotlinked on a public site. Low risk for a personal PWA but not clean; commons images are only 6.
- `people.json`: 619 keys, 418 with a photo, 201 null, 98 keys no longer in the DB (directors etc.). 333 people with 2+ songs have no key: `people-art.mjs` has not been rerun since the last growth. 42 of the top 150 people have no photo (`Vijay` is a bad Wikipedia query, `Santhosh Narayanan`, `Pritam`, `Karthik`, `KK`, `Badshah`, `Deva`).
- 893 covers are `y:` thumbnails picked by a text score (`art-yt.mjs:34`), 731 of them on unverified rows. The pick can be a wrong video; the only guard is score >= 5 and 60-600 s length.

### I. Pick-list coverage

- 2,644 song lines across 38 pick files; 154 lines have 11 fields (missing the trailing override pipe; harmless since `ov` is optional); 345 lines are the same title+language as an earlier line (merged later).
- 315 lines (12%) have a title that is absent from songs.json: cut-off (156 dropped in the last run), curation removals (28), and dedupe. Biggest losses: `picks-scores` 44 lines, `picks-hindi-charts` 38, `picks-tamil-eras` 34, `picks-fill` 57. Many are intended; check `merge-report.txt`.
- Merge report: in 2,865, out 2,312, 323 merged groups.

## 3. Pipeline issues (file:line)

- `data/itunes.mjs:14-24` throttle is 3.5 s but a retry loop sleeps 8/16/24/32 s (80 s) on a single failure and returns `[]` without caching on failure. A 403 block therefore silently produces "no match" for every following pick in the run and those rows go out as unverified. The module-level `last` is not shared between processes, so `picks.mjs` and `art.mjs --net` together exceed the limit. Empty results are cached forever (`:21` writes `[]`), so a transient empty answer poisons the term. README says "3 seconds" in one place and "3.5" in another. Apple documents about 20 calls per minute, which is exactly 3 s per call, so 3.5 s is fine.
- `data/wiki.mjs:17-30` on a failed batch prints `FAILED batch` and carries on: the picks then become "no page" unverified rows and the run exits 0. `maxlag=5` plus 6 retries sleeps up to 105 s. The `User-Agent: songdata-research/1.0` has no contact, against Wikimedia's policy (risk of blocks). Cache keys are md5 of the requested title only and never expire.
- `data/picks.mjs:6-15` has no validation (field count, lists, energy, vocal, tags); one bad line crashes after the network work and writes nothing. It always overwrites `raw/songs-<list>.json` and `raw/fixes-<list>.json`, so any hand fix to those files is lost on `add`. `:41` is dead code (`if (false)`). `:64-66` writes the log last, so a crash mid-run loses it.
- `data/songs.mjs:15` `add all` runs 38 lists serially then `build`; each list refetches only uncached pages, but the caches are git-ignored (`.gitignore`: `data/raw/cache/`, `data/raw/cache-itunes/`), absent in this checkout (`ls data/raw/cache` fails). A fresh clone must redo thousands of Wikipedia batches and iTunes searches at 3.5 s each (hours) and results can differ from the committed songs.json. Raw `songs-*.json` and `fixes-*.json` ARE committed, so `node merge.mjs` alone reproduces the DB (verified, apart from the CRLF bug).
- `data/songs.mjs:20` `build` runs merge then `../app/build.mjs`, which is not tied to the check; there is no gate. `check` (`songs.mjs:22`) calls `inspect-songs.mjs` and prints only the first 25 same-title collisions. No exit code on problems.
- `data/merge.mjs:85-109` depends on hand-named files (`raw/songs.json`, `songs-scenes.json`, `songs-special.json`, `tamil-extract.json`, `tamil-tags.txt` keyed by array index `ext[+i]`); inserting a row in `tamil-extract.json` shifts every tag. Dedup at `:279` deletes any later row with the same title and first singer across all languages and films, with no log line.
- `data/art-yt.mjs:22-23,50` scrapes the YouTube HTML results page (`ytInitialData`, fixed cookie header); default workers 6 (`:56`) although README says 3 is safe and 6 is throttled. Fragile and against YouTube's terms. It appends to `art-yt.log` (ignored). `saveArt` (:5) merges the file on disk, but nothing ever deletes stale keys.
- Run files `*-run.txt` and `merge-report.txt` are committed (the ignore pattern came after they were added). `data/chk/`, `previews/`, `*-log.txt` are ignored. `git ls-files` is 184 files, 6.1 MB; `.git` pack 907 KB; 19 commits, all on 1 Dec 2026.
- Growth: `songs.json` is 2.4 MB pretty-printed (indent 1). The app already splits it into `core` (56 KB gz) and `details` (30 KB gz), so the shipped size is fine. Do not split the source file yet; but write it minified or store the 2,312 rows as JSONL per language if diffs get noisy. The big fields are `note` 117 KB, `src` 108 KB, `id` 64 KB, `scenes` 63 KB, `avoid` 53 KB (derivable from mood/energy rules, can drop it from the committed file). Dropping `tempo`, `avoid` and `era` (duplicate of `decade`) saves about 8%.
- README is stale in 4 places: "rows it can't find are dropped", the rebuild path `A:\Trip Plan\Song-Chooser\data`, "3 seconds" iTunes, "at most three" settings.

## 4. Source recommendations (checked 2 Dec 2026; sources are mostly third-party summaries, so confirm in the official docs before relying)

| Source | Use for Paattu | Limits and status | URL |
|---|---|---|---|
| MusicBrainz API | ISRC, recording MBIDs, composer relations, tags; weak on Indian film credits (not verified here, test a sample of 50 first) | 1 request per second per IP; a descriptive `User-Agent` with a contact is mandatory; default library agents are blocked; 503 when over | https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting , https://github.com/api-evangelist/musicbrainz |
| Wikidata SPARQL | Film -> soundtrack album -> composer, cast, year; cheaper than parsing wikitext | 60 s query timeout, 5 parallel queries per IP, a descriptive User-Agent required, 429 then ban | https://www.mediawiki.org/wiki/Wikidata_Query_Service/User_Manual |
| iTunes Search API (already used) | Credits, year, duration, cover, Apple link | Documented about 20 calls a minute per IP; use `lookup` by id to batch; Apple suggests caching | https://performance-partners.apple.com/search-api , https://www.apple.com/itunes/affiliates/resources/documentation/itunes-store-web-service-search-api.html |
| Spotify Web API | Not usable for energy | From 27 Nov 2024 audio-features, audio-analysis, recommendations, related artists are blocked for new apps; existing extended-quota apps keep them | https://dev.to/birrings/spotifys-audiofeatures-api-died-in-2024-heres-what-i-built-to-replace-it-3dn3 , https://freqblog.com/blog/spotify-audio-features-replacement-2026/ |
| Deezer API (keyless) | BPM, gain, ISRC, 30 s preview | BPM only on `/track/{id}`; about 50 requests per 5 s per IP; over-limit returns an error object with HTTP 200 | https://freeapi.watch/deezer/ , https://github.com/thegoddamnbeckster/Chronicle.Plugin.Deezer |
| AcousticBrainz | Frozen CC0 dump: BPM, danceability, mood by MBID | Ended 2022; 29.46 M submissions, nothing after mid-2022; poor quality admitted | https://blog.metabrainz.org/2022/02/16/acousticbrainz-making-a-hard-decision-to-end-the-project/ , https://musicbrainz.org/doc/AcousticBrainz |
| Essentia (self-run) | Energy and tempo from the 30 s Deezer or iTunes previews, offline, once per song, cached | Open source; the prebuilt extractor lacks the SVM mood models, use the TensorFlow models | https://dev.to/birrings/acousticbrainz-alternative-in-2026-the-honest-insiders-guide-28kn |
| Last.fm API | Crowd tags (melancholy, party) per track to cross-check mood | At most 5 requests per second per IP averaged over 5 minutes; must cache; free key | https://www.last.fm/api/tos |
| ListenBrainz | Open listens, similarity (Labs host is experimental) | About 1 call per second, honour `X-RateLimit-*` headers, 429 on excess | https://listenbrainz.readthedocs.io/en/latest/users/api/index.html |
| YouTube Data API | Verify a video id exists; search is the costly call | `search.list` was 100 units of 10,000 a day (about 100 searches a day). Several 2026 sources say a separate 100-search bucket now applies; re-read Google's quota page. `videos.list` costs 1 unit and takes 50 ids, so use it to verify the 893 `y:` covers in 18 calls | https://outlierkit.com/resources/youtube-api-quota/ , https://www.socialcrawl.dev/blog/youtube-data-api-2026 |
| YouTube oEmbed | Keyless check that a video id exists and get title/channel (no quota) | No documented limit; return 404 if removed | (YouTube oEmbed endpoint, `https://www.youtube.com/oembed?url=...&format=json`) |
| Odesli / song.link | One link for every player | Public API reported at 10 requests a minute without a key, and one 2026 report of the public API returning `PUBLIC_API_ACCESS_DEPRECATED`; keys no longer issued. Do not depend on it | http://help.song.link/articles/3037922-api-documentation-v1-alpha-1 , https://jentic.com/apis/odesli |
| JioSaavn unofficial API | Indian-catalogue search, cover art | JioSaavn's API policy calls the API private and bars reverse engineering; no takedown found, but not safe for a public site | https://www.jiosaavn.com/corporate/api-policy , https://saavn.sumit.co/docs |
| ISRC | Join key across Apple, Deezer, MusicBrainz and YouTube | Free in Deezer track JSON and MusicBrainz; store `isrc` per song and you can look up any platform later and fix wrong player links | https://musicbrainz.org/doc/ISRC |

Recommended plan: (1) add `isrc` and `dz` (Deezer track id) via the keyless Deezer search plus one `/track` call per song (2,312 calls, about 15 minutes at 3/s); that gives BPM, ISRC and a 30 s preview. (2) Run Essentia once over the previews to get energy, then compare with the hand energy and list the 200 biggest disagreements for review instead of replacing. (3) Use Wikidata SPARQL batches (one query per film QID list) to fill the 575 missing music directors, then MusicBrainz by ISRC for the rest. (4) Verify the `y:` covers with `videos.list` (50 per call). (5) Skip Spotify, Odesli and JioSaavn.

## 5. Fix list in order

1. `merge.mjs:231` digit-name rule; `:94` CRLF.
2. Validate pick lines in `picks.mjs` (lists, field count, enum); log `BAD`/`DROP`; exit non-zero on a failed wiki batch.
3. Strip `chart`/`award` without a URL in `why`; fill or drop the 14 + 6 + 4 rows listed.
4. Year for undated unverified rows; show them in `songs.mjs check`.
5. Persistent id map; prune orphan art keys.
6. Add the 16 alias pairs, fix trailing dots and band case in `tidyName`.
7. Strip utm query, rerun `people-art.mjs`, mark the 98 stale keys.
8. Backfill the 575 missing composers.
9. Commit the caches' index (not the bodies), or at least `itunes` result summaries, so a rebuild is not network-bound.
