import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import type { NoteEditorPort } from './noteEditorPort';
import type { UnsavedChangesGuard } from './useUnsavedChangesGuard';
import { useNoteNewAndDeleteDialogs } from './useNoteNewAndDeleteDialogs';
import { useNoteRenameAndMoveDialogs } from './useNoteRenameAndMoveDialogs';

/**
 * P4.5b (decision **D23**, docs/P4-PLAN.md §B) — this file is the COMPOSER: it still owns the deps
 * `Browse.vue` supplies and it is still the one name `Browse.vue` imports and destructures, so the split below
 * it changes no call site, no binding and no name (gotcha **G39**'s `TS18004` is what happens when a name
 * disappears while the template still asks for it). What it no longer owns is dialog state: `useNoteDialogs.ts`
 * had grown to 393 lines — past the <= 250 budget for a non-test source file, and not one of the files D20
 * accepted by name — and **D23** answered the question with SPLIT rather than an exception, the same answer
 * **D22** gave for `treeOps.ts` (executed as `P4.4d`, the shape this cut copies). The four dialogs now live in
 * two halves of this same folder, cut by what they do to the notes list:
 *
 *  - `./useNoteRenameAndMoveDialogs.ts` — Rename note + Move note: the dialogs that EDIT the row already there
 *    (`notesStore.patchRow`, `findAndSelectNode`), one of them inside the shared guard;
 *  - `./useNoteNewAndDeleteDialogs.ts` — New note + Delete note: the dialogs that ADD or REMOVE a row and
 *    re-write what the editor holds — and the half that takes no `guard` and no `findAndSelectNode` at all.
 *
 * Both halves keep `P4.5`'s bodies verbatim, with their inline comments; the tests moved with them
 * (`useNoteRenameAndMoveDialogs.test.ts`, `useNoteNewAndDeleteDialogs.test.ts`), unchanged, so every quirk
 * pinned by `P4.5` is still pinned. What follows is `P4.5`'s own header, verbatim, describing the move those
 * halves carry out.
 *
 * P4.5 — the four NOTE dialogs and their confirm/cancel handlers, out of `Browse.vue`
 * (`docs/P4-PLAN.md` §E.1: "the dialogs + their confirm handlers … + `useUnsavedChangesGuard()` shared").
 *
 * What moved is the dialog's own state (its visibility ref and its text input) together with the three
 * handlers each menu command / dialog button drives:
 *
 * | dialog | open | confirm | cancel |
 * |---|---|---|---|
 * | Rename note | `handleRenameNote` | `confirmNoteRename` | `cancelNoteRename` |
 * | New note | `handleNewNote` | `confirmNewNote` | `cancelNewNote` |
 * | Delete note | `handleDeleteNote` | `confirmDeleteNote` | `cancelDeleteNote` |
 * | Move note | `handleMoveNote` | `confirmMoveNote` | `cancelMoveNote` |
 *
 * The bodies moved as they were — same `alert()` copy, same `console` lines, same empty-title checks, same
 * order of `notesStore` writes. The two deliberate differences are named here so the diff can be read as a
 * move:
 *
 *  1. **the three note-write requests go onto `NoteService`** (`saveNote` / `renameNote` / `moveNote`) on the
 *     shared `src/api/client.ts`, which is what `docs/P4-PLAN.md` §A means by "each axios site is removed by
 *     the PR that owns it". The URI proof is `src/api/client.test.ts`, which now composes all three; a raw
 *     byte diff or a backend capture pair cannot see which module issues a request (gotcha G27/G44), so that
 *     test is the rung this claim stands on, together with the browser check the walk records.
 *     The `'URL was = … error = …'` strings the network-error dialog shows are kept **verbatim**, prefix
 *     included, because they are the text of a dialog, not a request — the same distinction
 *     `P4.4` recorded for `'/api/notenodes/active'` in `Browse.vue`.
 *  2. **each handler reads the note it is acting on once**, through the editor port, instead of re-reading
 *     `currentNote.value` inside the response callback. For every path the walk can reach the value is
 *     identical (nothing else writes `currentNote` while a note request is in flight); the single read is
 *     what lets the note be typed `Note` rather than re-narrowed four times. The four-part guard each handler
 *     used to spell out (`vditorInstance !== undefined && !== null && currentNote !== null && !== undefined`)
 *     is `editor.openNote()`, answering the note or `null`.
 *
 * `confirmMoveNote` is the exception to (2): its original check was on `currentNote` alone (no editor check),
 * so it keeps reading `editor.currentNote.value` and nothing else.
 */

export interface NoteDialogDeps {
  /** `useUnsavedChangesGuard()`'s `guard` — `handleMoveNote` raised this dialog by hand until now. */
  guard: UnsavedChangesGuard;
  /** The tree: the Move dialog's picked node (`moveTargetNode`) and the New note's parent (`selectedNode`).
   *  Both already live in `treeStore` (`P4.4`), so the dialogs ask the store rather than holding copies —
   *  that is what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The notes table's rows and selection (`P4.4`). Row writes stay here because this is where the request
   *  that answers them is awaited; the store itself keeps no requests. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** Everything the handlers need from the editor: `src/features/note/noteEditorPort.ts`. */
  editor: NoteEditorPort;
  /** `Browse.vue`'s helper: load a node's notes, then open one of its notes through the row path. Used by
   *  the move path (`P4.7` is the other owner of it — the history and attachment jumps use the same two
   *  steps). */
  findAndSelectNode: (nodeKey: string, noteKey: string) => void | Promise<void>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

/**
 * The composer. `Browse.vue` calls this once and destructures 18 names from it (`P4.5` recorded that the list
 * gained nothing and lost nothing); those names now come from two halves, so the merge is the one place the
 * 18 names are counted in a single place — and `useNoteDialogs.test.ts` pins that every name `Browse.vue`
 * destructures really is a key of what this returns. Each half declares its own deps interface listing only the
 * deps its handlers read, and `NoteDialogDeps` satisfies both structurally, so `Browse.vue`'s call is unchanged.
 */
export function useNoteDialogs(deps: NoteDialogDeps) {
  const editHalf = useNoteRenameAndMoveDialogs(deps);
  const rowSetHalf = useNoteNewAndDeleteDialogs(deps);

  return {
    ...editHalf,
    ...rowSetHalf,
  };
}
