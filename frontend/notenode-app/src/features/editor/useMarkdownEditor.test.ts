import { describe, it, expect } from 'vitest';

/* RE-POINTED 2026-12-21 (THE EDITOR SPLIT): `useMarkdownEditor.ts` stood 608 -- 108 PAST the 500-line redesign
   line -- and a file past that line is split, not excused. The SAVE PATH (the three refusals, the dirty check, the
   one PATCH, the counter / stamp adoption) went to `./noteSave.ts`; the PANEL TRANSFER both ways (the
   `containedSelectionRange` gate, the copy trick, the chord, the button wrapper, the reverse consume and its
   watcher) to `./editorTransfer.ts`; the composable kept the instance, the mount and the three rebuild routes. 0
   unit test below moved and 0 count was weakened to 0 to pass: every needle is read off the file that now holds it,
   and a claim that spans files is SUMMED. */
import { isEditorDirty, savePayloadFor } from './noteSave';
import type { Note } from '../../models/Note';
// Vite `?raw` imports (the `src/api/client.test.ts` pattern, no `node:fs` — no @types/node here): "the editor
// left the view" is a claim about SOURCE TEXT, and `P4.6` is exactly the kind of move every gate stays green
// through — the request moved to `NoteService`, the mount moved to the composable, and none of that is visible
// to typecheck / lint / build / format:check / the backend capture pair.
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
import markdownEditorSource from './useMarkdownEditor?raw';
// 2026-12-21 (the editor split, named above): the two files the moved concepts live in, read the same `?raw` way.
import editorTransferSource from './editorTransfer?raw';
import noteSaveSource from './noteSave?raw';
import vditorConfigSource from './vditorConfig?raw';
// RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): the `new Vditor(...)` build,
// the box-width observer and the three rebuild routes live in `./editorBuild.ts`, and the two insert hooks and the
// refusal both call in `./editorInsertHooks.ts`. The needles that moved are re-pointed below, read the same `?raw`
// way; 0 claim was weakened and 0 count softened to pass.
import editorBuildSource from './editorBuild?raw';
import editorInsertHooksSource from './editorInsertHooks?raw';
/* RE-POINTED 2026-12-22 (the third split of the feature, the 250-line aim pass): `vditorConfig.ts` split into the
   four bars (`./editorToolbar.ts`), the pieces every bar is built from (`./editorToolbarEntries.ts`) and the upload
   hooks (`./editorUpload.ts`); the needles that moved are re-pointed below, read the same `?raw` way, and the three
   new files join the budget row. 0 claim was weakened and 0 count softened to pass. */
import editorToolbarSource from './editorToolbar?raw';
import editorToolbarEntriesSource from './editorToolbarEntries?raw';
import editorUploadSource from './editorUpload?raw';
import editorStoreSource from '../../stores/editorStore?raw';
import mainSource from '../../main?raw';
// Re-pointed by P4.7: `HistoryDialog.vue` is `features/history/HistoryDialog.vue` now (git mv), and the vditor
// stylesheet site it owned travelled with the code that builds the instance - to `useHistoryPreview.ts`.
import historyDialogSource from '../history/HistoryDialog.vue?raw';
import historyPreviewSource from '../history/useHistoryPreview?raw';
import attachmentsSource from '../attachments/useAttachments?raw';
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1): the CALL of `useMarkdownEditor`, its deps (the two thunks `P4.6` had to
   pass are here now) and its seven-name destructuring left the view with the rest of the setup body - the composition
   owns them, and the dialog half owns the `useAttachments` call the Insert handler's names travel through. RE-POINTED,
   never dropped, never softened. */
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';
// 2026-10-25 (Piece B, the folder-history read side): the composition's row half - this guard and the two
// notes-table paths - moved one file further down, into `./useBrowseRowWiring.ts`, because the folder menu entry took
// the composition over the 250-line budget and a file over budget is split, never excused (D20). The two call shapes
// counted below are counted there now, with the composition keeping the 0 that says the calls left it.
import rowWiringSource from '../browse/useBrowseRowWiring?raw';
// ASK 6 (b), 2026-10-27: the read-only switch moved OUT of this file into `./noteReadOnly.ts` (D20's answer to a full
// file is a smaller file). The wiring stays here - the instance lives here - and is pinned from both sides below.
import noteReadOnlySource from './noteReadOnly?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';

/*
 * P4.6 -- what this file pins, and on which rung (gotcha **G46**).
 *
 * Two of the four things `docs/P4-PLAN.md` section E.1's `P4.6` row names became PURE and are driven as data:
 * `savePayloadFor` (the fields `POST /notes` carried, in the order `Browse.vue` built them, because
 * `notesStore.patchRow` merges that object into the row) and `isEditorDirty` (the one function behind both
 * spellings the view used: `hasContentChanged()` compared `!==`, the save path `===`). Section B "(tests)": each PR
 * adds a unit test for whatever became pure (the `useLayoutPanels.ts` P4.2 pattern).
 *
 * The rest is the SHAPE of the move, read out of the source text: `Browse.vue` no longer owns the instance, the
 * mount, the 768 px rebuild watcher, the toolbars, the SVG glyphs or the axios import, and `useMarkdownEditor.ts`
 * now owns them -- including the line that keeps walk step 12 (defect **D-5**) alive: a rebuild after the layout
 * crossing must NOT re-baseline the content, or an unsaved edit would look saved and the "Unsaved Changes /
 * Discard" guard would switch off after a resize (`P4.fix-2`'s rule).
 *
 * What this file is NOT: a proof of what Vditor renders or of what a save does to the network. Those rungs are the
 * `P4.6` browser check (owed to the user before this step is committed) and `src/api/client.test.ts`, which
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
/* ADDED 2026-12-19 (the fence act): the comment-stripped reading this file did not have, copied from the one suite
   that already runs it (`codeOnly` in `src/stores/transferStore.test.ts`). A count that must not see a CITATION runs on
   this text; a count that pins a citation runs on the raw source. Both readings are taken, every time. */
const codeOnly = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');

