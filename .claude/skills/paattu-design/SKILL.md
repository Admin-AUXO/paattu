---
name: paattu-design
description: Rules for changing the UI of Paattu (the phone PWA song chooser in A:\AUXO\Github\paattu\app\src). Use when editing any file in app/src/css, app/src/js, head.html or body.html, adding a screen, sheet, chip, row or gesture, changing colours or type, or reviewing a Paattu UI change.
---

# Paattu design rules

Paattu is a single-user phone PWA: dark, premium, dense, with motion. Default design skill is `impeccable`; use it for direction and critique, then apply the rules below, which win on conflicts.

No code comments in this repo. Explain in README or docs. Never open `.secrets.env`.

## Where things live

- `app/src/css/01-tokens-base.css`: tokens, base type, reset, `.press`, `.seg`, `.grid`. Light theme block sits here too.
- `02-components.css`: tiles, now card, chips, covers, song rows, hero, queue, dock.
- `03-shell.css`: tab bar, handoff strip, sheets, settings sections, insights.
- `04-controls.css`: buttons, search, toggles, sliders, swipe reveal, toast, reduced motion.
- `05-song-card.css`: song card sheet.
- `js/01-data` constants (MOODS, VIBES, OCC, PACKS, PLAYERS), `02-state` state and ranking, `03-render` helpers and `render()`, `04-home` home and setting views, `05-song` song card, `06-browse`, `07-settings`, `08-events` all handlers and gestures.
- New file: pick the next number. Files share one scope. Do not add a module loader.

## Tokens

- Surfaces `--bg --s0..--s3`, lines `--line --line2`, ink `--ink --ink2 --ink3`, accent `--amber --amber2 --on-amber`, status `--ok --warn`, `--glow --lift`, fonts `--display --body`, `--ease`.
- Hue comes from `--h` (mood, language or who). Build tints as `hsl(var(--h) S% L%)`. Text tints must use the theme lightness token (dark ~82%, light ~28%), never a fixed 70-90% L, or they vanish in light mode.
- No new raw hex or `hsl()` literals in rules. Add a token first. Known debts: Spotify and YTM greens and reds, amber tints, scrim.
- Never put colour alone as the signal: add a label, check, icon or border style.

## Type scale (px)

Use only 12, 13, 15, 17, 21, 26, 32. Nothing below 12 for text a person must read. Display font (Plus Jakarta Sans 700-800) for titles and numbers, body font (Inter) for the rest, Newsreader italic only for the dial question and film line. Uppercase labels are 12 px, 600, `.1em` tracking. Numbers use `.num` (tabular).

## Spacing and shape

- Steps 4, 8, 12, 16, 24. Side gutter 14 px (body padding), max width 560 px.
- Radius: chips 999, rows 12, cards 14-18, sheets 22 top.
- No inline `style=` for spacing; add a class.

## Tap targets

- Every control hits 44x44 px or more. A 32 px chip is fine only with an `::after{inset:-6px}` hit area. Keep at least 8 px between targets.
- Bottom bars: tab bar 56 px, dock about 91 px. These tokens do not exist yet: add `--tabs-h` and `--dock-h` to `01-tokens-base.css` and use them instead of hard-coded offsets such as 160 or 170.
- Safe areas: left and right on every fixed bar, bottom on tabs, dock and sheet foot, top on the first bar when standalone.

## Patterns

- **Sheet:** `role="dialog" aria-modal="true"`, labelled by its `h2`. On open: focus the title, set `inert` on `#app`, dock and tabs. On close: restore focus, animate out. Handle at the top (44 px hit), drag down or tap outside or Escape closes. History entry pushed on open.
- **Chip:** a `button` with `aria-pressed`. Selected shows a check icon plus tint. Disabled when it would leave zero songs, and the count stays visible. Always labelled, counts computed with the other filters applied.
- **Segment:** `role="group"` with `aria-pressed` buttons, min height 44.
- **Dock:** mood chips row, then Filters button with a count badge and the Calmer / As set / Livelier segment. Applied filters stay in the sticky bar with Clear all.
- **Rows:** two lines, mood stripe left, title + energy pips + language code, then mood, sound, singer, film, year, max one badge. Quick play button on the right.
- **Details/summary:** never nest a button inside a `summary`.
- **Toast:** `role="status"`, Undo for any destructive action, auto-hide 4 s.
- **Search:** update the results region only; never replace the input (breaks IME). Skip updates while composing.

## Motion

- One easing, `--ease`. Durations: press 140 ms, fades 250 ms, sheets 420 ms in and 180 ms out, swipe settle 200 ms.
- Entrance animation only when the view changes, not on every `render()`.
- Decorative loops (mini-eq, sheen, wave) pause when off-screen or hidden.
- `prefers-reduced-motion`: keep the global rule; fades and state changes stay, movement and loops stop.

## Dark and light

Dark is primary. Every token has a light value; test both. Allowed: `data-theme="dark|light"` on `<html>`, or the OS setting. `theme-color` and manifest colours must follow the theme. Non-text contrast for control outlines and switch tracks is at least 3:1; text at least 4.5:1.

## Copy

English only, plain, short. Sentence case. Verbs for buttons ("Play", "Swap", "Show 12 songs"). No jargon, no emoji, no "oops". Counts are exact. Language chips may use a script glyph as an icon only, never as a label. Player names: Spotify and YouTube Music only.

## Gestures (from README)

| Where | Gesture | Does |
|---|---|---|
| Up next row | Swipe right | Play in the player |
| Up next row | Swipe left | Swap |
| List row, in a setting | Swipe right | Play next, Undo toast |
| List row, elsewhere | Swipe right | Play (label must say "Play") |
| Any song row | Hold 500 ms | Song card |
| Sheet | Drag down from handle or top | Close |

Lock horizontal after 8 px and mostly sideways. Commit at 72 px or 35% width, or a quick flick. Ignore touches within 20 px of the screen edges. Ignore the tap right after a swipe. Vibrate 10 ms on commit. Every gesture has a visible button. Show the one-time hint.

## Preview

```
cd "A:/AUXO/Github/paattu" && node app/build.mjs && node app/serve.mjs
```
Open http://localhost:5178/ (single file) or http://localhost:5178/dist/ (hosted build with service worker). Emulate 360x740 and 412x915, dark and light. Server stays on 5178; stop it when done.

## Pre-ship checklist

1. Build passes; no console errors on home, a setting, Filters sheet, song card, Browse search, Settings.
2. 360 px and 412 px: no horizontal scroll, no clipped titles that hide meaning, setting grid reachable without scrolling past carousels.
3. Light and dark checked, including pack titles, tints, toggles.
4. Tap targets 44 px or more (run a JS query for any visible button under 44).
5. Sheet focus, Escape, back button, and restore verified.
6. Reduced motion on: nothing moves or loops.
7. No new raw colours, no new font sizes, no inline spacing styles, no comments.
8. All text English and short; counts correct.
9. Search typing with a long Tanglish word does not drop characters.
10. Settings survive reload (eras, people, songs).
11. Say what was checked and what was not (no real-phone test, links untested).
