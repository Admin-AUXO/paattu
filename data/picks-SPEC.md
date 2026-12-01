# Pick list format (for research agents)

Write one song per line, pipe-separated, UTF-8, no header:

lang|title|wiki page|moods|energy|scenes|sing|familiar|vocal|hero|heroine|overrides

- lang: Tamil | Telugu | Malayalam | Hindi | Urdu/Punjabi | English | World
- title: the song title as the Wikipedia track list or song page spells it
- wiki page: the EXACT English Wikipedia page title that lists the song's credits. For film songs use the film page (e.g. `Roja (film)`) or its soundtrack page (`Roja (soundtrack)`). For English/international singles use the song's own page (`Hey Jude`, `Perfect (Ed Sheeran song)`). Confirm the title exists (batch-check up to 20 titles per request with https://en.wikipedia.org/w/api.php?action=query&redirects=1&format=json&titles=A|B|C , generic User-Agent `songdata-research/1.0`). Don't download page content beyond that.
- moods: 1-2, the FIRST is the main one: romance, longing, heartbreak, happy, dance, mass, calm, nostalgia, reflective, family, friends, devotion
- energy 1-5
- scenes: 1-3 of drive-solo, drive-group, bike, train, gf-drive, gf-intimate, gf-missing, drinks-early, drinks-peak, drinks-late, bonfire, beach, house-party, rain, morning, parents, gym, focus, sleep, temple, meditation. Only settings where it genuinely fits.
- sing 1-5 (group singalong ease), familiar 1-5, vocal male|female|duet|group
- hero / heroine: actors on screen in the song, `;` between several, empty for non-film
- overrides, `;`-separated key=value:
  - `tags=` comma list from: chart (year-end top song or chart number one), award (won a major song award), hero-best, artist-best, cult, stoner (cannabis / high listening, e.g. songs about weed or widely played that way), rap, viral, indie
  - `why=` one short sentence with the evidence (chart, award, list) and its source page or publication
  - `track=` the title exactly as on the page if it differs from `title`
  - `year=` only if you are sure and the page may not show it

Rules: skip anything in `raw/existing-titles.txt`. No duplicates. Moods, energy and scenes are your judgement; chart, award and viral claims need evidence named in `why`. No lyrics. Check your file: every line must have exactly 12 fields (11 pipes).

## Extra overrides (added 1 Dec 2026)

- `artist=` main artist, for non-film singles, indie tracks, BGMs and anything with no Wikipedia page. Put `-` as the wiki page. The verifier then checks the song against the Apple Music catalogue using title plus artist (or title plus film).
- `film=` the film or album name when the wiki page is `-`.
- `genre=` gaana | folk | sufi | film score (this sets the song's sound).
- Sound tags inside `tags=`: edm, trippy, lofi, rap, jazz, reggae, afro, indie.
- For instrumentals and BGMs set vocal to `none`.
