import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia, storeToRefs } from 'pinia';
import { toRaw } from 'vue';

import { useEditorStore } from './editorStore';
import type { Note } from '../models/Note';
// Vite `?raw` (the `src/api/client.test.ts` pattern, no `node:fs` — no @types/node in this project): that the
// two editor values LEFT `Browse.vue` and that this store holds STATE ONLY are both claims about source text.
import browseSource from '../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
import editorStoreSource from './editorStore?raw';
import markdownEditorSource from '../features/editor/useMarkdownEditor?raw';
// RE-POINTED 2026-12-21 (the editor split): the save body, which is the one place of this feature that writes the
// baseline through the store ACTION, stands in `../features/editor/noteSave.ts` now.
import noteSaveSource from '../features/editor/noteSave?raw';
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1): the view's setup body - the call that reaches this store through
   `useMarkdownEditor`, and every narration line that named the store - left `BrowseView.vue` for these two files.
   The pins below follow them (RE-POINTED, never dropped, never softened), and the view keeps its 0-pins because the
   point of this file is "the view is empty of the two refs" - a claim that is only true if the file the script
   moved into is empty of them too. */
import compositionSource from '../features/browse/useBrowseComposition?raw';
import dialogViewsSource from '../features/browse/useBrowseDialogViews?raw';

/*
 * P4.6 — the store `docs/P4-PLAN.md` §E.1 / `MASTER_PLAN.md` §8.1 name in the target tree.
 *
 * `Browse.vue` held both values as local refs for the whole P4 run up to this step, which is why
 * `features/note/noteEditorPort.ts` had to declare them as `Ref`s: the note dialogs reached into the view for
 * them. `P4.6` moves them here so the editor composable and the note features can share them without either
 * one owning the other. What is pinned:
 *  - the two initial values (they are what the editor's first build and the "no note open" state depend on);
 *  - the two actions, including the IDENTITY of what is stored: `loadRowContent` stores the row object the
 *    `QTable` is rendering, and `P4.fix-1` (D-2) works only while that identity survives — Pinia hands out a
 *    reactive PROXY of that very object, so identity is checked through `toRaw` (gotcha **G48**);
 *  - that `storeToRefs` and the actions write the SAME slots: `useMarkdownEditor.ts` writes through the refs
 *    (`contentBaseline.value = …`), `loadRowContent` writes through the actions, and the unsaved-changes guard
 *    (D-5, walk step 12) compares the two against each other. If either half wrote a copy, step 12 would stop
 *    asking.
 *
 * Not in this store, and pinned as absent: any request. `notesStore` issues none for the same reason — the
 * caller that owns the error dialogs awaits the request itself (`P4.6`'s save path lives in the composable).
 */

const note = (id: string, overrides: Partial<Note> = {}): Note => ({
  id,
  title: `Note ${id}`,
  content: `content of ${id}`,
  parentNotenodeId: 'parent-1',
  createDate: null,
  active: true,
  revision: 0,
  ...overrides,
});

/** Built from pieces (gotcha **G36**): the Stage-6 axios gate greps `src` for the axios import and must find it
 *  in `src/api/**` only — an assertion spelling the literal out would match its own test file. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('editorStore (the two values Browse.vue used to hold as local refs)', () => {
  it('starts with no note open and an empty baseline', () => {
    const store = useEditorStore();

    expect(store.$id).toBe('editor');
    expect(store.currentNote).toBeNull();
    expect(store.contentBaseline).toBe('');
  });

  it('every caller of useEditorStore() gets the one instance (the note features and the editor share it)', () => {
    expect(useEditorStore()).toBe(useEditorStore());
  });

  it('setCurrentNote stores the row it is given — the SAME object, read through toRaw (G48)', () => {
    const store = useEditorStore();
    const row = note('row-1');

    store.setCurrentNote(row);

    expect(store.currentNote).not.toBeNull();
    expect(toRaw(store.currentNote)).toBe(row);
    expect(store.currentNote!.id).toBe('row-1');
  });

  it('setCurrentNote(null) is the close-the-note write (the delete path)', () => {
    const store = useEditorStore();

    store.setCurrentNote(note('row-2'));
    store.setCurrentNote(null);

    expect(store.currentNote).toBeNull();
  });

  it('setContentBaseline moves the baseline hasContentChanged compares the live editor against', () => {
    const store = useEditorStore();

    store.setContentBaseline('# loaded text');

    expect(store.contentBaseline).toBe('# loaded text');

    store.setContentBaseline('# saved text');

    expect(store.contentBaseline).toBe('# saved text');
  });

  it('storeToRefs writes the same slots the actions write — the composable and the handlers cannot diverge', () => {
    const store = useEditorStore();
    const { currentNote, contentBaseline } = storeToRefs(store);
    const row = note('row-3');

    // ref write -> action-visible (what `buildEditor`'s `after()` and `handleSaveNote` do)
    contentBaseline.value = '# from the ref';
    expect(store.contentBaseline).toBe('# from the ref');

    // action write -> ref-visible (what `loadRowContent` does)
    store.setContentBaseline('# from the action');
    expect(contentBaseline.value).toBe('# from the action');

    store.setCurrentNote(row);
    expect(toRaw(currentNote.value)).toBe(row);

    currentNote.value = null;
    expect(store.currentNote).toBeNull();
  });
});

describe('the shape of the move (what a gate cannot see)', () => {
  it('the two refs are gone from Browse.vue - and gone from the two files its setup moved into', () => {
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(source).not.toContain('const currentNote = ref(');
      expect(source).not.toContain('const vditorContent = ref(');
    }
    /* RE-POINTED by `P4.collapse-2h`, not dropped and not softened. Named honestly: this needle is the NARRATION
       that travelled with the code it explains - in the 746-line tree it matched the view's own comment (the view
       has never imported this store since `P4.6`), and it now matches the same sentence in the composition. The
       IMPORT-shaped proof of the same fact is the line below, which was already the strong half of this pin. */
    expect(compositionSource).toContain('src/stores/editorStore.ts');
    expect(markdownEditorSource).toContain("import { useEditorStore } from '../../stores/editorStore';");
    expect(editorStoreSource).toContain("defineStore('editor'");
    expect(editorStoreSource).toContain('currentNote: null');
    expect(editorStoreSource).toContain("contentBaseline: ''");
  });

  it('the composable reads them through storeToRefs — it does not keep a private copy', () => {
    expect(markdownEditorSource).toContain('const { currentNote, contentBaseline } = storeToRefs(editorStore);');
    expect(markdownEditorSource).toContain('editorStore.setCurrentNote(rowData);');
    /* RE-POINTED 2026-12-21 (the editor split): the save's baseline write is spelled the same and reads `./noteSave.ts`
       now -- that file calls `useEditorStore()` + `storeToRefs` for itself, which is the claim of this row: the store is
       reached through the same two doors in every file of this feature, and no file keeps a private copy. */
    expect(noteSaveSource).toContain('const { contentBaseline } = storeToRefs(editorStore);');
    expect(noteSaveSource).toContain('editorStore.setContentBaseline(liveValue);');
  });

  it('this store issues no request: state only, like stores/notesStore.ts', () => {
    expect(editorStoreSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(editorStoreSource).not.toContain('../api/client');
    expect(editorStoreSource).not.toContain('api/endpoints');
  });
});
