import { describe, it, expect } from 'vitest';

import { isEditorDirty, savePayloadFor } from './useMarkdownEditor';
import type { Note } from '../../models/Note';
// Vite `?raw` imports (the `src/api/client.test.ts` pattern, no `node:fs` — no @types/node here): "the editor
// left the view" is a claim about SOURCE TEXT, and `P4.6` is exactly the kind of move every gate stays green
// through — the request moved to `NoteService`, the mount moved to the composable, and none of that is visible
// to typecheck / lint / build / format:check / the backend capture pair.
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
import markdownEditorSource from './useMarkdownEditor?raw';
import vditorConfigSource from './vditorConfig?raw';
import editorStoreSource from '../../stores/editorStore?raw';
import mainSource from '../../main?raw';
// Re-pointed by P4.7: `HistoryDialog.vue` is `features/history/HistoryDialog.vue` now (git mv), and the vditor
// stylesheet site it owned travelled with the code that builds the instance - to `useHistoryPreview.ts`.
import historyDialogSource from '../history/HistoryDialog.vue?raw';
import historyPreviewSource from '../history/useHistoryPreview?raw';
import attachmentsSource from '../attachments/useAttachments?raw';

/*
 * P4.6 — what this file pins, and on which rung (gotcha **G46**).
 *
 * Two of the four things `docs/P4-PLAN.md` §E.1's `P4.6` row names became PURE and are driven as data: the
 * save payload (`savePayloadFor` — the six fields `POST /notes` carries, in the order `Browse.vue` built them,
 * because `notesStore.patchRow` merges that object into the row) and the dirty test (`isEditorDirty` — the one
 * function behind both spellings the view used: `hasContentChanged()` compared `!==`, the save path compared
 * `===`). That is the §B "(tests)" rule ("each PR adds a unit test for whatever became pure") and the
 * `useLayoutPanels.ts` P4.2 pattern the plan points at.
 *
 * The rest is the SHAPE of the move, read out of the source text: `Browse.vue` no longer owns the instance, the
 * mount, the 768 px rebuild watcher, the toolbars, the SVG glyphs or the axios import — and `useMarkdownEditor.ts`
 * now owns them, including the one line that keeps walk step 12 (defect **D-5**) alive: a rebuild after the
 * layout crossing must NOT re-baseline the content, or an unsaved edit would look saved and the
 * "Unsaved Changes / Discard" guard would switch off after a resize (`P4.fix-2`'s rule, re-quoted there).
 *
 * What this file is NOT: a proof of what Vditor renders or of what a save does to the network. Those rungs are
 * the `P4.6` browser check (owed to the user before this step is committed) and `src/api/client.test.ts`, which
 * composes the `POST /notes` URI on the real client.
 */

/** Built from pieces (gotcha **G36**): the Stage-6 axios gate greps `src` for the axios import and must find it
 *  in `src/api/**` only, so an assertion that spelled the literal out would match its own test file. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";
const AXIOS_CALL_TEXT = ['axios', '.post('].join('');
const VDITOR_IMPORT_TEXT = ['import Vditor ', "from 'vditor';"].join('');
const VDITOR_CSS_IMPORT_TEXT = ['import ', "'vditor/dist/index.css'"].join('');

/** G48: `?raw` text is counted with `split`, never with `new RegExp` — a literal carrying `$` `(` `)` matches
 *  nothing and every count then reads 0. */
const count = (source: string, needle: string) => source.split(needle).length - 1;
const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

const note = (overrides: Partial<Note> = {}): Note => ({
  id: 'note-1',
  title: 'P46 title',
  content: 'loaded body',
  parentNotenodeId: 'parent-1',
  createDate: '2026-10-18T10:00:00.000Z',
  active: true,
  ...overrides,
});

/** The names `useMarkdownEditor` returns, in order — and `Browse.vue`'s destructure has to match them exactly,
 *  or the view stops compiling (gotcha **G39**'s `TS18004`, the trap the final collapse walks into). */
const EDITOR_NAMES = [
  'currentNote',
  'editor',
  'handleSaveNote',
  'hasContentChanged',
  'loadRowContent',
  'insertValue',
  'setEditorTheme',
];

/** The names a consumer destructures out of `const { … } = callName({ … })`, read out of the CONSUMER's text —
 *  the side a dropped name would break (the `useNoteDialogs.test.ts` idiom, `P4.5b`). */
const destructureNames = (source: string, callName: string) => {
  const callAt = source.indexOf(`${callName}({`);
  const open = source.lastIndexOf('const {', callAt);
  const close = source.indexOf('}', open);

  if (callAt < 0 || open < 0 || close < 0) {
    throw new Error(`no \`const { … } = ${callName}({ … })\` block in the source`);
  }

  return source
    .slice(open + 'const {'.length, close)
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
};

