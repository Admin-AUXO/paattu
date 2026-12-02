# Paattu audit: features, UX, design

Scope: README, `app/src/head.html`, `body.html`, `sprite.svg`, `css/01..05`, `js/01..08`, `build.mjs`, `serve.mjs`. Date 2 Dec 2026.

How checked: read all source. Ran `node app/build.mjs` (2312 songs; regenerates `app/Paattu.html` and `app/dist`, nothing else touched) and `node app/serve.mjs`, then drove `http://localhost:5178/dist/` in the Browser pane at 360x740 in dark and light, measured tap targets with JS, and called `sanitize()` live. Contrast ratios computed from the tokens. Not checked: a real phone (haptics, swipe feel, Android intents, iOS safe area), the Filters sheet after its open animation settled, Paattu.html single-file mode, sync (build ran with sync off).

Line refs are `file:line` inside `app/src/`. CSS line numbers are per file.

---

## A. Findings, ranked by impact

### Bugs

**1. Era hiding in Settings is silently discarded on every load.** `js/02-state.js:5`
Evidence: `sanitize` filters eras with `/^(d{4}s|Before 1950)$/`. The backslash is missing, so it matches the literal text "dddds". Live check: `sanitize({eras:['1980s','Before 1950','2000s']}).eras` returns `["Before 1950"]`. Hiding "2010s" works until the next reload, sync pull or `applyRemote`, then it comes back. Also affects synced state.
Fix: `/^(\d{4}s|Before 1950)$/`. Better: validate against the era values present in `SONGS`.

**2. Light theme: several accents are near-invisible.** `css/02-components.css:3,13,107,142`, `03-shell.css:32,67,77`, `05-song-card.css:37`, `js/05-song.js:148`, `js/06-browse.js:18`
Evidence: text colours are `hsl(var(--h) 85-90% 68-86%)`, made for a dark ground, with no light override. Screenshot in light: pack title "Stoner and trippy" and the "Wednesday morning" eyebrow on the Start card are pale mint on pale mint (unreadable). Same recipe on `.tile .ic`, `.qi .n`, `.mtile b`, `.bt b`, `.lgi`, `.tag`, song-card mood name, table mood column.
Fix: add `--tintL` token (dark 82%, light 28%) and a `--tint:hsl(var(--h) 80% var(--tintL))` pattern used by all these. Keep one rule per role.

**3. Search rebuilds the whole page on every keystroke.** `js/08-events.js:81` (`render(); refocus('q')`), same for `tq`, `ss`, `sq`, `pq` (82-85)
Evidence: `render()` replaces `#app.innerHTML`, so the input element is destroyed and re-focused. IME and keyboard composition (Gboard Tamil, Hindi, Tanglish suggestions) can be cancelled mid-word, the caret and suggestion strip flicker, and every result row replays its entrance animation (finding 7).
Fix: on input, re-render only the results container (`#res`) and leave the `<label class="search">` alone; debounce 80 ms; skip render while `e.isComposing`.

**4. Home "Now" card reshuffles by itself and Play does not match Start.** `js/04-home.js:5,11` and `js/03-render.js:4`
Evidence: `buildQueue(so)` uses `Math.random()` on every `homeView()`. `loadArt()` calls `render()` when the art list lands, so the four-cover mosaic and the Play target change a second after first paint. The round Play button opens `top[0]`, but Start builds a different random queue.
Fix: seed a small PRNG with setting id + day + `played.size`, memoise, and let Start use the same queue (pass `top`).

**5. "Play 5" opens one song; pack lists play nothing.** `js/06-browse.js:34`, `js/08-events.js:43,77`
Evidence: the handler takes `q=pick.slice(0,5)` but only opens `q[0]`; toast says "Playing X". `listNow()` has no `pack` case, so on a pack page it falls to `(s['pack']||[]).includes(v)` and returns an empty list: both buttons do nothing. `listNow` also ignores the chosen sort.
Fix: call `facetMatch` for `pack` (reuse it for all facets, delete the duplicated chain in `06-browse.js:26` and `08-events.js:77`), rename the button "Play first" until real playlists exist (see roadmap R1), apply the sort.

