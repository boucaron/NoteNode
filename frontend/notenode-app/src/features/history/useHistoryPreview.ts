import { ref } from 'vue';
import Vditor from 'vditor';
import 'vditor/dist/index.css';

import { editorTheme } from '../editor/vditorConfig';
import { msg } from '../../i18n/messages';
import { vditorLang } from '../../i18n/locale';

/**
 * P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row: HistoryDialog owns its OWN Vditor instance, so it consumes
 * `features/editor/vditorConfig.ts`, created at `P4.6`) — the History dialog's preview editor moved out of
 * `HistoryDialog.vue` unchanged: the options object, the mount `setTimeout`, the 300 ms "select the last
 * entry" timer and every console line came across as they were. Two things are consumed rather than
 * re-declared:
 *  - `editorTheme()` from `../editor/vditorConfig.ts` — one `'dark' | 'classic'` spelling for both editors
 *    (`useMarkdownEditor.ts` uses the same function);
 *  - the vditor stylesheet import, which travels with the code that builds the instance (`P4.6`'s rule).
 *    Still exactly three import sites app-wide: `src/main.ts`, `useMarkdownEditor.ts` and this file
 *    (`useMarkdownEditor.test.ts` pins the three, G32).
 *
 * The bar is NOT `desktopToolbar()` minus its custom buttons — measured, not assumed: `desktopToolbar()`
 * renders `save`, `upload` and `sponsor` at the FRONT with inline SVG glyphs plus `click()` handlers bound
 * to the note editor's save and to `showAttachmentDialog()`, neither of which belongs in a read-only
 * preview; the history bar as shipped started at `emoji` and put `upload` between `insert-after` and
 * `record`. Both shapes are pinned as data (`useHistory.test.ts`, `vditorConfig.test.ts`): the difference
 * is recorded, not silently unified. The bar as shipped also carried Vditor's own `upload` button and NO
 * `upload: { … }` options — that button never had this app's upload configuration pointed at it (no `url`,
 * no `fieldName`, no `accept`); the upload hooks in `vditorConfig.ts` belong to the note editor's instance.
 * `upload` itself left at the read-only cut of 2026-11-06, recorded inside `historyToolbar()` below.
 */

/** The container `HistoryDialog.vue` renders for the preview. `EDITOR_CONTAINER_IDS` in `vditorConfig.ts` maps
 *  the two NOTE editors; this third editor is the dialog's own and is not part of that mapping. */
export const HISTORY_CONTAINER_ID = 'vditorHistory';

/** Vditor's toolbar for the history preview — Vditor's read-only half only (ruled 2026-11-06; the list of
 *  what left stands below). A function (the `vditorConfig.ts` shape) so a test can read it as data. */
export function historyToolbar(): (string | { name: string; toolbar: string[] })[] {
  return [
    'export',
    '|',
    'outline',
    'code-theme',
    'content-theme',
    'help',
    /* 2026-11-06, P8 row `R8.1` follow-up (the owner's browser reading of the open History panel): this bar
       is now the READ-ONLY half of Vditor's toolbar and nothing else. Measured out of the installed package
       (vditor 4.0.1, `node_modules/vditor/dist/index.js`): `Constants.EDIT_TOOLBARS` (line 2659) is `emoji,
       headings, bold, italic, strike, link, list, ordered-list, outdent, indent, check, line, quote, code,
       inline-code, insert-after, insert-before, upload, record, table`; `Vditor.prototype.disabled()` (line
       15908) puts the disabled class on those plus `undo, redo, fullscreen, edit-mode` and sets
       `contenteditable="false"`; and `setEditMode` (line 9404) calls `enableToolbar(...EDIT_TOOLBARS)` on
       EVERY mode switch — so a bar that offers `edit-mode` or `both` can be clicked back into a live editor,
       and offering only `export, outline, code-theme, content-theme, help` is the shape that cannot be
       undone by a click. What left this bar: the 24 mutating or mode-switching entries just listed, and
       `both`, `preview` and `devtools` from the `more` group (whose eight items became these five). `export`
       STAYS: docs/P8-PLAN.md section 11 measured it as already present here, and it is the front half of
       row R8.2. */
    /* ASK 57 "(a)" (2026-11-05): `info` is dropped from this third bar too, for the measured reason ASK 56
       "(a)" gave for the two note-editor bars — Vditor's own `toolbar/Info.ts:15` bakes
       `<img src="https://unpkg.com/vditor/dist/images/logo.png">`, which the `cdn` option cannot redirect,
       and `scripts/cdn-audit.py` counts it as the one vendored asset (2,050 B, already local at
       `public/vditor/dist/images/logo.png`) still asked from an outside host. With `info` gone from all
       three bars there is no click path to that URL left in this application; the literal still ships
       inside the bundle, because Vditor's toolbar factory (`index.js:14460`, `case "info":`) is bundled
       whatever our arrays say — the limit `scripts/cdn-audit.py` prints. */
  ];
}

/* `R8.3` history tranche (2026-11-07): the initial preview text (before the first history entry arrives) and
 * the text `setVDitorHistoryContent()` writes (a dead call today, pinned as shipped) are dictionary rows of
 * `src/i18n/messages.ts` — `history.preview.loading.copy` and `history.preview.empty.copy` — asked at the
 * moment the preview is built or written: a const fixed at import time is a word a language press cannot
 * move. Both are MARKDOWN and stay markdown in French (`# Chargement`, `# Vide`), because Vditor draws them
 * as a heading. */

