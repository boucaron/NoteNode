import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';

/**
 * THE WORDS THAT SAY A ROW IS SOFT DELETED (2026-10-26, re-ruled 2026-10-27). They came out of
 * `src/features/trash/trashColumns.ts`, which the trash dialog needed and the panels that replaced it do not: the notes
 * table keeps the one column array this page has always rendered (`noteColumns`,
 * `src/features/browse/useBrowseModel.ts`), the tree keeps `QTree`, and neither wants a second table shape built for a
 * tick.
 *
 * THE RULING THESE TWO NAMES READ, your word of 2026-10-27: "it is not a problem active = true, the note or the node is
 * not deleted, if active = false it is soft deleted and that's it". `active` is the row's own state and it is the only
 * thing either function reads - no folder above a row is reasoned about, and no second account of a backend rule is
 * written here. It replaces item 21's ruling (d)1 ("a note that is itself still active under a folder that was marked
 * IS trash, and it is labelled as what it is"), which is why the second label - `Under a deleted folder` - leaves this
 * file and the app: on this ruling a whole note under a marked folder is a whole note.
 */

/** The notes panel's label for one row: a soft deleted row says `Deleted`, every other row says nothing. Printing
 *  "not deleted" on a live row would be noise, and since 2026-10-27 a ticked table holds live rows too.
 *  RE-POINTED 2026-11-07 (`R8.3` GROUP B): the word is asked from `src/i18n/messages.ts` now, and it is the row the
 *  history tranche wrote the day before -- `common.state.deleted.label` -- rather than a third spelling of 'Deleted' in a
 *  third file. The ruling these two functions read is untouched: `active` is still the only thing either one looks at. */
export function noteStateLabel(row: Note): string {
  return row.active ? '' : msg('common.state.deleted.label');
}

/** The tree's label for one folder row, read off the row the backend answered - the same ruling, the same one flag.
 *  `null` means "say nothing": every folder of the active walk lands here, and only a soft deleted one gets a word. */
export function folderStateLabel(node: NoteNode | undefined): string | null {
  if (!node || node.active) {
    return null;
  }

  return msg('common.state.deleted.label');
}
