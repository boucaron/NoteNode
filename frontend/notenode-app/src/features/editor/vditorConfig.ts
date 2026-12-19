import { Notify } from 'quasar';

import { msg } from '../../i18n/messages';

/**
 * P4.6 (docs/P4-PLAN.md §E.1, MASTER_PLAN.md §8.1: "the toolbar arrays appear **twice**, ~120 lines of inline
 * SVG → one `vditorConfig.ts` with `desktopToolbar()` / `mobileToolbar()`") — what `Browse.vue` built inline
 * inside `onMounted`, twice. Both arrays began with the same two entries (`save`, and the `sponsor` button whose
 * tip says "List Attachments"), each carrying its own copy of the same inline SVG: that is the duplication §8.1
 * counts. Here each glyph and each button is declared once, and the handlers are parameters, not closures over
 * a view. Nothing is decided anew: the entry objects are verbatim — same `name`, `tip`, `tipPosition`,
 * `className`, `hotkey: ''`, same `'|'` separators, same sub-toolbars, same order — only the two `click()`
 * bodies changed, and `vditorConfig.test.ts` pins both lists as data (SVG strings and upload options included).
 * NOT here: the `new Vditor(...)` call (the composable owns the instance and the mount) or the `#vditor` /
 * `#vditorMobile` `<div>`s, which belong to `DesktopLayout.vue` / `MobileLayout.vue`.
 */

/* The two things the toolbars reach back into the view for: the `save` button (`className: 'right'`, both
   layouts) and the `sponsor` button whose tip says "List Attachments" (`P4.7`'s dialog). */
export interface VditorToolbarHandlers {
  onSave(): void;
  onShowAttachments(): void;
  /** 2026-12-19 (the toolbar-button act): the third custom button -- it hands the editor's selection to the
   *  assistant draft, the SAME body the `Ctrl+Shift+K` chord calls (`transferSelectionToAssistant`, which lives
   *  in `./useMarkdownEditor.ts` -- the read, the preview-half fallback and the store write are NOT here). */
  onTransferToAssistant(): void;
}

/** `DesktopLayout.vue` renders `<div id="vditor">`, `MobileLayout.vue` `<div id="vditorMobile">`. Both are always
 *  mounted — only CSS hides one — which is why `P4.fix-2` rebuilt into whichever container became visible (D-3). */
export const EDITOR_CONTAINER_IDS = { desktop: 'vditor', mobile: 'vditorMobile' } as const;

/** Which container the live instance mounts into: maps `useLayoutPanels`'s active-layout flag (D18) to an id. */
export function editorContainerId(isMobile: boolean): string {
  return isMobile ? EDITOR_CONTAINER_IDS.mobile : EDITOR_CONTAINER_IDS.desktop;
}

/** Vditor's theme for the day/night flag: `isDark` can only be true after a re-init, never at mount. */
export function editorTheme(isDark: boolean): 'dark' | 'classic' {
  return isDark ? 'dark' : 'classic';
}

/* The inline SVG glyphs, each declared ONCE (both toolbars used to carry their own copy). Each string below is
   a verbatim slice of `Browse.vue`, spliced out of the source file and never retyped: the save glyph was byte-
   identical on `Browse.vue:594` and `:653`, the attachments glyph on `:606` and `:665` (measured pre-splice). */
const SAVE_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none"  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l5 5v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/>    <rect x="7" y="3" width="8" height="5" rx="1" ry="1"/>  <path d="M7 15h10v5H7z"/> </svg>';