const note = (overrides: Partial<Note> = {}): Note => ({
  id: 'note-1',
  title: 'P46 title',
  content: 'loaded body',
  parentNotenodeId: 'parent-1',
  createDate: '2026-10-18T10:00:00.000Z',
  active: true,
  revision: 0,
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

describe('savePayloadFor (the body of the PATCH that P5.6 moved onto NoteService, and the counter P5.7 added)', () => {
  /* RE-POINTED at P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5): six fields became seven. `revision` is the
     last one, and it is not decoration - it is the number the backend compares before it lets the write through, and a
     payload without it is a save this application refuses with 400 before it ever looks at the row. */
  it('carries the seven fields in the order Browse.vue built them, the counter last', () => {
    expect(Object.keys(savePayloadFor(note(), 'new body'))).toEqual([
      'id',
      'title',
      'content',
      'createDate',
      'parentNotenodeId',
      'active',
      'revision',
    ]);
  });

  /** P5.7: the claim the ROW carries is the claim the BODY carries. A row read off `/notes/parent/{id}` at counter 4 saves
   *  naming 4 - which is what makes it a save of the state the user is looking at and not a save of whatever the row
   *  became after they looked. */
  it('carries the counter the row it was built from carries', () => {
    const row = note({ id: 'note-1', revision: 4 });

    expect(savePayloadFor(row, 'new body').revision).toBe(4);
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
      revision: 0,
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

  it('...because the composition asks for them, and the names match the composable return exactly (G39)', () => {
    expect(markdownEditorSource).toContain(`return { ${EDITOR_NAMES.join(', ')} };`);
    /* RE-POINTED by `P4.collapse-2h`: the consumer side of the G39 claim moved with the call - the composition
       destructures the seven names now, and the helper reads them from there. The view and the dialog half answer 0
       for the call itself: nothing else in the app asks this composable for anything, which is the same "one
       consumer, seven names, none dropped" claim `P4.6` pinned in the view. */
    expect(destructureNames(compositionSource, 'useMarkdownEditor')).toEqual(EDITOR_NAMES);
    for (const source of [browseSource, dialogViewsSource]) {
      expect(count(source, 'useMarkdownEditor({'), 'no call here').toBe(0);
    }

    // the two dep sites that used to spell the port out (`editor: noteEditor`) are shorthands now
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(source).not.toContain('editor: noteEditor');
    }
    /* RE-POINTED by `P4.collapse-2g`, `P4.collapse-2h`, then by Piece B on 2026-10-25. These two call shapes carried
       SIX leading spaces inside `setup()`, then FOUR after `<script setup>`; `2h` moved one call to the composition
       and one to the dialog half, prettier re-flowed the row-selection call onto ONE line (it fits the 120-column
       D17 width there), and 2026-10-25 moved that line into `./useBrowseRowWiring.ts`, which spells it unchanged.
       What is counted is unchanged: the call, its deps and their order as one contiguous block (G50: a call is not a
       comment), each counted in exactly the ONE file that makes it. */
    expect(rowWiringSource).toContain('useNoteRowSelection({ notesStore, guard, editor });');
    expect(compositionSource).not.toContain('useNoteRowSelection({ notesStore, guard, editor });');
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22). The string this pin used to carry -
       `useBrowseRowWiring({ $q, hasContentChanged, notesStore, editor });` - was written when the row half took four
       deps, and it has been red ever since the trash openers arrived in that call and prettier broke it
       one-property-per-line (148 characters written collapsed, and the project's own prettier at `printWidth: 120`
       never fits it). It is re-pointed to the spelling the composition really has, with the fifth dep named rather
       than the pin softened to a name-only count: that dep is the browse page's own network-error opener, and your
       word of 2026-10-27 ("an error") is what keeps it there - a restore that gets no answer at all still opens the
       browse page's dialog. */
    expect(compositionSource).toContain(
      [
        'useBrowseRowWiring({',
        '    $q,',
        '    hasContentChanged,',
        '    notesStore,',
        '    editor,',
        '    showNetworkErrorDialog: (msg) => showNetworkErrorDialog(msg),',
        '  });',
      ].join('\n'),
    );
    expect(count(compositionSource, 'useBrowseRowWiring(')).toBe(1);
    expect(dialogViewsSource).toContain(
      ['useNoteDialogs({', '    guard,', '    treeStore,', '    notesStore,', '    editor,'].join('\n'),
    );
    for (const source of [browseSource, compositionSource]) {
      expect(count(source, 'useNoteDialogs({'), 'no note-composer call here').toBe(0);
    }
    expect(count(browseSource, 'useNoteRowSelection({'), 'no row-path call in the view').toBe(0);
    expect(count(rowWiringSource, 'useNoteDialogs({'), 'no note-composer call in the row wiring').toBe(0);
  });

  it('the guard wiring `P4.5` merged is untouched, and the wiring file the row half moved into is the one that builds it', () => {
    /* RE-POINTED by `P4.collapse-2h`, then by Piece B on 2026-10-25: ONE guard, ONE call site, spelled exactly as
       `P4.5` merged it - in the view, then in the composition, and since 2026-10-25 in `./useBrowseRowWiring.ts`,
       because the guard is an input to the row path (and, unchanged, to `useSearch` and to the note composers, which
       all still receive THIS very one). The view, the dialog half and the composition each answer 0 for both
       needles, and the composition's 0 is what proves the build did not stay behind in two files; its own `guard`
       dep is unchanged. */
    expect(rowWiringSource).toContain('useUnsavedChangesGuard({ $q, hasContentChanged })');
    expect(rowWiringSource).toContain('const { guard } = useUnsavedChangesGuard');
    for (const source of [browseSource, dialogViewsSource, compositionSource]) {
      expect(source).not.toContain('useUnsavedChangesGuard({ $q, hasContentChanged })');
      expect(source).not.toContain('const { guard } = useUnsavedChangesGuard');
    }
  });

  it('the two thunks P4.6 had to pass (both handlers are declared further down the chain) are there', () => {
    /* RE-POINTED by `P4.collapse-2h`: the thunks are load-bearing exactly as they were - the composition passes
       them. The ONE new spelling is the attachments thunk's twin: `useAttachments` is called in the dialog half, so
       its `showNetworkError` dep is spelled THERE and the editor's is spelled in the composition. The pair-shaped
       claim (`(msg) => showNetworkErrorDialog(msg),` twice app-wide) is restated in `useBrowseModel.test.ts` and
       `useNodeDialogs.test.ts`; the counts here are the per-file ones. */
    expect(compositionSource).toContain('setEditorTheme: (theme) => setEditorTheme(theme),');
    expect(compositionSource).toContain('showNetworkError: (msg) => showNetworkErrorDialog(msg),');
    expect(compositionSource).toContain('showAttachments: () => showAttachmentDialog(),');
    expect(dialogViewsSource).toContain('showNetworkError: (msg) => showNetworkErrorDialog(msg),');
    for (const needle of [
      'setEditorTheme: (theme) => setEditorTheme(theme),',
      'showAttachments: () => showAttachmentDialog(),',
    ]) {
      expect(count(dialogViewsSource, needle), needle).toBe(0);
      expect(count(browseSource, needle), needle).toBe(0);
    }
    for (const needle of [
      'setEditorTheme: (theme) => setEditorTheme(theme),',
      'showNetworkError: (msg) => showNetworkErrorDialog(msg),',
      'showAttachments: () => showAttachmentDialog(),',
    ]) {
      expect(count(browseSource, needle), needle).toBe(0);
    }
  });

  /* Re-pointed by P4.7 (never softened): the Insert literals left `Browse.vue` with the handler that owns them,
     so they are read in `src/features/attachments/useAttachments.ts` - the file `Browse.vue` now hands
     `insertValue` to. The `render` flag is the part that must survive the move: `true` for an image link, `false`
     for a plain one, exactly as `vditorConfig.ts`'s `markdownLinkFor` does for an uploaded file. */
  it('the attachment dialog Insert still reaches the editor through the composable’s hook (P4.7 moved the handler, the binding stayed)', () => {
    /* Re-pointed by `P4.collapse-2h` (never renamed): the NAME is still bound where the template can reach it and
       still handed on - but the file that binds it is now the dialog half, which destructures it from
       `useAttachments` and puts it in the 14-member view `2f` renders. `2h` dropped no name: the composition takes
       `insertValue` from the editor composable and hands it to that half, so the same two needles count the same two
       hand-offs, one file further down. The handler BODY is still defined nowhere but `useAttachments.ts`. */
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(source).not.toContain('const insertDialogAttachment = ');
    }
    expect(count(dialogViewsSource, 'insertDialogAttachment,')).toBe(2); // its destructure + the view's member line
    expect(count(compositionSource, 'insertDialogAttachment,')).toBe(0);
    expect(count(browseSource, 'insertDialogAttachment,')).toBe(0);
    expect(count(compositionSource, 'insertValue,')).toBe(2); // the editor destructure + the dep handed to the half
    expect(count(dialogViewsSource, 'insertValue,')).toBe(2); // its deps destructure + the `useAttachments` call
    expect(count(browseSource, 'insertValue,')).toBe(0);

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
    /* RE-POINTED 2026-12-22 (the second split, the 250-line aim pass): the vditor value import and the
       `new Vditor(...)` build travelled to `./editorBuild.ts` -- the stylesheet rule (P4.7) sends the css import
       with the code that builds the instance, so both needles read that file now. The MOUNT stands in the
       composable and is pinned there, needle for needle. */
    expect(editorBuildSource).toContain(VDITOR_IMPORT_TEXT);
    expect(editorBuildSource).toContain('new Vditor(editorContainerId(isMobile), {');
    expect(markdownEditorSource).not.toContain(VDITOR_IMPORT_TEXT);
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP D -- the owner's "Run the group D", answering "recheck the attachment
       dialogs too"): the mount's `initialValue` is no longer the literal `'# Loading'`, so the needle re-spells
       itself to the ASK. TWO measured shape changes, both named: prettier wrapped the one-line call into five
       (hence the line breaks in the first needle), and `history.preview.loading.copy` is a REUSED row - the
       `# Loading` / `# Chargement` pair the history preview's placeholder already asks - not a new key. The literal
       `'# Loading'` survives in a committed comment only; the code needle above is what proves it is gone from the
       code. */
    expect(markdownEditorSource).toContain('buildEditor({\n      isMobile: isMobileLayout.value,');
    expect(markdownEditorSource).toContain("initialValue: msg('history.preview.loading.copy'),");
    expect(markdownEditorSource).not.toContain("initialValue: '# Loading'"); // the old CALL shape, counted GONE
    expect(markdownEditorSource).toContain('onMounted(() => {');
    expect(markdownEditorSource).toContain('resetContentBaseline: true');
  });

  it('P4.fix-2 768px rebuild: it carries the live text over and refuses to re-baseline (that keeps step 12 alive)', () => {
    /* RE-POINTED 2026-12-22 (the second split, the 250-line aim pass): the 768 px route is a line of
       `./editorBuild.ts` now -- the watcher, the `resetContentBaseline` reads and the optional-chain destroy
       travelled with the rebuild rule they pay. The needles stand needle for needle, read off that file. */
    expect(editorBuildSource).toContain('watch(isMobileLayout,');
    expect(editorBuildSource).toContain('resetContentBaseline: false');
    expect(editorBuildSource).toContain('if (resetContentBaseline) {');
    expect(editorBuildSource).toContain('vditorInstance.value?.destroy();');
    // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): the 'layout crossed 768px'
    // log line left `./useMarkdownEditor.ts` -- old truth kept; it stood at the head of this watcher. The
    // rebuild needles beside this one stand needle for needle; the log spelling is now pinned ABSENT.
    // RE-POINTED 2026-12-22: the watcher (and with it the spelling this pins ABSENT of) stands in
    // `./editorBuild.ts`; the absence is read there now, and 0 log line joined either file.
    expect(editorBuildSource).not.toContain('console.log(\n      `layout crossed 768px:');
  });

  /* `R8.3` STAGE D's rebuild half (2026-11-08, the owner's word "Build it"). WHAT THIS ROW CAN PIN: `vitest.config.ts`
     runs `environment: 'node'` and no jsdom is installed (adding it, or a storage library, is a FETCH and
     therefore its own named ask -- none was taken), so the claim is pinned as SOURCE TEXT: that a language press
     reaches the editor at all, and reaches it by the idiom the 768 px crossing already proves safe -- carry the
     live text, do NOT re-baseline, destroy, re-build. WHAT THIS ROW IS NOT: a proof of the words a user reads on
     the toolbar. Vditor fixes its language at instance build, so those words move only because this rebuild
     re-reads them, and that is the owner's reading on vite 10880, not this row's. */
  it('R8.3 STAGE D (2026-11-08): a language press rebuilds the editor instance, carrying the live text over and NOT re-baselining', () => {
    // The watcher is keyed to the locale READ, not to a copy of it: `currentAppLocale()` reads the mechanism file's own
    // `ref` from inside the getter, so the reactivity lands here and `src/i18n/locale.ts` needed NO export, NO setter
    // and NO new line. Its private name is counted GONE here, which is what proves nothing leaked out of that file.
    /* RE-POINTED 2026-12-22 (the second split, the 250-line aim pass): the language watcher is a line of
       `./editorBuild.ts` now, so the import line, the getter, the guard, the carry, the destroy and the build call
       read that file; the counts beside them are SUMMED across the two files the route split, as the 2026-12-21
       split summed them across three. */
    expect(editorBuildSource).toContain("import { currentAppLocale, vditorLang } from '../../i18n/locale';");
    expect(editorBuildSource).toContain('watch(\n    () => currentAppLocale(),');
    expect(count(editorBuildSource, 'liveLocale')).toBe(0);
    expect(count(markdownEditorSource, 'liveLocale')).toBe(0);
    // Two refusals, both named: a press to the language already on screen does nothing, and a press that finds no
    // instance yet rebuilds nothing -- the next build asks the locale file anyway.
    expect(editorBuildSource).toContain('if (nextLocale === wasLocale || vditorInstance.value === null) return;');
    // THE SHAPE is the D-3 rebuild: the live value carried over, the baseline left alone, the instance destroyed first
    expect(editorBuildSource).toContain(
      "const carried = vditorInstance.value.getValue() ?? contentBaseline.value ?? '';",
    );
    expect(editorBuildSource).toContain('vditorInstance.value.destroy();');
    expect(editorBuildSource).toContain(
      'buildEditor({ isMobile: isMobileLayout.value, initialValue: carried, resetContentBaseline: false });',
    );
    // THREE build calls now: the mount (the multi-line one pinned above), the 768 px crossing, and this one. The
    // baseline is still written in `after()` ONLY, and only when `resetContentBaseline` says yes -- so step 12 (an
    // unsaved edit survives a rebuild) stands on both routes.
    /* RE-POINTED 2026-12-20 (the owner's ordered iPad narrow-column toolbar, option 2): 3 became FOUR build calls --
       the fourth is `rebuildForToolbarWidth`, the route the `ResizeObserver` runs when the editor box crosses
       `TOOLBAR_FULL_MIN_CONTAINER_WIDTH` in `./vditorConfig.ts` (RE-POINTED 2026-12-22 BY THE THIRD SPLIT: the
       constant lives in `./editorToolbar.ts` now). THE CLAIM STANDS THROUGH THE EXTRA NUMBER: the
       baseline is still written in `after()` only (`resetContentBaseline: true` still 1) and the new route carries
       the live text with `resetContentBaseline: false` like the two rebuild routes beside it. `getValue()` has its
       own row below (7 -> 8: this route's carry read); the two `destroy();` spellings below are UNMOVED because the
       new body destroys through the local `instance` the guard above hands it. */
    /* RE-POINTED 2026-12-22 (the second split): 4 became 1 + 3 -- the MOUNT's build call stands in the composable,
       the three rebuild routes' calls in `./editorBuild.ts`; the totals are the same claim, read across the two
       files, and every count below is re-taken the same way. */
    expect(count(markdownEditorSource, 'buildEditor({')).toBe(1);
    expect(count(editorBuildSource, 'buildEditor({')).toBe(3);
    expect(count(markdownEditorSource, 'resetContentBaseline: false')).toBe(0);
    expect(count(editorBuildSource, 'resetContentBaseline: false')).toBe(3);
    expect(count(markdownEditorSource, 'resetContentBaseline: true')).toBe(1);
    /* RE-POINTED 2026-12-22 (the second split): 2 became 1 + 1 -- the mount build's baseline write stands in
       `./editorBuild.ts`'s `after()`, the `writeContent` write in the composable. THE CLAIM STANDS: two writes
       through the ref, one in each file. */
    expect(count(markdownEditorSource, 'contentBaseline.value =')).toBe(1);
    expect(count(editorBuildSource, 'contentBaseline.value =')).toBe(1);
    /* RE-POINTED 2026-12-21 (the editor split): 2 became 1 + 1 -- the `loadRowContent` write stands here, the save's write
       went to `./noteSave.ts` with the body that writes it. THE CLAIM STANDS THROUGH THE SPLIT: two writes through the
       store action, one in each file, and the two ref writes beside them are UNMOVED. */
    expect(count(markdownEditorSource, 'editorStore.setContentBaseline(')).toBe(1);
    expect(count(noteSaveSource, 'editorStore.setContentBaseline(')).toBe(1);
    // The two routes counted apart: the layout one destroys with `?.` because either container may be the empty one;
    // this one cannot need it, because the guard above already returned without an instance.
    /* RE-POINTED 2026-12-22 (the second split): both routes stand in `./editorBuild.ts`; the composable holds 0
       destroy spelling, which is the split pinned, not the claim weakened. */
    expect(count(markdownEditorSource, 'vditorInstance.value?.destroy();')).toBe(0);
    expect(count(editorBuildSource, 'vditorInstance.value?.destroy();')).toBe(1);
    expect(count(markdownEditorSource, 'vditorInstance.value.destroy();')).toBe(0);
    expect(count(editorBuildSource, 'vditorInstance.value.destroy();')).toBe(1);
    /* RE-POINTED 2026-12-19 SECOND HALF (assistant -> editor, the owner's ordered reverse of the same day's
       transfer): 3 became 4. THE NEW `watch(` IS ONE REAL WATCHER -- the consume half of the reverse slot
       (`() => transferStore.pendingEditorText`), handing what it takes to the existing `insertValue` hook; the two
       rebuild routes and the D-3 comment that names one of them stand UNMOVED. THE ACT ADDS 0 `Notify`, 0 `msg('`,
       0 dictionary row and 0 `getValue()` read -- the insert reuses the hook the upload and the attachment dialog
       already call. RE-POINTED 2026-12-21 (the editor split): 4 became 3 + 1 -- the CONSUME WATCHER left for
       `./editorTransfer.ts` with the hand it runs (`takeTextFromAssistant`), and 0 OTHER `watch(` moved. */
    /* RE-POINTED 2026-12-22 (the second split): 3 became 0 + 3 -- both rebuild watchers and the D-3 comment that
       names one of them stand in `./editorBuild.ts`; the composable holds 0 `watch(`, and the transfer file's 1 is
       UNMOVED. THE TOTAL IS THE SAME THREE. */
    expect(count(markdownEditorSource, 'watch(')).toBe(0);
    expect(count(editorBuildSource, 'watch(')).toBe(3); // 2 rebuild routes + the D-3 comment
    expect(count(editorTransferSource, 'watch(')).toBe(1); // 2026-12-19 SECOND HALF's consume watcher, moved whole
    // The 768 px route is UNTOUCHED by this act, needle for needle -- except the 2026-12-19 console strip
    // re-point above (REMAINS row 3 item 3), which moved this needle from present to absent, old truth kept.
    expect(editorBuildSource).toContain('watch(isMobileLayout,');
    expect(editorBuildSource).not.toContain('console.log(\n      `layout crossed 768px:');
    // And this act KEYED NOTHING: the file still asks the dictionary 6 times, and what the rebuild did is said to the
    // developer in a log line -- developer copy, not screen copy, so it joins no dictionary row.
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 6 became 8 -- the transfer button's `Notify` wrapper asks
    // the new pair (`editor.transfer.sent.copy` / `editor.transfer.empty.copy`); the 6 stands above as the record of the
    // rebuild stop that wrote this row.
    /* RE-POINTED 2026-12-21 (the editor split): 8 became 1 + 2 + 5, counted off the three files this feature's body now
       stands in -- the mount's `history.preview.loading.copy` here, the two transfer answers in `./editorTransfer.ts`,
       the five save asks in `./noteSave.ts`. THE TOTAL IS THE SAME CLAIM: 8 asks, 0 dictionary row keyed by the split. */
    expect(count(markdownEditorSource, "msg('")).toBe(1);
    expect(count(editorTransferSource, "msg('")).toBe(2);
    expect(count(noteSaveSource, "msg('")).toBe(5);
    // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): the language-rebuild log
    // line left `./useMarkdownEditor.ts` -- old truth kept, it announced the swap in exactly this spelling;
    // the rebuild itself stands pinned above.
    /* RE-POINTED 2026-12-22 (the second split): the log line died with the watcher that printed it, and the
       watcher stands in `./editorBuild.ts`; the absence is read there now. */
    expect(editorBuildSource).not.toContain('`locale changed: ${wasLocale} -> ${nextLocale}, re-init Vditor`');
  });

  it('the save is a NoteService call on the save file; the /api string it carries is dialog text, not a request', () => {
    /* RE-POINTED 2026-12-21 (the editor split): every needle of this row now stands in `./noteSave.ts`, the file the
       save body moved into whole. THE CLAIM IS UNMOVED: ONE `NoteService` call on the shared client, the `/api`
       prefix kept because it is dialog text (G27/G44), and 0 axios and 0 `../api/client` in either file -- which the
       loop below now says about both of them. */
    // P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "b"): the save is `PATCH /notes/{noteId}` now - the note is
    // named in the path, so the dialog text names it too, the way the Rename and Move dialogs already did.
    expect(noteSaveSource).toContain('NoteService.updateNote(noteId, payload)');
    expect(noteSaveSource).not.toContain('NoteService.saveNote('); // the method is gone from the client too
    for (const source of [markdownEditorSource, noteSaveSource]) {
      expect(source).not.toContain(AXIOS_IMPORT_TEXT);
      expect(source).not.toContain(AXIOS_CALL_TEXT);
    }
    expect(noteSaveSource).toContain("const url = '/api/notes/' + noteId;");
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D's leftover, the owner's "Yes all of it"): the dialog text this row pinned as
    // a spelled literal is a pair of dictionary rows now (`dialog.networkError.urlStart.copy` + the address +
    // `dialog.networkError.errorWord.copy` + the error), so the needle is the COMPOSITION and the old spelling is pinned
    // as gone. The `const url = ...` line above it is unchanged: it is still the address this sentence names.
    expect(noteSaveSource).toContain(
      "msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error",
    );
    expect(noteSaveSource).not.toContain("'URL was = ' + url + ' error = ' + error");
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D): the positive answer of a save is the row `editor.note.saved.copy` now,
    // pinned in BOTH languages in `src/i18n/messages.test.ts`. The old spelling below is the same claim, counted at the
    // ask and counted at zero.
    expect(noteSaveSource).toContain("message: msg('editor.note.saved.copy')");
    expect(count(noteSaveSource, "message: 'Note saved successfully!'")).toBe(0);
    expect(noteSaveSource).toContain("console.warn('handleSave() - still the same content - skipping');");
  });

  it('a row the delete marked opens READ-ONLY, and every write the editor could make is refused (ask 6 (b), 2026-10-27)', () => {
    /* The user's word was "b open as read only": the editor is SHOWN for a marked row and every write is refused.
       The WHY - which flag decides, what Vditor's `disabled()` really switches off, and why the two project-owned
       toolbar buttons and Vditor's DOM-Range insert have to be refused in code - is written once, in
       `./noteReadOnly.ts`. Pinned here: the SEAMS, so the composable cannot lose one without a red test. RE-TITLED
       at P5.2 pin 5 (2026-11-02): the title said "and its save is refused", true of only one of the file's three
       refusals; the insert half is re-pointed below. */
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP D): the two IMPORT-TIME CONSTS this needle pinned became two CALLS, and
       prettier re-sorted the import block -- the two names still sit in the same alphabetical slots. The reason is
       the reason every row of this tranche has: a const read when the module is imported is a word a language press
       cannot move. RE-POINTED 2026-12-21 (the editor split): TWO files ask them now -- the INSERT word by this one,
       the SAVE word by `./noteSave.ts` -- each import collapsed onto one line, so the needle is the tail of a line. */
    /* RE-POINTED 2026-12-22 (the second split, the 250-line aim pass): the IMPORT tail reads `./editorInsertHooks.ts`
       now -- the hooks and the refusal both call are the file that asks the copy; the noteSave tail is UNMOVED. */
    expect(editorInsertHooksSource).toContain("markedNoteInsertCopy } from './noteReadOnly';");
    expect(noteSaveSource).toContain("isMarkedByTheDelete, markedNoteSaveCopy } from './noteReadOnly';");
    // one switch, built off the instance ref, and it is the ONLY source of the mode in this file
    expect(markdownEditorSource).toContain(
      'const readOnlyNote = createMarkedNoteReadOnly(() => vditorInstance.value);',
    );
    /* RE-POINTED 2026-12-19 GAP ACT, 4 -> 5. RE-POINTED 2026-12-21 (the editor split): 5 became 4 + 1 -- the GAP ACT's
       landing read (`refusedAtHand`) lives in `./editorTransfer.ts` with the hand it guards; the two insert hooks, the
       `rebuilt` call and the `applyFor` call stand here. CODE, not comment, in both files. */
    /* RE-POINTED 2026-12-22 (the second split): 4 + 1 became 1 + 1 + 2 + 1 -- the two hooks' reads and the refusal
       live in `./editorInsertHooks.ts`, the `rebuilt` call in `./editorBuild.ts`'s `after()`, the `applyFor` call
       stays in the composable, the GAP ACT's read in `./editorTransfer.ts` UNMOVED. THE TOTAL IS THE SAME FIVE. */
    expect(count(markdownEditorSource, 'readOnlyNote.')).toBe(1);
    expect(count(editorBuildSource, 'readOnlyNote.')).toBe(1);
    expect(count(editorInsertHooksSource, 'readOnlyNote.')).toBe(2);
    expect(count(editorTransferSource, 'readOnlyNote.')).toBe(1);
    // opening a row applies the mode; every build (the mount, and the D-3 rebuild) re-applies it
    expect(markdownEditorSource).toContain('readOnlyNote.applyFor(rowData);');
    expect(editorBuildSource).toContain('readOnlyNote.rebuilt(currentNote.value);');
    // RE-POINTED at P5.2 pin 5 (2026-11-02), not deleted and not softened: the SILENT spelling this row used to pin -
    // `if (readOnlyNote.isOn()) return;` - is gone, and the count now reads the block spelling. Both hooks still
    // refuse, and neither refuses without saying why (the new half is pinned in its own block below).
    /* RE-POINTED 2026-12-22 (the second split): the two block spellings stand in `./editorInsertHooks.ts` with the
       hooks that spell them; the composable holds 0, and the silent spelling answers 0 in all three files. */
    expect(count(markdownEditorSource, 'if (readOnlyNote.isOn()) {')).toBe(0);
    expect(count(editorInsertHooksSource, 'if (readOnlyNote.isOn()) {')).toBe(2);
    expect(count(markdownEditorSource, 'if (readOnlyNote.isOn()) return;')).toBe(0);
    expect(count(editorInsertHooksSource, 'if (readOnlyNote.isOn()) return;')).toBe(0);
    expect(count(editorBuildSource, 'if (readOnlyNote.isOn()) return;')).toBe(0);
    // the save refuses BEFORE any payload or request: one `NoteService` site in the whole save path, still the same one
    // (RE-POINTED 2026-12-21 by the editor split: the refusal stands in `./noteSave.ts`, the file the save moved into)
    expect(noteSaveSource).toContain('if (isMarkedByTheDelete(note)) {');
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D): the refusal's WORD now comes from the dictionary at the moment the
    // refusal happens (`editor.markedNote.save.copy`, handed out by `markedNoteSaveCopy()`); the RULE and the flag that
    // decides it stay in `./noteReadOnly.ts`. The const spelling is counted GONE here, not deleted from the record.
    expect(noteSaveSource).toContain('message: markedNoteSaveCopy()');
    expect(count(noteSaveSource, 'MARKED_NOTE_SAVE_COPY')).toBe(0);
    /* 2026-12-21 (the editor split): the ONE request of this feature is 0 here and 1 in `./noteSave.ts`. The 0 is not the
       claim weakened -- it is the split itself pinned: a save that came BACK into the composable would make it 1. */
    expect(count(markdownEditorSource, 'NoteService.updateNote(')).toBe(0);
    expect(count(noteSaveSource, 'NoteService.updateNote(')).toBe(1);
    // and the new files issue nothing of their own: no request in `noteReadOnly.ts`, no axios, no second vditor import
    // site anywhere of this feature (G32; 2026-12-21: the two files the split wrote are read the same way -- `noteSave.ts`
    // asks the instance for its VALUE only, through the `SaveTarget` interface, and `editorTransfer.ts` asks 0 thing of it)
    expect(noteReadOnlySource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(noteReadOnlySource).not.toContain(VDITOR_IMPORT_TEXT);
    expect(noteReadOnlySource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(noteReadOnlySource).not.toContain('NoteService');
    /* RE-POINTED 2026-12-22 (the second split): the two files the split wrote join the loop -- `editorInsertHooks.ts`
       imports neither vditor site (its instance dep is a structural target, the `ReadOnlyTarget` idiom), and
       `editorBuild.ts` is EXCLUDED on purpose: the value import and the stylesheet travelled TO it with the code
       that builds the instance (the P4.7 rule), which is why the composable answers 0 for both above. */
    for (const source of [noteSaveSource, editorTransferSource, editorInsertHooksSource]) {
      expect(source).not.toContain(VDITOR_IMPORT_TEXT);
      expect(source).not.toContain(VDITOR_CSS_IMPORT_TEXT);
    }
    for (const source of [editorBuildSource, editorInsertHooksSource]) {
      expect(source).not.toContain('NoteService');
    }
    expect(editorTransferSource).not.toContain('NoteService');
  });

  it('a save whose row carries no identifier is refused in the save file, not sent (ruling (b), 2026-10-29)', () => {
    /* What the build had assumed instead: `PATCH /notes/null`, answered 400. Ruled "refuse" - the refusal is here, in
       this feature, before a payload is built and before a request is sent, pinned on the seams like the marked-row
       refusal (no live reading has ever shown a row without an id, so the seam is the honest proof). RE-POINTED
       2026-12-21 (the editor split): the whole refusal -- the guard, its word, its log and the ORDER it sits in --
       moved to `./noteSave.ts` in one piece, so the seams and the two `indexOf` comparisons below read that file;
       the refusal is still AFTER the note and the instance are read and BEFORE the payload builder. */
    expect(noteSaveSource).toContain('if (noteId === null) {');
    expect(noteSaveSource).toContain('const noteId = note.id;');
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP D): the const this row pinned is GONE -- the sentence is the row
       `editor.noIdentifier.copy`, asked at the refusal itself, and the committed comment above that refusal names the
       key while keeping the ruling as written. The claim is unchanged: the refusal happens before the payload and
       before the request. */
    expect(noteSaveSource).not.toContain('const NO_IDENTIFIER_SAVE_COPY =');
    expect(noteSaveSource).toContain("message: msg('editor.noIdentifier.copy'), timeout: 5000");
    expect(noteSaveSource).toContain(
      "console.warn('handleSaveNote - the note on screen carries no identifier, nothing is sent');",
    );
    // the refusal sits where the marked one sits: after the note and the instance are read, before the payload builder
    expect(noteSaveSource.indexOf('if (noteId === null) {')).toBeGreaterThan(
      noteSaveSource.indexOf('if (isMarkedByTheDelete(note)) {'),
    );
    expect(noteSaveSource.indexOf('if (noteId === null) {')).toBeLessThan(
      noteSaveSource.indexOf('savePayloadFor(note, contentBaseline.value)'),
    );
    // and it costs no second call site: still exactly one request in the whole save path
    expect(count(noteSaveSource, 'NoteService.updateNote(')).toBe(1);
  });

  it('the toolbars and the upload hooks come from vditorConfig, and the insert keeps the render flag (RE-POINTED 2026-12-22 BY THE THIRD SPLIT: the bars and the upload hooks come from `./editorToolbarEntries.ts` + `./editorToolbar.ts` + `./editorUpload.ts` now, and `./editorBuild.ts` still hands them over)', () => {
    // RE-POINTED 2026-12-20 (the owner's ordered iPad narrow-column toolbar, option 2): the desktop half of this binding
    // hands the build a MEASURED width now -- `desktopToolbarForWidth` answers the full list or the narrow one (the rule
    // and its threshold are pinned in `./vditorConfig.test.ts`). THE MOBILE HALF OF THE BINDING STANDS UNMOVED, which is
    // the point this row still guards: both bars still come from `./vditorConfig.ts` and 0 list is spelled here.
    /* RE-POINTED 2026-12-22 (the second split, the 250-line aim pass): the toolbar binding and the two upload
       answers stand in `./editorBuild.ts` with the build that hands them over, and the two insert needles in
       `./editorInsertHooks.ts` with the hooks that spell them. The `setTheme` hook stays in the composable -- it is
       the layout's hook, not an insert -- and 0 list is spelled in any of the three. */
    /* RE-POINTED 2026-12-22 (the third split of the feature, the 250-line aim pass): the bars and the upload hooks
       left `./vditorConfig.ts` for `./editorToolbarEntries.ts`, `./editorToolbar.ts` and `./editorUpload.ts`, and
       `./editorBuild.ts` imports them from the three; 0 list is spelled in the composable or in `./vditorConfig.ts`
       (the file keeps the container / theme mappings). */
    expect(editorBuildSource).toContain(
      'toolbar: isMobile ? mobileToolbar(toolbarHandlers) : desktopToolbarForWidth(toolbarHandlers, editorBoxWidth),',
    );
    expect(editorBuildSource).toContain('success: uploadSuccess(insertMarkdown)');
    expect(editorBuildSource).toContain('error: uploadFailure');
    expect(editorInsertHooksSource).toContain('vditorInstance.value?.insertValue(markdown, render);');
    expect(editorInsertHooksSource).toContain('vditorInstance.value?.insertValue(markdown);');
    expect(markdownEditorSource).toContain('vditorInstance.value?.setTheme(theme);');
  });

  it('the baseline writes are the four Browse.vue used (first build, loadRowContent, writeContent, save)', () => {
    // two through the ref (the first build's `after()`, `writeContent`), two through the store action
    // (`loadRowContent`, `handleSaveNote`) — four in total, and none of them in the layout watcher
    // RE-POINTED 2026-12-21 (the editor split): the four are 3 here + 1 in `./noteSave.ts` -- the save's store write went
    // with the save body, 0 write joined any file, and the split added 0 baseline write of its own.
    /* RE-POINTED 2026-12-22 (the second split): 3 became 1 + 1 + 1 -- the first build's `after()` write stands in
       `./editorBuild.ts`, `writeContent`'s in the composable, the save's store write in `./noteSave.ts`. THE CLAIM
       STANDS: the four writes, one in each of the four files' worth of accounts, and none in a watcher. */
    expect(count(markdownEditorSource, 'contentBaseline.value =')).toBe(1);
    expect(count(editorBuildSource, 'contentBaseline.value =')).toBe(1);
    expect(count(markdownEditorSource, 'editorStore.setContentBaseline(')).toBe(1);
    expect(count(noteSaveSource, 'editorStore.setContentBaseline(')).toBe(1);
    // and the rebuild is not one of them: the watcher reads the baseline, it never writes it
    /* RE-POINTED 2026-12-22 (the second split): the route that reads the carried text over stands in
       `./editorBuild.ts` with the rebuild rule it pays. */
    expect(editorBuildSource).toContain(
      "const carried = vditorInstance.value?.getValue() ?? contentBaseline.value ?? '';",
    );
  });
});

