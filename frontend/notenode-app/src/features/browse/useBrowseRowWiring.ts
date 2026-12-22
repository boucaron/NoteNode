import { useQuasar } from 'quasar';

import { useNotesStore } from '../../stores/notesStore';
import { useNoteRowSelection } from '../note/useNoteRowSelection';
import { useUnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import { useTrashPanel } from '../trash/useTrashPanel';
import type { NoteEditorPort } from '../note/noteEditorPort';

/**
 * 2026-10-25 (Piece B): the unsaved-changes guard and the notes-table row path moved here from
 * `./useBrowseComposition.ts`, which stood at exactly 250 lines (pinned in its own tests, zero headroom) and needed two
 * more for the folder-menu entry; the rule for a file over its 250-line budget is to split, never excuse it (decision
 * D20, as D23 and D22 gave for `useNodeDialogs.ts` and `treeOps.ts`).
 *
 * They travel together because they are one mechanism: the guard is what the row path raises, and the dialog half takes
 * the same `guard`, so the "Unsaved Changes / Discard" dialog has one owner (D-5, `P4.5`). The seam is `P4.collapse-2h`'s,
 * the one `./useBrowseTreeWiring.ts` cut: a wiring file calls the owners and hands their names back.
 *
 * PINNED: no state, no dialog, no request, no handler body (D26 rule 2: no second owner of a name). Both composables
 * keep their state, call order and arguments; the guard is built before the row path because the row path takes it -
 * the order their own tests pin. No lifecycle hook moved, so the shipped mount order (editor, tree load, keyboard
 * listener) is unchanged, and the view's `onRowClick` / `onTableSelection` bindings come back with the same owners.
 *
 * 2026-10-26 (docs/P5-PLAN.md item 22): the browse page's network-error opener became a dep here, and the row-click
 * meaning of a deleted row was decided here while the composition had one line of headroom left.
 *
 * 2026-10-27 ruling (restore only on the explicit Restore click; the selection path unchanged): the row-click meaning
 * left this file again - the row path is `useNoteRowSelection`'s own, and `handleNodeRestore` / `handleNoteRestore` are
 * handed straight through from `../trash/useTrashPanel.ts` to the two menu thunks; this file calls neither. Restoring
 * stays owned by `../trash/useTrashPanel.ts` and `src/stores/notesStore.ts`; a restore refusal is a 409 sentence
 * (ruling (e)1) that lands in `src/stores/trashStore.ts`, not in the error dialog. The zero-state needle table
 * (`useBrowseComposition.test.ts`) applies to this file's CODE, measured below the function header (G50).
 */
export interface BrowseRowWiringDeps {
  /** Quasar's `$q`, needed by the guard's dialog. `P4.collapse-2b`: this file asks for `useQuasar` and nothing else. */
  $q: ReturnType<typeof useQuasar>;
  /** The editor's own "has the text changed since the baseline" read, from `useMarkdownEditor`. */
  hasContentChanged: () => boolean;
  /** The notes table's store, the one the row path reads and writes. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** The note editor's port (`P4.5`), the half the row path loads a row's text through. */
  editor: NoteEditorPort;
  /** 2026-10-26 (item 22): the browse page's own network-error opener - a trash request that gets no answer at all
   *  lands here, as in `../node/useNodeDialogs.ts` and `../note/useNoteDialogs.ts`. A restore refusal does NOT (ruling
   *  (e)1: a 409 sentence for the panel to print, via `src/stores/trashStore.ts`). */
  showNetworkErrorDialog: (msg?: string) => void;
}

/** The composition's row half, wired in the shipped order: guard first, then the two notes-table paths that take it,
 *  then (2026-10-26) the trash panel those two paths ask when a row is deleted. */
export function useBrowseRowWiring(deps: BrowseRowWiringDeps) {
  const { $q, hasContentChanged, notesStore, editor, showNetworkErrorDialog } = deps;

  const { guard } = useUnsavedChangesGuard({ $q, hasContentChanged });
  const { onRowClick, onTableSelection } = useNoteRowSelection({ notesStore, guard, editor });

  /* THE TRASH HALF, called a second time (`./useBrowseTreeWiring.ts` calls the same composable for the two walks). It
     declares no `ref` and no state of any kind, so two hosts calling it is two uses of one set of functions, not a
     second owner of a name (D26 rule 2; precedent: `../ui/useMenu.ts` reaching `src/stores/session.ts` from inside a
     composable). Only the two MENU openers come back: the 2026-10-27 ruling left no click path here restoring. */
  const { handleNodeRestore, handleNoteRestore } = useTrashPanel({
    notesStore,
    showNetworkError: (msg) => showNetworkErrorDialog(msg),
  });

  return { guard, onRowClick, onTableSelection, handleNodeRestore, handleNoteRestore };
}