const ATTACHMENTS_ICON_SVG =
  '<svg t="1589994565028" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2808" width="32" height="32"><path d="M506.6 423.6m-29.8 0a29.8 29.8 0 1 0 59.6 0 29.8 29.8 0 1 0-59.6 0Z" fill="#0F0F0F" p-id="2809"></path><path d="M717.8 114.5c-83.5 0-158.4 65.4-211.2 122-52.7-56.6-127.7-122-211.2-122-159.5 0-273.9 129.3-273.9 288.9C21.5 562.9 429.3 913 506.6 913s485.1-350.1 485.1-509.7c0.1-159.5-114.4-288.8-273.9-288.8z" fill="#FAFCFB" p-id="2810"></path><path d="M506.6 926c-22 0-61-20.1-116-59.6-51.5-37-109.9-86.4-164.6-139-65.4-63-217.5-220.6-217.5-324 0-81.4 28.6-157.1 80.6-213.1 53.2-57.2 126.4-88.8 206.3-88.8 40 0 81.8 14.1 124.2 41.9 28.1 18.4 56.6 42.8 86.9 74.2 30.3-31.5 58.9-55.8 86.9-74.2 42.5-27.8 84.3-41.9 124.2-41.9 79.9 0 153.2 31.5 206.3 88.8 52 56 80.6 131.7 80.6 213.1 0 103.4-152.1 261-217.5 324-54.6 52.6-113.1 102-164.6 139-54.8 39.5-93.8 59.6-115.8 59.6zM295.4 127.5c-72.6 0-139.1 28.6-187.3 80.4-47.5 51.2-73.7 120.6-73.7 195.4 0 64.8 78.3 178.9 209.6 305.3 53.8 51.8 111.2 100.3 161.7 136.6 56.1 40.4 88.9 54.8 100.9 54.8s44.7-14.4 100.9-54.8c50.5-36.3 108-84.9 161.7-136.6 131.2-126.4 209.6-240.5 209.6-305.3 0-74.9-26.2-144.2-73.7-195.4-48.2-51.9-114.7-80.4-187.3-80.4-61.8 0-127.8 38.5-201.7 117.9-2.5 2.6-5.9 4.1-9.5 4.1s-7.1-1.5-9.5-4.1C423.2 166 357.2 127.5 295.4 127.5z" fill="#141414" p-id="2811"></path><path d="M353.9 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2812"></path><path d="M659.3 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2813"></path><path d="M411.6 538.5c0 52.3 42.8 95 95 95 52.3 0 95-42.8 95-95v-31.7h-190v31.7z" fill="#5B5143" p-id="2814"></path><path d="M506.6 646.5c-59.6 0-108-48.5-108-108v-31.7c0-7.2 5.8-13 13-13h190.1c7.2 0 13 5.8 13 13v31.7c0 59.5-48.5 108-108.1 108z m-82-126.7v18.7c0 45.2 36.8 82 82 82s82-36.8 82-82v-18.7h-164z" fill="#141414" p-id="2815"></path><path d="M450.4 578.9a54.7 27.5 0 1 0 109.4 0 54.7 27.5 0 1 0-109.4 0Z" fill="#EA64F9" p-id="2816"></path><path d="M256 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2817"></path><path d="M703.3 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2818"></path></svg>';
const MOBILE_TEXT_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="32" height="32" fill="none"><circle cx="512" cy="512" r="430" fill="#FAFCFB" stroke="#141414" stroke-width="36"/><path d="M690 300 C640 240 560 220 480 220 C360 220 280 290 280 390 C280 470 340 520 450 545 L560 570 C640 588 680 620 680 685 C680 770 605 825 490 825 C390 825 310 790 250 730" stroke="#141414" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M610 360 C560 320 500 315 450 330" stroke="#EA64F9" stroke-width="36" stroke-linecap="round" opacity="0.9"/><circle cx="720" cy="270" r="36" fill="#EFAFF9"/></svg>';
const MOBILE_BLOCK_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="32" height="32" fill="none"><rect x="170" y="120" width="684" height="784" rx="120" fill="#FAFCFB" stroke="#141414" stroke-width="36"/><path d="M360 260 H560 C640 260 690 310 690 390 C690 450 650 500 590 515 C670 530 720 590 720 660 C720 760 650 840 530 840 H360 Z" stroke="#141414" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M380 320 H560 C610 320 640 350 640 390 C640 440 600 470 540 470 H380 Z" fill="#EFAFF9"/><path d="M380 560 H580 C640 560 680 600 680 660 C680 720 630 770 540 770 H380 Z" fill="#EA64F9"/></svg>';

