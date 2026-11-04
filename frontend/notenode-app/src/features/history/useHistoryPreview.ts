import { ref } from 'vue';
import Vditor from 'vditor';
import 'vditor/dist/index.css';

import { editorTheme } from '../editor/vditorConfig';

/**
 * P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row: "HistoryDialog **owns its own Vditor instance** → it must consume
 * `features/editor/vditorConfig.ts` (`P4.6` created it)") — the History dialog's preview editor, taken out of
 * `HistoryDialog.vue` and put next to the rest of the history feature. A move, not a redesign: the options
 * object, the mount `setTimeout`, the 300 ms "select the last entry" timer and every `console` line came across
 * as they were. Two things are consumed rather than re-declared:
 *  - `editorTheme()` from `../editor/vditorConfig.ts` — the `'dark' | 'classic'` spelling is now written in one
 *    place for both editors in this app (`useMarkdownEditor.ts` uses the same function);
 *  - the vditor stylesheet import, which travels with the code that builds the instance (the rule `P4.6`
 *    recorded for its own composable). Still exactly three import sites app-wide: `src/main.ts`,
 *    `useMarkdownEditor.ts` and this file (`useMarkdownEditor.test.ts` pins the three, G32).
 *
 * NOT shared with `vditorConfig.ts`, and the reason is measured rather than convenient: the history bar is NOT
 * `desktopToolbar()` minus the two custom buttons. `desktopToolbar()` renders `save`, `upload` and `sponsor` at
 * the FRONT (`save`, `upload`, `sponsor`, `'|'`, `emoji`, …) and its Save/Attachments entries carry inline SVG
 * glyphs plus `click()` handlers bound to the note editor's save and to `showAttachmentDialog()` — neither of
 * which belongs in a read-only history preview. `HistoryDialog`'s bar starts at `emoji` and puts `upload`
 * between `insert-after` and `record`. Both shapes are pinned as data (`useHistory.test.ts`), the same rung
 * `vditorConfig.test.ts` stands on, so the difference is recorded instead of silently unified.
 *
 * The history bar keeps Vditor's own `upload` button and NO `upload: { … }` options — the shipped shape: that
 * button has never had this app's upload configuration pointed at it (no `url`, no `fieldName`, no `accept`).
 * Pinned as shipped, not fixed: the upload hooks in `vditorConfig.ts` belong to the note editor's instance.
 */

/** The container `HistoryDialog.vue` renders for the preview. `EDITOR_CONTAINER_IDS` in `vditorConfig.ts` maps
 *  the two NOTE editors; this third editor is the dialog's own and is not part of that mapping. */
export const HISTORY_CONTAINER_ID = 'vditorHistory';

/** Vditor's toolbar for the history preview — the list `HistoryDialog.vue` wrote inline, entry for entry,
 *  separators and `more` group included. A function (the `vditorConfig.ts` shape) so a test can read it as data. */
export function historyToolbar(): (string | { name: string; toolbar: string[] })[] {
  return [
    'emoji',
    'headings',
    'bold',
    'italic',
    'strike',
    'link',
    '|',
    'list',
    'ordered-list',
    'check',
    'outdent',
    'indent',
    '|',
    'quote',
    'line',
    'code',
    'inline-code',
    'insert-before',
    'insert-after',
    '|',
    'upload',
    'record',
    'table',
    '|',
    'undo',
    'redo',
    '|',
    'fullscreen',
    'edit-mode',
    {
      name: 'more',
      /* ASK 57 "(a)" (2026-11-05): `info` is dropped from this third bar too, on the owner's word, for the same
         measured reason ASK 56 "(a)" removed it from the two note-editor bars -- Vditor's own `toolbar/Info.ts:15`
         bakes `<img src="https://unpkg.com/vditor/dist/images/logo.png">`, which the `cdn` option cannot redirect, and
         `scripts/cdn-audit.py` counts it as the one vendored asset (2,050 B, already local at
         `public/vditor/dist/images/logo.png`) still asked from an outside host. With it gone from all three bars there
         is NO click path to that URL left in this application; the literal still ships inside the bundle, because
         Vditor's toolbar factory (`node_modules/vditor/dist/index.js:14460`, `case "info":`) is bundled whatever our
         arrays say -- which is exactly the limit `scripts/cdn-audit.py` prints. */
      toolbar: ['both', 'code-theme', 'content-theme', 'export', 'outline', 'preview', 'devtools', 'help'],
    },
  ];
}

