import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import type { NoteEditorPort } from './noteEditorPort';
import type { UnsavedChangesGuard } from './useUnsavedChangesGuard';
import { useNoteNewAndDeleteDialogs } from './useNoteNewAndDeleteDialogs';
import { useNoteRenameAndMoveDialogs } from './useNoteRenameAndMoveDialogs';

/**
 * P4.5b (decision **D23**, docs/P4-PLAN.md §B) — this file is the COMPOSER for the four note dialogs: it still
 * owns the deps `Browse.vue` supplies and is still the one name `Browse.vue` imports and destructures, so the
 * split changed no call site, no binding and no name (a name vanishing while the template still asks for it is
 * gotcha **G39**'s `TS18004`).
 *
 * D23 answered the file's growth past the <= 250 budget for a non-test source file (393 lines at the cut, and
 * not one of the files D20 accepted by name) with SPLIT rather than an exception — the answer **D22** gave for
 * `treeOps.ts` (executed as `P4.4d`, the shape this cut copies). The four dialogs live in two halves of this
 * folder, cut by what they do to the notes list:
 *
 *  - `./useNoteRenameAndMoveDialogs.ts` — Rename + Move: the dialogs that EDIT the row already there
 *    (`notesStore.patchRow`, `findAndSelectNode`), one of them inside the shared guard;
 *  - `./useNoteNewAndDeleteDialogs.ts` — New + Delete: the dialogs that ADD or REMOVE a row and re-write what
 *    the editor holds; the half that takes no `guard` and no `findAndSelectNode` at all.
 *
 * Both halves keep P4.5's bodies verbatim with their inline comments, and the tests moved with them unchanged,
 * so every quirk P4.5 pinned is still pinned. Two differences from the pre-split bodies are deliberate and
 * pinned by the tests:
 *
 *  1. The note-write requests go onto `NoteService` (shared `src/api/client.ts`), per docs/P4-PLAN.md §A; the
 *     URI proof is `src/api/client.test.ts`, since no byte diff can see which module issues a request
 *     (gotcha G27/G44). The `'URL was = … error = …'` strings the network-error dialog shows are dialog TEXT
 *     kept verbatim, not requests — the distinction P4.4 recorded for `'/api/notenodes/active'`.
 *  2. Each handler reads the note it acts on ONCE through the editor port instead of re-reading
 *     `currentNote.value` inside the response callback: nothing else writes `currentNote` while a note request
 *     is in flight, and the single read is what lets the note be typed `Note`. The four-part editor/currentNote
 *     check each handler used to spell out is `editor.openNote()`, answering the note or `null`. Exception:
 *     `confirmMoveNote` checked `currentNote` alone, so it keeps reading `editor.currentNote.value`.
 */

export interface NoteDialogDeps {
  /** `useUnsavedChangesGuard()`'s `guard` — `handleMoveNote` raised this dialog by hand until P4.5. */
  guard: UnsavedChangesGuard;
  /** The tree: the Move dialog's picked node (`moveTargetNode`) and the New note's parent (`selectedNode`),
   *  both in `treeStore` since **D-1** closed: the dialogs ask the store rather than hold copies. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The notes table's rows and selection; the row writes stay here because this is where the request that
   *  answers them is awaited; the store itself keeps no requests. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** Everything the handlers need from the editor: `src/features/note/noteEditorPort.ts`. */
  editor: NoteEditorPort;
  /** `Browse.vue`'s helper: load a node's notes, then open one of its notes through the row path; used by
   *  the move path (`P4.7` is the other owner of it — the history and attachment jumps use the same two
   *  steps). */
  findAndSelectNode: (nodeKey: string, noteKey: string) => void | Promise<void>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

/**
 * The composer: `Browse.vue` calls this once and destructures 18 names from it, so the merge is the one place
 * the 18 names are counted, and `useNoteDialogs.test.ts` pins that every name `Browse.vue` destructures is a
 * key of what this returns (gotcha **G39**). Each half declares its own deps interface listing only the deps
 * its handlers read, and `NoteDialogDeps` satisfies both structurally, so `Browse.vue`'s call is unchanged.
 */
export function useNoteDialogs(deps: NoteDialogDeps) {
  const editHalf = useNoteRenameAndMoveDialogs(deps);
  const rowSetHalf = useNoteNewAndDeleteDialogs(deps);

  return {
    ...editHalf,
    ...rowSetHalf,
  };
}