/* 2026-12-19 (the toolbar-button act -- the owner ordered a SMALL BUTTON IN THE EDITOR TOOLBAR so the editor ->
   assistant transfer can be checked visibly). THE GLYPH IS PLAIN TEXT, ASCII `AI`, not SVG art: Vditor renders a
   custom entry's `icon` as `innerHTML` on a `button` (`node_modules/vditor/src/ts/toolbar/MenuItem.ts:31-36`) and
   its `genItem` hands EVERY name that is not a vendor name to `Custom` (`ts/toolbar/index.ts:175-177`), which binds
   `menuItem.click` -- the same path `save` travels. One `<text>` inside the same 24-box the save glyph uses keeps
   the bar consistent; `AI` is the word this app already answers for the assistant (`layout.mode.assistant.label`). */
const TRANSFER_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><text x="12" y="16" text-anchor="middle" font-size="11" font-family="Arial, Helvetica, sans-serif" fill="currentColor">AI</text></svg>';

/* The two shared entries, built once (each toolbar used to carry its own copy). */
/* P8 ROW `R8.3` GROUP D (2026-11-07): the two `tip` words below are rows of `src/i18n/messages.ts` now, asked when a
   toolbar array is built. ONE MEASURED LIMIT, named rather than smoothed: a `tip` is Vditor's own hover word and Vditor
   fixes the language of an instance when that instance is BUILT (`node_modules/vditor/src/index.ts:89`), so pressing a
   language changes these two labels only when the editor is rebuilt -- the rebuild path is `./useMarkdownEditor.ts`'s
   watch on the layout, and the wider half of that wall is `R4`, ruled and unwritten. */
const saveEntry = (handlers: VditorToolbarHandlers) => ({
  hotkey: '',
  name: 'save',
  tipPosition: 's',
  tip: msg('editor.toolbar.save.tip'),
  className: 'right',
  icon: SAVE_ICON_SVG,
  click() {
    handlers.onSave();
  },
});

const attachmentsEntry = (handlers: VditorToolbarHandlers) => ({
  hotkey: '',
  name: 'sponsor',
  tipPosition: 's',
  tip: msg('editor.toolbar.attachments.tip'),
  className: 'right',
  icon: ATTACHMENTS_ICON_SVG,
  click() {
    handlers.onShowAttachments();
  },
});

/* THE THIRD CUSTOM ENTRY (2026-12-19, dated), built on the `saveEntry` idiom verbatim: `hotkey: ''`, a name Vditor
   does not own, `tipPosition: 's'`, an i18n `tip` (the same wall the two above carry -- a `tip` is fixed when the
   instance is BUILT), `className: 'right'`, and a `click` that only calls the handler it was handed. The transfer
   body -- instance guard, selection read, preview-half fallback, store write, and the `Notify` that makes the
   result visible -- lives in `./useMarkdownEditor.ts`, shared with the `Ctrl+Shift+K` chord. */
const transferEntry = (handlers: VditorToolbarHandlers) => ({
  hotkey: '',
  name: 'transfer-to-assistant',
  tipPosition: 's',
  tip: msg('editor.toolbar.transfer.tip'),
  className: 'right',
  icon: TRANSFER_ICON_SVG,
  click() {
    handlers.onTransferToAssistant();
  },
});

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
      /* ASK 56 "(a)" (2026-11-05): `info` is dropped from BOTH bars of the note editor, in this file and in the
         mobile list below. Vditor's Info dialog markup is baked in its own `toolbar/Info.ts:15` and carries
         `<img src="https://unpkg.com/vditor/dist/images/logo.png">`, which the `cdn` option cannot redirect; that is
         the one vendored asset (2,050 B, already local at `public/vditor/dist/images/logo.png`) `scripts/cdn-audit.py`
         counts as still asked from an outside host. No entry on the bar means no click path to it. */
      toolbar: ['both', 'code-theme', 'content-theme', 'export', 'outline', 'preview', 'devtools', 'help'],
    },
  ];
}