describe('savePayloadFor (the body of the POST that P4.6 moved onto NoteService)', () => {
  it('carries the six fields in the order Browse.vue built them', () => {
    expect(Object.keys(savePayloadFor(note(), 'new body'))).toEqual([
      'id',
      'title',
      'content',
      'createDate',
      'parentNotenodeId',
      'active',
    ]);
  });

  it('replaces ONLY the content — the row `patchRow` merges must keep the rest of the note', () => {
    const source = note({ title: 'keep me', parentNotenodeId: 'p-9', active: false, createDate: null });
    const payload = savePayloadFor(source, 'new body');

    expect(payload).toEqual({
      id: 'note-1',
      title: 'keep me',
      content: 'new body',
      createDate: null,
      parentNotenodeId: 'p-9',
      active: false,
    });
  });

  it('builds a NEW object: the row object the QTable is rendering is not written to here', () => {
    const source = note();

    expect(savePayloadFor(source, 'edited')).not.toBe(source);
    expect(source.content).toBe('loaded body');
  });
});

describe('isEditorDirty (the one comparison behind hasContentChanged AND the save path)', () => {
  it('an unchanged editor is not dirty (the save path skipped on ===, the guard on !==)', () => {
    expect(isEditorDirty('# loaded', '# loaded')).toBe(false);
    expect(isEditorDirty('', '')).toBe(false);
  });

  it('a changed editor is dirty', () => {
    expect(isEditorDirty('# loaded', '# edited')).toBe(true);
    expect(isEditorDirty('# loaded', '')).toBe(true);
  });

  it('no live value (no instance yet) counts as dirty, exactly as the optional-chain did', () => {
    expect(isEditorDirty('# loaded', undefined)).toBe(true);
    expect(isEditorDirty('', undefined)).toBe(true);
  });
});

