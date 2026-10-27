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
 * Threading four names through both layouts - each one prop, each one emit, twice - is what the composition cannot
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
 * WHY THE REFUSALS ARE TWO NAMES AND NOT ONE. Ruling (e)1 says the 409 is allowed to come back and its own sentence
 * is shown "where the click lands". A click on a deleted folder lands in the tree panel and a click on a deleted row
 * lands in the notes panel, and each of them has to see the sentence that belongs to its own attempt - one shared
 * name would show a folder's refusal above the notes table.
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
   *  attempt was accepted or when nothing has been refused yet. */
  folderRestoreRefusal: string;
  /** The same for a note. */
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
     *  it, and a second way to wipe the same two names would be a second owner of them (decision D26 rule 2). */
    setFolderRestoreRefusal(sentence: string) {
      this.folderRestoreRefusal = sentence;
    },

    setNoteRestoreRefusal(sentence: string) {
      this.noteRestoreRefusal = sentence;
    },
  },
});