/* THE BAR IS BUILT FOR THE BOX IT STANDS IN -- 2026-12-20 (the owner's ordered iPad fix, option 2: the narrow-column
   toolbar). WHY THIS FILE HAS TO DECIDE IT AT ALL, read off the vendor and not assumed:
    - THE ITEM LIST IS A BUILD-TIME OPTION. `toolbar?: Array<string | IMenuItem>` is a field of `IOptions`
      (`node_modules/vditor/dist/types/index.d.ts:472`, mirrored on `IVditor` at `:723`) and the only public route to a
      live bar is `updateToolbarConfig(options: IToolbarConfig)` (`dist/index.d.ts:14`, `dist/index.js:15859` ->
      `toolbar.updateConfig`), whose `IToolbarConfig` is EXACTLY `{ hide?: boolean; pin?: boolean }`
      (`dist/types/index.d.ts:651-656`). 0 item list can be handed to a live instance: what the instance was built with
      is what it draws.
    - THE BAR WRAPS, IT DOES NOT OVERFLOW OR SCROLL. `dist/index.css:388-390` spells `.vditor-toolbar__item { float:
      left; position: relative }` -- floats, so a row that runs out of width drops the next item to a new line below.
      MEASURED live at :5173 (`/c/msys64/Downloads/nn_ipadfix_20261220/`, iPad UA, `hasTouch: true`, `/api` stubbed): the
      34-entry desktop bar above answers FOUR lines of icons at a 260 px toolbar box (the 1024-px window with the
      assistant open -- the owner's report), three at 416 and two at 456 and wider. One vendor icon item measures 25 px
      and a `|` separator 1 px; the box fits 8 such items per line at 260 px, 15 at 416, 16 at 456, 17 at 516.
  WHAT CHOSE THE NUMBER BELOW: 460 is the measured width at which the FULL list stops needing a third line -- 416 is
  measured over (3 lines), 456 is measured under it (2 lines), and the constant sits just above the crossing rather than
  under it. In the layout's own terms that is an editor COLUMN of about 478 px: the box Vditor is built into answers 18 px
  narrower than the column beside it at every width measured (706 -> 688, 434 -> 416, 278 -> 260), because the column's
  `q-pa-sm` frame sits between them.
  WHAT THE NARROW LIST DOES: it keeps this app's own four buttons and the eight highest-use vendor items inline, and
  folds the rest into the `more` idiom the mobile bar already uses (a group is one 25 px item whose items live in a
  dropdown). FOURTEEN items total, which measures 2 lines at 260 px and ONE line from 376 px up -- the 4-line bar the
  owner reported is gone at the width he reported it at. The two groups hold 0 new item: every folded name is a name the
  full bar above already lists, moved and not invented, and `pin: true` on `toolbarConfig` is untouched by this act.
  THE LIMIT, named rather than left to be discovered: the bar's shape is decided when an instance is BUILT, and the only
  in-app route to a different shape is the build itself. `./useMarkdownEditor.ts` re-builds the instance when the box
  CROSSES this threshold (the same carry-the-text-over rebuild it already runs at 768 px and on a language press, with
  the same price: the caret, the selection and Vditor's own undo stack go); a resize that stays on one side of 460 costs
  nothing and moves 0 line. */

/** The narrowest editor box (the element Vditor is built into, its own `clientWidth`) that earns the FULL bar.
 *  Why 460 is written above; the mobile half never asks this question. */
export const TOOLBAR_FULL_MIN_CONTAINER_WIDTH = 460;

/** Which side of that width an editor box is on. `0` (a hidden container, a `node` run, an SSR pass) answers FALSE, so
 *  the narrower bar is the safe answer for a width nothing has measured. */
export function toolbarIsWide(editorContainerWidth: number): boolean {
  return editorContainerWidth >= TOOLBAR_FULL_MIN_CONTAINER_WIDTH;
}

/** THE NARROW DESKTOP BAR: the four buttons this app owns, the eight inline vendor items that carry a note's everyday
 *  editing (bold, italic, link, list, code, table, undo, redo), then two `more` groups holding everything else -- the
 *  first the folded text and block items, the second the folded view and document items plus the eight the desktop bar
 *  already keeps in its own `more`. Built on the same entries as `desktopToolbar`, 0 new item of its own. */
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
      /* The `info` refusal of ASK 56 (2026-11-05, spelled on the desktop bar above) carries over here unchanged: the
         vendored Info markup asks an `unpkg.com` image the `cdn` option cannot redirect, and 0 entry means 0 click path. */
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

/** The desktop bar FOR ONE MEASURED WIDTH: the full list at or above `TOOLBAR_FULL_MIN_CONTAINER_WIDTH`, the narrow
 *  list below it. The decision is one number read once per build -- see the block above for what a live instance can
 *  and cannot be told after it is built. */
