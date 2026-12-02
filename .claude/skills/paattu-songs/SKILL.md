---
name: paattu-songs
description: Add, fix or audit songs in the Paattu song chooser (A:\AUXO\Github\paattu). Use when writing pick lists, running data/songs.mjs, editing aliases.json or curation.json, fixing credits, moods, scenes, covers or chart/award tags, or checking songs.json before a commit.
---

# Paattu songs: rules for adding and fixing

Work in `A:\AUXO\Github\paattu\data`. Git Bash, Unix syntax. No code comments. Commit or push only when Ajay asks. Never open `.secrets.env`.

## Files

- `picks-*.txt`: input, one song per line (format below). Committed.
- `picks.mjs`: turns a list into `raw/songs-<list>.json` and `raw/fixes-<list>.json`, log in `<list>-log.txt` (ignored). It overwrites both raw files every run, so never hand-edit them; use a `fix|` line or `curation.json`.
- `merge.mjs`: combines all `raw/songs-*.json` and `raw/fixes*.json`, applies `aliases.json`, `curation.json`, cut-offs and setting-fit rules, writes `songs.json` and `merge-report.txt`. Deterministic.
- `art.json` (covers), `people.json` (artist photos), `art-yt-miss.json`.
- Caches `raw/cache` (Wikipedia) and `raw/cache-itunes` are git-ignored. A fresh clone has none; do not run `add all` on one without telling Ajay it needs hours of network.

## Commands (run in `data/`)

- `node songs.mjs add <picks-file.txt>`: picks.mjs for that list, then build.
- `node songs.mjs add all`: every list. Only uncached pages hit the network.
- `node songs.mjs build`: merge.mjs, then `../app/build.mjs`.
- `node songs.mjs check`: near-duplicate people, same-title songs, songs with no singer. The "dropped picks" line is always 0 (the log never has DROP lines); read `<list>-log.txt` for `UNVER`/`part` instead.
- `node songs.mjs stats` and `gaps [lang] [from] [min]` and `audit`.
- `NOITUNES=1 node picks.mjs <list>` skips Apple lookups. `node verify-charts.mjs <raw songs file>` strips chart tags that have no evidence.
- Cover scripts: `art.mjs [--net]`, `art-wiki.mjs`, `art-yt.mjs --workers=3`, `people-art.mjs`. Only run when Ajay asks for covers.

## Pick line (12 fields, 11 pipes; a missing trailing override field is tolerated)

`lang|title|wiki page|moods|energy|scenes|sing|familiar|vocal|hero|heroine|overrides`