/** `HistoryDialog`'s initial preview text, before the first history entry arrives. */
export const HISTORY_INITIAL_VALUE = '# Loading';
/** The text `setVDitorHistoryContent()` writes (a dead call today — pinned as shipped, see below). */
export const HISTORY_EMPTY_VALUE = '# Empty';

/** The history preview, as `HistoryDialog.vue`'s setup owned it. Named through the composable itself — the same
 *  idiom `useNoteRowSelection.ts` uses for `notesStore` (`ReturnType<typeof useNotesStore>`): Vue's `ref()` runs
 *  its type argument through `UnwrapRef`, and `vditor`'s `Vditor` class has **private** members (`isDestroyed`,
 *  `showErrorTip`, `init`, `vditor/dist/index.d.ts:4-13`), so spelling the field as `Ref<Vditor | null>` asks for
 *  a type `ref()` deliberately does not hand back. `useMarkdownEditor.ts` never annotates its instance for the
 *  same reason. */
export type HistoryPreview = ReturnType<typeof useHistoryPreview>;

/**
 * `isDark` is handed in as the dialog's own `toRef(props, 'isDark')` — the direction `stores/uiStore.ts` writes
 * down (store -> `Browse.vue` -> dialog prop, read-only from here) and the one `useLayoutPanels.test.ts` pins.
 */
/* No return annotation on purpose: the exported `HistoryPreview` alias above IS this function's inferred return
   type, and annotating it here would be a circular reference (TS2456 / TS2577). */
export function useHistoryPreview(deps: { isDark: { value: boolean } }) {
  const { isDark } = deps;

  const vditorHistoryInstance = ref<Vditor | null>(null);
  const vditorHistoryContent = ref('');

  const getVDitorHistoryContent = () => {
    console.log('getVDitorHistoryContent called + ' + vditorHistoryInstance.value?.getValue());
    vditorHistoryContent.value = vditorHistoryInstance.value?.getValue() ?? 'No value';
  };

  const setVDitorHistoryContent = () => {
    console.log('setVDitorHistoryContent called + ');
    vditorHistoryInstance.value?.setValue(HISTORY_EMPTY_VALUE);
  };

  const setPreviewContent = (content: string) => {
    vditorHistoryInstance.value?.setValue(content);
  };

  const updateDarkMode = () => {
    if (vditorHistoryInstance.value) {
      vditorHistoryInstance.value.setTheme(editorTheme(isDark.value));
    }
  };

  const mountHistoryPreview = () => {
    // Re-initialize Vditor after the dialog is shown (`HistoryDialog`'s own comment, kept).
    vditorHistoryInstance.value = new Vditor(HISTORY_CONTAINER_ID, {
      value: HISTORY_INITIAL_VALUE, // Initial value
      height: 'auto',
      lang: 'en_US',
      theme: editorTheme(false), // 'classic' at mount, exactly as written; `after()` re-themes it
      // toolbar: ['emoji', 'headings', 'bold', 'italic', 'list'],   <- the original commented-out line, kept
      toolbarConfig: {
        hide: false,
        pin: true,
      },
      toolbar: historyToolbar(),

      after() {
        // Update after editor initialization
        vditorHistoryContent.value = vditorHistoryInstance.value?.getValue() ?? '';
        updateDarkMode();

        console.log('After init for VDitor history');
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
  };
}
