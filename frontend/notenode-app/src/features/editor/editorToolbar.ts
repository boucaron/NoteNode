/* THE FOUR BARS AND THE ONE MEASURED NUMBER THAT CHOOSES THE DESKTOP ONE, split off `./vditorConfig.ts`
   2026-12-22 (the 250-line aim pass, the third split of the feature): `desktopToolbar`, the measured fit essay
   with `TOOLBAR_FULL_MIN_CONTAINER_WIDTH` and `toolbarIsWide`, `narrowDesktopToolbar`, `desktopToolbarForWidth`
   and `mobileToolbar`. Lifted out of `Browse.vue` at `P4.6` (MASTER_PLAN.md §8.1: the two bar arrays appeared
   inline twice, each carrying its own copy of the same SVG); the glyphs and the three custom entries every bar
   starts with live in `./editorToolbarEntries.ts`, the upload hooks in `./editorUpload.ts`. Nothing is decided
   anew: the entry objects are verbatim -- same `name`, `tipPosition`, `className`, `hotkey: ''`, `'|'`
   separators, sub-toolbars and order; only the `click()` bodies changed. `vditorConfig.test.ts` pins both bars
   as data. */

import {
  attachmentsEntry,
  MOBILE_BLOCK_ICON_SVG,
  MOBILE_TEXT_ICON_SVG,
  saveEntry,
  transferEntry,
  type VditorToolbarHandlers,
} from './editorToolbarEntries';

/** The desktop toolbar: save, upload, attachments, then the full inline list, then one `more` group. */
export function desktopToolbar(handlers: VditorToolbarHandlers) {
  return [
    saveEntry(handlers),
    'upload',
    attachmentsEntry(handlers),
    transferEntry(handlers), // 2026-12-19: the transfer button, beside the two custom buttons it shares `right` with
    '|',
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
      /* ASK 56 "(a)" (2026-11-05): `info` is dropped from BOTH bars of the note editor, in this file and in
         the mobile list below. Vditor's Info dialog markup is baked into its own `toolbar/Info.ts:15` and
         carries an `<img>` from unpkg.com, which the `cdn` option cannot redirect; that is the one vendored
         asset (2,050 B, already local at `public/vditor/dist/images/logo.png`) `scripts/cdn-audit.py` counts
         as still asked from an outside host. No bar entry means no click path to it. */
      toolbar: ['both', 'code-theme', 'content-theme', 'export', 'outline', 'preview', 'devtools', 'help'],
    },
  ];
}

/* THE BAR IS BUILT FOR THE BOX IT STANDS IN -- 2026-12-20 (the owner's ordered iPad fix, option 2: the narrow-column
   toolbar). WHY THIS FILE HAS TO DECIDE IT AT ALL, read off the vendor and not assumed:
    - THE ITEM LIST IS A BUILD-TIME OPTION. `toolbar?: Array<string | IMenuItem>` is a field of `IOptions`
      (`vditor/dist/types/index.d.ts:472`, mirrored on `IVditor` at `:723`); the only public route to a live
      bar is `updateToolbarConfig(options: IToolbarConfig)` (`dist/index.d.ts:14` -> `toolbar.updateConfig`),
      whose `IToolbarConfig` is EXACTLY `{ hide?: boolean; pin?: boolean }` (`dist/types/index.d.ts:651-656`).
      0 item list reaches a live instance: what it was built with is what it draws.
    - THE BAR WRAPS, IT DOES NOT OVERFLOW OR SCROLL. `dist/index.css:388-390` spells
      `.vditor-toolbar__item { float: left; position: relative }` -- floats, so a row that runs out of width
      drops the next item to a new line. MEASURED live at :5173 (`/c/msys64/Downloads/nn_ipadfix_20261220/`,
      iPad UA, `hasTouch: true`, `/api` stubbed): the 34-entry desktop bar answers FOUR icon lines at a 260
      px box (the 1024 px window with the assistant open -- the owner's report), 3 at 416, 2 at 456 and wider.
      A vendor icon measures 25 px and a `|` separator 1 px; the box fits 8 items per line at 260 px, 15 at
      416, 16 at 456, 17 at 516.
   WHY 460: the measured width at which the FULL list stops needing a third line -- 416 is measured over (3
   lines), 456 is measured under it (2 lines), and the constant sits just above the crossing rather than
   under it. In the layout's own terms that is an editor COLUMN of about 478 px: the box answers 18 px
   narrower than the column beside it at every width measured (706 -> 688, 434 -> 416, 278 -> 260), the
   column's `q-pa-sm` frame sitting between them.
   WHAT THE NARROW LIST DOES: it keeps this app's own four buttons and the eight highest-use vendor items
   inline and folds the rest into `more` groups (one 25 px item whose items live in a dropdown). FOURTEEN
   items, which measures 2 lines at 260 px and ONE line from 376 px up -- the 4-line bar the owner
   reported is gone at the width he reported it at. The two groups hold 0 new item: every folded name is
   a name the full bar above already lists. `pin: true` on `toolbarConfig` untouched by this act.
   THE LIMIT, named rather than left to be discovered: the bar's shape is decided when an instance is
   BUILT, and the only in-app route to a different shape is the build itself. `./useMarkdownEditor.ts`
   re-builds the instance when the box CROSSES this threshold (the same rebuild it already runs at 768
   px and on a language press, the same price: the caret, the selection and Vditor's own undo stack go);
   a resize that stays on one side of 460 costs nothing and moves 0 line. */

