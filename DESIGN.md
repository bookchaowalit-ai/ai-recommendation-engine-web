# Design direction — The Ranking Desk

## Current look (2026-12-11, second pass): the podium

**Identity:** a results board for picks: cool white and ink blue, a tall scoreboard face, and gold / silver /
bronze medals for the top three. (It replaced the same day's warm paper look, which a UX scan flagged as the
common cream "AI" tone.)

The page runs on the shared App shell (`APP-SHELL.md`): briefs in the sidebar, the ranked picks in one list, the
scoring rules below. Its identity comes only from re-set shell tokens and `rd-` rules at the end of
`app/globals.css`; `app/app-shell.css` stays a clean copy of the shell.

- **Fonts.** Big Shoulders (700/800, `app/fonts.ts`) for the brand, page and section titles, rank numbers, signal
  points and the score; Public Sans for everything you read. No Geist.
- **Palette, light.** Page `#f3f6fa`, cards `#ffffff`, ink text `#0d1b2e` (16.0:1 / 17.3:1), muted `#4a5870`
  (6.6:1 / 7.2:1, 5.9:1 on the selected tint), ink blue `#1c3d8c` for links, focus, buttons and the score
  (9.3:1 / 10.0:1; white on it 10.0:1), field edges `#6b7a90` (4.0:1 / 4.4:1).
- **Palette, dark.** Page `#0a1220`, cards `#111c2f`, text `#e9effa` (16.2:1 / 14.8:1), muted `#a7b4c9`
  (8.9:1 / 8.1:1), pale ink `#a6c1ff` for links, focus and the score (10.4:1 / 9.5:1; its dark figure 10.1:1),
  field edges `#7787a1` (5.2:1 / 4.7:1).
- **Medals.** Gold `#f4c542`, silver `#d3dbe5`, bronze `#e0a272` (dark: `#e6b93a`, `#b9c4d2`, `#cf8f5f`). The
  number on each disc is 8.0–11.3:1 (light) and 6.9–9.9:1 (dark); each disc has a 2px edge of 5.3:1 or more
  against the card, so the shape holds without the fill.
- **Signature: the podium.** Places 1 to 3 get a medal disc hanging from an ink ribbon notch and a stripe in the
  medal colour down the row's left edge; the top bar ends in a gold / silver / bronze rule. The score keeps its
  inked badge, now a square scoreboard figure. Lists are flat planks with a 4px ink top edge instead of soft
  shadow cards; brief tabs are square with an ink bar on the open one.
- **Floor.** 3px focus ring in ink (light) or pale ink (dark); 44px tap targets; no horizontal scroll at
  320/375; nothing moves, so there is no motion to reduce. In forced colours the medal stripe and ribbon become
  system-colour edges.

The direction below is the earlier concept, kept for history.

---

## World

A quiet editorial sorting room: cream stock, red pencil marks, blue-black
index ink, and a long docket where candidates would be compared. It gives a
recommendation engine a human-readable frame without pretending that a model or
catalog is connected.

## First viewport

The first viewport asks what kind of next step the visitor is exploring, then
ranks the local project catalog with editorial rules. The product's honesty is
part of the interface: every pick carries its score and the reasons behind each
point, and the copy states plainly that no machine-learning model is involved.

## Palette and material

- Stock cream `#eee9dd` is the paper ground.
- Blue-black `#162532` is the index ink and primary text.
- Vermilion `#c64b3d` is the pencil action and active mark.
- Faded olive `#a0a78c` carries quiet classification notes.

## Type

`Newsreader` gives the desk an editorial voice for the main statement.
`Plus Jakarta Sans` keeps controls and explanations modern and readable.
`DM Mono` is reserved for docket IDs, model state, and provenance labels.

## Interaction and states

Intent tabs change the brief being considered while the docket remains honest.
The active tab is a red pencil underline, not a floating pill. Unwired,
empty-catalog, and rationale-pending states are written as rows in the docket.

## Responsive rules

The desktop layout uses a slim index rail beside the paper desk. On mobile the
rail becomes a top index strip and the docket rows keep their labels aligned
without horizontal scrolling.