describe('the insert refusal says why (P5.2 pin 5, 2026-11-02)', () => {
  /* ASK 6 (b) shipped this file's read-only switch on 2026-10-27 with TWO of its refusals SILENT: `insertValue` and
     `insertMarkdown` each returned without a word, without a `Notify` and without a `console` line. The path to them
     is reachable - the `sponsor` "List Attachments" toolbar button still fires on a read-only note (measured in
     `noteReadOnly.ts`'s own header), it opens the attachment dialog, and that dialog's `Insert` button therefore
     looked live, did nothing and said nothing. `menuGroups.ts` states the rule this pin pays: "An entry that looks
     live and does nothing is what this ask removes." Pinned on the seams: a mocked Vditor cannot run the insert,
     and the browser rung (what the toast looks like) is the owner's reading C. */
  const at = (needle: string) => editorInsertHooksSource.indexOf(needle);
  // RE-POINTED 2026-12-22 (the second split, the 250-line aim pass): the refusal and both hooks it guards live in
  // `./editorInsertHooks.ts` now, so this describe's `at` reads that file; 0 needle was dropped and the ordering
  // claims (refusal before both hooks, each hook before its insert) stand in the file that holds all three.

  it('ONE refusal function, called by BOTH hooks - the hooks are not two accounts of the same refusal', () => {
    expect(count(editorInsertHooksSource, 'const refuseInsert = () => {')).toBe(1);
    /* RE-POINTED 2026-12-19 GAP ACT, 3 -> 4. RE-POINTED 2026-12-21 (the editor split): 4 became 3 + 1 -- the name the GAP
       ACT's comment carries (`refuseInsert`'s own voice) travelled to `./editorTransfer.ts` with the hand that comment
       explains; the declaration and the two hooks stay here, and the CALLS below still stand at 2. */
    /* RE-POINTED 2026-12-22 (the second split): 3 + 1 became 3 + 1 + 1 -- the declaration and the two calls stand in
       `./editorInsertHooks.ts`, the composable holds 0 (the split pinned, not the claim weakened), and the GAP ACT's
       comment mention in `./editorTransfer.ts` is UNMOVED. */
    expect(count(editorInsertHooksSource, 'refuseInsert')).toBe(3);
    expect(count(markdownEditorSource, 'refuseInsert')).toBe(0);
    expect(count(editorTransferSource, 'refuseInsert')).toBe(1);
    expect(count(editorInsertHooksSource, 'refuseInsert();')).toBe(2);
    // the silent return is gone from both hooks (the 0-count above is the same measurement, read the other way)
    expect(count(editorInsertHooksSource, 'if (readOnlyNote.isOn()) return;')).toBe(0);
  });

  it('the refusal is declared before both hooks, and each hook refuses BEFORE the insert it refuses', () => {
    // Presence guards first, because an absent needle is -1 and -1 sorts before everything: a row that only compares
    // indexOf results can read GREEN for the wrong reason (measured at the red take of this very pin).
    expect(at('const refuseInsert = () => {')).toBeGreaterThanOrEqual(0);
    expect(at('refuseInsert();')).toBeGreaterThanOrEqual(0);
    expect(at('const refuseInsert = () => {')).toBeLessThan(at('const insertValue = '));
    expect(at('const refuseInsert = () => {')).toBeLessThan(at('const insertMarkdown = '));
    expect(at('refuseInsert();')).toBeLessThan(at('vditorInstance.value?.insertValue(markdown, render);'));
    const secondHook = editorInsertHooksSource.slice(at('const insertMarkdown = '));
    expect(secondHook.indexOf('refuseInsert();')).toBeLessThan(
      secondHook.indexOf('vditorInstance.value?.insertValue(markdown);'),
    );
  });

  it('the sentence lives in the file that owns the rule; this file carries the NAME and spells it once', () => {
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D): the NAME is `markedNoteInsertCopy` now -- a call, not a const -- and the
    // two counts are the same two sites they always were (the import, and the one `Notify` that carries it). In the
    // other file the count is still 1: `./noteReadOnly.ts` declares it once, and its own new comment block names the
    // KEY (`editor.markedNote.insert.copy`) and not the function name, which is why this needle stays at 1.
    /* RE-POINTED 2026-12-22 (the second split): the NAME and the one `Notify` that carries it stand in
       `./editorInsertHooks.ts`; the composable holds 0 of both, and the sentence is not spelled in any of the
       three files -- the 0-counts are read there now. */
    expect(count(editorInsertHooksSource, 'markedNoteInsertCopy')).toBe(2); // the import + the Notify that carries it
    expect(count(markdownEditorSource, 'markedNoteInsertCopy')).toBe(0);
    expect(count(noteReadOnlySource, 'markedNoteInsertCopy')).toBe(1); // declared once, where the rule lives
    expect(count(editorInsertHooksSource, 'MARKED_NOTE_INSERT_COPY')).toBe(0); // the const spelling, counted GONE
    // no second account: the sentence itself is not spelled in the composable at all
    expect(count(editorInsertHooksSource, 'This note is deleted')).toBe(0);
    /* RE-POINTED 2026-12-21 (the editor split): the THREE negative toasts of this feature are 1 here (this refusal) + 2
       in `./noteSave.ts` (the marked-row save refusal, the no-identifier refusal) -- the two save refusals moved with the
       save body, and the save's POSITIVE answers are not in this count, exactly as before. */
    /* RE-POINTED 2026-12-22 (the second split): the ONE insert refusal stands in `./editorInsertHooks.ts`; the two
       save refusals in `./noteSave.ts` are UNMOVED. THE TOTAL IS THE SAME THREE. */
    expect(count(editorInsertHooksSource, "Notify.create({ type: 'negative'")).toBe(1);
    expect(count(markdownEditorSource, "Notify.create({ type: 'negative'")).toBe(0);
    expect(count(noteSaveSource, "Notify.create({ type: 'negative'")).toBe(2);
  });

  it('the refusal is a word and a toast, and nothing else: no request, no counter, no payload, no baseline', () => {
    /* RE-POINTED 2026-12-22 (the second split): the region is read in `./editorInsertHooks.ts` now. The old shape
       sliced refusal-to-`setEditorTheme` because the theme hook followed the hooks in the composable; the hooks' file
       ends with the hooks, so the region runs refusal-to-end-of-file -- a SUPERSET of the old slice (it adds the two
       hook bodies, which carry 0 of the four needles too), and the claim is measured, not weakened. */
    const region = editorInsertHooksSource.slice(at('const refuseInsert = () => {'));
    expect(count(region, 'NoteService')).toBe(0);
    expect(count(region, 'axios')).toBe(0);
    expect(count(region, 'carriedRevision')).toBe(0);
    expect(count(region, 'contentBaseline')).toBe(0);
    expect(editorInsertHooksSource).toContain(
      "console.warn('insert refused - the note on screen is read-only, and nothing was inserted');",
    );
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D): the same toast, the same 5000 ms, the same one call -- the WORD inside it
    // is asked at that moment (`editor.markedNote.insert.copy`, pinned in both languages in
    // `src/i18n/messages.test.ts`) instead of being read when this module was imported.
    expect(editorInsertHooksSource).toContain('message: markedNoteInsertCopy(), timeout: 5000');
  });
});

