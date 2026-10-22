import type { Ref } from 'vue';

import type { Note } from '../../models/Note';

/**
 * P4.5 — what the note features need from the editor, declared by the **consumer**, not by the editor.
 *
 * `P4.5` moves the note dialogs out of `Browse.vue`, and every one of them reaches past the dialog into the
 * live editor: `handleRenameNote` / `handleDeleteNote` / `handleMoveNote` only open their dialog when a note
 * is actually on screen, `confirmNewNote` writes the created note into the editor, `confirmDeleteNote` clears
 * it, and `confirmNoteRename` patches the row carrying the editor's current baseline ("we can rename before
 * saving", the original comment). Those refs — `vditorInstance`, `vditorContent`, `currentNote` — are the
 * editor's and `P4.6` owns them (`features/editor/useMarkdownEditor.ts` + `editorStore.ts`). So this file
 * names the four things it needs and nothing else, and `Browse.vue` supplies them from the refs it still
 * holds. When `P4.6` moves the editor, this interface is the seam it plugs into; no handler body changes.
 */
export interface NoteEditorPort {
  /** `Browse.vue`'s `currentNote` — the note whose text is on screen. Written by the new-note path (the row
   *  the backend created) and cleared by the delete path. */
  currentNote: Ref<Note | null>;

  /** `Browse.vue`'s `vditorContent` — the content the editor was last loaded with or last saved, i.e. the
   *  baseline `hasContentChanged()` compares the live editor against. */
  contentBaseline: Ref<string>;

  /**
   * The four-part check every note handler in `Browse.vue` spelled out —
   * `vditorInstance !== undefined && !== null && currentNote !== null && !== undefined` — answered once, as
   * the note itself or `null`. A handler that gets a note back has therefore already passed the same gate it
   * used to write inline, and it does not have to re-check it.
   */
  openNote(): Note | null;

  /** `setValue(content)` and re-read the value back into the baseline — the pair `confirmNewNote` and
   *  `confirmDeleteNote` wrote by hand (`''` for the delete path). */
  writeContent(content: string): void;

  /** Put a row's content into the editor and make that row the note being edited (`Browse.vue`'s
   *  `loadRowContent`, which `P4.6` moves behind this port with the rest of the editor). */
  loadRowContent(row: Note): void;
}
