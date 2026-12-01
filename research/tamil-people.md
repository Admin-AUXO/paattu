# Tamil song people: research for a mood-first song chooser

Date: 1 Dec 2026. Method: WebFetch on English Wikipedia (summarised by a small model, so every figure is "per the page"), Wikidata and Wikipedia language-link APIs for Tamil script, a few WebSearch queries. No accounts, generic User-Agent. Wikimedia APIs rate-limited after about 40 requests; a second Tamil-title batch (composers, newer heroes) never came back.

Legend: [V] fetched and read this session. [K] my own knowledge, not fetched. [U] unverified.

Code and tests: `scratchpad\norm.mjs`, `test.mjs`, `test2.mjs` (same folder as this file). Wikidata dump: `wd2.mjs` output pasted in section 5.

**Coordinator order: sections ordered so the normalisation scheme and its 20 tests come first. Sections marked NOT COVERED were not reached; nothing was filled from memory.**

---

---

## A. Normalisation scheme (tested)

Principle: never normalise the stored value. Keep `display_en`, `display_ta`, an `aliases[]` list (with a `script` and a `source` per alias), and compute match keys at index time. Match in tiers and rank by tier.

Keys
- K1 strict Latin: NFKD, remove marks, lowercase, drop parentheses and punctuation; initials removed for people (tokens ending ".", or 1-3 capitals followed by more words); rewrite `zh`->`z`, `ck`->`k`, `ch`/`sh`->`s`, `w`->`v`, `ou`/`ow`->`au`, `ae`->`e`, final `ey`->`e`, `ai`->`ay`, `ee`/`ii`->`i`, `oo`/`uu`->`u`, `aa`->`a`; leading `ye`->`e`; drop `h` except in `th dh zh ch sh kh gh bh ph`; squeeze doubled letters; compare with spaces removed.
- K2 phonetic: from K1, `dh th d`->`t`, `bh b`->`p`, `gh kh g`->`k`, `ph`->`p`, `j`->`s`, `c`->`k`, `ng`->`nk`, `ndr`/`ntr`->`nr`, drop `h`, squeeze doubles. Tamil script is transliterated per letter (ழ->z, ற ர->r, ல ள->l, ன ண ந ங ஞ->n, த ட->t, ஜ ஷ ஸ ச->s, ஹ->h, ஸ்ரீ->sri) with vowel signs and pulli, then fed to K2. Tamil script is only compared at K2, never K3.
- K3 loose: K2 with `z`->`l` (Latin "Malai" for "Mazhai").
- Fuzzy: Damerau-Levenshtein on K3, only for keys of at least 8 characters, at most 2 edits and at most 17 percent, only when no exact tier hit exists.

Ranking: K1 hit 100, K2 90, K3 60, fuzzy 40 and down. Alias table runs first and beats all tiers. IDs, not names, join songs to people.

Test: `test.mjs p` (52 pairs, Latin and Tamil), `test2.mjs` (32 Tamil-vs-Latin pairs from ta.wikipedia labels). Results after fixing two bugs found while testing (a lost regex backslash, and ஹ dropping its vowel):
- Set 1: 46 of 52 behave as intended. Misses and collisions below.
- Set 2: 28 of 32 match at some tier (counting fuzzy). The 4 misses (Unnikrishnan, Malaysia Vasudevan, Bombay Jayashri, M.G.R.) need aliases; several fuzzy matches are weak.

20 real examples (variants from Wikidata, ta.wikipedia, Wikipedia track lists):

| # | A | B | tier | note |
|---|---|---|---|---|
| 1 | S. P. Balasubrahmanyam | SP Balasubramanyam | K1 | Wikidata alias |
| 2 | Ilaiyaraaja | Ilayaraja | K1 | Wikidata alias |
| 3 | Ilaiyaraaja | இளையராஜா | K2 | script bridge |
| 4 | Yuvan Shankar Raja | யுவன் ஷங்கர் ராஜா | K2 | both ta spellings |
| 5 | Chinmayi | Chinmayee | K1 | Wikidata alias |
| 6 | Karthik | Kartheek / Karthick | K1 | |
| 7 | Karthik | கார்த்திக் (பாடகர்) | K2 | disambiguator stripped, role still needed |
| 8 | Na. Muthukumar | நா. முத்துகுமார் | K2 | initials dropped |
| 9 | Vairamuthu | வைரமுத்து | K2 | |
| 10 | Chendoora Poove | Sendhoora Poove | K2 | Wikipedia lists both |
| 11 | Uyirin Uyirae | Uyirin Uyire | K1 | |
| 12 | Yenna Solla Pogirai | Enna Solla Pogirai | K1 | leading ye |
| 13 | Velaikkaran | Velaikaran | K1 | Wikipedia lists both |
| 14 | Aagayam Theepiditha | Akayam Thee Pidithaa | K2 | spacing, g/k |
| 15 | Mental Manadhil | Mental Manathil | K2 | dh/th |
| 16 | Mandram Vandha | மன்றம் வந்த | K2 | ndr -> nr rule; Tamil string from memory [K] |
| 17 | Vandhenda Paalkaaran | Vanthenda Paalkaran | K2 | Wikipedia lists both |
| 18 | Pattukkottai Kalyanasundaram | பட்டுக்கோட்டை கல்யாணசுந்தரம் | K2 | |
| 19 | Silambarasan | Silambarsan | fuzzy 1 | typo in Wikidata alias |
| 20 | Kabilan | Kabilan Vairamuthu | no match | correct, separate people |

