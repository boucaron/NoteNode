/**
 * P8 line 899 (2026-11-09, `P8` working session 35, the owner's word on this hand's proposal, verbatim "ok implement
 * it"): THE EIGHT DAY/NIGHT COLOUR PAIRS A TAG MAY WEAR - the list `docs/P8-PLAN.md` section 40 left to the owner's eye
 * and section 47 named as the reason three finished addresses carried no control. It is now ruled, and this file is the
 * one place it is spelled.
 *
 * WHY THE LIST LIVES IN THE APPLICATION AND NOT IN THE DATABASE, which is not this hand's choice: the applied file says
 * so. `setup/sql/p8_30_tagsAndTheirLinks.SQL`'s own comment - "`Which colour pairs are allowed is NOT a database rule` -
 * the eight pairs are the application's list and its test, and the database only refuses a string that is not a spelled
 * hex colour, because a pair" - and its three CHECKs are exactly that: `ck_tag_colour_pair_is_whole` (both faces or
 * neither), `ck_tag_colour_day_spelling` and `ck_tag_colour_night_spelling` (a `#` and six hex digits). A pair list in
 * a CHECK would be a second copy of the same eight rows in a second language, and the ruling that chose a PAIR and not a
 * raw colour (`docs/P8-PLAN.md` section 40) is a screen decision, not a storage one.
 *
 * WHERE THE SAME SPELLING IS KEPT ALIVE BESIDE THIS FILE, because three copies of a rule is how a rule drifts:
 * `backend/.../service/TagService.java` holds `COLOUR_SPELLING` with the same six-digit shape and `backend/.../model/
 * TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest` pins THAT against the applied SQL file's text. This file pins
 * the pairs against the same spelling, from this side. No frontend test reads a file outside `frontend/notenode-app` -
 * `src/api/client.test.ts` and `src/components/BrowseChrome.test.ts` both name the reason (no `@types/node`, no
 * `node:fs`, a DOM tsconfig) - so the cross-check to the SQL text stays where the backend test already is, and
 * `src/features/tags/tagColourPairs.test.ts` re-takes the spelling rule from this side of the pair.
 *
 * WHY EVERY FACE HERE IS WRITTEN UPPERCASE when the backend uppercases what it stores (`TagService`'s
 * `requireColourPair` answers `toUpperCase(Locale.ROOT)`): the chip this application paints carries the stored spelling
 * into a CSS custom property (`src/components/NotesPanel.vue` hands `--tag-day` / `--tag-night`, `src/style.css` paints
 * them), and a list spelled the way the row comes back is a list a chosen-swatch comparison can answer without a
 * transform. `TagColourPair` therefore holds what the row holds.
 *
 * WHAT "NO COLOUR" IS, because it is a ruled state and not an accident: `docs/P8-PLAN.md` section 40's own words make an
 * uncoloured tag a plain outlined chip, `p8_30`'s pair CHECK allows both faces null, and `TagService` writes null to BOTH
 * when a clear is asked. So the eighth thing a screen offers is not a ninth pair - it is the absence of a pair, and
 * `TagManageDialog.vue` draws it as its own control rather than as a colour.
 *
 * WHAT THIS FILE CANNOT PROVE, said here because it is the honest half of the ruling: `whether a colour READS` is a
 * visual question and this project's suite holds no visual test (the backend's own `TagService` header counts 0). What
 * the gate can answer is the arithmetic - eight pairs, sixteen legal spellings, every night face brighter than its day
 * face, each pair's two faces the same hue, seven chromatic pairs separated from each other and one neutral pair apart
 * from all of them (`src/features/tags/tagColourPairs.test.ts`). Whether these eight are the eight the owner wants on
 * his day panel and on his night panel is his eye, and he ruled them by accepting this hand's list.
 */

/** ONE PAIR, as the tag row carries it: two spelled faces, no name, no mode, no gradient. */
export interface TagColourPair {
  /** The face the chip wears on the day surface. */
  readonly day: string;
  /** The face the same chip wears on the night surface. */
  readonly night: string;
}

/** The spelling `p8_30`'s two colour CHECKs accept and `TagService.COLOUR_SPELLING` holds: a `#` and exactly six hex
 *  digits. Written here as a pattern and not as eight literals, because the pairs must pass it and the dialog must be
 *  able to ask whether the pair a row already wears is one of these eight. */
export const TAG_COLOUR_SPELLING = /^#[0-9A-Fa-f]{6}$/;

/** HOW MANY pairs are offered, pinned as a number so a ninth pair cannot join quietly. */
export const TAG_COLOUR_PAIR_COUNT = 8;

/** THE EIGHT, in the order they are drawn. The owner's word of 2026-11-09 adopted this list as written - his words on
 *  this hand's proposal, verbatim "ok implement it". WHAT A ROW CARRYING SOMETHING ELSE MEANS is handled where the pair
 *  is drawn, not here: `p8_30` refuses only a bad spelling and a half pair, so a legal row outside this list is possible
 *  in the table, and `src/components/TagManageDialog.vue` paints it from what it carries and marks no swatch for it.
 *  No helper here answers "is this row's pair one of the eight", because the only reader of that question is the marking
 *  rule beside the eight swatches, and the eight swatches are already the only candidates it compares against. */
export const TAG_COLOUR_PAIRS: readonly TagColourPair[] = [
  { day: '#B02A24', night: '#FF6B61' },
  { day: '#B45309', night: '#FFA94D' },
  { day: '#8A6100', night: '#FFD166' },
  { day: '#177245', night: '#57D9A3' },
  { day: '#0F6E6E', night: '#4ECDC4' },
  { day: '#1A4FA3', night: '#6EA8FE' },
  { day: '#5B2A86', night: '#B388FF' },
  { day: '#4B5563', night: '#9CA3AF' },
];