describe('the vditor stylesheet still reaches the page (G32, same three import sites as before P4.6)', () => {
  /* Re-pointed by P4.7 (never softened): the third site is `useHistoryPreview.ts`, not `HistoryDialog.vue` — the
     rule P4.6 recorded, "the stylesheet import travels with the code that builds the instance", moved that site
     with the `new Vditor(…)`. Still exactly three import sites app-wide, and still none of them in the view. */
  it('main.ts imports it app-wide, the editor composable and the history preview keep their own, the view and the dialog dropped theirs', () => {
    /* RE-POINTED 2026-12-22 (the second split, the 250-line aim pass): the editor site of the stylesheet travelled
       with the code that builds the instance -- the P4.7 rule -- into `./editorBuild.ts`, so the THREE import sites
       app-wide are `main.ts`, `editorBuild.ts` and the history preview now, and the composable answers 0 for the
       css import beside its 0 value import (both pinned in "the instance, the container choice and the mount"). */
    expect(mainSource).toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(editorBuildSource).toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(markdownEditorSource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(historyPreviewSource).toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(browseSource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(historyDialogSource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
  });
});

describe('the save path ADOPTS the counter the answer carries (P5.7, the load-bearing half of row 5)', () => {
  /* Source-text pins, the idiom this file uses for the half of the composable a mocked Vditor cannot run (G48:
     counted with `split`, never with `new RegExp`). The behaviour itself - `carriedRevision` and `refusalSentence` -
     is pinned as data in `src/api/revisionAdoption.test.ts`, the file that owns them. What is pinned here is that the
     save path CALLS them, in both places it holds a row: the table row `patchRow` patches in place, and the editor's
     own `currentNote`, which the next save reads through `editor.openNote()`.

     WHY A PIN AND NOT A SENTENCE: a client that patches its row with the payload it sent keeps the OLD counter, and
     the next save of the same note is then refused by its own server - a 409 about a race that never happened. That
     is this piece's own failure mode, and the plan names it as the load-bearing part of it. RE-POINTED 2026-12-21
     (the editor split): the save path is `./noteSave.ts` now, so this whole describe reads that file; 0 needle was
     dropped and 0 count softened. */
  it('writes the adopted counter AND the adopted stamp, and not the payload it sent, into both rows it holds', () => {
    // RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your answer 3 (a): "adopt the answer's name and moment at
    // every write, in the one file that already adopts the counter"). The single-line spelling this row used to pin -
    // `const written: Note = { ...payload, revision: … };` - is GONE, and the reason is prettier's 120-column width, not
    // a change of meaning: the stamp spread made the object literal too long for one line, so it is now one property per
    // line. Every claim this row carries is re-taken in the shape the file has now.
    expect(count(noteSaveSource, 'const written: Note = {')).toBe(1);
    expect(count(noteSaveSource, '...payload,')).toBe(1); // the payload is spread FIRST, unchanged
    expect(count(noteSaveSource, 'revision: carriedRevision(response, payload.revision),')).toBe(1);
    expect(
      count(
        noteSaveSource,
        'const written: Note = { ...payload, revision: carriedRevision(response, payload.revision) };',
      ),
    ).toBe(0);
    /* THE NEW HALF, pinned as the line it is and as the rule it reads: the stamp is adopted from the ANSWER, and the
       value it falls back on is the row the TABLE is showing (`notesStore.findRow`), never the payload. A payload is the
       body this client sent, and a body carries no name - the server reads the who out of the credentials - so a client
       that adopted from its own request would be inventing an author. `carriedStamp` lives in the one file the counter
       adoption already lived in (`src/api/revisionAdoption.ts`), which is why this file grows 10 lines and not ten times
       the number of write sites. */
    expect(count(noteSaveSource, '...carriedStamp(response, notesStore.findRow(payload.id) ?? payload),')).toBe(1);
    expect(count(noteSaveSource, 'carriedStamp(')).toBe(1);
    expect(count(noteSaveSource, 'notesStore.patchRow(written.id, written)')).toBe(1);
    expect(count(noteSaveSource, 'editorStore.setCurrentNote(written)')).toBe(1);
    // The old shape - patching the row with the payload, which carries the counter the client already had - is gone, and
    // naming its absence is what keeps it gone.
    expect(count(noteSaveSource, 'notesStore.patchRow(payload.id, payload)')).toBe(0);
  });

  it('shows the sentence the backend wrote when a save is refused, and the shipped copy when there is no sentence', () => {
    expect(count(noteSaveSource, 'const sentence = refusalSentence(error);')).toBe(1);
    expect(noteSaveSource).toContain('message: sentence || error?.message ||');
    // The shipped fallback copy is untouched, because a failure with no `detail` is the case this piece did not change.
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP D): the shipped fallback is the row `editor.save.failed.copy` now, so the
       literal this row used to pin answers ZERO and the ASK answers ONE -- which is the same claim, read the other way.
       The sentence itself is NOT newly found by this act: it is the shipped copy this file has always fallen back to
       when the backend wrote nothing. */
    expect(count(noteSaveSource, ["'An error occurred while saving.'"].join(''))).toBe(0);
    expect(count(noteSaveSource, "msg('editor.save.failed.copy')")).toBe(1);
    // The four asks this file now makes, counted off the file rather than off a plan (the two marked-row refusals are
    // CALLS of `./noteReadOnly.ts`, so they are not in this count -- the two rows above pin them).
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D's leftover, the owner's "Yes all of it"): 4 became 6 -- the save's failure
    // half asks the new pair (`dialog.networkError.urlStart.copy` / `.errorWord.copy`) and the four asks above it stand.
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 6 became 8 -- the transfer `Notify` wrapper asks the new
    // transfer pair; every ask above it stands.
    // RE-POINTED 2026-12-21 (the editor split): 8 became 5 + 2 + 1 -- the FIVE save asks stand in `./noteSave.ts` with the
    // body that fires them, the two transfer answers are in `./editorTransfer.ts` (pinned in its own row above) and the
    // mount's word is the one left here. The claim this row owns -- the save half's asks -- is UNMOVED at 5.
    expect(count(noteSaveSource, "msg('")).toBe(5);
    expect(count(editorTransferSource, "msg('")).toBe(2);
    expect(count(markdownEditorSource, "msg('")).toBe(1);
  });
});

describe('the transfer runs ONE body -- the chord and the toolbar button share it (2026-12-19, the toolbar-button act)', () => {
  /* Source-text pins (G48: `split`, never a constructed RegExp), the idiom this file uses for the half a mocked
     Vditor cannot run. THE CLAIM WORTH PINNING: the owner reported the chord "does not work at all" in his live
     browser, so a button was added -- and a button with its OWN copy of the read would answer a DIFFERENT thing
     than the chord. One body, two callers, is what makes the button a check of the chord and not a second feature. */
  it('the shared function exists once, and both callers call it', () => {
    /* RE-POINTED 2026-12-21 (the editor split): the ONE body and its TWO callers moved together to `./editorTransfer.ts`,
       which is what keeps this row worth pinning -- a split that had copied the read for the button would answer 2 here.
       The composable keeps the ONE line that hands the button to the body (`onTransferToAssistant`), pinned below. */
    expect(count(editorTransferSource, 'const transferSelectionToAssistant = (): boolean => {')).toBe(1);
    // the chord: delegates, and its `preventDefault` still fires on the success path only
    expect(count(editorTransferSource, 'if (!transferSelectionToAssistant()) return;')).toBe(1);
    expect(count(editorTransferSource, 'event.preventDefault();')).toBe(1);
    // the button wrapper: calls the same body, then answers visibly
    expect(count(editorTransferSource, 'if (transferSelectionToAssistant()) {')).toBe(1);
    /* RE-POINTED 2026-12-19 (SECOND ACT, the copy trick -- the owner's ordered rebuild, his word VERBATIM "the trick
       is to ask veditor to do a copy of the selection, grab the clipboard data, and push it"): BOTH needles this row
       pinned are GONE. The shared body reads 0 selection any more - not off the instance, not off the range - so the
       store write carries the text the vendor wrote into the copy event. ONE body and two callers still stand, pinned
       by the three rows above this one. */
    expect(count(codeOnly(editorTransferSource), 'instance.getSelection()')).toBe(0);
    expect(count(editorTransferSource, 'transferStore.sendToAssistant(selected);')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'transferStore.sendToAssistant(captured);')).toBe(1);
    // and 0 second body joined the composable this split wrote (the 0 above is the same claim, read from the core)
    expect(count(codeOnly(markdownEditorSource), 'transferStore.sendToAssistant(')).toBe(0);
  });

  it('the button reaches that body through the toolbar handler, on the saveEntry idiom', () => {
    // composable side: the third thunk of `toolbarHandlers`, answering the entry
    expect(count(markdownEditorSource, 'onTransferToAssistant: () => handleTransferToAssistant(),')).toBe(1);
    // the entries side: the entry calls ONLY the handler it was handed, and joins ALL THREE desktop-and-mobile bars
    // RE-POINTED 2026-12-20 (option 2): 2 became 3 -- the narrow desktop bar is the third list this entry joins, and
    // `handlers.onTransferToAssistant();` above still answers 1 for all three (the entry body is built once).
    // RE-POINTED 2026-12-22 (the third split of the feature): the entry builders live in `./editorToolbarEntries.ts`
    // and the three call sites in `./editorToolbar.ts`; the same four counts, read off the files that hold them now.
    expect(count(editorToolbarEntriesSource, "name: 'transfer-to-assistant',")).toBe(1);
    expect(count(editorToolbarEntriesSource, 'handlers.onTransferToAssistant();')).toBe(1);
    expect(count(editorToolbarSource, 'transferEntry(handlers),')).toBe(3); // desktop, NARROW desktop, and mobile
    expect(count(editorToolbarEntriesSource, "tip: msg('editor.toolbar.transfer.tip')")).toBe(1);
  });

  it('the two answers are dictionary rows fired from the transfer file, the `refuseInsert` idiom', () => {
    /* RE-POINTED 2026-12-21 (the editor split): the wrapper and its two dictionary asks stand in `./editorTransfer.ts`;
       the idiom they stand on (`refuseInsert`, one refusal carrying one row) stands in the composable. */
    expect(
      count(
        editorTransferSource,
        "Notify.create({ type: 'warning', message: msg('editor.transfer.empty.copy'), timeout: 5000 });",
      ),
    ).toBe(1);
    expect(
      count(
        editorTransferSource,
        "msg('editor.transfer.sent.copy') + String(transferStore.pendingDraft?.length ?? 0),",
      ),
    ).toBe(1);
    // the chord stayed silent: 0 `Notify` between the chord's guards and its `preventDefault` -- the THREE SILENT
    // REFUSALS of the 2026-12-18 header are untouched (the file's `Notify` count is now 7: five older, two new).
    /* RE-POINTED 2026-12-21 (the editor split): 7 became 1 + 4 + 2 -- the insert refusal here, the four save answers in
       `./noteSave.ts`, the two transfer answers in `./editorTransfer.ts`. THE TOTAL IS THE SAME SEVEN TOASTS. */
    /* RE-POINTED 2026-12-22 (the second split): 1 + 4 + 2 became 0 + 1 + 4 + 2 -- the insert refusal stands in
       `./editorInsertHooks.ts`, the composable holds 0 `Notify` of any kind, and the other six are UNMOVED. THE
       TOTAL IS THE SAME SEVEN TOASTS. */
    expect(count(markdownEditorSource, 'Notify.create(')).toBe(0);
    expect(count(editorInsertHooksSource, 'Notify.create(')).toBe(1);
    expect(count(noteSaveSource, 'Notify.create(')).toBe(4);
    expect(count(editorTransferSource, 'Notify.create(')).toBe(2);
  });
});