describe('Browse.vue no longer owns the editor (the P4.6 move, as source text)', () => {
  it('the instance, the mount, the builder and the two accessors are gone from the view', () => {
    for (const declaration of [
      'const vditorInstance = ref(',
      'const vditorContent = ref(',
      'let buildEditor',
      'const buildEditor = ',
      'getVDitorContent',
      'setVDitorContent',
      'toolbarConfig',
      'const desktopToolbar = [',
      'const mobileToolbar = [',
      'new Vditor(editorContainerId(',
      'watch(isMobileLayout,',
    ]) {
      expect(browseSource, declaration).not.toContain(declaration);
    }
  });

  it('the view imports neither vditor nor the vditor stylesheet nor axios', () => {
    expect(browseSource).not.toContain(VDITOR_IMPORT_TEXT);
    expect(browseSource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(browseSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(browseSource).not.toContain(AXIOS_CALL_TEXT);
    expect(browseSource).not.toContain('NoteEditorPort');
    expect(count(browseSource, '<svg')).toBe(0);
  });

  it('...because it asks the composable for them, and the names match the composable return exactly (G39)', () => {
    expect(markdownEditorSource).toContain(`return { ${EDITOR_NAMES.join(', ')} };`);
    expect(destructureNames(browseSource, 'useMarkdownEditor')).toEqual(EDITOR_NAMES);

    // the two dep sites that used to spell the port out (`editor: noteEditor`) are shorthands now
    expect(browseSource).not.toContain('editor: noteEditor');
    /* RE-POINTED by `P4.collapse-2g`, not deleted and not softened: these two call shapes carried SIX leading
       spaces because both calls sat inside `setup()`. `2g` de-indented the whole body by four, so the same two
       multi-line needles are re-typed at the new indentation - the call, the order of its deps and the closing `});`
       are unchanged, and they are still counted as one contiguous block (G50: a call is not a comment). */
    expect(browseSource).toContain(
      ['useNoteRowSelection({', '  notesStore,', '  guard,', '  editor,', '});'].join('\n'),
    );
    expect(browseSource).toContain(
      ['useNoteDialogs({', '  guard,', '  treeStore,', '  notesStore,', '  editor,'].join('\n'),
    );
  });

  it('the guard wiring `P4.5` merged is untouched, and its inputs now come from the composable', () => {
    expect(browseSource).toContain('useUnsavedChangesGuard({ $q, hasContentChanged })');
    expect(browseSource).toContain('const { guard } = useUnsavedChangesGuard');
  });

  it('the two thunks P4.6 had to pass (both handlers are declared further down the setup) are there', () => {
    expect(browseSource).toContain('setEditorTheme: (theme) => setEditorTheme(theme),');
    expect(browseSource).toContain('showNetworkError: (msg) => showNetworkErrorDialog(msg),');
    expect(browseSource).toContain('showAttachments: () => showAttachmentDialog(),');
  });

  /* Re-pointed by P4.7 (never softened): the Insert literals left `Browse.vue` with the handler that owns them,
     so they are read in `src/features/attachments/useAttachments.ts` - the file `Browse.vue` now hands
     `insertValue` to. The `render` flag is the part that must survive the move: `true` for an image link, `false`
     for a plain one, exactly as `vditorConfig.ts`'s `markdownLinkFor` does for an uploaded file. */
  it('the attachment dialog Insert still reaches the editor through the composable’s hook (P4.7 moved the handler, the binding stayed)', () => {
    // the NAME is still bound in the template and still returned (G39's TS18004 is what happens if it is
    // dropped); what moved is the handler body, so the view no longer defines it and no longer spells the
    // Markdown out
    expect(browseSource).not.toContain('const insertDialogAttachment = ');
    expect(browseSource).toContain('insertDialogAttachment,');
    expect(browseSource).toContain('insertValue,');

    for (const literal of [
      'insertValue(`![${response.filename}]' + '(/api/attachments/download/${response.sha256Signature})`, true);',
      'insertValue(`[${response.filename}]' + '(/api/attachments/download/${response.sha256Signature})`, false);',
    ]) {
      expect(attachmentsSource).toContain(literal);
      expect(browseSource).not.toContain(literal);
    }
  });
});

describe('what the composable now owns (the same lines, read where they live)', () => {
  it('the instance, the container choice and the mount', () => {
    expect(markdownEditorSource).toContain(VDITOR_IMPORT_TEXT);
    expect(markdownEditorSource).toContain('new Vditor(editorContainerId(isMobile), {');
    expect(markdownEditorSource).toContain("buildEditor({ isMobile: isMobileLayout.value, initialValue: '# Loading'");
    expect(markdownEditorSource).toContain('onMounted(() => {');
    expect(markdownEditorSource).toContain('resetContentBaseline: true');
  });

  it('P4.fix-2 768px rebuild: it carries the live text over and refuses to re-baseline (that keeps step 12 alive)', () => {
    expect(markdownEditorSource).toContain('watch(isMobileLayout,');
    expect(markdownEditorSource).toContain('resetContentBaseline: false');
    expect(markdownEditorSource).toContain('if (resetContentBaseline) {');
    expect(markdownEditorSource).toContain('vditorInstance.value?.destroy();');
    expect(markdownEditorSource).toContain('console.log(\n      `layout crossed 768px:');
  });

  it('the save is a NoteService call on the shared client; the /api string left in this file is dialog text', () => {
    expect(markdownEditorSource).toContain('NoteService.saveNote(payload)');
    expect(markdownEditorSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(markdownEditorSource).not.toContain(AXIOS_CALL_TEXT);
    expect(markdownEditorSource).toContain("const url = '/api/notes';");
    expect(markdownEditorSource).toContain("deps.showNetworkError('URL was = ' + url + ' error = ' + error);");
    expect(markdownEditorSource).toContain("message: 'Note saved successfully!'");
    expect(markdownEditorSource).toContain("console.warn('handleSave() - still the same content - skipping');");
  });

  it('the toolbars and the upload hooks come from vditorConfig, and the insert keeps the render flag', () => {
    expect(markdownEditorSource).toContain(
      'toolbar: isMobile ? mobileToolbar(toolbarHandlers) : desktopToolbar(toolbarHandlers)',
    );
    expect(markdownEditorSource).toContain('success: uploadSuccess(insertMarkdown)');
    expect(markdownEditorSource).toContain('error: uploadFailure');
    expect(markdownEditorSource).toContain('vditorInstance.value?.insertValue(markdown, render);');
    expect(markdownEditorSource).toContain('vditorInstance.value?.insertValue(markdown);');
    expect(markdownEditorSource).toContain('vditorInstance.value?.setTheme(theme);');
  });

  it('the baseline writes are the four Browse.vue used (first build, loadRowContent, writeContent, save)', () => {
    // two through the ref (the first build's `after()`, `writeContent`), two through the store action
    // (`loadRowContent`, `handleSaveNote`) — four in total, and none of them in the layout watcher
    expect(count(markdownEditorSource, 'contentBaseline.value =')).toBe(2);
    expect(count(markdownEditorSource, 'editorStore.setContentBaseline(')).toBe(2);
    // and the rebuild is not one of them: the watcher reads the baseline, it never writes it
    expect(markdownEditorSource).toContain(
      "const carried = vditorInstance.value?.getValue() ?? contentBaseline.value ?? '';",
    );
  });
});

describe('the vditor stylesheet still reaches the page (G32, same three import sites as before P4.6)', () => {
  /* Re-pointed by P4.7 (never softened): the third site is `useHistoryPreview.ts`, not `HistoryDialog.vue` — the
     rule P4.6 recorded, "the stylesheet import travels with the code that builds the instance", moved that site
     with the `new Vditor(…)`. Still exactly three import sites app-wide, and still none of them in the view. */
  it('main.ts imports it app-wide, the editor composable and the history preview keep their own, the view and the dialog dropped theirs', () => {
    expect(mainSource).toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(markdownEditorSource).toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(historyPreviewSource).toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(browseSource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(historyDialogSource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
  });
});

describe('the new files respect the <= 250 non-test budget (decision D20)', () => {
  it('useMarkdownEditor.ts 249, vditorConfig.ts 249, editorStore.ts 53', () => {
    expect(lines(markdownEditorSource)).toBe(249);
    expect(lines(vditorConfigSource)).toBe(249);
    expect(lines(editorStoreSource)).toBe(53);
  });
});
