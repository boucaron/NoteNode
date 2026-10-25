import { useQuasar } from 'quasar';

import { useNotesStore } from '../../stores/notesStore';
import { useNoteRowSelection } from '../note/useNoteRowSelection';
import { useUnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import type { NoteEditorPort } from '../note/noteEditorPort';

/**
 * 2026-10-25 (Piece B, the folder-history read side): the unsaved-changes guard and the notes-table row path move
 * out of `./useBrowseComposition.ts` into this file, together, because that file sits at its line budget and the
 * folder menu entry Piece B brings would put it over - and the rule for a file at or over budget is to split it, never
 * to excuse it (decision **D20**, and the same answer **D23** and **D22** gave for `useNodeDialogs.ts` and
 * `treeOps.ts`).
 *
 * MEASURED, both sides, because the numbers are the reason: `useBrowseComposition.ts` sat at exactly 250 lines with
 * zero headroom on the tree this file was split out of - a number pinned in two of its own tests, one of them pinning
 * the other file's headroom - and the folder entry needs two lines there: the menu thunk
 * `nodeHistory: () => handleNodeHistory(),` and the name it comes back from in the dialog half's destructure. 252 is
 * over the budget, so something had to leave FIRST, and it left with the numbers written down rather than by trimming
 * a comment or asking for an exception.
 *
 * WHY THESE TWO TRAVEL TOGETHER. They are already one mechanism in the shipped composition, and the comment that
 * introduced them says so: the guard is the thing the row path raises (`useNoteRowSelection({ notesStore, guard, editor })`
 * takes it as a dep, and `useSearch` and the dialog half take the very same `guard` for the very same reason - one copy
 * of the "Unsaved Changes / Discard" dialog, decision D-5, `P4.5` / `P4.5a`). Splitting a mechanism in half would be a
 * refactor nobody asked for; moving it whole is a split. The seam this file cuts is the same seam `P4.collapse-2h` cut
 * for the tree wiring in `./useBrowseTreeWiring.ts`: a wiring file that calls the owners and hands their names back.
 *
 * WHAT THIS FILE DOES NOT OWN: no state, no dialog, no request, no handler body. Both composables it calls keep their
 * own state exactly as they had it, in the same call order, with the same arguments - the guard is built before the row
 * path because the row path takes it, which is the order the composition already had and the order their own tests pin.
 * A file that owned state here would be a second owner of a name that already has one (decision **D26** rule 2).
 *
 * WHY NOTHING MOVED ANYWHERE ELSE: neither composable registers a lifecycle hook, so the mounted-hook order the shipped
 * page depends on (the editor, then the tree load, then the keyboard listener) is unchanged - the three anchors
 * `useShortcuts.test.ts` and `useBrowseComposition.test.ts` measure are untouched and still in the composition. The
 * names the view binds (`onRowClick`, `onTableSelection`) and the names other composables are handed (`guard`) come
 * back from this file with the same owners behind them.
 */
export interface BrowseRowWiringDeps {
  /** Quasar's `$q`, needed by the guard's dialog. `P4.collapse-2b`'s rule for the quasar line: this file asks for
   *  `useQuasar` and nothing else, exactly as the composition does. */
  $q: ReturnType<typeof useQuasar>;
  /** The editor's own "has the text changed since the baseline" read, from `useMarkdownEditor`. */
  hasContentChanged: () => boolean;
  /** The notes table's store, the one the row path reads and writes. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** The note editor's port (`P4.5`), the half the row path loads a row's text through. */
  editor: NoteEditorPort;
}

/** The composition's row half, wired in the shipped order: guard first, then the two notes-table paths that take it. */
export function useBrowseRowWiring(deps: BrowseRowWiringDeps) {
  const { $q, hasContentChanged, notesStore, editor } = deps;

  const { guard } = useUnsavedChangesGuard({ $q, hasContentChanged });
  const { onRowClick, onTableSelection } = useNoteRowSelection({ notesStore, guard, editor });

  return { guard, onRowClick, onTableSelection };
}