/* TRANSFER PINS (RE-CUT 2026-12-19, SECOND ACT -- the owner's ordered rebuild, his word VERBATIM: "The approach is
   dumb, the trick is to ask veditor to do a copy of the selection, grab the clipboard data, and push it. Problem
   solved. Delegate to a worker, revert the modifications made before and start on this sounder basis."). A pin and
   the text it pins move TOGETHER, the lesson section 57 wrote down. THREE ACTS' NEEDLES DIE HERE, all pinned at 0
   and dated: the DOM WALKER of `d251358` (`fenceRegionOf`, `fenceBodyOf`, `fenceLanguageOf`, `fencedTransferText`,
   the `data-type` region, the `pre > code` read, the `code-block-info` span, the `language-*` class, the
   `hasClosestBy` pair), the VALUE LINE-SCAN of `5c33e01` (`fenceBlockHolding` with its opener/closer regexes, its
   `body.includes` guard, its `open = close + 1` step, its block emit, and the transfer call that fed it the
   instance value), and the trimmed-range-text PAYLOAD path of `97a6273`. WHAT DOES NOT MOVE is pinned in the third
   row: the containment gate, the ONE range read, the both-ends pair, 0 selection ever written back. WHAT IS
   PINNED NEW: the transfer asks the VENDOR for a copy and reads back the text the vendor wrote into that copy
   event. Source-text pins again (G48: `split`, never a constructed RegExp), because this harness mounts 0 DOM
   (0 jsdom -- `src/api/client.test.ts` names why). The vendored copy handlers behind the trick are cited in the
   dated block of `./useMarkdownEditor.ts` and were re-read at this stop against `node_modules/vditor/dist/index.js`
   (4.0.1) at :9645-9646 (`copyEvent` binds on the editor element), :12172-12173 + :7102 (`pre.vditor-reset` and its
   `this.element`, under the container), :12184-12197 (`IR.prototype.copy`, ending in its `setData` pair,
   `stopPropagation` at :12189), :12488-12489 + :12494-12503 (the preview half's own handler), :12718-12744
   (`copyToX`, its own `execCommand` at :12741) and :15390-15426 (`WYSIWYG.prototype.copy`). CITATION CORRECTION,
   same act: the first draft carried :9645-9647, :12166-12171, :12475 and :15390-15407, and the re-read refused all
   four -- the numbers above are the re-taken ones. */