**6. Swipe label lies outside a setting.** `js/03-render.js:22` (`data-r="Play next"`), `js/08-events.js:165`
Evidence: on Browse and facet lists the reveal says "Play next", but the commit calls `markPlayed` and opens the player immediately. README says "Play next, with an Undo toast"; that only happens inside a setting.
Fix: label by context ("Play" outside, "Play next" inside) or make Browse swipe add to a real queue.

**7. List rows replay the entrance animation on every render.** `css/02-components.css:76`
Evidence: `.list .sw{animation:rise ...}` runs after every `innerHTML` swap: every chip tap, every keystroke, every swap. 120 rows flicker.
Fix: add a `.enter` class only when the view key (`vk` in `03-render.js:32`) changes; remove it after 500 ms.

**8. "Recent settings above" is not built.** `js/04-home.js:4`
Evidence: `rec` is computed and never used. `st.recent` is stored and synced (`08-events.js:28,176,190`) but nothing shows it. README flow step 1 promises it.
Fix: show a "Recent" chip row above the grid (3 items, max one line) or delete `rec`, `st.recent` and the sync field.

**9. Play is logged as "played" before anything plays.** `js/08-events.js:38,44,161,165`
Evidence: `markPlayed` runs on tap. If Spotify/YTM does not open (links untested, README "Not done yet"), the song is already excluded from the pool and scored -0.4 (`02-state.js:62,71`). `played` is a bare `Set` of ids: no time, no setting, no cap, no way to say "good" or "skip". Sync blob grows without bound against a 256 KB cap.
Fix: store `{id,t,occ}`; cap 500; add Good/Skip feedback (roadmap R2).

**10. Stale README claims.** `README.md:3,61-64`
Evidence: README line 3 says Spotify, YouTube Music, YouTube, JioSaavn or Apple Music; the app offers two (`js/01-data.js:70-73`). Build sizes say shell 5 KB, app 15 KB, core 56 KB; the build now prints 12 / 27 / 108 KB gzipped. "Reset all" is "Clear all" in the UI (`js/04-home.js:65`).

### Accessibility

**11. Tap targets below 44/48.** Measured at 360 px with JS in the setting view:
- `.qp` 34x34 (`02-components.css:74`), `.ib` 38x38, `.qi .ib` 36x36 (`:120,151`), `.nowacts .btn.main` 38 (`:16`)
- `.chip` 32 tall (`:41`), applied chips 30 (`:98`), dock mood chips 32, `.fbtn` 38 (`:130`), `.seg button` 34 (`01-tokens-base.css:67`)
- `.back` 30-36 (`04-controls.css:94`), `.tag` 26 (`05-song-card.css:37`; it beats the earlier 30 at `04-controls.css:98`), `.rs` 26 (`03-shell.css:83`), `.clr` 30, `.qtip button` 28, toast Undo about 28, `.grab` 5 px tall (`03-shell.css:22`)
- Only tabs (56), `summary` (44), `.search` (44), `.opt` (44), `.pl` (48), `.mtile` (52) pass.
M3 says chips may draw at 32 dp but need a 48 dp target; Paattu draws 32 and has no extra hit area.
Fix: one rule `.hit{position:relative}` `.hit::after{content:"";position:absolute;inset:-6px -4px}` for chips, `.ib`, `.qp`, `.rs`, `.clr`; raise `.ib`/`.qp` to 44; make `.grab` a 44 px high padded handle. Keep gaps at least 8 px so overlays do not collide (chip row gap is 6: raise to 8).

**12. Sheets are not accessible dialogs.** `js/08-events.js:9,10`
Evidence (live): after opening Filters `document.activeElement` is `BODY`; no `aria-label`/`aria-labelledby`; backdrop is a non-focusable `div`; background not inert; no focus trap; focus not restored on close; no exit animation (drag-close animates, button/Escape close does not). `<html>` has no `lang`, there is no `<main>`.
Fix: label with the sheet's `<h2>` id, focus the `h2` (`tabindex=-1`) on open, restore to the opener on close, `inert` on `#app,.dock,nav.tabs` while open, add `lang="en"`, wrap `#app` in `<main>`, run a 180 ms close animation.

**13. Interactive element inside `<summary>`.** `js/04-home.js:82` (`.rs` Clear), `js/07-settings.js:44` (Reset)
A button nested in `summary` is invalid HTML and breaks screen-reader and keyboard behaviour. Move the button next to the summary, outside it.

