import { ref } from 'vue';
import Vditor from 'vditor';
import 'vditor/dist/index.css';

import { editorTheme } from '../editor/vditorConfig';
import { msg } from '../../i18n/messages';
import { vditorLang } from '../../i18n/locale';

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
    'export',
    '|',
    'outline',
    'code-theme',
    'content-theme',
    'help',
    /* 2026-11-06, P8 row R8.1 follow-up, the owner's word on the browser reading: "The markdown panel in the history
       is not read-only, fix that." This bar is now the READ-ONLY half of Vditor's toolbar and nothing else. Measured
       out of the installed package (vditor 4.0.1, `node_modules/vditor/dist/index.js`): `Constants.EDIT_TOOLBARS`
       (line 2659) is `emoji, headings, bold, italic, strike, link, list, ordered-list, outdent, indent, check, line,
       quote, code, inline-code, insert-after, insert-before, upload, record, table`; `Vditor.prototype.disabled()`
       (line 15908) puts the disabled class on those plus `undo, redo, fullscreen, edit-mode` and sets
       `contenteditable="false"`; and `setEditMode` (line 9404) calls `enableToolbar(...EDIT_TOOLBARS)` on EVERY mode
       switch - so a bar that OFFERS `edit-mode` or `both` can be clicked back into a live editor. Offering only
       `export, outline, code-theme, content-theme, help` is the shape that cannot be undone by a click. What left this
       bar: the 24 mutating or mode-switching entries above, and `both`, `preview` and `devtools` from the `more`
       group below it (whose eight items became these five). `export` STAYS: docs/P8-PLAN.md section 11 measured it as
       already present here, and it is the front half of row R8.2. The pinned entry list re-pointed beside its old
       numbers in `useHistory.test.ts`.

       The `info` sentence below is kept verbatim from the version of this bar it describes: it is the record of why
       `info` left all three bars (ASK 57 "(a)", 2026-11-05), and the fact it states -- no click path left to the
       baked-in `unpkg.com` logo -- is still true, since `info` is absent from this bar too. The two sentences ABOVE
       this function ("the list `HistoryDialog.vue` wrote inline, entry for entry"; and the file header's "The history
       bar keeps Vditor's own `upload` button and NO `upload: { ... }` options") describe the bar as it was shipped and
       are left exactly as written: `upload` left this bar at this cut, and the sentence naming that is this one.
    */
    /* ASK 57 "(a)" (2026-11-05): `info` is dropped from this third bar too, on the owner's word, for the same
         measured reason ASK 56 "(a)" removed it from the two note-editor bars -- Vditor's own `toolbar/Info.ts:15`
         bakes `<img src="https://unpkg.com/vditor/dist/images/logo.png">`, which the `cdn` option cannot redirect, and
         `scripts/cdn-audit.py` counts it as the one vendored asset (2,050 B, already local at
         `public/vditor/dist/images/logo.png`) still asked from an outside host. With it gone from all three bars there
         is NO click path to that URL left in this application; the literal still ships inside the bundle, because
         Vditor's toolbar factory (`node_modules/vditor/dist/index.js:14460`, `case "info":`) is bundled whatever our
         arrays say -- which is exactly the limit `scripts/cdn-audit.py` prints. */
  ];
}