describe('the transfer asks the vendor for a copy and pushes the clipboard data back (2026-12-19, second act)', () => {
  /* RE-POINTED 2026-12-21 (the editor split): the transfer body, its gate and its chord now stand in
     `./editorTransfer.ts`, so every needle of this describe -- the three acts' 0-counts included -- is read off that
     file. 0 needle was dropped and 0 count weakened: the DEAD spellings still answer 0, and where a claim is about
     the whole feature (the `getValue()` family) it is SUMMED across the files the split wrote. */
  it('the walker AND the value line-scan are GONE by name -- every needle of both acts answers 0 in the code', () => {
    // the DOM walker's set, re-pointed from the block above (its own dated SUPERSEDED note NAMES these helpers, and
    // `codeOnly` strips comment, so 0 citation is ever counted as a call)
    expect(count(codeOnly(editorTransferSource), 'fenceRegionOf')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'fenceBodyOf')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'fenceLanguageOf')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'fencedTransferText')).toBe(0);
    expect(count(codeOnly(editorTransferSource), "current.getAttribute('data-type') === 'code-block'")).toBe(0);
    expect(count(codeOnly(editorTransferSource), "region.querySelector('pre > code')")).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'region.querySelector(\'[data-type="code-block-info"]\')')).toBe(0);
    expect(count(codeOnly(editorTransferSource), "classList.contains('vditor-reset')")).toBe(0);
    expect(count(codeOnly(editorTransferSource), "cls.startsWith('language-')")).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'hasClosestBy')).toBe(0);
    /* THE LINE-SCAN, dated to the act that wrote it (`5c33e01`) and dying on the owner's SECOND word of the same
       day: the helper, its opener, its closer test, its step past a matched block, its containment-match guard,
       its block emit, and the transfer call that fed it -- 0 each, named by their own absence. */
    expect(count(codeOnly(editorTransferSource), 'fenceBlockHolding')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'const openRun = ')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'open = close + 1;')).toBe(0);
    expect(
      count(codeOnly(editorTransferSource), "if (selectedText !== '' && body !== '' && body.includes(selectedText))"),
    ).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'lines.slice(open, close + 1)')).toBe(0);
    expect(
      count(codeOnly(editorTransferSource), 'const fenced = fenceBlockHolding(instance.getValue(), selected);'),
    ).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'if (fenced !== null) selected = fenced;')).toBe(0);
    /* THE PAYLOAD PATH OF `97a6273`, dated to the act that wrote it: the range text stopped being the THING
       TRANSFERRED and became only the emptiness test pinned in the third row. `let selected` and the instance
       selection read go with it -- 0 needle of that read survives in the code. */
    expect(count(codeOnly(editorTransferSource), 'selected = range.toString().trim();')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'let selected')).toBe(0);
    expect(count(codeOnly(editorTransferSource), 'instance.getSelection()')).toBe(0);
    // the `getValue()` family shrinks back to the seven sites the transfer acts of 2026-12-18/19 never touched: the
    // `after()` baseline, the two re-init watches, `loadRowContent`, `writeContent`, `hasContentChanged`, the save's
    // `liveValue` -- 8 was the fence read this act removes, 7 is the file before it (comment cites stay stripped)
    // RE-POINTED 2026-12-20 (option 2, the width-crossing rebuild): 7 became 8 -- the fourth route reads the live text
    // over exactly as the two rebuild watches do. 0 selection read joined the file: `instance.getSelection()` above
    // still answers 0.
    /* RE-POINTED 2026-12-21 (the editor split): 8 became 7 + 1 -- the seven reads the rebuild routes, the baseline,
       the row loader and the dirty test do stay here, and the save's `liveValue` read went to `./noteSave.ts` with its
       body. `noteSave.ts` answers 2 for the family and the extra match is its OWN `SaveTarget` interface declaring
       `getValue(): string;` -- the spelling that keeps 0 `Vditor` import in that file, the `./noteReadOnly.ts` idiom;
       the single READ is `instance.getValue()`, pinned 1 in `src/stores/transferStore.test.ts`. `editorTransfer.ts`
       reads 0 value -- the transfer asks the vendor for a copy, never for the editor's text. */
    /* RE-POINTED 2026-12-22 (the second split): 7 became 3 + 4 (+1 declared) -- the four rebuild-route and baseline
       reads stand in `./editorBuild.ts` with the routes that pay them, the row loader, the dirty test and
       `writeContent` in the composable; `noteSave.ts` 2 and `editorTransfer.ts` 0 are UNMOVED. THE TOTAL IS THE SAME
       SEVEN READS -- and `./editorBuild.ts` answers 5, not 4, for the exact reason `./noteSave.ts` answers 2: its
       own `RebuildTarget` interface declares `getValue(): string;` (the structural-target spelling that keeps 0
       `Vditor` value import out of the dep), and the single READ is the four named above. */
    expect(count(codeOnly(markdownEditorSource), 'getValue()')).toBe(3);
    expect(count(codeOnly(editorBuildSource), 'getValue()')).toBe(5);
    expect(count(codeOnly(noteSaveSource), 'getValue()')).toBe(2);
    expect(count(codeOnly(editorTransferSource), 'getValue()')).toBe(0);
  });

  it('the trick, pinned as the four lines it is: bind, ask for the copy, unbind, push what the vendor wrote', () => {
    // 1) THE ASK: the vendor's own copy mechanism, the call `copyToX` itself uses (:12741) -- deprecated-but-alive
    //    in Chromium, and 0 clipboard permission: `navigator.clipboard` is read 0 time in this file
    expect(count(codeOnly(editorTransferSource), "document.execCommand('copy')")).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'navigator.clipboard')).toBe(0);
    // 2) THE LISTENERS: bubble phase, on the container AND on the vendor's own copy nodes under it (`.vditor-reset`
    //    names the IR `pre` at :12172 and the preview `div` at :12489), bound at press time so they run AFTER the
    //    vendor's handler wrote into the event, and unbound by hand -- the once-flag is 0 use here, because the
    //    preview half dispatches a NESTED copy event through the container and a once-flag would be spent on it
    expect(count(codeOnly(editorTransferSource), "addEventListener('copy', grabCopy)")).toBe(1);
    expect(count(codeOnly(editorTransferSource), "removeEventListener('copy', grabCopy)")).toBe(1);
    expect(count(codeOnly(editorTransferSource), "querySelectorAll('.vditor-reset')")).toBe(1);
    // 3) THE READ: the text/plain the vendor's `setData` put into the SAME ClipboardEvent (:12196)
    expect(count(codeOnly(editorTransferSource), 'const data = (event as ClipboardEvent).clipboardData;')).toBe(1);
    expect(count(codeOnly(editorTransferSource), "getData('text/plain')")).toBe(1);
    // 4) THE PUSH: what the event answered is what the store gets -- and an event that answered nothing transfers
    //    nothing, landing on the refusal the toolbar button reports as `editor.transfer.empty.copy`
    expect(count(codeOnly(editorTransferSource), 'let captured')).toBe(1);
    expect(count(codeOnly(editorTransferSource), "if (captured === '') return false;")).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'transferStore.sendToAssistant(captured);')).toBe(1);
  });

  it('the chord gate asks the RANGE, not the event target, and the range is read ONCE -- all of it UNMOVED', () => {
    // the gate line the FENCE act replaced (the 2026-12-18 target containment) answers 0 in the code, and its
    // successor answers 1 -- the full pair is pinned in `src/stores/transferStore.test.ts`, dated
    expect(count(codeOnly(editorTransferSource), '!(target instanceof Node)')).toBe(0);
    expect(count(editorTransferSource, 'if (containedSelectionRange(container) === null) return;')).toBe(1);
    // ONE containment implementation, shared by the chord gate and the transfer body: definition + 2 calls, and the
    // both-ends pair (`container.contains` on `startContainer` AND on `endContainer`) still 2 -- the containment
    // IDEA the owner kept stands unmoved, asked of the range and not of the event target
    expect(count(codeOnly(editorTransferSource), 'containedSelectionRange')).toBe(3);
    expect(count(codeOnly(editorTransferSource), 'window.getSelection()')).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'container.contains(range.')).toBe(2);
    // the two refusals this act writes in the body's place: 0 range, and a range whose text TRIMS TO NOTHING -- the
    // one use `range.toString()` has anywhere in this file now, and it is a test and 0 payload
    expect(count(editorTransferSource, 'if (range === null) return false;')).toBe(1);
    expect(count(editorTransferSource, "if (range.toString().trim() === '') return false;")).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'range.toString()')).toBe(1);
    expect(count(codeOnly(editorTransferSource), 'setSelection')).toBe(0);
  });
});