Failures worth keeping:
- A. R. Rahman vs ஏ. ஆர். ரகுமான்: no match (ரகுமான் "rakuman" vs "rahman"); ரஹ்மான் form matches. Needs alias.
- SPB vs S. P. Balasubrahmanyam, Silambarasan vs Simbu, Karthik vs Karthi: no match by design; alias table or distinct people.
- Tamil purist spelling (Rajinikanth இரசினிகாந்து, Vijayakanth விசயகாந்து, Unnikrishnan உன்னிகிருஷ்ணன்) only fuzzy or no match: epenthetic vowels, r/s for Grantha letters, "kiru" for "kri". Needs alias.
- Collisions that are real words: Kadhal (love) vs Kadal (sea) collide at K2; Mazhai (rain) vs Malai (mountain) collide at K3; Hariharan vs Haricharan collide in fuzzy (two real singers). Mitigations: rank by tier, Tamil script is authoritative when present (Kaadhal=காதல், Kadal=கடல் both pass individually), never fuzzy-match two names that both exist in the index (build-time collision report).
- Unicode: Tamil two-part vowel signs (ொ ோ ௌ) decompose under NFD; normalise input to NFC before matching. Tamil block U+0B80-U+0BFF, ழ U+0BB4, pulli U+0BCD [V https://en.wikipedia.org/wiki/Tamil_script]. Exact decomposition mapping: not checked; the app should test NFC conversion itself.

---

## B. What was not verified

- All Wikipedia answers are small-model summaries of pages truncated at 100,000 characters; figures like song counts conflict across pages (SPB 40,000 vs 50,000).
- Heroine facet, heroine epithets, era habits per heroine: not researched.
- Arivu, Hariharan-type minor spellings, newer composers (Hiphop Tamizha, Sam C. S., Ghibran, Imman, Thaman): Tamil labels not fetched (second batch lost to rate limit).
- Vijay and Ajith intro-song singers: not found.
- Song title appearing in two films: no verified example.
- How much users filter by lyricist or singer: no usage data.
- Full director-composer-lyricist filmographies: only the films listed above are checked; Kaithi, Master, Theri, Mersal composers not confirmed.
- Tamil strings for song titles in tests (Chendoora Poove, Mandram Vandha, Pudhu Vellai Mazhai, Kaadhal, Kadal) are from memory and unverified; person-name Tamil strings are from Wikidata or ta.wikipedia.

---

## 1. Playback singers (38)

Active years are the Wikipedia infobox range unless noted. "Known for" is one line.

| Singer | Active | Known for | Src |
|---|---|---|---|
| T. M. Soundararajan (TMS) | 1946-2013 | Voice of MGR and Sivaji era; about 10,138 songs from 3,162 films; full name Thoguluva Meenatchi Iyengar Soundararajan | https://en.wikipedia.org/wiki/T._M._Soundararajan [V] |
| P. B. Sreenivas | 1951-2013 | Gemini Ganesan's romantic voice (with A. M. Rajah); also Kannada, Rajkumar | https://en.wikipedia.org/wiki/P._B._Sreenivas [V] |
| A. M. Rajah | 1950s-1970s | Voice for MGR, Gemini, Sivaji; composer too (Kalyana Parisu 1959) | https://en.wikipedia.org/wiki/A._M._Rajah [V] |
| P. Susheela | 1953-present | Evergreen female voice, Guinness record about 17,695 songs (2016) | https://en.wikipedia.org/wiki/P._Susheela [V] |
| S. Janaki | 1957-2016 (returned 2018, Pannaadi) | "Queen of expression"; Ilaiyaraaja-era female lead; over 48,000 songs | https://en.wikipedia.org/wiki/S._Janaki [V] |
| L. R. Eswari | 1954-present, break before 2011 | Breakthrough "Vaarai En Thozhi Vaaraayo" (Pasamalar 1961) | https://en.wikipedia.org/wiki/L._R._Eswari [V] |
| Jikki (P. G. Krishnaveni) | 1948-2004 | About 10,000 songs; 1950s female voice | https://en.wikipedia.org/wiki/Jikki [V] |
| K. J. Yesudas | 1961-present (Tamil from Bommai 1964; Konjum Kumari first released) | Five Tamil Nadu state awards; Kannadasan melodies e.g. Moondram Pirai | https://en.wikipedia.org/wiki/K._J._Yesudas [V] |
| P. Jayachandran | 1965-2025 (d. 9 Jan 2025) | Tamil hits with Ilaiyaraaja | https://en.wikipedia.org/wiki/P._Jayachandran [V] |
| S. P. Balasubrahmanyam (SPB) | 1966-2020 | 40,000-50,000 songs, 16 languages; MSV era to Rahman; Rajini intro songs | https://en.wikipedia.org/wiki/S._P._Balasubrahmanyam [V] |
| Malaysia Vasudevan | 1960-2011 | Rajini-era voice; acted in about 85 films (Oorkavalan) | https://en.wikipedia.org/wiki/Malaysia_Vasudevan [V] |
| Vani Jairam | 1971-2023 (d. 4 Feb 2023) | Three National Awards | https://en.wikipedia.org/wiki/Vani_Jairam [V] |
| K. S. Chithra | 1979-present | 25,000+ songs; Tamil nickname "Chinna Kuyil" | https://en.wikipedia.org/wiki/K._S._Chithra [V] |
| Mano | 1977-present | Born Nagoor Babu; stage name suggested by Ilaiyaraaja; Nayakan, Roja, Kadhalan; Super Singer judge | https://en.wikipedia.org/wiki/Mano_(singer) [V] |
| Swarnalatha | 1987-2010 (d. 12 Sep 2010, aged 37) | National Award "Porale Ponnuthayi" | https://en.wikipedia.org/wiki/Swarnalatha [V] |
| Sujatha Mohan | 1975-81 and 1988-present | Rahman collaborations, "Pudhu Vellai Mazhai" (Roja 1992) | https://en.wikipedia.org/wiki/Sujatha_Mohan [V] |
| Hariharan | 1977-present | Tamil debut with Rahman on Roja (1992); 500+ Tamil songs | https://en.wikipedia.org/wiki/Hariharan_(singer) [V] |
| P. Unnikrishnan | 1992-present | Carnatic; 1994 National Award for debut songs; credited "Unnikrishnan", also "Unni Krishnan" | https://en.wikipedia.org/wiki/Unni_Krishnan [V] |
| Srinivas | 1993-present | Rahman collaborator; "Minsaara Poove" (Padayappa) | https://en.wikipedia.org/wiki/Srinivas_(singer) [V] |
| Harini | 1995-present | Mostly Tamil; two TN state awards | https://en.wikipedia.org/wiki/Harini_(singer) [V] |
| Shankar Mahadevan | 1994-present | National Award "Yenna Solla Pogirai" (Kandukondain Kandukondain); composer of Aalavandhan | https://en.wikipedia.org/wiki/Shankar_Mahadevan [V] |
| Sadhana Sargam | 1982-present | 200+ Tamil songs; National Award "Pattu Solli" (Azhagi 2002) | https://en.wikipedia.org/wiki/Sadhana_Sargam [V] |
| Vijay Prakash | 1997-present | "Hosanna" (Vinnaithaandi Varuvaayaa) | https://en.wikipedia.org/wiki/Vijay_Prakash [V] |
| Karthik (singer) | 2000-present, born 1980 | "Oru Maalai" | https://en.wikipedia.org/wiki/Karthik_(singer) [V] |
| Shreya Ghoshal | 1998-present | Tamil debut Album (2002) "Yen Chellam"; Kumki state award | https://en.wikipedia.org/wiki/Shreya_Ghoshal [V] |
| Naresh Iyer | 2005-present | Debut "Mayilirage" (Anbe Aaruyire 2005); National Award for Hindi "Roobaroo" | https://en.wikipedia.org/wiki/Naresh_Iyer [V] |
| Haricharan | 2005-present | Carnatic; "Thuli Thuli" (Paiyaa 2010) | https://en.wikipedia.org/wiki/Haricharan [V] |
| Andrea Jeremiah | singing since 2005 | Harris, Yuvan, Anirudh songs; also actress | https://en.wikipedia.org/wiki/Andrea_Jeremiah [V] |
| Benny Dayal | 2002-present | Band S5; Filmfare RD Burman Award (Ghajini) | https://en.wikipedia.org/wiki/Benny_Dayal [V] |
| Bombay Jayashri | 1982-present | Carnatic; Oscar nomination "Pi's Lullaby" (2012/2013 per page); "Ondra Renda" in Kaakha Kaakha | https://en.wikipedia.org/wiki/Bombay_Jayashri [V] |
| Saindhavi | 2001-present | Carnatic; married G. V. Prakash 2013, divorced 30 Sep 2025 | https://en.wikipedia.org/wiki/Saindhavi [V] |
| Shweta Mohan | 2003-present | Six Filmfare South awards | https://en.wikipedia.org/wiki/Shweta_Mohan [V] |
| Vijay Yesudas | 1998-present | 1,000+ songs, mainly Malayalam; villain in Maari, lead in Padaiveeran | https://en.wikipedia.org/wiki/Vijay_Yesudas [V] |
| Chinmayi (Sripada) | page gives no years | Singer and voice actress; Wikipedia "Chinmayi" is a disambiguation with a law professor | https://en.wikipedia.org/wiki/Chinmayi [V] |
| Pradeep Kumar | singer from Attakathi (2012), born 1986 | Santhosh Narayanan and Sean Roldan; Filmfare for "Aagayam Theepiditha" (Madras); composer (Meyaadha Maan 2017) | https://en.wikipedia.org/wiki/Pradeep_Kumar_(singer) [V] |
| Sid Sriram | 2013-present | Kadal (2013) onward; Carnatic and R&B | https://en.wikipedia.org/wiki/Sid_Sriram [V] |
| Jonita Gandhi | 2013-present | "Mental Manadhil" (O Kadhal Kanmani) | https://en.wikipedia.org/wiki/Jonita_Gandhi [V] |
| Dhee (Dheekshitha Venkadeshan) | 2012-present | Alto voice; Santhosh Narayanan; Filmfare for "Kaattu Payale" | https://en.wikipedia.org/wiki/Dhee_(singer) [V] |
| Shakthisree Gopalan | 2008-present | Rahman collaborations, indie, composed Test | https://en.wikipedia.org/wiki/Shakthisree_Gopalan [V] |
| Anirudh Ravichander | composer debut 2012 (3) | "Why This Kolaveri Di"; also composer | https://en.wikipedia.org/wiki/Anirudh_Ravichander [V] |

Era pairing worth encoding as "voice-of" edges (not just singer facet): TMS to MGR/Sivaji; PBS and A. M. Rajah to Gemini [V]; SPB to Rajinikanth intro songs (Annaamalai "Vandhenda Paalkaaran" by SPB, music Deva) [V]. Source on SPB-Rajini intro tradition (1990s template, Baba broke it with Shankar Mahadevan, Chandramukhi returned to SPB, Annaatthe last): https://www.filmcompanion.in/features/annaatthe-first-song-rajinikanth-sp-balasubrahmanyam-brings-back-old-school-goodness-in-his-last-intro-song-annaatthe-annaatthe [from WebSearch snippet, page not opened, U].

Singer facet reality: singers are well covered by Wikipedia and dominate Tamil song discovery; female and male singers are chosen by era and mood. [U] how often users filter by singer; no usage data found.

---

## 2. Lyricists (24)

| Lyricist | Active | Known for | Src |
|---|---|---|---|
| Kannadasan | credits 1952 (Parasakthi)-1981 | 5,000+ lyrics; first National Award for Best Lyrics; pen names Vanangamudi, Kanakappriyan, Parvathinathan; honorific "Kaviarasu" | https://en.wikipedia.org/wiki/Kannadasan [V] |
| Vaali | 1958-2013 | 15,000+ songs; MGR 64 films, Sivaji 80 films (per page); Padma Shri 2007 | https://en.wikipedia.org/wiki/Vaali_(poet) [V] |
| Pattukkottai Kalyanasundaram | writing 1930-59, films 1954-59 | About 250 songs, mainly MGR; social commentary; spellings "Pattukottaiyar", "Pattukkottaiyaar" | https://en.wikipedia.org/wiki/Pattukkottai_Kalyanasundaram [V] |
| Pulamaipithan | film credits 1968-2016 | Poet laureate appointed by MGR | https://en.wikipedia.org/wiki/Pulamaipithan [V] |
| Gangai Amaran | 1977-present | Composer, lyricist, director, singer; Ilaiyaraaja's brother | https://en.wikipedia.org/wiki/Gangai_Amaran [V] |
| Vairamuthu | 1980-present (Nizhalgal) | Seven National Awards (record); Ilaiyaraaja early, A. R. Rahman from Roja; also Deva, Bharadwaj | https://en.wikipedia.org/wiki/Vairamuthu [V] |
| Muthulingam | born 1942 per disambiguation | Poet-lyricist; the title is a disambiguation page | https://en.wikipedia.org/wiki/Muthulingam [V] |
| Palani Bharathi | 1991-present | Over 100 films 1995-97; 1997 TN state award | https://en.wikipedia.org/wiki/Palani_Bharathi [V] |
| Pa. Vijay | 1996-present | National Award "Ovvoru Pookalume" (Autograph 2004); also actor, director; in Wikidata as "P. Vijay" | https://en.wikipedia.org/wiki/Pa._Vijay [V] |
| Na. Muthukumar | 1999-2016 (d. 14 Aug 2016) | Yuvan, G. V. Prakash, Harris; Selvaraghavan's 7G and Pudhupettai lyricist | https://en.wikipedia.org/wiki/Na._Muthukumar [V] |
| Thamarai | 1997-present | Minnale, Kaakha Kaakha; Gautham Menon and Harris, later Rahman; Filmfare, state and Vijay awards, no National Award per page | https://en.wikipedia.org/wiki/Thamarai [V] |
| Snehan | since about 2000 | Also actor (Yogi), politician, Bigg Boss Tamil 1 runner-up | https://en.wikipedia.org/wiki/Snehan [V] |
| Yugabharathi | debut 2001 Aanandham | 1,000+ songs; birth name Prem Kumar | https://en.wikipedia.org/wiki/Yugabharathi [V] |
| Kabilan | born 1977 | "Kabilan" is the lyricist; Kabilan Vairamuthu (born 1982) is a separate Wikipedia person | https://en.wikipedia.org/wiki/Kabilan [V] |
| Madhan Karky | film from 2009 | Enthiran, Baahubali, RRR; Kiliki language; Rahman, Harris, Anirudh | https://en.wikipedia.org/wiki/Madhan_Karky [V] |
| Mohan Rajan | since 2009 | "Kanave Kanave" (David 2013) | https://en.wikipedia.org/wiki/Mohan_Rajan [V] |
| Vivek (lyricist) | since 2015 | Mersal, Sarkar, Bigil, Varisu; Anirudh, Rahman, Santhosh Narayanan; hatnote points to Viveka, not the actor Vivek | https://en.wikipedia.org/wiki/Vivek_(lyricist) [V] |
| Vignesh Shivan | director first | Also lyricist, Anirudh, Yuvan, Imman | https://en.wikipedia.org/wiki/Vignesh_Shivan [V] |
| Uma Devi | about 2014-2026 | Kabali, Aramm, 96, Kaala, Thangalaan; Filmfare for "Yaaro Ivan Yaaro" (Meiyazhagan) | https://en.wikipedia.org/wiki/Uma_Devi_(lyricist) [V] (Tamil title: உமாதேவி) |
| Ku. Karthik | since 2016 | Debut Remo; 150+ songs; also composer | https://en.wikipedia.org/wiki/Ku._Karthik [V] |
| Arivu | NOT COVERED | Wikipedia URL guesses returned 404 | not covered |
| Dhanush | actor first | Co-wrote "Why This Kolaveri Di" | https://en.wikipedia.org/wiki/Dhanush [V] |
| Sivakarthikeyan | since 2006 | Lyrics for Doctor, Don, Namma Veettu Pillai | https://en.wikipedia.org/wiki/Sivakarthikeyan [V] |
| Kamal Haasan | 1960-present | Lyricist and singer of "Pathala Pathala" (Vikram 2022) | https://en.wikipedia.org/wiki/Kamal_Haasan [V] |

How far fans choose by lyricist: [U], no direct evidence found. Indirect evidence:
- Saregama lists Pattukkottai Kalyanasundaram as an artist with role label "Lyricist", filters All/Hits/Romantic/Sad, no film or composer filter: https://www.saregama.com/artist/pattukkottai-kalyanasundaram_25807/songs [V]. So catalogues treat lyricist as a browsable person.
- Sangam "MGR Remembered" compares the three lyricists by MGR film count (7, 46, 63 per snippet) https://sangam.org/mgr-remembered-part-50/ [from search snippet, U].
- Wikipedia carries a full Vairamuthu filmography page, and Vairamuthu-Rahman is said to account for four of Rahman's six National Awards (search snippet, U).
- Multi-lyricist films are normal: Moondram Pirai has Kannadasan ("Kanne Kalaimaane", "Poongaatru Puthithaanathu", Yesudas), Vairamuthu ("Vaanengum Thanga", "Narikathai") and Gangai Amaran ("Ponmeni Uruguthey", Janaki): https://en.wikipedia.org/wiki/Moondram_Pirai_(soundtrack) [V]. Annaamalai credits Vairamuthu for the album. Credits must be per song, not per film.

Reasonable position: lyricist is a secondary facet, useful for older MGR/Sivaji songs (Kannadasan, Vaali, Pattukkottai) and for word-lovers (Vairamuthu, Thamarai, Na. Muthukumar, Madhan Karky). Not a primary filter for mood.

---

## 3. Heroes and heroines

| Hero | Fan name or alias | Active | Notes | Src |
|---|---|---|---|---|
| M. G. Ramachandran | Makkal Thilagam, Puratchi Thalaivar, Ponmana Chemmal, Vaathiyar, Idhayakani | 1936-1978 | 135+ films | https://en.wikipedia.org/wiki/M._G._Ramachandran [V] |
| Sivaji Ganesan | Nadigar Thilagam, Simma Kuralon | 1951-1999 | 288 films | https://en.wikipedia.org/wiki/Sivaji_Ganesan [V] |
| Gemini Ganesan | Kadhal Mannan | 1947-2004 | Voiced by A. M. Rajah, P. B. Sreenivas | https://en.wikipedia.org/wiki/Gemini_Ganesan [V] |
| Rajinikanth | Superstar (from Bairavi 1978) | 1975-present | SPB intro tradition | https://en.wikipedia.org/wiki/Rajinikanth [V] |
| Kamal Haasan | page shows no epithet | 1960-present | Sings and writes lyrics | [V] |
| Vijayakanth | Captain, Puratchi Kalaignar, Karuppu M.G.R. | 1978-; d. 28 Dec 2023 | 154 films | https://en.wikipedia.org/wiki/Vijayakanth [V] |
| Mohan | Mic Mohan, Kokila Mohan, Silver Jubilee Star | 1977-99, 2008-09, 2016, 2023- | Singer roles with microphones | https://en.wikipedia.org/wiki/Mohan_(actor) [V] |
| Karthik | Navarasa Nayagan | 1981-2007, 2010- | Sings on screen and off; son of R. Muthuraman, father of Gautham Karthik | https://en.wikipedia.org/wiki/Karthik_(actor) [V] |
| Ramarajan | Makkal Nayagan | lead from 1986 | Village films; Gangai Amaran frequent composer per page | https://en.wikipedia.org/wiki/Ramarajan [V] |
| Prabhu | Ilaya Thilagam | 1982-present | Youngest son of Sivaji | https://en.wikipedia.org/wiki/Prabhu_(actor) [V] |
| Vijay | Thalapathy, earlier Ilaya Thalapathy | 1984-2026 | Sings own songs ("Bombay City Sukkha Rotti", "Google Google", "Vaadi Vaadi", "Yaendi Yaendi"); founded TVK | https://en.wikipedia.org/wiki/Vijay_(actor) [V] |
| Ajith Kumar | Thala (from Dheena 2001) | 1990-present | Born Ajith Kumar Subramaniam; Subramaniam is a patronymic | https://en.wikipedia.org/wiki/Ajith_Kumar [V] |
| Suriya | birth name Saravanan Sivakumar; Mani Ratnam chose "Suriya" | 1997-present | "Surya" appears in headlines | https://en.wikipedia.org/wiki/Suriya [V] |
| Vikram | Chiyaan; born Kennedy John Victor | 1988-present | Sang in Sri, Gemini, Kanthaswamy, Madrasapattinam, Deiva Thirumagal, Rajapattai | https://en.wikipedia.org/wiki/Vikram_(actor) [V] |
| Dhanush | none | 2002-present | Sings and writes; Vetrimaaran pairing | https://en.wikipedia.org/wiki/Dhanush [V] |
| Silambarasan | STR, S. T. R., Simbu, Silambarasan TR, Atman; Wikidata also "Little Super Star", "Young Super Star" | 1984-present | Sings "Evan Di Unna Pethan"; Yuvan most frequent, Rahman on Achcham Yenbadhu Madamaiyada | https://en.wikipedia.org/wiki/Silambarasan [V] |
| Sivakarthikeyan | none | 2006-present | Anirudh (9 films by Madharaasi per page), Imman | https://en.wikipedia.org/wiki/Sivakarthikeyan [V] |
| Vijay Sethupathi | Makkal Selvan (from Seenu Ramasamy) | 2004-present | Seenu Ramasamy 4 films | https://en.wikipedia.org/wiki/Vijay_Sethupathi [V] |
| Karthi | professional name of Karthik Sivakumar; credited also "Karthik" | 2004-present | Suriya's younger brother | https://en.wikipedia.org/wiki/Karthi [V] |

Heroines (names, fan epithets, era lists, song habits): NOT COVERED.

Song habits [V unless marked]:
- Intro song ("arimugam padal") as ritual, especially Rajinikanth with SPB [snippet, U for details].
- Hero sings own songs: Vijay, Dhanush, Simbu, Vikram, Sivakarthikeyan, Karthik, Kamal, Malaysia Vasudevan (also hero-side acting). Vijay Yesudas and Andrea are singers who act.
- Kamal as singer: "Neruppu Vaayinil" in Pudhupettai (Dhanush lead, Yuvan, Na. Muthukumar), "Narikathai" in Moondram Pirai (with Sridevi), "Pathala Pathala" in Vikram (2022).

On-screen hero vs film lead vs voice: three different values.
- "Neruppu Vaayinil": voice Kamal Haasan, film lead Dhanush [V: https://en.wikipedia.org/wiki/Pudhupettai].
- "Rakkamma Kaiya Thattu": Thalapathi (1991), Ilaiyaraaja, Vaali, SPB and Swarnalatha, on screen Rajinikanth with Sonu Walia [V: https://en.wikipedia.org/wiki/Rakkamma_Kaiya_Thattu].
- Also "Thalapathi" is a film title and Vijay's epithet. Hero facet strings need type scoping.
- Gemini's voice was A. M. Rajah / P. B. Sreenivas; MGR/Sivaji's TMS; so "hero" chip on an older song really means on-screen persona with a different voice.

---

## 4. Pairings (verified film credits only)

Read from film pages unless marked. Wikipedia director pages mostly do not list composers, so many claims are single-film.

Mani Ratnam
- Roja (1992): Rahman, Vairamuthu; Arvind Swamy and Madhoo. https://en.wikipedia.org/wiki/Roja_(film) [V]. Rahman's film debut; Vairamuthu on all Ratnam-Rahman films from Roja (search snippet, U) https://en.wikipedia.org/wiki/Roja_(soundtrack).
- Mouna Ragam (1986): Ilaiyaraaja, Vaali; Mohan and Revathi. https://en.wikipedia.org/wiki/Mouna_Ragam [V].
- Split: Ratnam worked with Rahman after Ilaiyaraaja, and Vairamuthu-Ilaiyaraaja parted around Punnagai Mannan (1986) [search snippet, U].
- Full director list without composers, 1985-2025: https://en.wikipedia.org/wiki/Mani_Ratnam_filmography [V]. Composer credits for other Ratnam films: not covered.

Gautham Menon
- Minnale (2001): Harris debut. Kaakha Kaakha (2003): Harris, Thamarai; Suriya, Jyothika, Jeevan; "Uyirin Uyirae" by KK and Suchitra, "Ondra Renda" by Bombay Jayashri. https://en.wikipedia.org/wiki/Kaakha_Kaakha [V]
- Yennai Arindhaal (2015): Harris after 2008 falling-out [V director page].
- Vinnaithaandi Varuvaayaa (2010): Rahman, Thamarai (credited for "Mannipaaya"), Silambarasan and Trisha. https://en.wikipedia.org/wiki/Vinnaithaandi_Varuvaayaa [V]
- Neethaane En Ponvasantham (2012): Ilaiyaraaja [V director page].
- Harris-Thamarai on Vettaiyaadu Vilaiyaadu, Vaaranam Aayiram, Pachaikili Muthucharam: Harris verified for Menon (all listed on Harris page), Thamarai on those not verified.

Selvaraghavan
- 7G Rainbow Colony (2004): Yuvan, Na. Muthukumar; "Ninaithu Ninaithu Parthal" by Shreya Ghoshal. https://en.wikipedia.org/wiki/7G_Rainbow_Colony [V]
- Pudhupettai (2006): Yuvan, Na. Muthukumar; Dhanush lead. https://en.wikipedia.org/wiki/Pudhupettai [V]
- Director table: Thulluvadho Ilamai (2002, Yuvan; Selvaraghavan credited writer, father Kasthuri Raja director), NGK 2019 Yuvan, Naane Varuvean 2022 Yuvan; Aayirathil Oruvan 2010 and Mayakkam Enna 2011 are G. V. Prakash; Irandam Ulagam (2013) Harris on page (Anirudh discography also lists it) https://en.wikipedia.org/wiki/Selvaraghavan [V]. Pairing is not exclusive.
- Yuvan-Na. Muthukumar: article calls it one of the most consistent partnerships https://en.wikipedia.org/wiki/Yuvan_Shankar_Raja [V].

Bharathiraja and Ilaiyaraaja
- 16 Vayathinile (1977): Ilaiyaraaja, lyrics Kannadasan, Gangai Amaran, Alangudi Somu; Kamal, Sridevi, Rajinikanth; "Chendoora Poove / Sendhoora Poove"; Janaki won the National Award. https://en.wikipedia.org/wiki/16_Vayathinile [V]
- Mudhal Mariyadhai (1985): Ilaiyaraaja, Vairamuthu; Sivaji Ganesan and Radha. https://en.wikipedia.org/wiki/Mudhal_Mariyadhai [V]
- Vairamuthu debuted with Nizhalgal (1980, Bharathiraja, Ilaiyaraaja) and won the President's award for Mudhal Mariyadhai [snippet, U].
- Other Bharathiraja films: director list only (no composers) https://en.wikipedia.org/wiki/Bharathiraja [V].

Vetrimaaran
- Polladhavan (2007), Aadukalam (2011), Asuran (2019): G. V. Prakash per GVP page and Vetrimaaran page (Polladhavan, Aadukalam, Asuran). Visaranai 2016 listed on GVP page too. https://en.wikipedia.org/wiki/G._V._Prakash_Kumar [V]
- Vada Chennai (2018) is Santhosh Narayanan, Dhanush lead: https://en.wikipedia.org/wiki/Vada_Chennai [V]. So "Vetrimaaran = GVP" is wrong for Vada Chennai. Note the Asuran title is a disambiguation page (1983 Malayalam, 1995 Tamil, 2019 Tamil) [V].

Lokesh Kanagaraj and Anirudh
- Vikram (2022): Anirudh; Kamal, Vijay Sethupathi, Fahadh Faasil. https://en.wikipedia.org/wiki/Vikram_(2022_film) [V]
- Leo (2023) and Coolie (2025) with Anirudh: Anirudh discography https://en.wikipedia.org/wiki/Anirudh_Ravichander_discography [V]; Coolie also on Lokesh page [V].
- Master (2021): composer not stated on fetched pages [U]. Kaithi (2019) composer: not covered. So Lokesh does not equal Anirudh for every film.

Atlee and Anirudh: Atlee page names only Bigil (2019, Rahman) for composer; Jawan only via a citation title; Theri, Mersal composers not stated https://en.wikipedia.org/wiki/Atlee_(director) [V]. The "Atlee-Anirudh" pairing is therefore partial: Anirudh has Jawan (Hindi), not Tamil Atlee films per Anirudh discography (its Tamil-labelled list omits Atlee). Trap for the user's brief.

Other verified pairs: Vignesh Shivan-Anirudh (Thaanaa Serndha Koottam 2018, Kaathuvaakula Rendu Kaadhal 2022) [V Anirudh discography]; Harris-A.R. Murugadoss (Ghajini 2005), Harris-Shankar (Anniyan 2005) [V Harris page]; Deva-Rajinikanth (Annaamalai 1992, Baashha 1995, Arunachalam 1997) [V Deva page]; Dhanush-Anirudh, GVP, Yuvan most frequent [V Dhanush page].

Hero-composer: Silambarasan-Yuvan; Sivakarthikeyan-Anirudh; Rajinikanth-Deva era and Anirudh in Petta, Darbar [snippet]; Vijay-Deva/Ilaiyaraaja/Rahman as per Wikipedia (surprising, Anirudh not listed) [V].

Verification gaps: no Wikipedia page gave a clean film-by-film pairing table; to build a trustworthy pairing facet, generate pairs from credits in the dataset (director, composer, lyricist per film), count films, and label a pair only when count is at least 3.

---

## 5. Spelling variants seen in real sources

People
- SPB: Wikidata aliases "Balu; Balasubrahmanyam; S.P.B; SPB; SP Balasubramanyam"; Tamil "எஸ். பி. பாலசுப்பிரமணியம்", aliases "பாடும் நிலா", "எஸ் பி. பி.", "பாலு". [V Wikidata Q2049688]
- Ilaiyaraaja: aliases "Ilayaraja; Ilaya Raja; Raja"; Tamil இளையராஜா, ராசையா, இளையராசா, ராஜையா. [V Q2720141]
- A. R. Rahman: "Allahrakka Rahman", "A. S. Dileep Kumar"; Tamil ஏ. ஆர். ரகுமான் and ஏ. ஆர். ரஹ்மான், ரஹ்மான். [V Q108560]
- Yuvan Shankar Raja: Tamil யுவன் சங்கர் ராஜா, alias யுவன் ஷங்கர் ராஜா; Wikipedia citation "Yuvan Sankar Raja". [V Q1387724]
- Silambarasan TR: "Silambarsan Thesingu Rajendar; STR; Simbu; ATMAN"; Tamil சிலம்பரசன், சிம்பு. [V Q330889]
- Chinmayi Sripada: aliases "Chinmayi; Chinmayee". [V Q2049922]
- Vairamuthu: "Kaviperarasu; Kaviyarasu; R. Vairamuthu"; Tamil வைரமுத்து, கவிப்பேரரசு. [V Q3522642]
- Na. Muthukumar: "Munaivar; Nagarajan Muthukumar"; Tamil நா. முத்துக்குமார் / நா.முத்துக்குமார் / நா. முத்துகுமார். [V Q6956345]
- Karthik actor: "Kartik; Karteek; Kartheek; Murali Karthikeyan Muthuraman". [V Q6373530]
- Kabilan lyricist (Q18647992) and Kabilan Vairamuthu (Q6344147) are two entities.
- Tamil Wikipedia uses different transliteration policy from film credits: Rajinikanth is இரசினிகாந்து (not ரஜினிகாந்த்), Vijayakanth விசயகாந்து, Shreya Ghoshal சிரேயா கோசல், M. G. Ramachandran ம. கோ. இராமச்சந்திரன், Malaysia Vasudevan மலேசியா வாசுதேவன், K. S. Chithra சித்ரா. [V ta labels via Wikipedia langlinks]. Disambiguators in parentheses: கார்த்திக் (தமிழ் நடிகர்) vs கார்த்திக் (பாடகர்); Thamarai தாமரை (கவிஞர்); Vaali வாலி (கவிஞர்); Mohan மோகன் (நடிகர்); Harini ஹரிணி; Saindhavi சைந்தவி (பாடகி).
- English Wikipedia "Unni Krishnan" redirects to "P. Unnikrishnan". Pradeep Kumar's page is titled "Pradeep Kumar (musician)" after redirect.
- Duplicate-name clusters: Karthik (actor, singer; Wikidata also given name and family name), Vijay (actor, Pa. Vijay lyricist, Vijay Yesudas, Vijay Prakash, Vijay Sethupathi), Vivek (lyricist; actor of the same name not checked), Prabhu, Chinmayi (law professor), Kabilan, Muthulingam (disambiguation: poet b.1942, a doctor, a Sri Lankan writer), Mano, Karthi vs Karthik. Singer Hariharan vs Haricharan are different people one letter apart.

Titles and films
- One page, three spellings of one song: "Vandhenda Paalkaaran / Vanthenda Paalkaran / Vanthenda Paalkaaran" and film Annaamalai/Annamalai [V Annaamalai (soundtrack)].
- "Chendoora Poove (also spelled Sendhoora Poove)" [V 16 Vayathinile].
- Velaikkaran/Velaikaran on one article [V Anirudh page]; "Uyirin Uyirae" [V Kaakha Kaakha]; "Rakkamma Kaiya Thattu" (ராக்கம்மா கையத்தட்டு) [V].
- Film title clashes: Vikram disambiguation lists Vikram (1986 Tamil), Vikram (1986 Telugu), Vikram (2022) [V https://en.wikipedia.org/wiki/Vikram_(1986_film) redirected to a disambiguation]. Asuran: 1983 Malayalam, 1995 Tamil, 2019 Tamil [V]. Roja (1992) soundtrack has Tamil and Hindi versions with different singers ("Roja Jaaneman" SPB and Hariharan).
- Same song title used in two films: searched, found none confirmed. [U]. Closest: Manitha Kaadhal Alla (2015) took its title from a lyric in Gunaa's "Kanmani Anbodu Kadhalan" (snippet) [U]. Design for it anyway: song_id from film plus track.