/** `HistoryDialog`'s initial preview text, before the first history entry arrives. */
/** The text `setVDitorHistoryContent()` writes (a dead call today — pinned as shipped, see below). */
/* P8 ROW `R8.3` THE HISTORY TRANCHE (2026-11-07, NEW text beside the two comments above, which stand as committed):
 *  the two consts they documented are GONE, and both strings are rows of `src/i18n/messages.ts` asked at the moment
 *  the preview is built or written -- `history.preview.loading.copy` and `history.preview.empty.copy`. The reason is
 *  the one every row of this file has: a const fixed at import time is a word a language press cannot move. Both are
 *  MARKDOWN, and both stay markdown in French (`# Chargement`, `# Vide`), because Vditor draws them as a heading. */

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
    vditorHistoryContent.value = vditorHistoryInstance.value?.getValue() ?? msg('history.preview.noValue.copy');
  };

  /** 2026-11-06 (P8 row R8.1 follow-up, the owner's word "The markdown panel in the history is not read-only, fix
   *  that."): the History preview is a VIEW of a saved version, never an editor. Vditor's own `disabled()` is what
   *  makes that true - `contenteditable="false"` on the editing element plus the disabled class on
   *  `Constants.EDIT_TOOLBARS` and on `undo`, `redo`, `fullscreen`, `edit-mode` (`node_modules/vditor/dist/index.js`
   *  line 15908) - and it is applied HERE rather than at one call site, because `setValue` re-renders and a missed
   *  re-assert is exactly the hole this closes. `getValue()` still answers the full text: a disabled Vditor is a
   *  read-only Vditor, not a hidden one. */
  const applyHistoryPreviewReadOnly = () => {
    vditorHistoryInstance.value?.disabled();
  };

  const setVDitorHistoryContent = () => {
    console.log('setVDitorHistoryContent called + ');
    vditorHistoryInstance.value?.setValue(msg('history.preview.empty.copy'));
    // 2026-11-06: `setValue` re-renders the editing DOM, so the read-only state is RE-ASSERTED after it rather than
    // assumed to survive it. Idempotent - `disabled()` on an already-disabled instance adds nothing.
    applyHistoryPreviewReadOnly();
  };

  const setPreviewContent = (content: string) => {
    vditorHistoryInstance.value?.setValue(content);
    // The same reason, and this is the call every history pick makes - the dialog's own selection watcher and
    // ./useHistoryTableRoutes.ts's `selectHistoryRow` both run through it.
    applyHistoryPreviewReadOnly();
  };

  const updateDarkMode = () => {
    if (vditorHistoryInstance.value) {
      vditorHistoryInstance.value.setTheme(editorTheme(isDark.value));
    }
  };

  const mountHistoryPreview = () => {
    // Re-initialize Vditor after the dialog is shown (`HistoryDialog`'s own comment, kept).
    vditorHistoryInstance.value = new Vditor(HISTORY_CONTAINER_ID, {
      value: msg('history.preview.loading.copy'), // Initial value
      height: 'auto',
      // P8 row `R8.3` (2026-11-07, ruled "(B)"): the language comes from `../../i18n/locale.ts` now instead of being
      // spelled here. Absent the env key the answer is the English spelling this line used to hold, so this preview
      // mounts as it did. ONE MEASURED THING THIS LINE DOES NOT CHANGE, named rather than assumed: this options object
      // carries no `cdn` option at all (grep `cdn` in this file answers only its own comments), so Vditor's default CDN
      // is what loads this instance's language file -- `P7` row 1 pointed the EDITOR at the local mirror, never this
      // preview. With the key set to 'fr' this instance therefore asks its language file of the public CDN while
      // `useMarkdownEditor.ts` asks its own of `/vditor`. Closing that gap is a separate ruling, not this line's.
      lang: vditorLang(),
      // R4, WRITTEN 2026-11-07 (`R8.3`, the GERMAN act -- `docs/P8-PLAN.md` section 22, the owner's ruling "give the
      // history preview cdn: '/vditor'"). The comment above it stands exactly as committed and records the state this
      // line answers: it named a gap, this line closes it. It rides with German for the measured reason the gap was
      // never theoretical -- the line below it already asks `vditorLang()`, so a German screen opened this dialog and
      // took `de_DE.js` from `https://unpkg.com/vditor@4.0.1` while the editor took the same file from the local
      // mirror. The mirror (`public/vditor/dist/js/i18n/`, 12 files, `de_DE.js` among them) is what answers now.
      // Vditor still fixes the language when an INSTANCE IS BUILT, so the toolbar words of this preview move on a
      // re-mount (`mountHistoryPreview` runs on every dialog open), not on a press -- the half of STAGE D `R4` does
      // not settle.
      cdn: '/vditor',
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
        // 2026-11-06: read-only from the first paint, not only after the first pick.
        applyHistoryPreviewReadOnly();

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
    // 2026-11-06: the read-only rule, owned here and re-asserted on every content write.
    applyHistoryPreviewReadOnly,
  };
}