/** The narrowest editor box (the element Vditor is built into, its own `clientWidth`) that earns the FULL bar.
 *  Why 460 is written above; the mobile half never asks this question. */
export const TOOLBAR_FULL_MIN_CONTAINER_WIDTH = 460;

/** Which side of that width an editor box is on. `0` (a hidden container, a `node` run, an SSR pass) answers FALSE, so
 *  the narrower bar is the safe answer for a width nothing has measured. */
export function toolbarIsWide(editorContainerWidth: number): boolean {
  return editorContainerWidth >= TOOLBAR_FULL_MIN_CONTAINER_WIDTH;
}

/** THE NARROW DESKTOP BAR: this app's four buttons plus the eight highest-use vendor items inline (bold,
 *  italic, link, list, code, table, undo, redo), then two `more` groups folding everything else -- the
 *  first the folded text and block items, the second the folded view and document items plus the eight the
 *  desktop bar already keeps in its own `more`. Same entries as `desktopToolbar`, 0 new item of its own. */
export function narrowDesktopToolbar(handlers: VditorToolbarHandlers) {
  return [
    saveEntry(handlers),
    'upload',
    attachmentsEntry(handlers),
    transferEntry(handlers),
    'bold',
    'italic',
    'link',
    'list',
    'code',
    'table',
    'undo',
    'redo',
    {
      name: 'more',
      toolbar: [
        'emoji',
        'headings',
        'strike',
        'ordered-list',
        'check',
        'outdent',
        'indent',
        'quote',
        'line',
        'inline-code',
        'insert-before',
        'insert-after',
        'record',
      ],
    },
    {
      name: 'more',
      /* The `info` refusal of ASK 56 (2026-11-05, spelled on the desktop bar above) carries over here unchanged:
         the vendored Info markup asks an unpkg.com image the `cdn` option cannot redirect; 0 entry, 0 click path. */
      toolbar: [
        'fullscreen',
        'edit-mode',
        'both',
        'code-theme',
        'content-theme',
        'export',
        'outline',
        'preview',
        'devtools',
        'help',
      ],
    },
  ];
}

/** The desktop bar FOR ONE MEASURED WIDTH: the full list at or above `TOOLBAR_FULL_MIN_CONTAINER_WIDTH`,
 *  the narrow list below it. One number read once per build -- what an instance can be told after its
 *  build is fixed there (see the measurement block above). */
export function desktopToolbarForWidth(handlers: VditorToolbarHandlers, editorContainerWidth: number) {
  return toolbarIsWide(editorContainerWidth) ? desktopToolbar(handlers) : narrowDesktopToolbar(handlers);
}

/** The mobile toolbar: the same four buttons, then THREE `more` groups -- two with their own glyphs, the
 *  last with Vditor's default glyph. The sub-toolbars are NOT the desktop list: the first two groups split
 *  it, the third repeats the desktop `more` items plus the two buttons desktop renders inline. Pinned as data. */
export function mobileToolbar(handlers: VditorToolbarHandlers) {
  return [
    saveEntry(handlers),
    'upload',
    attachmentsEntry(handlers),
    transferEntry(handlers), // 2026-12-19: reachable on the mobile bar too -- a fourth button, before the `more` groups
    {
      name: 'more',
      icon: MOBILE_TEXT_ICON_SVG,
      toolbar: ['emoji', 'headings', 'bold', 'italic', 'strike', 'link', 'list', 'ordered-list', 'check'],
    },
    {
      name: 'more',
      icon: MOBILE_BLOCK_ICON_SVG,
      toolbar: [
        'outdent',
        'indent',
        'quote',
        'line',
        'code',
        'inline-code',
        'insert-before',
        'insert-after',
        'record',
        'table',
        'undo',
        'redo',
      ],
    },
    {
      name: 'more',
      toolbar: [
        'fullscreen',
        'edit-mode',
        'both',
        'code-theme',
        'content-theme',
        'export',
        'outline',
        'preview',
        'devtools',
        'help',
      ],
    },
  ];
}