**14. Non-text contrast.** Computed: `--line2` on `--bg` 1.72:1 (dark), 1.38:1 (light); `--line` 1.39:1 and 1.29:1. The off state of the toggle track (`04-controls.css:47`, `--line2`) and slider track (`:55`) fail WCAG 1.4.11 (3:1). Mitigation exists (dashed border, strike-through on off toggles), but the switch itself has no second cue. Text tokens pass: `--ink3` 6.4 / 5.8 / 4.65 (bg / s1 / s3), light 5.1 / 4.6; amber on white 5.2.
Fix: toggle track off = `--ink3` at 45% or add an icon/label "On/Off"; add a `--line3` at 3:1 for control outlines only.

**15. Micro type.** 9.5, 10, 10.5, 11 px labels (`.hstat span`, `.sc-facts dt`, `.k`, `.lang`, `.bd`, `.pgrp>span`, `.hb b`, energy glyphs `●○` at 10 px in `.hstat`). Floor should be 12 px for anything the user must read.

**16. Reduced motion is handled, but crudely.** `css/04-controls.css:76`
Good: global 0.01 ms rule, one iteration. Gaps: decorative loops (`.mini-eq` x2, `.now::after` sheen, 26 wave bars) run forever outside reduced-motion and only pause when the tab is hidden (`body.paused`); no pause when scrolled off-screen. JS `scrollTo(0,0)` and `setTimeout(closeSheet,180)` ignore the preference (harmless).

**17. Colour as sole signal: mostly passed.** Mood chips carry text plus a check on select; toggles use dashed border plus strike-through; counts printed. Weak spots: the energy bars (`.ebar`) differ only in grey shade (`--line2` vs `--ink2`, 1.7:1 apart), table mood column is coloured text only but the word is printed, so fine.

### Layout and density (360 px)

**18. The core action is below the fold.** Home at 360x740: header, who-segment, Now card, Played recently (about 190 px), pack carousel, and only then "Pick a setting" at about y=680. The grid is what the README calls step 2.
Fix: order Who, Now card, setting grid, then Played recently / packs / artists / mood / collections. Collapse Played recently to one row of small covers.

**19. Tiles wrap badly.** "Candle-lit and close" breaks to 3 lines; hyphen wraps "Candle-/lit"; the Now card's eyebrow "Wednesday morning" wraps. Fix: `text-wrap:balance`, drop the hyphen (use "Candlelit"), hide `energy 1-3` detail line below 380 px.

**20. Two fixed bars eat 20% of the screen.** Dock about 91 px + tab bar 56 + safe area = about 150 px of 740 (`css/02-components.css:126`, `03-shell.css:1`). Browse facet pages add a sticky header with search + 2 chip rows (`js/06-browse.js:35-37`, about 140 px). Fix: let the dock collapse to the Filters/Energy line on scroll down and return on scroll up; merge search + sort into the one filter sheet.

**21. Hard-coded offsets.** Toast `bottom:170px` (`04-controls.css:73`), handoff `64px`, app padding `160px` in JS (`03-render.js:38`), tab `56px`. They drift as soon as one bar changes. Fix: `--tabs-h`, `--dock-h` tokens, set `--dock-h` via ResizeObserver.

**22. Viewport units.** `.sheet{max-height:86%}`, `.tblw{max-height:70vh}`, `html,body{height:100%}` with `background-attachment:fixed` (repaints on scroll on mobile). Use `dvh`, drop `fixed`.

**23. Safe areas: mostly right.** Left/right insets on body, dock, sheet; bottom on tabs, dock offset, sheet foot. Missing: top inset on the first `.bar` (`app padding-block:10px`) in standalone iOS with `viewport-fit=cover`; `theme-color` and manifest colours are dark-only (`build.mjs`), so light mode shows a dark status bar. Add `media`-scoped `theme-color` metas.

### Design system hygiene

**24. Tokens are good for surfaces/ink, weak for everything else.** `css/01-tokens-base.css:1-32`. Hard-coded colours outside tokens: `#1ed760`, `#ff3b3b`, `#06210f` (`04-controls.css:10-11`); `#fff` thumbs and knob (`:47,56,57`); `hsl(36 90% 55% / .16|.12|.08)` amber tints repeated (`02-components.css:68`, `03-shell.css:83`, `04-controls.css:62`); `hsl(30 80% 40%)` (`03-shell.css:43`); `hsl(36 80% 50% / .10)` (`03-shell.css:59`); `rgb(3 4 10 / .62)` scrim (`03-shell.css:16`); `APPIC` data-URI SVGs (`js/05-song.js:28`); `#0d0f22` in `build.mjs` while `--bg` is `#07080e`.
Fix: add `--amber-tint`, `--amber-line`, `--scrim`, `--brand-spotify`, `--brand-ytm`, `--on-brand`.

