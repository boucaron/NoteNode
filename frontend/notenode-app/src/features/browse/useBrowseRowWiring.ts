import { useQuasar } from 'quasar';

import { useNotesStore } from '../../stores/notesStore';
import { useNoteRowSelection } from '../note/useNoteRowSelection';
import { useUnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import { useTrashPanel } from '../trash/useTrashPanel';
import type { NoteEditorPort } from '../note/noteEditorPort';

/**
 * 2026-10-25 (Piece B, the folder-history read side): the unsaved-changes guard and the notes-table row path move
 * out of `./useBrowseComposition.ts` into this file, together, because that file went over its line budget the moment
 * the folder menu entry was added and the rule for a file over budget is to split it, never to excuse it (decision
 * **D20**, and the same answer **D23** and **D22** gave for `useNodeDialogs.ts` and `treeOps.ts`).
 *
 * MEASURED, both sides, because the numbers are the reason: `useBrowseComposition.ts` sat at exactly 250 lines with
 * zero headroom - a number pinned in two of its own tests, one of them pinning the other file's headroom - and the
 * folder entry needs two lines there: the menu thunk `nodeHistory: () => handleNodeHistory(),` and the name it comes
 * back from in the dialog half's destructure. 252 is over the budget, so something had to leave, and it left with the
 * numbers written down rather than by trimming a comment or asking for an exception.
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
 *
 * **2026-10-26 (docs/P5-PLAN.md item 22, your word "you can click on it and restore (also in the menu)"): this file is
 * now the half that decides what a notes-table ROW CLICK means.** A row the delete marked is a restore; every other
 * row goes down the shipped row path unchanged. That decision is here rather than in `./useBrowseComposition.ts` for
 * a measured reason and not a taste one: the composition sits at 249 lines with ONE line of headroom, and item 21's
 * two trash entries are exactly what that headroom paid for - the same debt the chrome seam and this file were created
 * to pay. The two `Restore` openers the menu calls come from the same call, so the composition gains two names it
 * already had in other spellings and loses the two `*Trash` openers the deleted dialog needed.
 *
 * WHAT TWO RULINGS OF 2026-10-27 CHANGE ABOUT THIS FILE'S OWN CLAIM. It holds no handler body at all again: your word
 * "same rule for the note, no change on the selection, only if the user click on restore" put the row path back to
 * `useNoteRowSelection`'s own, exactly as the composition shipped it, and `handleNodeRestore` / `handleNoteRestore` are
 * handed straight through from `../trash/useTrashPanel.ts` to the two menu thunks - this file calls neither. So the
 * zero-state needle table `useBrowseComposition.test.ts` runs over this file fits it again: no ref, no computed, no
 * watcher, no lifecycle hook, no component, no `Notify`, no `console.log`, no axios, no `/api/` literal, no request,
 * no `=> {`. The restoring and the rows stay owned by `../trash/useTrashPanel.ts` and `src/stores/notesStore.ts`, and
 * the dialog a failure lands in is the browse page's own, handed in as a dep.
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
  /** 2026-10-26 (item 22): the browse page's own network-error opener. A trash request that gets no answer at all lands
   *  in this dialog, the way `../node/useNodeDialogs.ts` and `../note/useNoteDialogs.ts` land in it - the trash panel's
   *  private pair went away with the dialog it was written for, and a restore refusal does NOT come here at all (it is
   *  a 409 sentence, ruling (e)1, and it lands in `src/stores/trashStore.ts` for the panel to print). */
  showNetworkErrorDialog: (msg?: string) => void;
}

/** The composition's row half, wired in the shipped order: guard first, then the two notes-table paths that take it,
 *  then (2026-10-26) the trash panel those two paths ask when a row is deleted. */
export function useBrowseRowWiring(deps: BrowseRowWiringDeps) {
  const { $q, hasContentChanged, notesStore, editor, showNetworkErrorDialog } = deps;

  const { guard } = useUnsavedChangesGuard({ $q, hasContentChanged });
  const { onRowClick, onTableSelection } = useNoteRowSelection({ notesStore, guard, editor });

  /* THE TRASH HALF, called a second time (`./useBrowseTreeWiring.ts` calls the same composable for the two walks). It
     declares no `ref` and no state of any kind, so two hosts calling it is two uses of one set of functions and not a
     second owner of a name (decision D26 rule 2) - the precedent is `../ui/useMenu.ts` reaching `src/stores/session.ts`
     from inside a composable. Only the two MENU openers come back: your word of 2026-10-27 - "same rule for the note,
     no change on the selection, only if the user click on restore" - left no click path here restoring anything. */
  const { handleNodeRestore, handleNoteRestore } = useTrashPanel({
    notesStore,
    showNetworkError: (msg) => showNetworkErrorDialog(msg),
  });

  return { guard, onRowClick, onTableSelection, handleNodeRestore, handleNoteRestore };
}