- lang: Tamil, Telugu, Malayalam, Hindi, Urdu/Punjabi, English, World (also Arabic, Sanskrit, Instrumental).
- wiki page: exact English Wikipedia title (film page or soundtrack page, or the song's own page). `-` when there is none; then give `artist=` and optionally `film=`.
- moods: 1 to 2, main first. Use these words: romance, longing, heartbreak, happy, dance, mass, calm, nostalgia, reflective, devotion (family, friends are themes, not moods). merge also accepts romantic, party, pumped, peaceful, nostalgic, power. `devotional`, `sufi`, `motivation` are dropped silently, do not use.
- energy 1 to 5. Use 1 sparingly (37 rows now). Energy and mood must agree: heartbreak/calm at 4-5 and party/mass at 1-2 are errors, unless truly intended.
- scenes: 1 to 3 only from drive-solo, drive-group, bike, train, gf-drive, gf-intimate, gf-missing, drinks-early, drinks-peak, drinks-late, bonfire, beach, house-party, rain, morning, parents, gym, focus, sleep, temple, meditation (`river` is added by merge). Names like family, calm, friends, party are dropped silently.
- sing 1-5, familiar 1-5, vocal male|female|duet|group|none (not `mixed`).
- hero, heroine: on-screen actors, `;` separated, empty for non-film.
- overrides `k=v;k=v`: `tags=` from chart, award, hero-best, artist-best, cult, stoner, rap, viral, indie, edm, trippy, lofi, jazz, reggae, afro, hit, score, tv, game, anime, latin, synthwave (not `folk`); `why=` one sentence of evidence with source; `track=`; `year=`; `artist=`; `film=`; `genre=` (gaana|folk|sufi|film score); `lyricist=`; `md=`; `director=`; `singers=`; `oneoff=` (composer-one-hit, singer-one-hit, obscure-film, indie-single, viral); `check=`; `group=` (devotional, arabic, instrumental); `deity=`; `work=`; `native=`; `note=`.
- `fix|<song id>|<wiki page>|<title>|singers=...` fills singers and lyricist on an existing row.
- Instrumentals and BGMs: vocal `none`.

## songs.json row (written by merge.mjs, do not edit by hand)

id, title, native, lang, langNote, kind (film|pop|indie|devotional|arabic|instrumental), film, year, singers[], md[], lyricists[], heroes[], heroines[], director, moods[], mood, mood2, energy, tempo, scenes[], avoid[], sing, familiar, vocal, oneoff (yes|likely|null), apple, ms (duration ms), work, tags[], why, deity, genre, check (verified|catalogue|partial|unverified), src[], note, era, decade, theme (family|friendship|null), vibe (melody, indie, edm, trippy, reggae, jazz, chill, afro, latin, synthwave, dance, anthem, folk, gaana, rap, sufi, pop, chant, classical, instrumental), more{}.

Caps: singers 4, md 2, lyricists 3 (extras go to `more`). Moods: romantic, longing, heartbreak, happy, party, pumped, peaceful, nostalgic, reflective, devotional. One main mood, at most one real second mood. Max 3 scenes plus `river` (4 total possible).

## Cut-offs (FROM in merge.mjs:266) and exemptions

Tamil 1980; English and World 1980; Hindi, Malayalam, Telugu, Urdu/Punjabi 1990. Exempt: kinds devotional, arabic, instrumental; tags jazz, reggae, trippy, fifa12, score. A row with NO year is never dropped, so always give `year=` on unverified picks and never add an undated pre-cutoff song. Do not pick covers, remixes, lo-fi, reprises, live or unplugged versions.

## Verification levels

- verified: Wikipedia track row gave singers. Best.
- catalogue: Apple Music match (title plus film or artist). Credits from Apple: no composer.
- partial: some credits missing. Fill them or keep the note.
- unverified: kept, credits from the pick list, no `src`, no year, and usually no `md`. Accepted when the YouTube Music link works. Settings can hide these. Aim to supply `md=` and `year=` for every unverified pick.

## Names

Canonical form has initials spaced with dots: `A. R. Rahman`, `K. J. Yesudas`, `S. P. Balasubrahmanyam`. merge.mjs fixes dotted spacing only. Add every spelling variant to `aliases.json` `people` (canon -> list of variants), plus `films` and `titles`. Typical misses: `GV`, `KS`, `SS` without dots, `Gana/Gaana`, `Sai Abhyankar/Abhyankkar`, trailing `.`, lowercase `the` bands. Never alias distinct people (Hariharan vs Haricharan, Saif/Sara Ali Khan, Udit/Aditya Narayan). Names with `/`, `&`, `and` split into several people: add real bands to `curation.json` `bands`. Names that are only digits are dropped as junk; 2Pac, 50 Cent and 24kGoldn are kept (fixed 2 Dec 2026).

Owner loves K. J. Yesudas (21 rows, thin), Ilaiyaraaja, Yuvan Shankar Raja, A. R. Rahman, Anirudh Ravichander. Prefer verified rows for these and fill all decades.

## Claims need evidence

- `chart` only for a Billboard year-end number one or a chart number one; `award` only for a major song award; name the list or the award and year in `why=`. No Hindi or Tamil year-end list exists on Wikipedia, so those language chart claims are not accepted; use `hit` with a reason.
- `viral`, `stoner`, `cult`: give a one-line reason in `why=`.
- Agents under-deliver: they return short lists, copy lines between files (345 duplicate lines exist), invent chart claims, leave `why` empty, or put the singer name in `why`. Check the row count against what was asked, run `check`, and read 10 random lines against Wikipedia.
- Credits come from a fetched page, not memory.

## Rate limits and network

- iTunes: one search per 3.5 s (Apple documents about 20 a minute); a 403 means blocked. `itunes.mjs` already waits; never run two scripts that call it at once.
- Wikipedia API: 20 titles per request, 2.5 s apart, User-Agent `songdata-research/1.0`. A `FAILED batch` line means picks became unverified; rerun the list, do not accept it.
- YouTube search scraping: 3 workers (`--workers=3`); 6 gets throttled.
- Never run network crawlers from an audit task.

## Covers

`art.json` maps song id -> `s:` Spotify image id (preferred), Apple path, `w:` Wikipedia path or `y:` video id. The app builds `https://i.scdn.co/image/ab67616d0000` + `4851` (64 px) or `1e02` (300 px) + the stored id; `i.scdn.co` sends CORS `*` and a 6-month cache. Keep the file compact (`JSON.stringify(art)`, no indent). People photos live in `people.json` and appear in art as `@Name`. Misses are remembered in `art-yt-miss.json`. If an id changes, its cover is orphaned (38 now). Spot check a few `y:` covers: the match is by text score and can be a wrong video.

## Before committing (all must pass; report what was and was not checked)

1. `node songs.mjs add <list>` finished with no `FAILED batch`; read the `UNVER` and `part` lines in the log.
2. `node songs.mjs build`, then `node songs.mjs check`: no new near-duplicate names (add aliases), no new empty singers, no same-title pair that is really one song.
3. `node songs.mjs stats`: row count rose by about the number of picks (minus cut-off drops); read `merge-report.txt` curation lines for `no match`.
4. `node ../.claude/skills/paattu-songs/scripts/db-health.mjs` (read-only; prints schema, counts, duplicates, alias misses, cover coverage, chart rows without evidence). Compare with the last run, then check the new rows: no mood/energy contradiction, scenes at most 3 (+river), `check` mix sensible, no digit-named artist with empty singers, no chart/award without `why`.
5. `git status`: only `picks-*.txt`, `raw/songs-*`, `raw/fixes-*`, `aliases.json`, `curation.json`, `songs.json`, `art.json`, `people.json`, `merge-report.txt`. No `.env`, no cache folders.
6. On Windows, `tamil-tags.txt` has CRLF; `merge.mjs` splits on `\n` and turns `check=partial` into `partial\r` on 8 rows. Fix with `.split(/\r?\n/)` before relying on a rebuild, and diff `songs.json` after merge.

## Pitfalls

- Ids come from title plus film and change when either changes; the `-2` suffix depends on file order. Do not rename films or reorder `raw` files without a reason.
- `merge.mjs` removes a later row with the same title and first singer, in any language or film, without a log.
- `curation.json remove` matches by title key and optional lang; `fix` sets fields by title.
- Dated pre-1980 or pre-1990 rows are dropped by FROM; "145 older songs were removed" (now 156 per run).
- The README is partly stale (dropped picks, rebuild path, 3 s iTunes, "at most three" settings).

## Library mix (owner's target, 2 Dec 2026)

Keep roughly: Tamil 25% (1980 on, weighted new; Ilaiyaraaja and Yesudas always kept), English 25% (1980 on, bell curve: 80s 15, 90s 20, 00s 25, 10s 25, 20s 15 percent), Hindi 20% (2000 on, at most 15 older classics), Telugu + Malayalam 10% (2010 on, a few Yesudas classics), international 10% (non-English, non-Indian, 2000 on, viral hits), devotional and calm 5% (best devotional plus calm/focus instrumentals), unique 5% (scores, themes, game, anime, FIFA 12). At about 2,400 songs that is 600/600/480/240/240/120/120.

`scripts/rebalance.mjs` classifies every song into these buckets, scores it (Spotify playlist count from `raw/cache-spotify/pop.txt`, familiarity, check status, recency, loved artists), applies the era rules and writes the removals for over-target buckets to `raw/cache-spotify/rebalance-remove.json`. Append them to `curation.json` `remove` (never replace earlier ones). Ilaiyaraaja and Yesudas songs, loved-artist instrumentals and FIFA 12 are protected. Re-run after adding songs; a stable library gives `remove 0`.

## Curation rules match by id

`curation.json` `remove` and `fix` entries with an `id` match that song only; entries without `id` match by title (and `lang`). Prefer `id`: a title match removes every song with that title. Fixes run before mood, sound and scene shaping, so set raw fields: `moods` uses the pick words (romance, longing, heartbreak, happy, dance, mass, calm, nostalgia, reflective, devotion, plus family/friends), not the display names; `scenes`, `tags`, `energy`, `genre`, `lang`, `kind`, `year`, `vocal`, `familiar`, `singers`, `md`, `film` can all be set. When a fix replaces `tags`, keep the row's chart, award and collection tags.

## Spotify (signed-in web player in the browser pane)

The owner's Spotify session in the built-in browser is the best source for popularity, credits and covers. Do not use its internal API or tokens; drive the page.

1. Paste `scripts/spotify-page.js` into the open.spotify.com tab with the JavaScript tool. It defines `PT`. Navigation is in-page (`history.pushState` + `popstate`), so do not navigate the tab with the browser tool afterwards or the helper is lost (progress stays in `localStorage`).
2. Popularity: `PT.harvestAll([...queries])` takes up to two Spotify editorial playlists and one user playlist per query, 50 tracks each, skips playlists already seen, and aggregates `{t, a, al, img, n, sp, best, q}` per track id in `localStorage.pt_agg`. Good queries: `<language> <mood/decade/activity>`, `This Is <artist>`, `<hero> hits`, `top 50 india`, plus international and calm lists. About 12 s per query.
3. Credits and covers per song: `PT.searchAll(queries, 'key')` stores the top 2 track rows (title|artists|album|track id|image id). Always require a title match plus film-in-album or artist overlap before using a row; the top result is often another song.
4. Getting data out: the page cannot post to localhost (CSP). Set `window.CLIP = localStorage.getItem('pt_agg')`, call `PT.copyButton()`, click the button with the browser tool (a real click is needed), then save with `powershell -NoProfile -Command "[IO.File]::WriteAllText('<path>', (Get-Clipboard -Raw), (New-Object Text.UTF8Encoding $false))"`. Tell the owner the clipboard was overwritten.
5. Save harvests under `data/raw/cache-spotify/` (git-ignored): `sp-agg.json`, `pop.txt`, `sp-match.json`, `sp-covers.json`.
6. `scripts/sp-match.mjs` matches songs to harvested tracks (title skeleton plus film or artist). `scripts/sp-oembed.mjs` fetches covers for matched track ids from the keyless `https://open.spotify.com/oembed?url=https://open.spotify.com/track/<id>` (4 parallel, no browser). Then write `s:` covers into `art.json` for songs whose cover is missing, `y:` or `w:` (keep Apple).
7. Spotify artist lists mix composer, singers and lyricists. Singers = artists minus the composer and minus names that only ever appear as lyricists.
8. Cover pass (2 Dec 2026, 868 songs in about 35 min): build one query per song (title plus film for Indian film songs, else first singer), run `PT.searchAll` in the tab the owner can see, export with the copy button, then match each result on title skeleton plus film-in-album or artist overlap. Allow a looser title (edit distance 0.7 or same first word) only when the film matches the album. Devotional, Sanskrit and credit-less instrumentals may take any exact-title recording. Arabic, Japanese and Chinese hits come back in native script: pick those by hand. Background tabs are throttled to about one timer a minute, so parallel tabs do not help. Rows without an href used to crash the loop; `H()` in the helper guards it. Result: 2,105 of 2,493 songs on Spotify covers, 51 with none.

Not usable from this network: Deezer search returns totals but empty data (geo-blocked). MusicBrainz works at 1 request/s but is weak for Indian film music.

## Agents for song work

- Pick writers: Haiku is fast but under-delivers and guesses credits; it needs `existing-titles.txt` regenerated from `songs.json` first. Tell it to use `, ` between artist names (a `;` inside `artist=` breaks the override parser).
- Categorisation review: Sonnet, about 390 rows each, with a spec listing the allowed raw values. Apply `set` changes by script with value checks; check every credit `flag` by hand before applying (several flags are wrong).
- Removal review: agents propose; the owner's loved artists and stoner/party staples need a human check before removal.
