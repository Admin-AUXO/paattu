# Song row spec for fill-in agents

Output: a UTF-8 JSON array file, one object per song. Rewrite the whole file after every batch of about 10 songs so partial work is never lost. Check that it parses with `node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`.

Fields:
- `title` (romanised, common spelling), `title_native` (native script or null)
- `lang`: Tamil | Telugu | Malayalam | Hindi | Urdu/Punjabi | English | Arabic | World | Sanskrit | Instrumental
- `group`: null for film/pop songs; `devotional`, `arabic` or `instrumental` for those collections
- `film` (album or work if not a film), `year` (release year, number)
- `singers` [] (performers for instrumentals), `md` (music director / composer, string; use ", " between several), `lyricist` (string or null)
- `hero` [] and `heroine` [] = the actors ON SCREEN in the song (null for non-film)
- `director` (film director or null)
- `moods` 1-3 of: romance, longing, heartbreak, happy, dance, mass, calm, nostalgia, night, reflective, family, friends, devotion, focus
- `energy` 1-5
- `scenes` 2-4 of: drive-solo, drive-group, bike, train, gf-drive, gf-intimate, gf-missing, drinks-early, drinks-peak, drinks-late, bonfire, beach, house-party, rain, morning, parents, gym, focus, sleep, temple, meditation
- `avoid` [] scenes where it is wrong (for example breakup songs: gf-drive, gf-intimate)
- `sing` 1-5 (how easily a group sings along), `familiar` 1-5 (how widely known)
- `vocal`: male | female | duet | group | none
- `oneoff_type`: null, or composer-one-hit | singer-one-hit | obscure-film | indie-single | viral; with `oneoff_reason` quoting the evidence
- `deity`, `genre`, `work_id` (same id for several recordings of one hymn or piece), for devotional and instrumental rows
- `src`: URL of the page you actually read for the credits; `check`: verified | partial | unverified; `notes`

Rules:
- Credits (film, year, singers, music director, lyricist, cast) come from a page you fetched, never memory. Moods, energy, scenes, sing and familiar are your editorial judgement.
- If a credit can't be verified, set it null and `check: "partial"`. Drop a song only if you can't verify its film or performer.
- Skip songs already listed in `existing-titles.txt` in this folder.
- Fetch efficiently: the MediaWiki API with up to 20 titles per request (`https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&format=json&titles=A|B|C`), using a generic User-Agent `songdata-research/1.0`. Never download full HTML pages. Don't re-check other agents' work. Don't write reports or extra files other than your output file and a scratch folder.
- No accounts, no lyrics.