describe('the new files respect the <= 250 non-test budget (decision D20)', () => {
  it('useMarkdownEditor.ts 349 (99 OVER the aim - measured, not softened), vditorConfig.ts 260 (10 OVER the aim, written down rather than shaved), editorStore.ts 53, noteReadOnly.ts 112 (inside the aim, 138 lines of room) (RE-POINTED 2026-11-07 BY THE R8.3 GROUP D LEFTOVER ACT: 349 became 354, 104 OVER the aim - the 349 above stands as the measurement of the tree it was written on) (RE-POINTED 2026-11-08 BY THE R8.3 STAGE D REBUILD ACT: 354 became 383, 133 OVER the aim - the 354 above stands as the measurement of the tree it was written on) (RE-POINTED 2026-11-10 BY `P8` WORKING SESSION 45, NIGHT AT BOOT, ON THE WORD "Do the recommendation" FOR OPTION (B) OF docs/P8-PLAN.md SECTION 74: 383 became 394, 144 OVER the aim - the 383 above stands as the measurement of the tree it was written on) (RE-POINTED 2026-12-21 BY THE EDITOR SPLIT, the ordered redesign at the line the census names: useMarkdownEditor.ts 608 became 338 - 88 OVER the aim and PAST the 500-line redesign line no more - while noteSave.ts 163 and editorTransfer.ts 217, the two files the split wrote, both stand INSIDE the aim) (RE-POINTED 2026-12-22 BY THE SECOND SPLIT, the 250-line aim pass: useMarkdownEditor.ts 332 became 162 - INSIDE the aim - while editorBuild.ts 217 and editorInsertHooks.ts 55, the two files the split wrote, both stand INSIDE the aim too) (RE-POINTED 2026-12-22 BY THE THIRD SPLIT, the 250-line aim pass, the owner-ordered design change on vditorConfig.ts: 391 became 21 - INSIDE the aim - while editorToolbar.ts 219, editorToolbarEntries.ts 92 and editorUpload.ts 90, the three files the split wrote, all stand INSIDE the aim too, so 0 file of the feature stands over it)', () => {
    /* THE BUDGET MEASUREMENTS, one dated entry per stop. Every number was measured on the tree of its own day, so an
       older number stands as the measurement of the tree it was written on; a row is re-pointed, never deleted, and 0
       file was shaved to make a row pass. Aim 250 lines ("250 lines is not an absolute limit", 2026-10-27, recorded in
       `useBrowseComposition.test.ts`); redesign line 500. THE SIBLING PIN of `useMarkdownEditor.ts` stands in
       `src/i18n/messages.test.ts` (the `grew` table) and is re-pointed IN THE SAME ACT to the same number - the two pins
       of one file move together, the lesson section 57 wrote down; "sibling" below names it. The two ways to pay this
       file's overshoot back are OWED AS QUESTIONS, never taken here: shed the finished-work narration out of this file's
       own `P4.6` header (the idiom that took 257 -> 249 at item 22), or move a call out (measured 0 saved on the
       composition).

       2026-10-27, ask 6 answer (b): 249 -> 266 (+17, 0 shed); `noteReadOnly.ts` new at 91, inside the aim; the file SET in
       `client.test.ts` 83 -> 84.
       2026-10-29, P5.6 (docs/P5-PLAN.md item 24): 266 -> 266 (the save split's two `NoteService` names and the dialog text
       that now names the note added nothing net), plus 16 for ruling (b) of the same day - the no-identifier refusal,
       its copy, and the local `noteId` the ruling made the type carry - so 282, 32 over, accepted on the same ruling.
       2026-10-29/30, P5.7 (your permission 2_8: the file may move off its pinned 282): 282 -> 304 (+22, 0 shed) -
       `revision` in `savePayloadFor`, the counter adoption on the success half (and the two writes it reaches, the table
       row and `currentNote`), the refusal sentence on the failure half, two import names. The `carriedRevision` /
       `refusalSentence` RULES did NOT land here: they are one file, `src/api/revisionAdoption.ts`, called from five write
       sites - the reason the file grows 22 and not 22 times 5.
       2026-10-30 (docs/P5-PLAN.md section 2 item 28, your answer 3 (a)): 304 -> 314 (`git diff HEAD --numstat` 12 / 2 - the
       one-line `written` literal and the one-line import both re-broke). The ten net lines are the save's new half: the
       `carriedStamp` spread and the six comment lines naming why the held value is the row the table shows rather than
       the body this client sent. The rule itself still lives in `src/api/revisionAdoption.ts`, now called from seven
       write sites instead of five.
       2026-11-02, P5.2 row 1 pin 5 (docs/P5.2-PLAN.md section 10 item 5, "read-only at the editor, and the refusal says
       why"): 314 -> 332, and 314 is the number the owner accepted ("Accept 314", ask 17, docs/P5-PLAN.md:6132);
       `git diff --numstat` 21 / 3, net +18. LINE BY LINE: +5 the import line, re-broken onto six by prettier's 120
       columns (no new dependency); +7 the refusal (two comment lines, `const refuseInsert = () => {`, its
       `console.warn`, its one `Notify` carrying the copy, the closing brace, the blank line); +4 and +4 the two hooks
       trading their one silent `if (readOnlyNote.isOn()) return;` for the four-line `if` block that CALLS the refusal
       before returning. Nothing else moved: `readOnlyNote.` still 4, `NoteService.updateNote(` still 1, 0 request,
       payload, counter or baseline line joined. THE OTHER NUMBER: `noteReadOnly.ts` 91 -> **105** (14 / 0 - seven new
       header lines, and seven lines of the second copy, its assignment broken in two by prettier because one line of it
       measures 121 columns), still 145 lines INSIDE the aim. Named rather than buried: the red take of this pin carried
       my prediction **103** in the row title and its expectation and the measurement read **105**, so the number was
       re-taken from the tree, not adjusted to the prediction. 82 OVER the aim, on ASK 7's 18-file list.
       2026-11-04, P7 row 1 (docs/P7-PLAN.md section 10, ASK 45 "(c)"): 332 -> 338 (+6, 0 shed) - `cdn: '/vditor',` (1
       line) and the five-line comment naming what it points at and which script fills it. 0 behaviour line moved
       (`value`, `lang`, `theme`, `toolbarConfig`, `toolbar`, `upload`, `after`, the rebuild watcher byte-identical); the
       vendored tree the option points at is git-ignored and is NOT asserted here. 88 OVER the aim.
       2026-11-05, P7 row 6 (docs/P7-PLAN.md section 28, ASK 56 "(a)"): `vditorConfig.ts` 249 -> 253 (6 / 2) - six comment
       lines naming why `info` left both bars (Vditor's own `toolbar/Info.ts:15` bakes an `unpkg.com` logo URL the `cdn`
       option cannot redirect, and `scripts/cdn-audit.py` counts it as the one vendored asset still asked from an outside
       host), the desktop `more` line re-written without `'info'`, the mobile `'info',` line out. 3 OVER the aim, written
       down rather than shaved: dropping the item costs one line, naming the reason costs six. 338 / 53 / 105 unmoved.
       2026-11-07, P8 row `R8.3` (docs/P8-PLAN.md, the i18n locale mechanism ruled "(B)"): 338 -> 342 (+4, 0 shed) - the
       `vditorLang` import plus the three comment lines naming what replaced the language this file used to spell in its
       options object. 0 behaviour line moved other than that option's VALUE source: `lang` now asks the locale read
       instead of holding a literal, and with the env key absent the answer is the same English spelling, so nothing on
       screen moves. 92 OVER the aim; 253 / 53 / 105 unmoved.
       2026-11-07, P8 row `R8.3` GROUP D (the owner's report "recheck the attachment dialogs too", his word "Run the group
       D"): FOUR files read, THREE written -- 16 / 9 for `useMarkdownEditor.ts` (342 -> 349), 11 / 4 for
       `vditorConfig.ts` (253 -> 260), 11 / 4 for `noteReadOnly.ts` (105 -> 112, so still INSIDE the aim with 138 lines of
       room); `editorStore.ts` carries no diff line, which is why 53 did not move. 99 OVER and 10 OVER, both written down
       rather than shaved. Each +7 is its `import { msg }` line, the comment naming the keyed sentence and prettier's
       re-flow; the `Notify` words swapped one line for one line each. 0 file changed behaviour: no `value`, `cdn`,
       `lang`, `theme`, `toolbarConfig`, `toolbar`, `upload`, `after` or rebuild-watcher line moved, and the only values
       that can now differ are the WORDS, which answer the locale at call time.
       2026-11-07, `R8.3` GROUP D's LEFTOVER SENTENCE (the owner's word "Yes all of it"): 6 / 1 -- 349 -> 354: THREE
       comment lines naming the keyed sentence and the one line of spelled copy becoming THREE lines of call
       (`deps.showNetworkError(` / the composition / `);`); `msg` was already imported. 104 OVER the aim, 146 short of the
       redesign line, named and not shaved: `scripts/gate.sh` names it on its over-aim list (D18).
       2026-11-08, `R8.3` STAGE D's rebuild half (the owner's word "Build it"): 30 / 1 -- 354 -> 383: the import line
       re-written (`currentAppLocale` joining `vditorLang`: 1 added, 1 shed), THIRTEEN comment lines naming the ruling,
       what a press costs the open note and what this row cannot prove, and FIFTEEN lines of the watcher (getter, guard,
       carry-over, `destroy()`, build call, prettier's layout). 0 line of `src/i18n/locale.ts` moved (247, still 3 short
       of its own pin) and 0 row of `src/i18n/messages.ts` joined (1,294 lines, 281 keys): what moves is the LANGUAGE AN
       INSTANCE WAS BUILT WITH, not a word this app spells. 133 OVER, 117 short; 23 files stand over the aim.
       2026-11-10, `P8` working session 45, NIGHT AT BOOT (the owner's "4 ok do it", his shape ruling "Do the
       recommendation", option (B) of `docs/P8-PLAN.md` section 74): 11 / 0 -- 383 -> 394, moved FOR A CORRECTION IN NEW
       TEXT AND NOT FOR BEHAVIOUR: ONE block comment of ELEVEN lines beside `theme: editorTheme(isDark.value)`, because
       that line's trailing sentence ("`isDark` can only be true after a re-init") and `vditorConfig.ts:34`'s ("never at
       mount") both became conditional the moment the layout composable ran the night handler at boot on a
       dark-reporting machine - a correction belongs beside the sentence it qualifies. 144 OVER, 106 short; 0 code of this
       file's own moved, and 260 / 53 / 112 carry no diff line.
       2026-12-18, option A MVP (cross-panel selection transfer, editor -> assistant draft; "Implement MVP of option A"):
       68 / 1 -- 394 -> 461, +67 net, new text and no behaviour of the old: one import line re-written (`onUnmounted`
       joining `onMounted, ref, watch`), one new import (`../../stores/transferStore`), three lines at the store call, and
       SIXTY-THREE in the block under `setEditorTheme` (32 dated comment naming the chord, the vendor-hotkey reading and
       the containment scope, 20 of handler, 10 of registration and removal, 1 blank). 0 census moved: `buildEditor({` 3,
       `resetContentBaseline: false` 2, `contentBaseline.value =` 2, `editorStore.setContentBaseline(` 2, the two
       `destroy();` spellings 1 + 1, `readOnlyNote.` 4, `msg('` 6, `watch(` 3 - the chord handler observes the WINDOW and
       mounts no element, so it adds 0 watcher. 211 OVER, 39 short; sibling 461; the new `src/stores/transferStore.ts`
       stands 52, inside the aim, and joins no over-aim row.
       2026-12-19, preview-half fallback of the `Ctrl+Shift+K` chord (the owner's report VERBATIM "not working"): 25 / 1 --
       461 -> 485: a SEVENTEEN-line dated comment inside the handler, the `let` read re-spelled (`const` -> `let`, its
       trailing comment unchanged) and SEVEN lines of fallback (the gate, `window.getSelection()`, the range read with its
       `rangeCount` guard, the both-ends containment `if`, the trimmed write, two closing braces); the 2026-12-18 refusal
       line stands UNMOVED VERBATIM, now the FINAL gate, 0 blank line added. 235 OVER, 15 short; sibling 485; 0 NEW file
       joined the over-aim list.
       2026-12-19, the transfer toolbar-button act (the owner ordered a SMALL BUTTON IN THE EDITOR TOOLBAR so the transfer
       can be checked visibly): 66 / 13 -- 485 -> 538: the extracted `transferSelectionToAssistant` (its dated comment,
       the instance guard, the container read, and the PREVIEW-HALF FALLBACK comment and code MOVED VERBATIM from the
       chord), the chord's three-line delegation, the `handleTransferToAssistant` `Notify` wrapper, one `toolbarHandlers`
       line. 32 / 0 for `vditorConfig.ts` -- 260 -> 292: the interface line, the `TRANSFER_ICON_SVG` glyph, the
       `transferEntry` builder and their notes, two array lines. 288 OVER; sibling 538.
       2026-12-19, the FENCE act (the owner's report VERBATIM "the selection should be taken INSIDE the vditor instance,
       there is a problem with ```md for instance"): 148 / 10 -- 538 -> 676, +138 net, 426 OVER and 126 short of the
       redesign line: a 30-line dated header naming what a fence selection answered before (the IR half and the preview
       half, each with its measured vendored structure), FIVE module-level helpers with dated notes (`fenceRegionOf`,
       `fenceBodyOf`, `fenceLanguageOf`, `fencedTransferText`, `containedSelectionRange` - the vendor's own walk
       re-spelled because `node_modules/vditor/dist/index.js` exports the `Vditor` class only), a 17-line note naming the
       mixed-selection rule and the SV case, and the chord's gate swapped for a range check with its 10-line note quoting
       the tester's finding. 0 census moved (`Notify.create(` 7, `msg('` 8, `instance.getSelection()` 1,
       `buildEditor({` 3, `readOnlyNote.` 4, `watch(` 3 all stand), 0 dictionary row keyed. Sibling 676.
       2026-12-19, the SUPERSESSION of the fence act (the owner's word VERBATIM "It does not make sense, you should get the
       data by retrieving it directly on the vditor instance!"): 59 / 70 -- 676 -> 665, -11 net, 415 OVER - 11 short of
       the 426 named above, measured, not shaved. The walker's 72 lines (its four helpers and their comments) are GONE;
       50 stand in their place (an 11-line SUPERSEDED note, a 7-line comment and a 31-line value-based line-scan,
       `fenceBlockHolding`); a 12-line dated note re-keys the transfer call to `instance.getValue()`; the FENCE-AWARE
       header and THE FENCE HALF note stand UNMOVED. The act's own record is the dated SUPERSEDED note inside
       `./useMarkdownEditor.ts`. 0 census moved, the list above re-taken whole. Sibling 665.
       2026-12-19, SECOND ACT -- the copy trick (the rebuild quoted VERBATIM in the TRANSFER PINS header above): 40 / 74 --
       665 -> 638, -27 net, so the file stands 388 OVER the aim and 138 short of the redesign line: it shrank, and it is
       STILL 388 lines of shrink away from the aim, named and not shaved. THE 100 REMOVED LINES: 39 of `fenceBlockHolding`
       with its doc comment, 48 of the four dated in-body notes of `97a6273` / `d251358` / `5c33e01` (17, 6, 13 and 12
       lines) whose code those acts had already removed around them, and the rest selection reads, the fence call, the
       old store write and blanks. THE 73 ADDED: a 45-line supersession block carrying the vendor citations and its own
       6-line CITATION CORRECTION, a 3-line SUPERSEDED-IN-PART note, a 7-line in-body note and the 18 code lines of the
       trick (guards, listener, ask, unbind, refusal, write). The ONLY census move: `getValue()` in the CODE goes 8 -> 7 with the fence read gone. Sibling 631, then the
       same 638 after the 7-line CITATION CORRECTION added to that file's dated block.
       2026-12-19 SECOND HALF (assistant -> editor, the owner's ordered "Copy to Editor" act, the REVERSE of the transfer
       this file's own rows pin): 46 / 0 -- 638 -> 684: a 26-line dated block (the ASSISTANT -> EDITOR note, its caret
       paragraph included), 16 lines of code and 4 blanks. THE 16 CODE LINES: the decline-and-consume body (five lines
       with its closing brace), its watcher (six), the `after()` announcement, and the three withdrawals (two rebuild
       destroys, one `onUnmounted`). 0 census moved: `refuseInsert` 3, `sendToAssistant(captured);` 1,
       `event.preventDefault();` 1, `readOnlyNote.` 4 all unchanged. Sibling 684.
       2026-12-19 THIRD ACT (the REMAINS fix of the reverse transfer; the owner on the mobile "Copy to Editor" button,
       VERBATIM "Copy to Editor" is "really annoying"): 37 / 6 -- 684 -> 715, net +31 after the act's own formatting,
       465 OVER and 35 short of the redesign line: a 23-line dated block (THE SECOND DECLINE note, which quotes the 19
       Dec "WHY 0 WAKE IS ENOUGH HERE" row before moving it), a 3-line doc comment, the 4-line `editorPanelIsOnScreen`
       visibility helper with its 1-line decline, and the watcher itself - the 6-line single-source form goes, a 3-line
       `[() => transferStore.pendingEditorText, () => transferStore.editorWakeTick]` pair stands (Prettier collapses it,
       which is 3 of the 6 lines the diff sheds). `watch(` still 4 (the helper and its notes spell 0 new `watch(`),
       `consumePendingEditorText()` still 1, `insertValue(pending, true);` still 1, `withdrawEditorPanel();` still 3, 0
       dictionary row keyed, 0 locale added. Sibling 715.
       2026-12-19 GAP ACT (gap 2, the owner's ordered Copy-to-Editor finish): 6 / 0 -- 715 -> 721, all six lines inside
       `takeTextFromAssistant`: a 4-line dated comment, the `refusedAtHand` read, the `reportEditorLanding` line. 0 new
       `Notify.create(`, `msg('`, `watch(` or `insertValue(`. Sibling 721.
       2026-12-19, REMAINS row 3 item 3 (the owner-ordered console strip): 721 -> 715 -- five debug `console.log` lines left
       `./useMarkdownEditor.ts` (the 'layout crossed 768px' one standing as a three-line statement), one dated line names
       the act, prettier joins the blanks left at the removal sites; `vditorConfig.ts` 292 -> 288 the same way (five lines
       out, one note in). 0 behavior moved beyond the printing; `watch(` 4, `msg('` 8, `Notify.create(` 7 re-taken and
       STAND. Sibling 714.
       2026-12-20, the owner's ordered iPad narrow-column toolbar, option 2: 714 -> 796 (+82: one `ResizeObserver`, one
       rebuild route, one width read, and the dated comment naming the vendor facts they stand on - the citations
       themselves are spelled in `./vditorConfig.ts`); `vditorConfig.ts` 288 -> 391 (+103: the narrow list, the threshold,
       the measured fit facts). 0 dependency joined either file; `watch(` 4, `msg('` 8, `Notify.create(` 7, `updateNote(` 1
       re-taken and STAND - the live width decision is a `ResizeObserver`, deliberately not a fourth `watch(`.
       2026-12-21, THE EDITOR SPLIT (the ordered redesign at the line the census names): 796 -> 608 -> 338. The comment
       compression of 21 Dec put it at 608 - 108 PAST the redesign line, 340 code lines and 68 blank ones - which is why
       the census says a file cannot cross that line until its CODE moves. This act moves code, in two pieces, and 0
       behavior with it: the SAVE PATH (the two refusals that speak, the silent one, the dirty check, the one PATCH, the
       counter / stamp adoption -- 163 lines) to `./noteSave.ts`, and the PANEL TRANSFER both ways (the containment
       range, the copy trick, the chord, the button wrapper, the reverse consume and its watcher -- 217 lines) to
       `./editorTransfer.ts`. THE COMPOSABLE KEEPS WHAT THE SPLIT MUST NOT MOVE: the ONE `new Vditor(...)`, the mount, the
       three rebuild routes, the two insert hooks, the row loader and the four-part note check. BOTH NEW FILES STAND
       INSIDE the 250 aim (217 and 163), so 0 joins an over-aim row and 0 file in `src/features/editor/` stands past 500.
       THE CENSUSES RE-TAKEN, STANDING AS TOTALS: `watch(` 3 + 1, `msg('` 1 + 2 + 5, `Notify.create(` 1 + 4 + 2,
       `updateNote(` 0 + 1, `getValue()` 7 + 1, `readOnlyNote.` 4 + 1, `refuseInsert` 3 + 1 -- the same claims, read
       across the files that now hold them. THE SIBLING PIN moved in the same act: this file left that table's over-aim
       list only in the sense that it no longer stands past the redesign line, and the two new files ask the dictionary 2
       and 5 times.
       2026-12-22, THE SECOND SPLIT (the 250-line aim pass, the owner-ordered design change on this file): 332 -> 162,
       0 behavior with it. The `new Vditor(...)` build, the box-width observer, `rebuildForToolbarWidth` and the two
       rebuild watchers (140 code lines plus their dated comments) moved to `./editorBuild.ts` (217), and the two
       insert hooks and the refusal both call moved to `./editorInsertHooks.ts` (55) -- BOTH INSIDE the 250 aim, so 0
       file of this feature stands over the aim but `vditorConfig.ts` (391, written down since 2026-11-05), and the
       composable itself is INSIDE the aim for the first time: 162. THE CENSUSES RE-TAKEN, STANDING AS TOTALS:
       `watch(` 0 + 3, `buildEditor({` 1 + 3, `resetContentBaseline: false` 0 + 3, `contentBaseline.value =` 1 + 1,
       the two `destroy();` spellings 0 + 1 each, `readOnlyNote.` 1 + 1 + 2 + 1, `refuseInsert` 0 + 3 + 1,
       `Notify.create(` 0 + 1 + 4 + 2, `getValue()` 3 + 5 + 2 + 0 (the 5 is 4 reads + the `RebuildTarget`
       declaration, the `noteSave.ts` reading), `withdrawEditorPanel();` 1 + 3 -- the same claims,
       read across the files that now hold them. THE SIBLING PIN in `src/i18n/messages.test.ts` left its `grew` table
       in the same act: a file INSIDE the aim is not a `grew` row, and the census still carries its count.
       2026-12-22, THE THIRD SPLIT (the 250-line aim pass, the owner-ordered design change on `vditorConfig.ts`):
       391 -> 21, 0 behavior with it. The four bars and the one measured number that chooses the desktop one moved
       to `./editorToolbar.ts` (219), the pieces every bar is built from -- the handler contract, the glyphs each
       declared ONCE, the three custom entries -- to `./editorToolbarEntries.ts` (92), and the upload hooks to
       `./editorUpload.ts` (90): ALL INSIDE the 250 aim, so 0 file of this feature stands over the aim now. THE
       CENSUSES RE-TAKEN, STANDING AS TOTALS: `msg('` 5 = 3 + 2 + 0 -- the three tips in the entries file, the two
       Notify copies in the upload file, 0 in the file that keeps the container / theme mappings -- and the five
       glyph declarations and five `<svg` strings read off `./editorToolbarEntries.ts` in `vditorConfig.test.ts`,
       the transfer needles read off the two files that hold them in this file: the same claims, read across the
       files that now hold them. FIVE OLDER CENSUS ROWS RE-TAKEN for the wiring the split wrote into them
       (`useMarkdownEditor.ts` 162 -> 168, `editorBuild.ts` 217 -> 218, `editorTransfer.ts` 199 -> 201,
       `noteReadOnly.ts` 103 -> 105, `useAttachments.ts` 234 -> 236), 0 code line moved in any of them.
       THE SIBLING PINS moved in the same act: the census rows, the `?raw` needles and the
       file-count sweeps re-pointed with dated notes. */
    expect(lines(markdownEditorSource)).toBe(EXPECTED_LINES['features/editor/useMarkdownEditor.ts']);
    expect(lines(vditorConfigSource)).toBe(EXPECTED_LINES['features/editor/vditorConfig.ts']);
    expect(lines(editorStoreSource)).toBe(EXPECTED_LINES['stores/editorStore.ts']);
    expect(lines(noteReadOnlySource)).toBe(EXPECTED_LINES['features/editor/noteReadOnly.ts']);
    // 2026-12-21 (the editor split): the two files it wrote, pinned like the four above, and measured against both lines
    expect(lines(noteSaveSource)).toBe(EXPECTED_LINES['features/editor/noteSave.ts']);
    expect(lines(editorTransferSource)).toBe(EXPECTED_LINES['features/editor/editorTransfer.ts']);
    expect(EXPECTED_LINES['features/editor/noteSave.ts']).toBeLessThan(250);
    expect(EXPECTED_LINES['features/editor/editorTransfer.ts']).toBeLessThan(250);
    // 2026-12-22 (the second split): the two files THIS act wrote, pinned and measured like the four above
    expect(lines(editorBuildSource)).toBe(EXPECTED_LINES['features/editor/editorBuild.ts']);
    expect(lines(editorInsertHooksSource)).toBe(EXPECTED_LINES['features/editor/editorInsertHooks.ts']);
    expect(EXPECTED_LINES['features/editor/editorBuild.ts']).toBeLessThan(250);
    expect(EXPECTED_LINES['features/editor/editorInsertHooks.ts']).toBeLessThan(250);
    // 2026-12-22 (the third split): the three files THIS act wrote, pinned and measured like the ones above
    expect(lines(editorToolbarSource)).toBe(EXPECTED_LINES['features/editor/editorToolbar.ts']);
    expect(lines(editorToolbarEntriesSource)).toBe(EXPECTED_LINES['features/editor/editorToolbarEntries.ts']);
    expect(lines(editorUploadSource)).toBe(EXPECTED_LINES['features/editor/editorUpload.ts']);
    expect(EXPECTED_LINES['features/editor/editorToolbar.ts']).toBeLessThan(250);
    expect(EXPECTED_LINES['features/editor/editorToolbarEntries.ts']).toBeLessThan(250);
    expect(EXPECTED_LINES['features/editor/editorUpload.ts']).toBeLessThan(250);
    /* THE LINE THIS ACT EXISTS FOR, pinned rather than promised: the redesign line 2026-10-30 rules at, read off the
       census for every file of this feature -- 0 of them past 500 now, `useMarkdownEditor.ts` included (608 -> 338).
       The composable is STILL over the 250 aim (88 lines over), which is written down rather than shaved. */
    /* RE-POINTED 2026-12-22 (the second split): the composable is INSIDE the aim now (162), so the rule this row
       stated flips with the fact it stated: the file named OVER the aim gets `> 250`, the file named inside it gets
       `< 250` -- the census owns the number either way, and the two new files join the loop below at the 500 line
       like the five before them. */
    /* RE-POINTED 2026-12-22 (the third split): `vditorConfig.ts` is INSIDE the aim now (21), the last file of the
       feature that stood over it, and the three files THIS act wrote join the loop below at the 500 line like the
       eight before them: 0 file of the feature stands over the aim. */
    for (const name of [
      'features/editor/useMarkdownEditor.ts',
      'features/editor/vditorConfig.ts',
      'features/editor/noteReadOnly.ts',
      'features/editor/noteSave.ts',
      'features/editor/editorTransfer.ts',
      'features/editor/editorBuild.ts',
      'features/editor/editorInsertHooks.ts',
      'features/editor/editorToolbar.ts',
      'features/editor/editorToolbarEntries.ts',
      'features/editor/editorUpload.ts',
    ]) {
      expect(EXPECTED_LINES[name], name).toBeLessThan(500);
    }
    expect(EXPECTED_LINES['features/editor/useMarkdownEditor.ts']).toBeLessThan(250);
  });
});