export function desktopToolbarForWidth(handlers: VditorToolbarHandlers, editorContainerWidth: number) {
  return toolbarIsWide(editorContainerWidth) ? desktopToolbar(handlers) : narrowDesktopToolbar(handlers);
}

/** The mobile toolbar: the same three buttons, then THREE `more` groups — two with their own glyphs, the last
 *  with Vditor's default glyph. The sub-toolbars are NOT the desktop list: the first two groups split it, the
 *  third repeats the desktop `more` items plus the two buttons desktop renders inline. Pinned as data. */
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

/* The upload hooks — the second thing §E.1's `P4.6` row names: "the upload `success` callback that inserts
   Markdown". Vditor posts this upload **itself**: not an `apiClient` request, so the Vite proxy prefix stays part
   of the literal (G44: `/api` is the proxy's; `scripts/shapes.sh` never sees this path, and no gate can). */
export const UPLOAD_URL = '/api/attachments/upload';
/** Vditor's default field name is `file[]`; this app sends one field named `file`, and `multiple: false`. */
export const UPLOAD_FIELD_NAME = 'file';
export const UPLOAD_MULTIPLE = false;
/** "1 GB limit for testing", the literal `Browse.vue` wrote. `accept` below is verbatim too. */
export const UPLOAD_MAX_BYTES = 1000 * 1024 * 1024;
export const UPLOAD_ACCEPT =
  'image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,audio/*,video/*';

/** What `AttachmentController` answers for an upload: the fields the callback reads, plus `isDuplicated`, which
 *  decides the Notify copy. Typed loosely on purpose: the callback must survive a body it cannot parse. */
export interface UploadResult {
  filename: string;
  mimeType?: string;
  sha256Signature?: string;
  isDuplicated?: boolean;
}

/** `JSON.parse` the answer, keeping `Browse.vue`'s fallback for an answer that is already an object. */
export function parseUploadResponse(responseText: unknown): UploadResult {
  return (typeof responseText === 'string' ? JSON.parse(responseText) : responseText) as UploadResult;
}

/** An upload is inserted as a Markdown image when it is an image, and as a plain link otherwise. */
export function isImageUpload(result: UploadResult): boolean {
  return Boolean(result.mimeType && result.mimeType.startsWith('image/'));
}

/** The Markdown the editor gets. Again a literal with the proxy prefix: it is text the browser will later
 *  request through Vite, not a request this module makes. */
export function markdownLinkFor(result: UploadResult): string {
  const link = `/api/attachments/download/${result.sha256Signature}`;

  return isImageUpload(result) ? `![${result.filename}](${link})` : `[${result.filename}](${link})`;
}

/**
 * The `success` callback, as a factory so the insert can be handed the live instance. The parameter names are
 * `Browse.vue`'s: `_vditor` is Vditor's own first argument (`IUpload.success(editor, msg)`, `vditor/dist/types`)
 * and this callback never used it — the insert went to the instance ref, which is what `insertMarkdown` stands
 * for now. The leading underscore is the eslint-blessed "intentionally unused" style (`eslint.config.mjs`).
 */
export function uploadSuccess(insertMarkdown: (markdown: string) => void) {
  return (_vditor: HTMLPreElement, responseText: string) => {
    try {
      // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 5 debug console.log lines removed here; 0 behavior moved beyond the printing.
      const response = parseUploadResponse(responseText); // fallback if already an object
      const isImage = isImageUpload(response);
      if (response?.isDuplicated) {
        Notify.create({
          type: 'positive',
          message: msg('editor.upload.duplicate.copy'),
        });
      } else {
        Notify.create({
          type: 'positive',
          message: msg('editor.upload.saved.copy'),
        });
      }

      // Two branches because that is what the original was, `console` lines included; both insert the same way.
      if (isImage) {
        insertMarkdown(markdownLinkFor(response));
      } else {
        insertMarkdown(markdownLinkFor(response));
      }
    } catch (err) {
      console.error('Invalid response from upload API:', responseText, err);
    }
  };
}

/** The `error` callback, verbatim. */
export function uploadFailure(msg: string): void {
  console.error('Upload failed:', msg);
}
