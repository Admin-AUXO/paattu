# Paattu: a song chooser by setting and mood

A phone app that answers one question fast: **what should I play right now, for this setting?** It stores no audio. It holds song details (credits, one main mood, a sound, energy, the settings it truly fits) and hands the chosen song to Spotify, YouTube Music, YouTube, JioSaavn or Apple Music.

Open `app/Paattu.html` on a phone or in a browser. It works offline; search improves when online, because it loads Fuse.js. Your settings stay on the device.

## The flow

1. **Who's with you?** Pick Just me, Partner, Friends or Family. Home then shows only the settings for that company.
2. **Pick a setting.** Each tile shows the energy curve and how many songs fit.
3. **Read the queue.** "Up next" is a ready queue of five songs:
   - It follows the setting's energy curve.
   - No two songs come from the same film, and none repeat until the pool is used up.
   - Each song has **Swap** and **Play**, and Play opens it in your player.
4. **Narrow from the bottom dock**, within thumb reach:
   - Mood chips are colour-coded, always labelled, and show ✓ when selected.
   - **Filters** opens a sheet with sound, language, collection, voice, era, music director, singer, hero and familiarity.
   - **Calmer / As set / Livelier** moves the energy window.
   - Applied filters sit in a sticky bar as removable chips, with Reset all.
5. **Counts are always honest.** Each option shows how many songs it would leave, given the other filters. Options that would leave none are greyed out. If a combination still empties the list, the app names the filter that's blocking it and offers one tap to remove it.

