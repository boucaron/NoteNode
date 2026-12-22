/**
 * P8 line 899 (2026-11-09, owner's "ok implement it"): THE EIGHT DAY/NIGHT COLOUR PAIRS A TAG MAY WEAR - the list
 * `docs/P8-PLAN.md` section 40 left to the owner's eye. This file is the one place it is spelled; the arithmetic
 * (8 pairs, 16 legal spellings, night brighter than day, same hue per pair, 7 chromatic pairs separated from each other
 * and 1 neutral apart from all) is `tagColourPairs.test.ts`'s. Whether a colour READS is a visual question no suite
 * answers; it is the owner's eye, and he ruled these eight by accepting the list.
 *
 * WHY THE LIST LIVES IN THE APPLICATION, NOT THE DATABASE: `setup/sql/p8_30_tagsAndTheirLinks.SQL` rules colour pairs
 * are NOT a database rule - its three CHECKs refuse only a bad spelling (a `#` and six hex digits) and a half pair
 * (both faces or neither). A pair list in a CHECK would be a second copy of the same eight rows in a second language;
 * the ruling that chose a PAIR and not a raw colour (plan section 40) is a screen decision. The same spelling is held
 * by `TagService.COLOUR_SPELLING` (backend) and pinned against the applied SQL text by
 * `TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest`; no frontend test reads a file outside `frontend/notenode-app`
 * (no `@types/node`, no `node:fs`, DOM tsconfig - `client.test.ts` names the reason), so that cross-check stays on the
 * Java side and `tagColourPairs.test.ts` re-takes the spelling from this side.
 *
 * WHY UPPERCASE FACES: the backend stores `toUpperCase(Locale.ROOT)` and the chip carries the stored spelling into a
 * CSS custom property (`NotesPanel.vue` hands `--tag-day` / `--tag-night`, `src/style.css` paints them), so a
 * chosen-swatch comparison answers without a transform. `TagColourPair` holds what the row holds.
 *
 * "NO COLOUR" IS A RULED STATE, not an accident: plan section 40 makes an uncoloured tag a plain outlined chip, `p8_30`
 * allows both faces null, `TagService` writes null to both on a clear. It is the absence of a pair, and
 * `TagManageDialog.vue` draws it as its own control rather than as a colour.
 */

/** ONE PAIR, as the tag row carries it: two spelled faces, no name, no mode, no gradient. */
export interface TagColourPair {
  /** The face the chip wears on the day surface. */
  readonly day: string;
  /** The face the same chip wears on the night surface. */
  readonly night: string;
}

/** The spelling `p8_30`'s two colour CHECKs accept and `TagService.COLOUR_SPELLING` holds: a `#` and exactly six hex
 *  digits. A pattern and not eight literals: the pairs must pass it, and the dialog must be able to ask whether a row's
 *  pair is one of these eight. */
export const TAG_COLOUR_SPELLING = /^#[0-9A-Fa-f]{6}$/;

/** HOW MANY pairs are offered, pinned as a number so a ninth pair cannot join quietly. */
export const TAG_COLOUR_PAIR_COUNT = 8;

/** THE EIGHT, in the order they are drawn; the owner adopted this list as written 2026-11-09. WHAT A ROW CARRYING
 *  SOMETHING ELSE MEANS is handled where the pair is drawn, not here: `p8_30` refuses only a bad spelling and a half
 *  pair, so a legal row outside this list is possible in the table, and `TagManageDialog.vue` paints it from what it
 *  carries and marks no swatch for it. No helper here answers "is this row's pair one of the eight": the only reader is
 *  the marking rule beside the eight swatches, and those swatches are already the only candidates it compares against. */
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