**25. Dark and light token blocks are duplicated.** `01-tokens-base.css:15-32` repeats 8 lines twice. There is no UI to choose a theme: `data-theme` is never set by JS, so light = OS only. Fix: one `[data-theme=light], @media` alias via a shared custom-property group, and a Theme row in Settings (Auto, Dark, Light) that also updates `theme-color`.

**26. Type scale is not a scale.** 25 distinct sizes in CSS: 9.5 10 10.5 11 11.5 12 12.5 13 13.5 14 14.5 15 16 17 18 19 21 22 24 25 26 30 34 38 72. Half-pixel steps differ for no reason. Proposed: 12 / 13 / 15 / 17 / 21 / 26 / 32 as `--t-xs … --t-3xl`; labels 12 uppercase.

**27. CSS written as patch layers.** Late overrides re-declare earlier rules: `.tag` min-height 30 then 26; `.k` 10 then 10.5; `.sc-title` 26 then 24 in one declaration; `.sc-facts dt` 9.5 then 10.5; `.chips.wrap` three times; `.ptbl td:nth-child(3) .tl` twice with different widths; `.hstat b` three times; `hero h2 margin` set twice. Consolidate into the first definition; delete dead duplicates. Also 75 inline `style="` attributes in JS (29 in `06-browse.js`) hide spacing from the system; move to classes (`.mt8`, `.stack-8`).

**28. Spacing has no scale.** Gaps in use: 2 3 4 5 6 7 8 9 10 11 12 14 px. Pick 4 / 8 / 12 / 16 / 24 and map.

### Motion (quality)

Good: `--ease` out-expo used everywhere, swipe uses transform with spring-back, `content-visibility:auto` on rows, `.press:active` scale. Gaps: no exit animation for sheets via button/Escape/backdrop; infinite loops always on (finding 16); sheet entry uses `translateY(40%)` plus opacity, not tied to a drag (fine); the `swapin` clip-path reveal replays when art loads re-render. Toasts do not pause on touch.

### Information density

Strong: two-line song rows with stripe, count on every option, honest zero states. Over-dense spots: Filters sheet opens with Sound (20 chips) and Language (10) both expanded, so the first screen is a wall of chips; Browse landing stacks dial + bento + "Browse everything"; song card has about 9 blocks before "More like this". Settings has 8 sections plus 10 presets plus search for a single user.

### Features: README vs reality

