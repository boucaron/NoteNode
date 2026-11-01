import { defineStore } from 'pinia';

/**
 * THE TWO "SHOW DELETED" TICKS AND THE TWO SENTENCES A REFUSED RESTORE ANSWERED (2026-10-26,
 * `docs/P5-PLAN.md` item 21, your word: "I want to add a checkbox for both the node panel and the note panel to show
 * deleted item"). Like `uiStore`, `treeStore` and `notesStore`, this file holds STATE and nothing else - no request,
 * no dialog, no `Notify`. `src/features/trash/useTrashPanel.ts` is the half that asks the backend for something and
 * writes what the backend answered into these four names.
 *
 * WHY A STORE AND NOT A NAME THREADED THROUGH THE PANELS. The two ticks belong to two different panels
 * (`src/components/TreePanel.vue` and `src/components/NotesPanel.vue`) and the two restore paths belong to two
 * different wiring files (`src/features/browse/useBrowseTreeWiring.ts` and `src/features/browse/useBrowseRowWiring.ts`).
 * Threading the names through both layouts - each one prop, each one emit, twice - is what the composition cannot
 * pay for: `useBrowseComposition.ts` measures 249 lines with one line of headroom, and `DesktopLayout.vue` measures
 * 249 the same way. A store is the shape this repo already uses when a name is read in more than one place and
 * written in more than one place: one owner, read by whoever needs it. `src/features/history/FolderHistoryPane.vue`
 * reads `src/stores/treeStore.ts` from inside a component for exactly this reason, and `src/views/BrowseView.vue`
 * writes a store ref straight out of its markup (`selectedKey = $event`).
 *
 * WHY THE TWO TICKS ARE TWO NAMES AND NOT ONE. You asked for a checkbox in each panel. A folder shown because its
 * tick is on and a note shown because its tick is on are two different requests (`GET /notenodes/inactive` and
 * `GET /notes/inactive`), and one flag would tie two panels that are not tied: today the notes table follows the
 * tree's selection and the tree does not follow the notes table.
 *
 * WHY THE REFUSALS ARE STILL TWO NAMES AND NOT ONE (re-typed 2026-10-28 by ask 27, which moved WHERE they are read and
 * changed nothing about who writes them). Ruling (e)1 of 2026-10-26 allowed the 409 back and asked for its own sentence;
 * your word of 2026-10-28 decided HOW it is read out - "I want a dialog with the message, I don't want that under the
 * history" - and the two caption lines under the panels became one dialog shape, `src/components/RestoreRefusalDialog.vue`,
 * mounted twice in `src/components/BrowseOtherDialogs.vue`: one fed by `noteRestoreRefusal`, one by
 * `folderRestoreRefusal`. A note refusal re-arms the first and a folder refusal the second, so a folder's reason is
 * never printed under a note's heading and the two attempts keep their own account. The pair is NOT threaded through
 * the panels any more: since this ask neither panel reads either name (the panels read their own tick and nothing
 * else), and the one writer is unchanged - `useTrashPanel.ts`'s two restores, each clearing its own name before the
 * request goes out.
 *
 * ONE SENTENCE CAN SIT HERE AFTER ITS DIALOG CLOSES, and that is the ruling's shape, not a leak: closing the dialog is
 * Quasar's own `v-close-popup`, which changes nothing in this state, and a second way to wipe the same two names would
 * be a second owner of them (decision D26 rule 2, and the reason `clearRefusals` went with the trash dialog on
 * 2026-10-27). The value is "the last answer that attempt got", and the only thing that reads it as a sentence to show
 * is the arrival of the next one.
 */
export interface TrashState {
  /** The tree panel's tick. BOTH walks are asked on every load since 2026-10-27; this flag decides which of them the
   *  tree is built out of. `true` = the active walk AND `GET /notenodes/inactive`; `false` = the active walk alone,
   *  exactly as the tree was before this piece. */
  showDeletedFolders: boolean;
  /** The notes panel's tick, its twin: both note lists are asked on every load, and this flag decides what the table
   *  shows. `true` = the node's own live rows AND that node's soft deleted rows; `false` = the node's own live rows,
   *  as they have been since the tree/notes join existed. Which rows are soft deleted is the row's own flag. */
  showDeletedNotes: boolean;
  /** The sentence the last refused FOLDER restore answered with, read out of `detail`, verbatim. Empty when the last
   *  attempt was accepted or when nothing has been refused yet. Since ask 27 (2026-10-28) it is read by ONE place:
   *  `src/components/BrowseOtherDialogs.vue`, which hands it to a `RestoreRefusalDialog` that opens when it stops being
   *  empty. No panel reads it and no panel prints it. */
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
     *  goes out (`useTrashPanel.ts`'s two restores each do it in their own name), which is what the shipped trash dialog
     *  did on a re-read and what the panels that replaced it keep doing through the attempt itself. A `clearRefusals`
     *  action - the pair of writes the dialog's `loadTrash` made - left with the dialog on 2026-10-27: no host writes
     *  it, and a second way to wipe the same two names would be a second owner of them (decision D26 rule 2). Ask 27's
     *  dialog depends on exactly this clearing: an already refused row restored a second time answers the same sentence,
     *  and only the empty-to-sentence transition re-arms the dialog that prints it. */
    setFolderRestoreRefusal(sentence: string) {
      this.folderRestoreRefusal = sentence;
    },

    setNoteRestoreRefusal(sentence: string) {
      this.noteRestoreRefusal = sentence;
    },
  },
});