/** The history preview, as `HistoryDialog.vue`'s setup owned it. Named through the composable itself — the
 *  same idiom `useNoteRowSelection.ts` uses for `notesStore` (`ReturnType<typeof useNotesStore>`): Vue's
 *  `ref()` runs its type argument through `UnwrapRef`, and vditor's `Vditor` class has private members
 *  (`isDestroyed`, `showErrorTip`, `init`, `vditor/dist/index.d.ts:4-13`), so spelling the field as
 *  `Ref<Vditor | null>` asks for a type `ref()` deliberately does not hand back. `useMarkdownEditor.ts`
 *  never annotates its instance for the same reason. */
export type HistoryPreview = ReturnType<typeof useHistoryPreview>;

/** `isDark` is handed in as the dialog's own `toRef(props, 'isDark')` — store -> `Browse.vue` -> dialog
 *  prop, read-only from here (`useLayoutPanels.test.ts` pins this direction). */
/* No return annotation on purpose: the exported `HistoryPreview` alias above IS this function's inferred
   return type; annotating it here would be a circular reference (TS2456 / TS2577). */
export function useHistoryPreview(deps: { isDark: { value: boolean } }) {
  const { isDark } = deps;

  const vditorHistoryInstance = ref<Vditor | null>(null);
  const vditorHistoryContent = ref('');

  const getVDitorHistoryContent = () => {
    // REMAINS row 3 item 3 (2026-12-19): the 3 debug console.log lines this held are gone; 0 behavior moved.
    vditorHistoryContent.value = vditorHistoryInstance.value?.getValue() ?? msg('history.preview.noValue.copy');
  };

  /** 2026-11-06 (`R8.1` follow-up): the History preview is a VIEW of a saved version, never an editor.
   *  Vditor's own `disabled()` is what makes that true — `contenteditable="false"` on the editing element
   *  plus the disabled class on `Constants.EDIT_TOOLBARS` and on `undo`, `redo`, `fullscreen`, `edit-mode`
   *  (index.js line 15908) — and it is applied HERE rather than at one call site, because `setValue`
   *  re-renders the editing DOM and a missed re-assert is exactly the hole this closes. A disabled Vditor
   *  is a read-only Vditor, not a hidden one: `getValue()` still answers the full text. */
  const applyHistoryPreviewReadOnly = () => {
    vditorHistoryInstance.value?.disabled();
  };

  const setVDitorHistoryContent = () => {
    vditorHistoryInstance.value?.setValue(msg('history.preview.empty.copy'));
    // 2026-11-06: `setValue` re-renders the editing DOM, so the read-only state is RE-ASSERTED after it
    // rather than assumed to survive it. Idempotent — `disabled()` on an already-disabled instance adds
    // nothing.
    applyHistoryPreviewReadOnly();
  };

  const setPreviewContent = (content: string) => {
    vditorHistoryInstance.value?.setValue(content);
    // The same re-assert, and this is the call every history pick makes — the dialog's own selection watcher
    // and ./useHistoryTableRoutes.ts's `selectHistoryRow` both run through it.
    applyHistoryPreviewReadOnly();
  };

  const updateDarkMode = () => {
    if (vditorHistoryInstance.value) {
      vditorHistoryInstance.value.setTheme(editorTheme(isDark.value));
    }
  };

  const mountHistoryPreview = () => {
    // Re-initialize Vditor after the dialog is shown (`HistoryDialog`'s own line, kept across the move).
    vditorHistoryInstance.value = new Vditor(HISTORY_CONTAINER_ID, {
      value: msg('history.preview.loading.copy'), // Initial value
      height: 'auto',
      // `R8.3` (2026-11-07, ruled "(B)"): the language comes from `../../i18n/locale.ts` now instead of being
      // spelled here; absent the env key the answer is the English spelling this line used to hold, so this
      // preview mounts as it did. The gap this left open — Vditor's DEFAULT CDN loading this instance's
      // language file, while `P7` row 1 had pointed only the EDITOR at the local mirror — is closed by the
      // `cdn` line below it.
      lang: vditorLang(),
      // `R4` (2026-11-07, the GERMAN act, docs/P8-PLAN.md section 22, the owner's ruling "give the history
      // preview cdn: '/vditor'"): the gap named above was never theoretical — the line above asks
      // `vditorLang()`, so a German screen opened this dialog and took `de_DE.js` from
      // `https://unpkg.com/vditor@4.0.1` while the editor took the same file from the local mirror
      // (`public/vditor/dist/js/i18n/`, 12 files, `de_DE.js` among them). The mirror answers now. Vditor
      // still fixes the language when an INSTANCE IS BUILT, so this preview's toolbar words move on a
      // re-mount (`mountHistoryPreview` runs on every dialog open), not on a press — the half of STAGE D
      // `R4` that does not settle.
      cdn: '/vditor',
      theme: editorTheme(false), // 'classic' at mount; `after()` re-themes it
      toolbarConfig: {
        hide: false,
        pin: true,
      },
      toolbar: historyToolbar(),

      after() {
        // Update after editor initialization
        vditorHistoryContent.value = vditorHistoryInstance.value?.getValue() ?? '';
        updateDarkMode();
        // 2026-11-06 (`R8.1`): read-only from the first paint, not only after the first pick.
        applyHistoryPreviewReadOnly();
      },
    });
  };

  return {
    vditorHistoryInstance,
    vditorHistoryContent,
    getVDitorHistoryContent,
    setVDitorHistoryContent,
    setPreviewContent,
    updateDarkMode,
    mountHistoryPreview,
    // 2026-11-06 (`R8.1`): the read-only rule, owned here and re-asserted on every content write.
    applyHistoryPreviewReadOnly,
  };
}
