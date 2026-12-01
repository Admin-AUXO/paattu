# Music app research for an occasion-first Tamil-first song chooser

Date of research: 1 Dec 2026. Work files: `...\scratchpad\reviews-work\` (rev/all.json holds every review pulled, rev/themes2.json the counts).

## 0. Method and honesty about the evidence

Sources actually used:
- Apple customer-review RSS (keyless), India (`in`) and US (`us`) storefronts, up to 10 pages x 50 = 500 newest per storefront per app. 23 apps, 12,309 reviews in total.
- Spotify Community "Ideas" top list (public HTML, vote counts as shown on the page, 1 Dec 2026).
- Hacker News Algolia comments (15 queries, read about 70 hits).
- Google Play listing pages (aggregate star rating and rating count only; review text is not in the HTML).

Blocked or not used, and not worked around:
- Reddit (old.reddit 302, www.reddit.com 403 "Blocked"). No Reddit evidence at all.
- Trustpilot 403. No Trustpilot evidence.
- Google Play review text: not available keylessly. No Play review quotes.
- No iOS app exists or no feed returned for Poweramp, Musicolet, Albums, Skiley, Smarter Playlists, Organize Your Music. These have zero primary review evidence here.

Sample sizes and dates (n = reviews pulled):

| App | n | Storefront / window | Avg stars |
|---|---|---|---|
| Spotify | 500 | US only, 28-29 Nov 2026 (two days; India feed returned nothing) | 4.05 |
| YouTube Music | 1000 | IN 500 (3 Dec 2025 to 28 Nov 2026) + US 500 (6 Oct to 29 Nov 2026) | 2.64 |
| Apple Music | 1000 | IN 500 (29 Jun to 29 Nov 2026) + US 500 (16-29 Nov 2026) | 3.98 |
| JioSaavn | 500 | US only, 2018 to Nov 2026, only 17 from 2026 (India feed returned nothing). Dated. | 2.03 |
| Gaana | 1000 | IN 500 (Dec 2024 to Nov 2026) + US 500 (May 2022 to Nov 2026) | 1.59 |
| Amazon Music | 500 | US only, 30 Oct to 29 Nov 2026 | 3.56 |
| Wynk | 500 | IN, 19 Nov 2024 to 20 Nov 2026 | 1.61 |
| Anghami | 558 | 2013 to Nov 2026 (mostly old) | 3.58 |
| SoundCloud | 1000 | Sep 2024 to Nov 2026 | 4.69 |
| Deezer | 500 | Dec 2021 to Nov 2026 | 2.96 |
| Tidal | 500 | 25 Jun to 28 Nov 2026 | 3.07 |
| Apple Music Classical | 574 | Mar 2023 to Nov 2026 | 3.53 |
| IDAGIO | 500 | Mar 2019 to Nov 2026 | 4.22 |
| Shazam | 1000 | Jul 2022 to Nov 2026 | 4.26 |
| Last.fm | 590 | Jun 2017 to Nov 2026 | 1.73 |
| Plexamp | 500 | Apr 2025 to Nov 2026 | 3.70 |
| Marvis Pro | 328 | Feb 2019 to Nov 2026 | 4.42 |
| Soor | 168 | Feb 2019 to Mar 2026 | 3.56 |
| Doppi | 157 | Dec 2015 to Nov 2026 | 3.79 |
| Roon | 187 | Sep 2015 to Nov 2026 (remote app, not the core) | 2.47 |
| Playlisty (Apple Music) | 236 | May 2020 to Nov 2026 | 4.41 |
| Soundiiz | 11 | Jun to Nov 2026, too few to use | 2.45 |
| Musicana (extra) | 500 | Jul to Nov 2026 | 3.95 |

Play listing aggregates (1 Dec 2026): Spotify 4.19 (36.7M ratings), YouTube Music 4.07 (7.9M), JioSaavn 4.46 (9.2M), Gaana 3.93 (5.1M), Poweramp 4.35 (1.37M). Musicolet page not found.

Coding method: each review was tested against a keyword regex per theme (title + text). The counts below are therefore MENTIONS of a theme, not hand-verified complaints. I read 5 samples per priority theme and app; precision is good for ads, shuffle, language, credits, CarPlay, search, and poor for "playlist", "library", "recs" and "paywall" (these words appear in praise too). Treat "n of N" as an upper bound for complaints and a fair ranking signal only. Reviews are biased toward the angry and toward people who update. iOS only. English-language reviews only (Hinglish and Tamil-script reviews are under-detected).

Regexes (for replication) are in `reviews-work/code2.mjs`.

## 1. Pain points, counted

### 1a. Cross-app ranking (12,309 reviews, 23 apps, mention counts)

| Rank | Theme | Mentions | Where it concentrates | Read-through |
|---|---|---|---|---|
| 1 | Paywall / premium / subscription pressure | 1312 | Gaana 403 of 1000, YTM 152, JioSaavn 100, Deezer 96 | noisy, includes praise for premium |
| 2 | Playlist and queue handling | 1243 | YTM 195, Playlisty 122, Tidal 98, Deezer 97 | mostly neutral mention; real complaints are queue order and shuffle on big lists |
| 3 | Bugs, crashes, stuck playback, login | 1006 | YTM 156, Gaana 95, JioSaavn 82, Apple Music Classical 78 | real |
| 4 | Library, search, filter, folders | 994 | Classical apps 100 and 85, Plexamp 95, Marvis 83, YTM 72 | mixed |
| 5 | Offline and downloads | 760 | Gaana 96, JioSaavn 78, Wynk 75, Tidal 63 | real, often tied to paywall |
| 6 | Repetitive or poor recommendations | 812 | YTM 139, Apple Music 110, Deezer 72 | "mix" inflates this; real cases confirmed |
| 7 | Ads | 602 | Gaana 82, Musicana 142, SoundCloud 90, Spotify 56 | real |
| 8 | Repeating shuffle | 289 | YTM 60, Tidal 34, Amazon 30, Apple Music Classical 32 | real |
| 9 | Car and CarPlay | 277 | YTM 52, Deezer 23, Apple Music Classical 28 | real |
| 10 | Clutter: podcasts, video, audiobooks | 248 | YTM 53, Plexamp 30, Amazon 22, Spotify 21 | real |
| 11 | Wrong language, remix, cover, regional | 235 | Gaana 39, Anghami 40, JioSaavn 27, Wynk 29, YTM 21, Apple Music 21 | real in the India apps |
| 12 | Missing or wrong credits, metadata, tags | 217 | Classical apps 51 and 63, Marvis 18, Doppi 16 | high only in classical and local-library apps |
| 13 | UI redesign changes | 171 | YTM 42, JioSaavn 20, Apple Music 19 | real |
| 14 | Dark mode, text size, accessibility | 101 | Soor 20, YTM 7 | low volume |
| 15 | One-hand, swipe, gesture | 79 | Marvis 18, Soor 13 | praise as much as complaint |
| 16 | Duplicates | 22 | YTM 5 | very rare in reviews |

Playlist transfer and sync (Last.fm 108 of 590, Playlisty 93 of 236) are a separate job and not in the ranking above.

### 1b. The five priority apps (n of N, with dates above)

| Theme | Spotify (US, 2 days) | YouTube Music | Apple Music | JioSaavn (US, old) | Gaana |
|---|---|---|---|---|---|
| N | 500 | 1000 | 1000 | 500 | 1000 |
| Repeating shuffle | 18 | 60 | 18 | 14 | 4 |
| Recs poor or samey | 24 | 139 | 110 | 16 | 35 |
| Wrong language / regional | 2 | 21 | 21 | 27 | 39 |
| Podcast / video clutter | 21 | 53 | 8 | 8 | 5 |
| Ads | 56 | 48 | 10 | 37 | 82 |
| Premium / paywall | 63 | 152 | 43 | 100 | 403 |
| Redesign / update change | 1 | 42 | 19 | 20 | 7 |
| Search / library / filter | 8 | 72 | 41 | 33 | 68 |
| Credits / metadata | 1 | 5 | 3 | 10 | 2 |
| Offline / download | 9 | 80 | 23 | 78 | 96 |
| Bugs | 7 | 156 | 31 | 82 | 95 |
| Car / CarPlay | 3 | 52 | 16 | 28 | 11 |

What the readings showed (short quotes, no names):
- YouTube Music shuffle: users with 800-song liked lists see "only few songs keep repeating" (IN, Jun 2026). A Mar 2026 review says shuffle on large playlists replays one set. Another (Aug 2026, premium): forced to hear "the same songs again and again". Skip in CarPlay replays the same track (May 2026).
- YouTube Music recs: "Worst recommendations ever" (Aug 2026), a request to "bring back old algorithm" (Jul 2026), and an update removed the "related" tab that let people build a queue (Jul 2026).
- YouTube Music clutter and redesign: complaints that it behaves like the video player; lyrics section gone after an update; no queue or search on the watch app. Hindi recommendations appear for a user who never picked Bollywood (Mar 2026).
- Apple Music (India): recommendation quality is the top complaint (110 mentions of 1000). One Nov 2026 review: "Don't include Hindi songs in every playlist", asks for space for south India; another: "Poor playlists for regional Indian languages". 8 of 1000 specifically about regional or Hindi dominance within a recs mention.
- JioSaavn (older, US feed): songs in Tamil, Telugu or Kannada tagged as Hindi (Apr 2025); "No latest Tamil music" (Oct 2022); can't hide devotional songs (Sep 2021); lost 200 playlist songs (May 2023); search broken (Jun 2023).
- Gaana (India, 2026): ads between every song is the dominant theme (82 of 1000 plain ad mentions, rating avg 1.59, 845 of 1000 are 1-2 stars). Dec 2024: primary language Tamil chosen, only Hindi or Telugu shown. Jul 2026: no lyrics for Telugu songs.
- Wynk (India, 500): search ignores singer name and returns Bhojpuri for a Hindi query (Aug 2026); songs unavailable.
- Spotify (2 days, US): shuffle "doesn't shuffle all the songs", "replays the same damn songs" (Nov 2026). Free tier restrictions dominate.
- Amazon Music: "tendency to get stuck in a loop of a few songs"; cannot play an album unshuffled on free tier (Nov 2026).
- HN corroboration (2026-05, 2026-09): shuffle "broken a decade", "weighted shuffle" is disliked; "true random" is a selling point. Jun 2026: Spotify DJ plays "the same 10 songs".

### 1c. Other apps worth reading
- Apple Music Classical (n=574): credits mention 51, library 103, shuffle 32 (e.g. "lack of a shuffle feature per composer", Jul 2026). Works and composers browsing is the loved part (classical term in 290 reviews, mostly praise). IDAGIO (n=500): credits 63, library 95, mostly praise ("full piece name all the time", Oct 2026). Complaint side: ads/paywall 56, "too much contemporary music" in AMC (Sep 2026).
- Plexamp (n=500): clutter 30 (audiobook, podcast intrusion, "no search ... can't scroll past L in the list of artists", Nov 2026), library 95.
- Marvis Pro (n=328, 4.42): library 83, one-hand 18, dark 22; praise for organisation, "no subscription"; complaint on a 34,000-song library stalling (Aug 2025).
- Soor (n=168): dark mode praised, "innovative UI for one-handed use" (Sep 2020); customisable sections.
- Doppi (n=157): "pulling down to search gets me to any song in a second" (Oct 2026); artwork and album-info loss after update.
- Shazam (n=1000): 4.26 avg; the tag-it-and-go speed is the loved mechanic; "can't identify old Hindi music" (Apr 2026).
- Tidal (n=500): shuffle 34, "hitting shuffle for an artist only gives you their top few songs" (Oct 2026); repeated re-downloads.
- Deezer (n=500): recs 72, but "haven't had one single recommendation I like" (Sep 2026).
- Last.fm: sync dominates complaints (108 of 590).
- Playlisty: loved as one-time-fee tool, "Only 20 songs transfer at a time" (May 2026), "imported 11 songs of 2200" (Nov 2026).
- SoundCloud avg 4.69 (n=1000): praise for remixes/mixes; ads 90.

### 1d. Spotify Community Ideas (primary evidence, vote counts as shown, 1 Dec 2026)
- 8,637 votes: option to disable or hide podcasts entirely.
- 5,053 votes: remove or manage "Your top podcasts" from the mobile home.
- 15,197 votes: customise Start Screen (home).
- 15,084 votes: mark or disable AI-generated songs.
- 5,476 votes: organise Liked Songs by genre.
- 5,568 votes: reset taste profile / history. 5,275: remove items from recently played.
- 6,685 votes: light-mode option. 5,779: "Bring back the heart button!" (a redesign reversal).
- 5,137 votes: change playlist folder image.
Reading: users want control of home composition, genre-level organisation of favourites, removal of podcasts, and ability to fix a poisoned taste profile. These five translate directly into our design.

### 1e. Pain points with weak or no evidence
- Duplicates: 22 mentions in 12,309, so low as a user pain. For metadata-only storage it stays a data-integrity must anyway.
- Missing credits for Indian songs: 10 of 500 JioSaavn, 2 of 1000 Gaana. HN (Mar 2023) explains why it matters: music directors and film albums are the natural axis ("slice by music director, just like looking at all Bach pieces"). Low in reviews, high in structure.
- Tag and folder organisation, devotional filtering, classical metadata: moderate for classical apps only. Devotional: JioSaavn user could not hide devotional songs (Sep 2021, n=1); one 83-year-old YTM user wanted free devotional downloads (Mar 2026, n=1); Gaana praise for early-morning bhajans (Jul 2026, n=1). Too thin to rank.

## 2. Loved features and exact mechanics

Reviews confirm the loved side only lightly (SoundCloud 4.69, Marvis 4.42, Playlisty 4.41, IDAGIO 4.22, Shazam 4.26). The mechanics below are known product behaviour, NOT re-verified in this session unless marked.

- Speed Dial (YouTube Music): 9-tile grid at the top of Home of the user's most likely next songs, one tap plays. Strong fit for "in a hurry". Unverified here.
- Quick Picks (YT Music): row of the system's guesses sorted by recency. Same.
- Mixes, Blend, Jam, daylist (Spotify): auto-playlists; daylist renames itself by time slot ("Tuesday dawn tamil ..."). Evidence: HN Apr 2025 users like daylist for "music I have never heard". Our takeaway is only the time-slot labelling, not the generation.
- Smart Shuffle (Spotify): inserts suggested tracks marked with a sparkle; HN has both praise ("found me a lot of good music") and rejection. Do not build.
- Queue edit: drag handle, swipe-to-remove, "add to queue" vs "play next". Reviews show queue order bugs (YTM Sep 2026, items added in reverse order). Verified as a pain.
- Swipe gestures: Marvis and Doppi praised ("swipe gestures", Oct 2018 Doppi). Soor customisable sections.
- Mood chips (YouTube Music): horizontal chip row under the greeting ("Workout", "Commute", "Focus"). Confirmed by product knowledge.
- Long-press: context menu with add-to-playlist, go-to-album, credits, share. Unverified.
- Credits page: Apple Music "Song Info" and Spotify "Credits" show writers, producers. Reviews show Indian credits rarely complained about (2 to 10 mentions).
- Crossfade and AutoMix: Apple Music AutoMix drew a complaint on 25 Nov 2026 ("transitions poorly timed"). Not our job.
- Roon Focus: filter stack to narrow the library by genre, decade, people. Unverified.
- Plexamp DJs and Sonic Sage: modes like Stretch, Sonically Similar. HN Nov 2026: Symphonium offers a "Smart Flow" copy. Unverified in detail.
- Apple Music Classical: works and recordings, composer pages, "search by composer or performer" (confirmed in reviews, Oct 2026 and Sep 2026). Plus a complaint: no per-composer shuffle (Jul 2026).
- Poweramp: dense library tabs, one-row-per-track with large touch targets. 4.35 Play, 1.37M ratings; reviews not obtainable here. Unverified.

## 3. Layout decisions (pattern level, no brand copying)

Evidence-led, from reviews plus well-known patterns. Items marked (K) are from design knowledge, not tested.

1. Home is the occasion grid, not a feed. 2 columns of large occasion tiles, 6 to 9 visible without scroll. Reasons: Speed Dial pattern (K), and Spotify Community asks for home control (15,197 votes).
2. Chips, not tabs, to narrow within an occasion: language chips (Tamil, Telugu, Malayalam, Hindi, English, Arabic, Devotional, Instrumental) as one horizontally scrolling row, single-tap, multi-select. Answers the language-pollution complaints (Gaana 39, Wynk 29, JioSaavn 27 mentions).
3. Bottom sheet for song actions and filters; sheet height at most 60% so the list stays visible. Thumb zone: primary actions in the lower 40% of the screen. Soor's one-hand praise (13 of 168) and Marvis (18 of 328) support gesture or bottom-weighted UI.
4. List row: 64 to 72 dp tall, title in 18 to 20 sp, a single secondary line (film or album, music director), a language badge as text not colour only, no thumbnails required. Dense but with 48 dp+ tap rows; Poweramp-style density is a reference (K).
5. No mini-player. Our app does not play audio, so a persistent "Open in..." handoff bar replaces it at the bottom: last-used player app icon plus song title. One tap hands off.
6. Big type for the chosen song: when a song is picked, show the title at 28 to 32 sp with Tamil script and transliteration side by side, since hand-off may lag.
7. Car mode: a distraction-light variant, 2 big buttons plus voice-free hand-off, with 24 sp+ text. Evidence: YouTube Music CarPlay problems (52 mentions in 1000), Android Auto and CarPlay complaints in 277 reviews overall. We should not integrate with CarPlay; the aim is to not need it, by letting you pick before driving.
8. Dark and night: default to system, with a true-black option. Soor's praise for dark (20 mentions) and Spotify Community light mode (6,685 votes) both say preference splits, so honour both.
9. Search at the top, reachable with the thumb: pull-down search (Doppi, praised Oct 2026) or a bottom-anchored search field. Our recommendation: bottom-anchored.
10. Avoid a redesign tax: keep Home layout stable; give a version of the home layout only as a user setting, because redesign complaints are 42 of 1000 for YouTube Music and Spotify Community has "Bring back the heart button!" at 5,779 votes.

## 4. Pain point to improvement table

Priority: must / should / later. Screens: Home, Occasion list, Song detail, Filter sheet, Add/Edit, Handoff, Settings.

| Pain point (evidence) | Improvement | Priority | Screen |
|---|---|---|---|
| Repeating shuffle (YTM 60 of 1000, Tidal 34 of 500, Amazon 30 of 500) | "Pick for me" draws random from the filtered list, weighted by days since last pick, never repeating until the pool is cycled; show the history | must | Occasion list |
| Language pollution (Gaana 39 of 1000, Wynk 29 of 500, Anghami 40 of 558, YTM 21 of 1000) | Language is a required, single-tap field on each song; language chips always visible; never auto-mix | must | Occasion list, Add/Edit |
| Remix, cover, dub clutter | Version field (original, remix, cover, dub, live, instrumental) as chip; default shows original only | must | Filter sheet |
| Podcast, video, shorts clutter (YTM 53, Spotify 21; Spotify Community 8,637 and 5,053 votes) | No such content types exist | must | all |
| Ads, paywall (Gaana 82 and 403, JioSaavn 100, Spotify 56 and 63) | No ads, no accounts, no paywall | must | Settings |
| UI redesign tax (YTM 42 of 1000, Spotify Community 5,779 votes) | Keep layout stable; no forced redesigns; changes behind a setting | should | Settings |
| Weak search and library (YTM 72, Gaana 68, Wynk 57 (IN), Plexamp 95) | Search by title, film, music director, singer, and Tanglish transliteration; results while typing; recent searches | must | Home, Occasion list |
| Missing credits for Indian songs (JioSaavn 10 of 500, HN Mar 2023 on music director axis) | Fields for film, music director, singer, lyricist, year; filter by music director | should | Song detail, Add/Edit |
| Duplicates (22 of 12,309) | Duplicate check on add (title plus film plus language), merge prompt | should | Add/Edit |
| Playlist and queue management (queue order bug, big-list shuffle) | Occasions are tagged lists, not playlists; a song may sit in many occasions; reorder by drag; "recently used" first | must | Occasion list |
| Folders and tags (Spotify Community 5,476 votes to organise by genre) | Tags and occasions, not nested folders; max two levels of filter | should | Filter sheet |
| Offline (Gaana 96, JioSaavn 78, Wynk 75) | Everything is local metadata; works offline; handoff opens the player which may need data | must | all |
| Taste profile poisoned (Spotify Community 5,568 votes) | No profile; no learning; manual only | must | Settings |
| Devotional handling (JioSaavn complaint on being unable to hide; thin evidence) | Devotional is its own language-like chip and can be hidden by default per occasion | should | Filter sheet |
| Classical-type metadata (AMC credits 51, IDAGIO 63) | Optional raga, composer, performer fields for instrumental and carnatic; kept collapsed | later | Add/Edit |
| Car and bluetooth issues (YTM 52 of 1000) | Hand-off only; no player in app; car-safe 2-button mode | later | Handoff |
| Sync and transfer (Playlisty 93 of 236, Last.fm 108 of 590) | Import via CSV and paste only; export JSON | later | Settings |
| Bugs, stuck playback (YTM 156 of 1000, Gaana 95) | Fewer moving parts; no playback code; test handoff to 3 target apps | must | Handoff |

### 4b. Eight things NOT to build
1. Our own audio player, equaliser, crossfade, gapless engine.
2. Podcasts, video, shorts, audiobooks, radio.
3. Algorithmic recommendations, AI DJ, daylist-style auto-generated lists, "Smart Shuffle" inserts.
4. Social: follower lists, public profiles, jam or blend sessions, sharing feeds.
5. Lyrics hosting or karaoke.
6. Accounts, login walls, ads, paid tiers, subscription upsell.
7. Full-catalogue import or scraping of streaming libraries (we store metadata only; a transfer tool is a separate product).
8. Listening-stats, scrobbling and year-in-review dashboards.

## 5. Accessibility and speed

Evidence is thin on a11y in reviews (101 mentions of 12,309; Soor dark mode 20 of 168; YTM 7 of 1000). The targets below come from platform guidelines, not from this review sample.
- Cold start: show the occasion grid from local storage within 1 second on a mid-range Android; no network on launch; no splash beyond OS default; last-used occasion pre-selected. Evidence tie: Apple Music Classical complaint "opens sluggishly" (Jun 2023), YTM "music load so slow" (Feb 2026).
- Tap targets: 48 dp minimum (Android guideline), 44 pt (Apple HIG); use 56 dp for primary actions and 64 dp rows. WCAG 2.2 minimum is 24 px; we exceed it.
- Large text: support system font scale to 200% without clipping; rows grow, nothing truncates the song title (wrap to 2 lines).
- Tamil script: ship a Tamil-capable font, extra line height (about 1.5) for stacked diacritics; show transliteration line.
- Contrast: 4.5:1 body, 3:1 large; do not use colour alone for language badges.
- Night: true-black option, no pure white flash at launch.
- Haptics and no hidden gestures: every swipe action has a visible button equivalent.

## Unverified / gaps
- All counts are keyword mentions; only about 5 samples per priority theme were read by hand.
- Spotify (2 days), JioSaavn (mostly pre-2026) and Amazon feeds are US-only; India reviews missing. Regional-language claims for these apps rest on tiny samples.
- Reddit, Trustpilot and Play review text were blocked or unavailable and not circumvented. No Poweramp, Musicolet, Roon core, Albums, Skiley, Smarter Playlists, Organize Your Music review evidence.
- Mechanics in section 2 are product knowledge, not tested live.
- Devotional and Indian credits: single-digit evidence, ranked by reasoning not volume.
