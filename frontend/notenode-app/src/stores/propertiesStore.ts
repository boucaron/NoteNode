import { defineStore } from 'pinia';

import type { Note } from '../models/Note';
import type { NoteNode } from '../models/NoteNode';

/**
 * THE ONE SUBJECT THE `Properties` DIALOG SHOWS, added 2026-10-30 on your word "1 both"
 * (docs/P5-PLAN.md section 2 item 28, the piece "EVERY WRITE NAMES ITS CALLER": the folder list was ruled to carry the
 * detailed who-and-when in its hover text AND in a `Properties` menu entry, and your answer to "the Note group too?"
 * was "both"). One store because one name needs one owner (decision D26 rule 2) and because the dialog that reads it is
 * mounted ONCE while the panels that would otherwise own it are mounted TWICE - the measured reason
 * `src/components/RestoreRefusalDialog.vue` is mounted in `src/components/BrowseOtherDialogs.vue` and not inside
 * `TreePanel.vue` / `NotesPanel.vue` (`DesktopLayout.vue` and `MobileLayout.vue` are both in the DOM, hidden from each
 * other by CSS only, and a Quasar dialog is teleported out to a node beside `body`). A dialog opened from a panel would
 * answer one menu entry with two dialogs.
 *
 * WHAT IS STORED IS A REFERENCE TO THE ROW, NOT A COPY OF IT, and that is a decision worth stating. `Note` rows are the
 * very objects `src/stores/notesStore.ts` renders and patches in place (`patchRow` / `Object.assign`, D-2), and a folder
 * row is the same `NoteNode` object the tree and its index share (`src/models/TreeNode.ts`, defect D-1 closed that way
 * in P4.4). Copying the fields into this store would make the dialog show the row as it was when the entry was clicked,
 * through a rename or a save that happened while it was open. Holding the reference means the dialog and the table can
 * never disagree - which is the whole point of a screen whose job is to say what the row carries.
 *
 * `null` MEANS NOTHING WAS ASKED FOR, and it is also the close: `src/components/PropertiesDialog.vue` opens when a
 * subject arrives and writes `null` when it closes. There is no second `visible` boolean, because two names for one
 * fact is the pair that drifts (the same reason this store has no `closeProperties` twin of a `showProperties` pair -
 * the dialog's own close writes the one name).
 *
 * NOTHING HERE DECIDES WHAT THE WORDS LOOK LIKE. The name and the moment are printed through
 * `src/features/changeAttribution/changeLabels.ts` (`nobody` / `never`), which the note list, a folder row's hover text
 * and the History window's restore line use too. This store holds a subject; it does not hold sentences.
 */
export interface PropertiesSubject {
  /** Which group's entry opened the dialog, and which model the row is. Printed, not guessed: the two groups can be
   *  asked about the same underlying selection, and a dialog that said "Folder" over a note row would be a lie. */
  kind: 'note' | 'folder';
  /** The row itself - `Note` for a note, `NoteNode` for a folder. Read, never written, by the dialog. */
  row: Note | NoteNode;
}

export interface PropertiesState {
  subject: PropertiesSubject | null;
}

export const usePropertiesStore = defineStore('properties', {
  state: (): PropertiesState => ({
    subject: null,
  }),

  actions: {
    /** The `Note` group's entry. A row with no identifier is refused here as well as upstream: the dialog would have
     *  nothing to name, and `Note.id` is typed `string | null` precisely because such a row exists in this app. */
    openNoteProperties(note: Note | undefined) {
      if (!note || note.id === null) {
        this.subject = null;
        return;
      }

      this.subject = { kind: 'note', row: note };
    },

    /** The `Node` group's entry, the same rule on the tree's own handle (`treeStore.selectedNode` is a getter over the
     *  index, so the row it hands is the row the tree renders). */
    openFolderProperties(node: NoteNode | undefined | null) {
      if (!node || node.id === null) {
        this.subject = null;
        return;
      }

      this.subject = { kind: 'folder', row: node };
    },

    /** The dialog's close, and the ONLY way this name is cleared by a person: Quasar's own close popup calls it, so the
     *  subject and the open state cannot be out of step with each other. */
    closeProperties() {
      this.subject = null;
    },
  },
});