**Song rows** are two dense lines with a mood-colour stripe on the left:
- **Line one:** the title, energy pips and the language code, aligned in fixed columns.
- **Line two:** mood, sound, singer, film and year, with up to two badges (Chart #1, Award, Cult, Viral, Stoner, Hero best, and so on).

**Browse** has fuzzy search (Fuse.js plus a Tanglish spelling matcher) and lists by mood, sound, collection, language, era and every person role.

**Settings** hides songs you never want suggested:
- languages, a year range and eras
- sounds and collections
- any person, in any role or in one role
- single songs
- songs whose credits weren't checked

It also keeps devotional songs out of party settings and sets your default player.

## Hosting and sync

- **Live site:** https://admin-auxo.github.io/paattu/ (public repo `Admin-AUXO/paattu`). Each push to `main` runs `.github/workflows/pages.yml`, which runs `node app/build.mjs` and publishes `app/dist`.
- **What the build makes:**
  - `index.html`, a 5 KB shell
  - `app.<hash>.js`, about 15 KB gzipped
  - `core.<hash>.json`, about 56 KB gzipped: only what lists and filters need
  - `details.<hash>.json`, about 30 KB gzipped: sources and notes, fetched the first time a song card opens
  - a service worker that caches the shell, app and data so the site opens instantly and works offline
  - a manifest so it can be added to the home screen

  Hashed names mean a new song list is a new file and old caches clear themselves. `app/Paattu.html` is the same app as one file, used for the private Claude link; it has no sync.
- **Sync** uses its own free Supabase project, `paattu` (Mumbai), kept apart from the Thailand trip project on purpose: this site is public, so its anon key is public.
  - The table `paattu_state` can't be read with that key. Only two functions, `paattu_get` and `paattu_put`, are open to it.
  - A state is reached only through a random 40-character sync code, is capped at 256 KB, and a newer save always wins.
  - The SQL is in `data/supabase.sql`.
  - In the app, Settings, Sync, "Turn on sync" creates a code. Paste that code on your other device to link them.
- **Secrets:** `.secrets.env` (git-ignored) holds the Supabase access token, the project ref, the database password and the public URL and key. The URL and key are also GitHub Actions secrets on the repo.

## Song finder

One command does it all, run in `data/`:

| Command | Does |
|---|---|
| `node songs.mjs add <picks-file.txt>` | Checks a pick list, then rebuilds |
| `node songs.mjs add all` | Re-runs every pick list. Wikipedia and iTunes answers are cached, so only new or missing songs hit the network |
| `node songs.mjs build` | Merges, applies the cut-offs and fit rules, and builds the app |
| `node songs.mjs check` | Lists near-duplicate people (to add to `aliases.json`), same-title songs, missing singers and dropped picks |
| `node songs.mjs stats` | Counts by language, check status, mood, sound, collection, decade and setting |

How a pick is checked:
1. **Wikipedia first.** The song is looked up on its film, soundtrack or song page, in batches of 20 pages, with caching and back-off.
2. **iTunes Search as the fallback** (keyless, Apple Music catalogue, India store). It's used only when the page has no usable track row. A match needs the title, plus the film in the album name or the artist. Covers, remixes, lo-fi and other versions are skipped. These rows are marked "Credits from Apple Music" and get an exact Apple Music link.
3. **Throttling.** iTunes is called at most once every 3 seconds, and results are cached in `raw/cache-itunes`.

## Touch controls

The gestures follow the mobile gesture research (M3 bottom sheets, NN/g on contextual swipe, Spotify and Apple Music queue patterns). Every gesture also has a visible button.

| Where | Gesture | Does |
|---|---|---|
| Up next row | Swipe right | Opens the song in your player |
| Up next row | Swipe left | Swaps it for another song |
| Song list row | Swipe right | Plays it next, with an Undo toast |
| Any song row | Hold for half a second | Opens the song card |
| Sheets | Drag down from the handle or the top | Closes the sheet; tapping outside also closes it |

How the gestures behave:
- **Scroll stays smooth:** a swipe locks to horizontal only once the finger has moved 8 px and mostly sideways.
- **Commit point:** a swipe acts past 72 px (or 35% of the row) or on a quick flick. Otherwise the row springs back.
- **Edge zones:** touches in the 20 px nearest the screen edges are ignored, so the phone's own back swipe still works.
- **No stray taps:** a tap right after a swipe is ignored.
- **Feedback:** Android phones give a short vibration.
- **Hint:** a one-time hint explains the swipes.
- **Reduced motion:** with reduced motion on, the animations are skipped.

## What's kept

- **Tamil** from 1980.
- **Hindi, Malayalam, Telugu and Urdu/Punjabi** from 1990.
- **English and world** from 1980, plus a set of 1980s rock.
- **Exempt from the cut-offs:** devotional, Arabic and instrumental pieces, jazz, reggae, trippy classics, and the FIFA 12 soundtrack (a friends collection of 39 tracks).
- **Where the rules live:** `FROM` in `data/merge.mjs`. 145 older songs were removed.

All on-screen text is English.

## Library mix

The library is kept near 25% Tamil, 25% English, 20% Hindi (2000 on), 10% Telugu and Malayalam (2010 on), 10% international hits, 5% devotional and calm, and 5% scores, themes and game music. `rebalance.mjs` in the `paattu-songs` skill trims each group by Spotify playlist popularity and protects Ilaiyaraaja and Yesudas.

## How songs are kept apart

The aim: a song appears only where it genuinely belongs.

- **One main mood**, at most one genuine second mood. The moods are Romantic, Longing, Heartbreak, Happy, Party, Pumped, Peaceful, Nostalgic, Reflective and Devotional. A mood filter matches either one.
- **One sound:** melody, dance, mass anthem, folk, gaana, rap and hip hop, Sufi and qawwali, pop and rock, chants and bhajans, classical, or instrumental.
- **Theme** (family, friendship) and **collections** (chart, award, hero-best, artist-best, cult, stoner, rap, viral, one-off) are separate labels, not moods.
- **Setting-fit rules** in `data/merge.mjs` remove settings that don't suit a song's energy and mood, and each song keeps the three best-fitting settings (the getaway setting counts toward the three). For example:
  - Gym needs energy 4 or more and a party, pumped or happy mood.
  - Candle-lit needs energy 2 or less and a romantic, peaceful or longing mood.
  - Focus is instrumental only, and temple is devotional only.
  - Heartbreak never goes to a long drive with a partner.

  This pass dropped about 300 weak setting tags. Songs now average about 2.5 settings.
- **No close fits.** The picker shows only songs tagged for the setting.

## Why it works this way

| Decision | Source |
|---|---|
| Setting first, mood second | What you're doing explains song choice better than taste does (`research/occasions.md`). |
| Language is a hard filter | Wrong-language suggestions are a top complaint in Indian music apps (`research/app-reviews.md`). |
| No repeats until the pool is used up | Repeating shuffle is a top complaint in YouTube Music, Tidal and Amazon reviews. |
| Tamil eras break at 1976 and 1992 | Listeners think in Ilaiyaraaja and Rahman eras (`research/tamil-eras.md`). |
| Sadness split into Longing and Heartbreak | Tamil listeners separate these (`research/tamil-moods.md`). |
| On-screen hero, not film lead | Fans choose by who is on screen (`research/tamil-people.md`). |
| Names merged only through `data/aliases.json` | Spelling alone would merge Hariharan and Haricharan. |
| Counts computed with the other filters applied; zero options greyed out; applied-filter chips; live count on the sheet's button; filters at the bottom; colour never on its own | Filter UI research (NN/g, Baymard, WCAG 1.4.1 and 1.4.11, the thumb-zone studies), summarised in the session notes. |
| Fuse.js 7.0.0 from cdnjs | Last version with a browser (UMD) build. |

## Data

`data/songs.json` is the merged database.

### Tools

| Tool | What it does |
|---|---|
| `data/wiki.mjs` | Fetches Wikipedia pages in batches of 20, with back-off and a cache in `raw/cache`. It reads infoboxes and track lists, both table and `{{tracklist}}` forms. |
| `data/picks.mjs <list>.txt` | Turns a pick list into checked rows. Each line in the list gives the song, its film or song page, moods, settings, cast and tags (format in `data/picks-SPEC.md`). The tool reads singers, lyricist, music director, year and director from the page. Rows it can match are `verified`, and rows it can't find are dropped and logged in `<list>-log.txt`. `fix|` lines fill missing credits on existing rows. |
| `data/verify-charts.mjs` | Keeps a "chart" tag only when the song is on Wikipedia's Billboard year-end list or its own page says it reached number one. |
| `data/merge.mjs` | Combines every `raw/songs-*.json` and applies `raw/fixes*.json` and `aliases.json`. It merges duplicates, assigns mood, sound and theme, applies the setting-fit rules, and writes `merge-report.txt`. |
| `data/inspect.mjs` | Reports near-duplicate names and title collisions. |

### Pick lists so far

- `picks.txt`: artist gaps, about 135 extra songs and missing-singer fixes
- `picks-english-charts.txt`: year-end number ones, artists' best, rap, stoner, cult and viral songs
- `picks-hindi-charts.txt`: award winners, heroes' and artists' best, cult, viral and rap songs
- `picks-tamil-charts.txt`: hits by year, heroes' and artists' best, cult, rap and viral songs. Its chart and award claims had no evidence, so they were removed and the songs are tagged "hit".

Rebuild after any change:

```powershell
cd "A:\AUXO\Github\paattu\data"; node merge.mjs; node ..\app\build.mjs
```

Preview locally with `node app/serve.mjs` (port 5178, or set `PORT`), then open http://localhost:5178.

## Not done yet

- **Your own library.** The database is a researched set, not your songs. Importing your playlists comes next.
- **Player links** open each app's search page and haven't been tested in the apps on your phone.
- **Hindi and Tamil chart claims.** No year-end list exists on Wikipedia for these, so they rest on award and hit lists. Binaca Geetmala and Mirchi Award years are not covered.
- **Still missing:** Mohammed Abdu (no song pages on either Wikipedia), Ravi Shankar's and Zakir Hussain's individual tracks, veena and nadaswaram solo pieces, Ayyappan songs, Malayalam devotional songs, and Tamil stoner songs (no evidence found).
- **Dropped picks.** Some film pages keep track lists in a layout the reader can't parse yet, so those picks were dropped. The `*-log.txt` files list them.
- **Feedback** (thumbs per setting, skip tracking) is designed in `research/occasions.md` but not built.

## Source layout

`app/src/` holds the app in small files that `app/build.mjs` joins in filename order into one script and one stylesheet, so every file shares the same scope and nothing needs a module loader.

- `head.html`, `sprite.svg`, `body.html`: page head, icon sprite, fixed markup.
- `css/01-tokens-base` to `05-song-card`: tokens and base, components, shell (nav, sheets), controls and settings, song card.
- `js/01-data` to `08-events`: constants and lists, state and ranking, rendering helpers, home and setting views, song card, browse and table, settings and presets, event handlers.

Add a file by choosing the next number. Data files in `data/` are never read by the app directly; the build writes them into `app/dist`.

## Covers, people and packs

- **Song covers** come from Spotify first (`s:` plus the image id; 64 px and 300 px sizes from `i.scdn.co`), then Apple Music artwork (a plain path), Wikipedia images (`w:`) and YouTube thumbnails (`y:`). Spotify covers come from the signed-in web player and the keyless oEmbed endpoint; the method is in `.claude/skills/paattu-songs/SKILL.md`. The older scripts `data/art.mjs`, `data/art-wiki.mjs` and `data/art-yt.mjs` still fill the rest. `art-yt.mjs` takes `--workers=N` (3 is safe; 6 gets throttled), retries each song twice and remembers songs with no match in `art-yt-miss.json`.
- **Artist photos** come from `data/people-art.mjs` (Wikipedia page images, one batch of 40 names per call, role checked from the page description). They are stored in `people.json` and merged into the same art file under `@Name`.
- **Unchecked songs** are kept. When `picks.mjs` cannot match a pick on Wikipedia or Apple Music it keeps the row with the pick list's own artist and marks it `unverified`. Setting `NOITUNES=1` skips the Apple lookup so a list converts in seconds. Settings can hide unchecked songs.
- **Packs** on the home screen are defined in `app/src/js/01-data.js` (`PACKS`): each has a name, hue and a test over song fields. A pack shows only with 12 or more songs.
- **Rate limits:** iTunes allows about one search per 3.5 seconds and blocks faster callers with HTTP 403. YouTube throttles more than three parallel searches.

## Offline and install

After one visit the hosted app runs without a connection. The service worker (`sw.js`, written by `app/build.mjs`) stores the page, script, song list, details, covers list, icons and manifest on first load. It opens the stored page first and refreshes it in the background, so a new version shows on the second open. Cover and photo images, and the web fonts, are stored as you scroll (up to about 900 images). Search, filters, packs, settings and the song card all work offline; an uncached cover shows a letter tile, and Spotify and YouTube Music links need a connection. Sync only runs when online.

To install: on Android Chrome use Add to Home screen or Install app; on iPhone Safari use Share, Add to Home Screen. `app/make-icons.mjs` redraws the PNG icons in `app/src/icons/`.
