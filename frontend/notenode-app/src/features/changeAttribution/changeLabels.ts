import { formatDetailDate } from '../history/formatHistoryDate';

/**
 * THE TWO WORDS THIS APPLICATION PRINTS WHEN A ROW HAS NO AUTHOR AND NO MOMENT, and the one place that spells them.
 * Opened 2026-10-30 on your word "2 / never ok" for the piece "EVERY WRITE NAMES ITS CALLER"
 * (docs/P5-PLAN.md section 2 item 28): a missing name reads **nobody** and a missing moment reads **never**.
 *
 * WHY ONE FILE FOR BOTH WORDS. Four surfaces print this pair - the folder row's hover text (`components/TreePanel.vue`),
 * the `Properties` entry's dialog (`components/PropertiesDialog.vue`), the note list's last-changed cell
 * (`components/NotesPanel.vue`) and the History window's restore line (`features/history/HistoryDialog.vue`) - and a
 * word written out at each of them is four words that drift into three. `features/trash/trashLabels.ts` is the precedent
 * this file follows: the marking a table prints lives here, and the renderers ask.
 *
 * WHY `nobody` AND NOT `null`, `''`, `-` or `unknown`. Both are true statements about the data as it stands today: 12 of
 * the 13 note rows and 6 of the 6 folder rows this database holds have never been written through a signed request of
 * this application, so "nobody, never" is what their rows actually say. A blank cell reads as a missing value the reader
 * has to explain; `nobody` explains it in the same number of words.
 *
 * WHAT IS NOT DECIDED HERE. Whether a row HAS a stamp - that is `api/revisionAdoption.ts`'s `carriedStamp`, which
 * decides what the client holds after a write. This file only says what a held value looks like on the screen.
 */
export const NO_CHANGE_AUTHOR = 'nobody';
export const NO_CHANGE_MOMENT = 'never';

/** The name of whoever last wrote this row, or `nobody`. A name that is only blanks is no name. */
export function changedByName(name?: string | null): string {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  return trimmed === '' ? NO_CHANGE_AUTHOR : trimmed;
}

/**
 * The moment that write landed, spelled the way the History dialog already spells every moment it prints - a day, a
 * space, a clock to the second, read on this machine's clock (`features/history/formatHistoryDate.ts`, whose ruling in
 * docs/P5-PLAN.md section 3 fixes that shape) - or `never` when the row carries nothing.
 *
 * WHY `formatDetailDate` AND NOT `utils/dateUtils.ts`'s `formatShortDate`: the short one prints a DAY ONLY, and "last
 * changed" without a clock is the half the reader acts on. Which of the two formatters is THE one for this
 * application is docs/P5-PLAN.md section 5's open candidate ("the two date formatters disagree") and is not decided by
 * this file; it re-uses the History one because the History one is the only formatter here that prints a time.
 *
 * WHY NO GUARD ON AN UNPARSEABLE NON-EMPTY VALUE: `formatDetailDate` has none, by its own ruling - an empty value has
 * printed `1970-01-01 00:00:00`-shaped text since before this file existed, and adding a third behaviour inside a
 * display helper is the kind of change docs/P5-PLAN.md section 3 says belongs in a ruling. What this function guards is
 * the case this piece actually produces (a column that is NULL, which is every folder row and 12 of 13 note rows), and
 * `changeLabels.test.ts` pins what an unparseable value does rather than pretending it does something kind.
 */
export function changedMoment(at?: string | null): string {
  const trimmed = typeof at === 'string' ? at.trim() : '';
  return trimmed === '' ? NO_CHANGE_MOMENT : formatDetailDate(trimmed);
}

/**
 * The pair as ONE line of text, for a hover attribute and for a dialog row: `notenodedemo · 2026-10-30 14:11:25`, or
 * `nobody · never` for a row nobody of this application has ever written.
 *
 * THE SEPARATOR IS ` · ` ON PURPOSE: both halves are read by a person scanning a hover text, and a comma between a name
 * and a timestamp reads like one value with a comma in it.
 */
export function changedLine(row: { lastChangedBy?: string | null; lastChangedAt?: string | null }): string {
  return `${changedByName(row.lastChangedBy)} \u00b7 ${changedMoment(row.lastChangedAt)}`;
}
