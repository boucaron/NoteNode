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
// RE-POINTED 2026-12-21 (the editor split): the save - its baseline write and its own `useEditorStore()` +
// `storeToRefs` read - stands in `../features/editor/noteSave.ts` now.
import noteSaveSource from '../features/editor/noteSave?raw';
/* P4.collapse-2h: the view's setup body - the call that reaches this store, and the narration naming it - left
   `BrowseView.vue` for these two files, and the pins follow. The view keeps its 0-pins because the point of this
   file is "the view is empty of the two refs" - a claim that is only true if the file the script moved into is
   empty of them too. */
import compositionSource from '../features/browse/useBrowseComposition?raw';
import dialogViewsSource from '../features/browse/useBrowseDialogViews?raw';

/*
 * P4.6 (docs/P4-PLAN.md §E.1) — the store holding the two values `Browse.vue` kept as local refs. The note
 * dialogs reached into the view for them (`noteEditorPort.ts`'s `Ref`s), so sharing them needs state neither
 * feature owns. What is pinned, and to what:
 *  - the two initial values `currentNote: null` and `contentBaseline: ''` - what the editor's first build and
 *    the "no note open" state start from;
 *  - the IDENTITY of what an action stores: `loadRowContent` stores the row object the `QTable` renders, and
 *    `P4.fix-1` (D-2) holds only while that identity survives - Pinia hands out a reactive PROXY of it, so
 *    `toBe` is answered through `toRaw` (gotcha **G48**);
 *  - that `storeToRefs` and the actions write the SAME slots: the composable writes `contentBaseline.value`,
 *    `loadRowContent` and the save write the actions, and the unsaved-changes guard (D-5) compares the two - a
 *    copy on either side would stop the guard asking;
 *  - 0 request, pinned as absent: the caller that owns the error dialogs awaits the request itself (the save
 *    path lives in the composable), the same reason `notesStore` issues none.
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
 *  in `src/api/**` only - an assertion spelling the literal out would match this file. */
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

    // ref write -> action-visible (`buildEditor`'s `after()`, `writeContent`)
    contentBaseline.value = '# from the ref';
    expect(store.contentBaseline).toBe('# from the ref');

    // action write -> ref-visible (`loadRowContent`, the save)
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
       that travelled with the code it explains - it matched the view's own comment (`BrowseView.vue` has never
       imported this store since `P4.6`) and now matches the same sentence in the composition. The import-shaped
       proof below is the strong half of the same fact. */
    expect(compositionSource).toContain('src/stores/editorStore.ts');
    expect(markdownEditorSource).toContain("import { useEditorStore } from '../../stores/editorStore';");
    expect(editorStoreSource).toContain("defineStore('editor'");
    expect(editorStoreSource).toContain('currentNote: null');
    expect(editorStoreSource).toContain("contentBaseline: ''");
  });

  it('the composable reads them through storeToRefs — it does not keep a private copy', () => {
    expect(markdownEditorSource).toContain('const { currentNote, contentBaseline } = storeToRefs(editorStore);');
    expect(markdownEditorSource).toContain('editorStore.setCurrentNote(rowData);');
    /* RE-POINTED 2026-12-21 (the editor split): the save's baseline write reads `./noteSave.ts` now, spelled the
       same. That file opens `useEditorStore()` + `storeToRefs` for itself - the claim of this row: every file of
       this feature reaches the store through those two doors and none keeps a private copy. */
    expect(noteSaveSource).toContain('const { contentBaseline } = storeToRefs(editorStore);');
    expect(noteSaveSource).toContain('editorStore.setContentBaseline(liveValue);');
  });

  it('this store issues no request: state only, like stores/notesStore.ts', () => {
    expect(editorStoreSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(editorStoreSource).not.toContain('../api/client');
    expect(editorStoreSource).not.toContain('api/endpoints');
  });
});
