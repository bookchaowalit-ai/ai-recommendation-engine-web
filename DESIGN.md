# Design direction — The Ranking Desk

## Current look (2026-12-11)

The page runs on the shared App shell (`APP-SHELL.md`): briefs in the sidebar, the ranked picks
in one list, the scoring rules below. Its own identity comes only from re-set shell tokens and a
few `rd-` rules at the end of `app/globals.css`; `app/app-shell.css` stays a clean copy of the shell.

- **Paper and ink.** Warm paper ground `#f5f0e6`, cards `#fffcf6`, blue-black ink `#18222d` for
  text and deep ink blue `#1d3a5f` for links, focus and the score. Neutrals lean warm (`#5c574d`
  muted text, `#e0d8c7` rules). Dark mode turns it into a night desk: `#11151b` ground, paper-cream
  text `#ece6da`, pale ink `#9fc3ee` for links and focus.
- **Headings.** The page title is 600 weight with tight tracking (calmer than the shell's 700);
  section titles 600. Geist stays the only font.
- **Signature: the inked score.** Each pick's score is a filled ink badge (8px corners, 14px bold
  tabular figure), so the number the page is about reads first. The rank sits in a pale ink circle.
- **Floor.** Every text pair is 4.5:1 or more in light and dark (ratios listed in `globals.css`);
  input edges 3:1; the 3px focus ring is ink on paper (10:1) and pale ink on the night desk (10:1).
  In forced colors the badge and rank keep a system-colour edge.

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
