import { msg } from '../../i18n/messages';

/**
 * The `active`-flag words for both halves of the History dialog, held in the one file that holds them (P5.2 row 1
 * pin 1, 2026-11-02, `docs/P5.2-PLAN.md` section 11). WHY A FILE OF ITS OWN: the folder pair moved here from the
 * 305-line `./useFolderHistoryPanel.ts` because the note half was about to write a second copy in files already
 * over the 250-line aim, and D18 (`docs/MASTER_PLAN.md`) keeps a refactor off a feature: this commit moved the
 * folder pair and re-pointed its three readers with no behaviour change; the next added the note pair.
 *
 * THE PINNED RULE, the owner's word of 2026-10-27 in `../trash/trashLabels.ts`: `active` is the row's own state
 * and the only thing these functions read - no folder above the row, no second account of a backend rule. `Live`
 * and `Deleted` are the two words the tree and the notes table print (`../trash/trashLabels.ts`'s
 * `noteStateLabel` / `folderStateLabel`), so the dialog cannot drift into a third spelling of the same fact.
 *
 * WHY A HISTORY ROW SAYS A WORD WHERE A LIST ROW SAYS NOTHING (ASK 1's ruling): a history row is one saved moment
 * and its flag is the subject's state AT THAT MOMENT; printing nothing there would let a saved state read as a
 * live one, so both halves print `Live` / `Deleted` and spell out which moment the word speaks about.
 *
 * DISPLAY ONLY, and the sweep proves it: these read a boolean and answer text - no store, endpoint, request or
 * URL; `src/api/client.test.ts` reads this file and finds neither an axios import nor a proxy prefix. The flag
 * itself is written by the database triggers (`docs/P5-PLAN.md` section 2 item 28: why no saved-version row of
 * this application ever carries an author).
 *
 * ONE MOVED SENTENCE IS OUT OF DATE, named rather than quietly fixed: the folder pair's header below still says
 * the column's `field` keeps sorting on the boolean. P5.10 removed `sortable` from every column of both history
 * tables - the server pages them and `backend/.../web/Paging.java` refuses a caller's sort - written in
 * `./useFolderHistoryPanel.ts`'s header and pinned in `./useHistory.test.ts`. The sentence stays as the record of
 * the ask 23 / ask 24 ruling of 2026-10-28; the correction is this line.
 */

/** WHAT A HISTORY ROW'S `active` FLAG SOUNDS LIKE, in the words this application already uses (ask 23 and ask 24,
 *  2026-10-28, the owner's word "it should be read"). The database trigger has always written the flag into every
 *  history row - the state the subject row carried at that moment - and nothing read it: the table printed
 *  `true` / `false` and the pane printed `Active: true`. The column now prints `Live` or `Deleted`, the same two
 *  words the tree and the notes table use, and the pane's line says WHICH MOMENT the flag speaks about - the
 *  folder's state when that row was saved, not its state now. The column's own `field` still reads the raw flag,
 *  so sorting stays a sort on a boolean and only the cell says the word. */
export function folderHistoryActiveWords(active: boolean): string {
  return active ? msg('common.state.live.label') : msg('common.state.deleted.label');
}

/** The same flag, spelled out for the pane, because `Active: Deleted` alone would read like a contradiction. */
export function folderHistoryActiveLine(active: boolean): string {
  return active ? msg('history.folder.liveLine.copy') : msg('history.folder.deletedLine.copy');
}

/* THE NOTE TWIN, added 2026-11-02 by P5.2 row 1 pin 1 commit 2 (`docs/P5.2-PLAN.md` section 11): the same two
 * words for the half of the History dialog that never said anything. `src/models/NodeHistory.ts:10` has always
 * carried the flag on every saved note version and `./useVersionRestore.ts:118-131` has treated a false `active`
 * as the whole test of "marked" since 2026-10-27, while this half printed nothing about it: one file refusing a
 * marked row and another silent about it is the asymmetry the pin closes. The wording is the folder pair's with
 * the subject's own noun, so the dialog cannot grow a third spelling of one fact. */
/** The note table's cell: the flag the row was saved with, said as the word the tree and the notes table use. */
export function noteHistoryActiveWords(active: boolean): string {
  return active ? msg('common.state.live.label') : msg('common.state.deleted.label');
}

/** The note dialog's line, spelling out which moment the flag speaks about, because a saved version printed as `Live`
 *  without that sentence reads like a claim about the note as it stands today - and it is not. */
export function noteHistoryActiveLine(active: boolean): string {
  return active ? msg('history.note.liveLine.copy') : msg('history.note.deletedLine.copy');
}

/* P8 ROW `R8.3` (2026-11-07): every word this file hands out is ASKED from `src/i18n/messages.ts` now, on the
 * owner's report "History dialog is not fully translated" - the two cell words under a `common.` prefix, plus one
 * line each for the four panes. The prefix is a claim about the rest of the app: the tree and the notes table say
 * the SAME two words through `../trash/trashLabels.ts`, which may now take them from these rows rather than spell
 * a third copy. ONE spelling of one flag for both halves of this dialog (ASK 1's ruling) survives the move
 * unchanged: what changed is where the word comes from, not which word a flag gets. */
