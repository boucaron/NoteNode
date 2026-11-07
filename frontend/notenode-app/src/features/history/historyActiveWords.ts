import { msg } from '../../i18n/messages';

/**
 * P5.2 row 1 pin 1 (2026-11-02, `docs/P5.2-PLAN.md` section 11): the words a SAVED-STATE row says about its own
 * marked flag, for both halves of the History dialog, held in the one file that holds them.
 *
 * WHY A FILE OF ITS OWN. The folder half owned its two functions inside `./useFolderHistoryPanel.ts` (305 lines) and
 * the note half was about to write a second copy inside `./useHistoryPanel.ts` (333) and its dialog (315) - three files
 * that already stand over the 250-line aim, growing to hold a phrase each. `docs/MASTER_PLAN.md` decision D18 says a
 * refactor never rides a feature, so the work is two commits: THIS one moves the folder pair here and re-points its
 * three readers and changes no behaviour at all; the commit that follows adds the note pair and the note half's column.
 * The cost that motivated it is measured and written in the plan section named above, not argued.
 *
 * THE ONE RULING ALL OF THESE BODIES READ, the owner's word of 2026-10-27 written into `../trash/trashLabels.ts`:
 * `active` is the row's own state and the only thing these functions read - no folder above a row is reasoned about,
 * and no second account of a backend rule is written here. `Live` and `Deleted` are the same two words the tree and the
 * notes table print (`../trash/trashLabels.ts`'s `noteStateLabel` and `folderStateLabel`, 51 and 33 lines beside this
 * file), so this dialog cannot drift into a third spelling of the same fact.
 *
 * WHY A HISTORY ROW SAYS A WORD WHERE A LIST ROW SAYS NOTHING, which is the one difference this file calls deliberate.
 * `../trash/trashLabels.ts` prints nothing for a live row - its own words: printing a "not deleted" on a live row would
 * be noise - and there it may, because a notes table lists rows that exist now. A history row is not a row that exists
 * now: it is one saved moment, and the flag on it is the subject's state AT THAT MOMENT. Printing nothing there would
 * let a saved state read as a live one, so both halves print `Live` / `Deleted` and both spell out which moment the word
 * speaks about. That is the difference ASK 1's ruling makes a rule rather than an accident, and it is named here instead
 * of being left for a walk to notice.
 *
 * DISPLAY ONLY, and the sweep proves it: these read a boolean and answer text. They reach no store, no endpoint, no
 * request and no URL - `src/api/client.test.ts` reads this file as text in its `src/api` sweep and finds neither an
 * `axios` import nor a proxy prefix, which is what keeps the gate's "0 outside `src/api`" claim true after the move.
 * The flag itself is written by the database triggers, which is why not one saved-version row of this application has
 * ever carried an author (`./HistoryDialog.vue`'s own header, `docs/P5-PLAN.md` section 2 item 28).
 *
 * ONE HALF OF THE MOVED COMMENT IS OUT OF DATE AND IS NAMED RATHER THAN QUIETLY FIXED. The folder pair's own header
 * travelled here with it, and it still says the column's `field` keeps sorting on the boolean. It does not: P5.10
 * removed `sortable` from every column of both history tables - the server pages them and `backend/.../web/Paging.java`
 * refuses a caller's sort - which is written in `./useFolderHistoryPanel.ts`'s header and pinned in
 * `./useHistory.test.ts`. The sentence is kept because it is the record of the ask 23 / ask 24 ruling of 2026-10-28 and
 * committed text is not rewritten; the correction is this line.
 */

/** WHAT A HISTORY ROW'S `active` FLAG SOUNDS LIKE, in the words this application already uses (ask 23 and ask 24,
 *  2026-10-28, your word "it should be read"). The database trigger has always written the flag into every history
 *  row - since `setup/sql/p5_15` was applied it is the flag the subject row carried at that moment, and since your
 *  own round of 22:43-22:44 three of those rows read `false` - and nothing in this application read it: the table
 *  printed `true` / `false` and the pane printed `Active: true`. The column now prints `Live` or `Deleted`, the same
 *  two words the tree and the notes table use, and the pane's line says WHICH MOMENT the flag speaks about - the
 *  folder's state when that row was saved, not its state now. The column's own `field` still reads the raw flag, so
 *  sorting stays a sort on a boolean and only the cell says the word. */
export function folderHistoryActiveWords(active: boolean): string {
  return active ? msg('common.state.live.label') : msg('common.state.deleted.label');
}

/** The same flag, spelled out for the pane, because `Active: Deleted` alone would read like a contradiction. */
export function folderHistoryActiveLine(active: boolean): string {
  return active ? msg('history.folder.liveLine.copy') : msg('history.folder.deletedLine.copy');
}

/* THE NOTE TWIN, added 2026-11-02 by P5.2 row 1 pin 1 commit 2 (docs/P5.2-PLAN.md section 11). It says the same two
 * words for the same reason, for the half of the History dialog that never said anything: `grep -c active` answered 0 in
 * ./useHistoryPanel.ts and 0 in ./HistoryDialog.vue at the opening stop, while src/models/NodeHistory.ts:10 has always
 * carried the flag on every saved note version and ./useVersionRestore.ts:118-131 has treated `note.active === false` as
 * the whole test of "marked" for its write since 2026-10-27. One file refusing a marked row and another printing nothing
 * about it is the asymmetry this pin closes; the wording below is the folder pair's wording with the subject's own noun,
 * so this dialog cannot grow a third spelling of one fact. */
/** The note table's cell: the flag the row was saved with, said as the word the tree and the notes table use. */
export function noteHistoryActiveWords(active: boolean): string {
  return active ? msg('common.state.live.label') : msg('common.state.deleted.label');
}

/** The note dialog's line, spelling out which moment the flag speaks about, because a saved version printed as `Live`
 *  without that sentence reads like a claim about the note as it stands today - and it is not. */
export function noteHistoryActiveLine(active: boolean): string {
  return active ? msg('history.note.liveLine.copy') : msg('history.note.deletedLine.copy');
}

/* P8 ROW `R8.3` THE HISTORY TRANCHE (2026-11-07, NEW text, appended below the four bodies and touching none of them).
 * Every word this file hands out is ASKED from `src/i18n/messages.ts` now, on the owner's report "History dialog is not
 * fully translated": `common.state.live.label` / `common.state.deleted.label` for the two words a cell prints, and one
 * row each for the four lines the two panes print. The `common.` prefix on the two words is deliberate and it is a
 * claim about the rest of the app: the tree and the notes table say the SAME two words through
 * `../trash/trashLabels.ts`, which still spells its own copy -- `Deleted` is 1 unit of group E / B that that file may
 * now take from these rows rather than write a third time. The rule this file was built to hold (ONE spelling of one
 * flag for both halves of this dialog, ASK 1's ruling) survives the move unchanged: what changed is where the word comes
 * from, not which word a flag gets. */
