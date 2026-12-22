import { defineStore } from 'pinia';

/** STATE ONLY (like `uiStore`, `treeStore`, `notesStore`): no request, no dialog, no `Notify`. The writer that asks
 * the backend and fills these four names is `src/features/trash/useTrashPanel.ts`. Pinned 2026-10-26
 * (`docs/P5-PLAN.md` item 21): the two "show deleted" ticks and the two sentences a refused restore answers with.
 *
 * A STORE because each name is read and written in more than one place: the two ticks belong to two panels
 * (`TreePanel.vue`, `NotesPanel.vue`), the two restores to two wiring files (`useBrowseTreeWiring.ts`,
 * `useBrowseRowWiring.ts`); threading them as props/emits through both layouts does not fit the 249-line budgets
 * of `useBrowseComposition.ts` and `DesktopLayout.vue`.
 *
 * TWO TICKS, not one: a folder shown because its tick is on and a note shown because its tick is on are two different
 * requests (`GET /notenodes/inactive`, `GET /notes/inactive`), and one flag would tie two panels that are not tied.
 *
 * TWO refusal names, not one: a folder's reason must never print under a note's heading. Ask 27 (2026-10-28: "I want
 * a dialog with the message, I don't want that under the history") moved WHERE the sentences are read - one dialog
 * shape, `RestoreRefusalDialog.vue`, mounted twice in `BrowseOtherDialogs.vue`, opening on the empty-to-sentence
 * transition - and changed nothing about who writes them. A sentence can sit here after the dialog closes; that is
 * the ruling's shape, not a leak: closing is Quasar's own `v-close-popup`, and a second way to wipe the names would
 * be a second owner of them (decision D26 rule 2; `clearRefusals` went with the trash dialog on 2026-10-27). The
 * value is "the last answer that attempt got"; the next one is the only thing that reads it as a sentence to show.
 */
export interface TrashState {
  /** The tree panel's tick. Both walks are asked on every load since 2026-10-27; the flag decides which one the tree
   * is built out of: `true` = the active walk AND `GET /notenodes/inactive`; `false` = the active walk alone, exactly
   * as the tree was before this piece. */
  showDeletedFolders: boolean;
  /** The notes panel's tick, its twin: `true` adds the node's soft deleted rows to its live rows. Which rows are
   * soft deleted is the row's own flag. */
  showDeletedNotes: boolean;
  /** The sentence the last refused FOLDER restore answered with, read out of `detail`, verbatim. Empty when the last
   * attempt was accepted or nothing has been refused yet. Read by ONE place since ask 27 (2026-10-28):
   * `BrowseOtherDialogs.vue` hands it to a `RestoreRefusalDialog` that opens when it stops being empty. */
  folderRestoreRefusal: string;
  /** The same for a note, same reader, same dialog. */
  noteRestoreRefusal: string;
}

export const useTrashStore = defineStore('trash', {
  state: (): TrashState => ({
    showDeletedFolders: false,
    showDeletedNotes: false,
    folderRestoreRefusal: '',
    noteRestoreRefusal: '',
  }),

  actions: {
    /** One writer per name, so a tick has exactly one owner and a panel cannot hold a private copy of it. */
    setShowDeletedFolders(value: boolean) {
      this.showDeletedFolders = value;
    },

    setShowDeletedNotes(value: boolean) {
      this.showDeletedNotes = value;
    },

    /** A refusal cannot outlive the attempt that wrote it: every restore clears its own sentence BEFORE the request
     * goes out (`useTrashPanel.ts`'s two restores each do it in their own name), and the dialog re-arms only on the
     * empty-to-sentence transition. There is no `clearRefusals` action: it left with the trash dialog on 2026-10-27 -
     * a second way to wipe the same two names would be a second owner of them (decision D26 rule 2). */
    setFolderRestoreRefusal(sentence: string) {
      this.folderRestoreRefusal = sentence;
    },

    setNoteRestoreRefusal(sentence: string) {
      this.noteRestoreRefusal = sentence;
    },
  },
});
