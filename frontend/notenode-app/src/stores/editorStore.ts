import { defineStore } from 'pinia';

import type { Note } from '../models/Note';

/**
 * P4.6 (docs/P4-PLAN.md §E.1, `MASTER_PLAN.md` §8.1 names `stores/editorStore.ts` in the target tree) —
 * the state the editor keeps between actions.
 *
 * `Browse.vue` held both of these as local `ref`s (`currentNote` and `vditorContent`) for the whole P4 run up
 * to this step, which is why `features/note/noteEditorPort.ts` had to declare them as `Ref`s: the note
 * dialogs reached into the view for them. They move here unchanged, under the same rule `stores/uiStore.ts`
 * writes down for the theme and `stores/notesStore.ts` for the rows — **state only**. The live `Vditor`
 * instance is NOT in this store: `uiStore`'s own header says keeping such hooks here "would put an editor
 * dependency in a store", and `useMarkdownEditor.ts` keeps the instance in a `ref<Vditor | null>` exactly as
 * `Browse.vue` did, so nothing about how deep the reactive proxies go changes.
 *
 * What each field means is the definition `noteEditorPort.ts` already gives, kept verbatim in spirit:
 *  - `currentNote` — the note whose text is on screen (`Browse.vue`'s `currentNote`), written by
 *    `loadRowContent`, by the new-note path and cleared by the delete path;
 *  - `contentBaseline` — `Browse.vue`'s `vditorContent`: the content the editor was last **loaded with or
 *    last saved**, i.e. the baseline `hasContentChanged()` compares the live editor against. It is re-set by
 *    a first build, by `loadRowContent`, by `writeContent` and by a successful save — and deliberately NOT by
 *    a rebuild after the 768 px crossing (`P4.fix-2`, walk step 20), because re-baselining there would make an
 *    unsaved edit look saved and switch off the unsaved-changes guard (walk step 12, **D-5**).
 *
 * No request is issued here, for the same reason `notesStore` issues none: the caller that owns the
 * error dialogs awaits the request itself (`P4.6`'s save path lives in `useMarkdownEditor.ts`).
 */
export interface EditorState {
  /** `Browse.vue`'s `currentNote` — the note on screen, `null` when none is open. Initialised to `null`,
   *  which is what `P4.5` made the local ref (`ref<Note | null>(null)`). */
  currentNote: Note | null;
  /** `Browse.vue`'s `vditorContent` — the saved-or-loaded baseline. Initialised to `''`, and the first
   *  editor build replaces it (see `useMarkdownEditor.ts`'s `after()` + `resetContentBaseline`). */
  contentBaseline: string;
}

export const useEditorStore = defineStore('editor', {
  state: (): EditorState => ({
    currentNote: null,
    contentBaseline: '',
  }),

  actions: {
    setCurrentNote(note: Note | null) {
      this.currentNote = note;
    },

    setContentBaseline(content: string) {
      this.contentBaseline = content;
    },
  },
});