| README claim | State |
|---|---|
| Who then setting, recent above | Who and setting yes. Recent: not shown (#8) |
| Queue of five, swap, play, no repeat | Works (`02-state.js:69-95`) |
| Dock, mood chips with check, Filters, energy | Works |
| Honest counts, greyed zero, blocking-filter hint | Works (`04-home.js:42-48`) |
| Browse fuzzy + Tanglish | Works; fragile under typing (#3) |
| Settings hide eras | Broken after reload (#1) |
| Hand to Spotify, YouTube Music, YouTube, JioSaavn, Apple Music | Two players only; README stale (#10) |
| Swipe, hold, sheet drag, edge zones, reduced motion | Works; label bug (#6) |
| Offline and install | Built; light-mode status bar colour is dark |
| Not done: playlist import, feedback, skip tracking | Still absent; `played` has no time or setting (#9) |
| "Play 5" in Browse | Plays 1; pack lists empty (#5) |

Dead or half-built: `rec` and `st.recent` (#8), `_last` unused (`08-events.js:75`), `KINDS` hidden labels fine, empty `if(...){}` in the tab handler (`08-events.js:26`), `R.her` ternary returns `gf-drive` both ways (`04-home.js:29`), `DAY` is UTC so the daily jitter rolls at 05:30 IST while `suggest()` uses local time.

### Player links (untested)
`PLAYERS` (`js/01-data.js:70-73`) uses `https://open.spotify.com/search/<q>` and `https://music.youtube.com/search?q=<q>`, opened with `window.open(..,'_blank','noopener')`. In an installed PWA this may open an in-app tab instead of the app, and search pages need one more tap to find the song. See research notes: use a real track URL once IDs are in the data (R1), and test on the phone.

---

## B. Feature roadmap (value / effort for one user)

Ranked best first. Effort: S under half a day, M 1-2 days, L more.

| # | Idea | Value | Effort | Notes |
|---|---|---|---|---|
| 1 | **Fix the bugs above** (#1 era regex, #2 light tints, #4 stable Now card, #5 Play 5, #6 label) | High | S | Cheapest wins; #1 is a one-character fix |
| 2 | **Feedback loop**: after Play, show a small "Good / Skip / Never here" row on the handoff strip; log `{id,t,occ,fb}`; Good +0.1, Skip drops for this setting for 7 days, Never here gates the setting (design already in `research/occasions.md:100`) | High | M | Turns the ranker into a learner; replaces the blind `played` set |
| 3 | **Played history screen** (last 100 with setting and time, re-play, hide) and a cap on `played` | High | S | Needs the new log from #2 |
| 4 | **Time-of-day and weekday defaults**: remember the last setting per Who and per daypart; open straight to it; keep `suggest()` as fallback | High | S | Data exists in `store`; two lines in `suggest` |
| 5 | **Direct links**: add `spotifyId` / `ytmId` to the data build (Spotify search at build time, cached like iTunes), link to `open.spotify.com/track/<id>` and `music.youtube.com/watch?v=<id>`; keep search as fallback | High | M | Removes the extra tap; universal links are Spotify's own advice (research note S2) |
| 6 | **Playlist export**: build the 5 (or the list) into a Spotify playlist via Authorization Code + PKCE from the static site (needs a Spotify app and a registered redirect on the GitHub Pages URL); YouTube Music has no official playlist API for this, so give a "copy as text" and per-song links instead | High | L | Needs #5 first; scope names to confirm in Spotify docs |
| 7 | **Share queue**: Web Share of "Drive together: 1 title, 2 title ... + link" and a deep link that re-opens the same queue (`#q=ids`) on a friend's phone | Medium | S | Good for the Friends and Family modes |
| 8 | **Party mode (Friends)**: large type, no filters, one big Play next, auto-advance "queue of 10", vetoes by tap ("not this one"), keep screen awake | Medium | M | Reuses `buildQueue`; avoids opening Settings in front of friends |
| 9 | **Theme setting** (Auto, Dark, Light) with `theme-color` sync | Medium | S | Fixes light parity at the control, not only the tints |
| 10 | **Snooze a song 30 days** next to Hide song (Spotify added the same in May 2025) | Medium | S | Softer than a permanent hide |
| 11 | **Mood-of-the-moment prompt**: one-line text "slow, rainy, missing her" parsed into mood + energy + setting (local keyword map, no model) | Medium | M | Mirrors Ask Music and AI DJ prompts without a server |
| 12 | **Home reorder + one-tap recents** (#18, #8) | Medium | S | Layout only |
| 13 | **Playlist import** (paste a Spotify/YTM playlist URL or a text list, match to the library, add as a "Mine" collection) | Medium | L | Already on README's list; Fuse + `key()` can match titles offline |
| 14 | **Pinned "Tonight" queue** that survives reload and syncs across phone and laptop | Low | S | Sync payload already exists |

---

## C. Research notes (with URLs)

**Streaming apps, 2025-2026**
- Spotify, May 2025: redesigned Queue (Premium) with Shuffle, Smart Shuffle, Repeat, Sleep Timer; recommended songs shown after queued tracks; per-playlist Hide; 30-day Snooze; Create button with AI Playlist and Jam (shared real-time queue). https://newsroom.spotify.com/2025-05-07/experience-a-new-dimension-of-music-discovery-with-more-controls-and-enhanced-tools/ and https://www.soundguys.com/spotify-new-features-141173/
- Spotify Sept 2025: AI DJ takes voice requests by mood, genre or vibe (press and hold the DJ button); Smart Filters in Library by activity, mood or genre. https://www.business-standard.com/technology/tech-news/spotify-update-brings-new-playlist-tools-smart-filters-and-ai-dj-controls-125090900442_1.html
- Daylist: not covered by what I fetched; treat as unverified here. The pattern worth copying is a context-named, time-of-day-changing mix, which Paattu's `suggest()` already approximates.
- YouTube Music: Ask Music (Gemini) builds mixes from a typed or spoken mood or activity, refines by conversation ("make it more melodic"), shows an "Ask" entry in search; expanded at Made on YouTube, 23 Sep 2026, including queue customisation. https://routenote.com/radar/youtube-music-adds-gemini-powered-ask-music-for-ai-music-discovery/ and https://www.androguider.com/2026/09/youtube-music-unveils-ask-music-ai-for.html (secondary sources)
- Apple Music: one result mentions conversational playlist generation; AutoMix and iOS 26 queue details not confirmed. Do not rely on it.
- JioSaavn: Music Profile (June 2026) with a current "status" and favourite artists; v10 player adapts to artwork. Mood playlists are curated. Gaana: mood and activity playlists (comparison article only). https://www.jiosaavn.com/corporate/blog/2026/06/23/jiosaavn-launches-music-profile-enabling-users-to-express-their-music-persona/ and https://loudest.in/technology/jiosaavn-100-update-brings-all-new-unified-app-design-and-intuitive-user-experience-18700.html
- Take-aways for Paattu: free-text mood entry, Snooze, shared queue (Jam), and a visible "why this song" line (it already has `sg.why`).

**Design guidance**
- Material 3 chips: draw at 32 dp, touch target 48 dp, at least 8 dp between targets, filter chip shows a leading check when selected. https://m3.material.io/components/chips/guidelines
- Material 3 bottom sheets: optional drag handle with a 48 dp accessible target, modal sheets disable what is behind, use under 600 dp widths. https://m3.material.io/components/bottom-sheets/overview (Expressive-specific sheet and chip rules not found; one third-party summary says the 48 dp rule is unchanged: https://saglitz.com/design/material-3)
- Apple HIG: 44x44 pt hit region as the general rule, padded invisible margin is fine; sheets use detents and need a dismiss path. Grabber hit size not confirmed. Check https://developer.apple.com/design/human-interface-guidelines/sheets directly. Summary used: https://lucky.graphics/learn/touch-target-size-wcag-apple-material-guide-2026/
- NN/g faceted filtering on mobile: tray pattern keeps results visible and the total count always visible; batch filtering with an Apply button is the recommended default on mobile because loads are slow. Paattu already shows live counts and a "Show N songs" button, but filters apply live behind the sheet, which is fine because there is no page load. https://www.nngroup.com/articles/mobile-faceted-search/ and https://www.nngroup.com/articles/applying-filters/
- Baymard: I did not fetch a Baymard page this pass; the README cites it already.

**Deep links**
- Spotify: Spotify's iOS docs prefer `https://open.spotify.com/...` Universal Links to `spotify:` URIs, because the URI triggers an iOS confirmation prompt. Track web link form is `https://open.spotify.com/track/<id>`. The docs do not describe a search link; `https://open.spotify.com/search/<q>` is reported to open the app on both platforms by third parties, so keep and test it. https://developer.spotify.com/documentation/ios/tutorials/content-linking
- Spotify Android intent form (third party, untested): `intent://open.spotify.com/track/<id>#Intent;scheme=https;package=com.spotify.music;S.browser_fallback_url=...;end`. Works only from Chrome-class browsers. https://linklyhq.com/support/spotify-open-links-in-app and https://blog.linko.me/spotify-deep-link/
- `spotify:search:<q>` is commonly used but not confirmed in Spotify's docs: test it before use. `spotify://open.spotify.com/...` is reported not to work.
- YouTube Music: no documented custom scheme. https links on `music.youtube.com` open the Music app on Android when it is installed and set to open supported links; `vnd.youtube://` opens the main YouTube app, not Music. A `music.youtube.com/search?q=` deep link is not documented; test it. Package id `com.google.android.apps.youtube.music` is from my memory, not the sources. https://android.gadgethacks.com/how-to/make-any-youtube-link-open-youtube-music-app-0323773/ and https://www.openlinkinapp.com/deep-link-reference
- PWA caveat: links opened from an installed PWA can land in an in-app browser tab, which does not run intent URLs; test from the installed PWA and from Chrome separately.
- Spotify PKCE (for R6): the Authorization Code with PKCE flow is meant for single-page apps; redirect URIs must be allow-listed and match exactly, including trailing slash. Scope names for playlist creation are on Spotify's Scopes page (not fetched): confirm before building. https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow
