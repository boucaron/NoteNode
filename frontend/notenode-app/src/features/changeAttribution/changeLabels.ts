import { formatDetailDate } from '../history/formatHistoryDate';
import { msg } from '../../i18n/messages';

/**
 * THE TWO WORDS THIS APPLICATION PRINTS WHEN A ROW HAS NO AUTHOR AND NO MOMENT, and the one place that spells them.
 * Pinned 2026-10-30 (owner's "2 / never ok", docs/P5-PLAN.md sec 2 item 28): a missing name reads **nobody** and a
 * missing moment reads **never**.
 *
 * WHY ONE FILE FOR BOTH WORDS: four surfaces print this pair - the tree's hover text, the `Properties` dialog, the
 * note list's last-changed cell and the History window's restore line - and a word written out at each is four words
 * that drift into three. `features/trash/trashLabels.ts` is the precedent: the marking a table prints lives here,
 * and the renderers ask.
 *
 * WHY `nobody` AND NOT `null`, `''`, `-` or `unknown`: measured 2026-10-30, every folder row and 12 of 13 note rows
 * had never been written through a signed request, so "nobody, never" is what those rows actually say, and it
 * explains a blank cell in the same number of words.
 *
 * WHAT IS NOT DECIDED HERE: whether a row HAS a stamp - `api/revisionAdoption.ts`'s `carriedStamp` decides what the
 * client holds after a write. This file only says what a held value looks like on the screen.
 *
 * P8 `R8.3` (2026-11-07): the two consts this file used to export are GONE - the words are rows of
 * `src/i18n/messages.ts` (`common.change.noAuthor.label`, `common.change.noMoment.label`), asked inside the two
 * functions below at the moment a cell asks for them. The four surfaces ask these same functions, so translating
 * here translates there.
 */

/** The name of whoever last wrote this row, or `nobody`. A name that is only blanks is no name. */
export function changedByName(name?: string | null): string {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  return trimmed === '' ? msg('common.change.noAuthor.label') : trimmed;
}

/**
 * The moment that write landed - a day, a space, a clock to the second, read on this machine's clock
 * (`features/history/formatHistoryDate.ts`, whose shape docs/P5-PLAN.md sec 3 fixes) - or `never` when the row
 * carries nothing.
 *
 * WHY `formatDetailDate` AND NOT `utils/dateUtils.ts`'s `formatShortDate`: the short one prints a DAY ONLY, and
 * "last changed" without a clock drops the half the reader acts on. Which formatter is THE one is
 * docs/P5-PLAN.md sec 5's open candidate; this re-uses the History one because it is the only formatter here that
 * prints a time.
 *
 * WHY NO GUARD ON AN UNPARSEABLE NON-EMPTY VALUE: `formatDetailDate` has none by its own ruling (docs/P5-PLAN.md
 * sec 3 keeps the shipped behaviour of a display helper). This function guards only the empty case - the NULL column
 * the piece actually produces - and `changeLabels.test.ts` pins what an unparseable value does.
 */
export function changedMoment(at?: string | null): string {
  const trimmed = typeof at === 'string' ? at.trim() : '';
  return trimmed === '' ? msg('common.change.noMoment.label') : formatDetailDate(trimmed);
}

/**
 * The pair as ONE line of text, for a hover attribute and for a dialog row: `notenodedemo · 2026-10-30 14:11:25`, or
 * `nobody · never` for a row nobody of this application has ever written.
 *
 * THE SEPARATOR IS ` · ` ON PURPOSE: a comma between a name and a timestamp reads like one value with a comma in it.
 */
export function changedLine(row: { lastChangedBy?: string | null; lastChangedAt?: string | null }): string {
  return `${changedByName(row.lastChangedBy)} \u00b7 ${changedMoment(row.lastChangedAt)}`;
}
