/* THE SHARED PIECES EVERY BAR IS BUILT FROM, split off `./vditorConfig.ts` 2026-12-22 (the 250-line aim pass, the
   third split of the feature, the owner-ordered design change on the file): the handler contract the bars reach
   back into the view for, the inline SVG glyphs each declared ONCE (`P4.6`, MASTER_PLAN.md §8.1: the two bar
   arrays appeared inline twice in `Browse.vue`, each carrying its own copy of the same SVG), and the three custom
   entries -- `save`, `sponsor`, the transfer button -- built once and reused by all four bars in
   `./editorToolbar.ts`, and the two mobile glyphs, whose only other reader is that file's mobile bar. Handlers are
   parameters, not closures over a view. Nothing is decided anew: the entry objects are verbatim -- same `name`,
   `tipPosition`, `className`, `hotkey: ''` -- and only the `click()` bodies call the handler they were handed.
   `vditorConfig.test.ts` pins both bars as data (SVG strings included). */

import { msg } from '../../i18n/messages';

/* The two things the toolbars reach back into the view for: the `save` button (`className: 'right'`, both
   layouts) and the `sponsor` button whose tip says "List Attachments" (`P4.7`'s dialog). */
export interface VditorToolbarHandlers {
  onSave(): void;
  onShowAttachments(): void;
  /** 2026-12-19 (the toolbar-button act): the third custom button -- it hands the editor's selection to the
   *  assistant draft, the SAME body the `Ctrl+Shift+K` chord calls. The selection read, the preview-half
   *  fallback and the store write live in `./useMarkdownEditor.ts`, not here. */
  onTransferToAssistant(): void;
}

/* The inline SVG glyphs, each declared ONCE (both toolbars used to carry their own copy). Each string is
   a verbatim slice of `Browse.vue`, spliced out and never retyped: the save glyph was byte-identical at
   `Browse.vue:594` and `:653`, the attachments glyph at `:606` and `:665` (measured pre-splice). */
const SAVE_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none"  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l5 5v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/>    <rect x="7" y="3" width="8" height="5" rx="1" ry="1"/>  <path d="M7 15h10v5H7z"/> </svg>';

const ATTACHMENTS_ICON_SVG =
  '<svg t="1589994565028" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2808" width="32" height="32"><path d="M506.6 423.6m-29.8 0a29.8 29.8 0 1 0 59.6 0 29.8 29.8 0 1 0-59.6 0Z" fill="#0F0F0F" p-id="2809"></path><path d="M717.8 114.5c-83.5 0-158.4 65.4-211.2 122-52.7-56.6-127.7-122-211.2-122-159.5 0-273.9 129.3-273.9 288.9C21.5 562.9 429.3 913 506.6 913s485.1-350.1 485.1-509.7c0.1-159.5-114.4-288.8-273.9-288.8z" fill="#FAFCFB" p-id="2810"></path><path d="M506.6 926c-22 0-61-20.1-116-59.6-51.5-37-109.9-86.4-164.6-139-65.4-63-217.5-220.6-217.5-324 0-81.4 28.6-157.1 80.6-213.1 53.2-57.2 126.4-88.8 206.3-88.8 40 0 81.8 14.1 124.2 41.9 28.1 18.4 56.6 42.8 86.9 74.2 30.3-31.5 58.9-55.8 86.9-74.2 42.5-27.8 84.3-41.9 124.2-41.9 79.9 0 153.2 31.5 206.3 88.8 52 56 80.6 131.7 80.6 213.1 0 103.4-152.1 261-217.5 324-54.6 52.6-113.1 102-164.6 139-54.8 39.5-93.8 59.6-115.8 59.6zM295.4 127.5c-72.6 0-139.1 28.6-187.3 80.4-47.5 51.2-73.7 120.6-73.7 195.4 0 64.8 78.3 178.9 209.6 305.3 53.8 51.8 111.2 100.3 161.7 136.6 56.1 40.4 88.9 54.8 100.9 54.8s44.7-14.4 100.9-54.8c50.5-36.3 108-84.9 161.7-136.6 131.2-126.4 209.6-240.5 209.6-305.3 0-74.9-26.2-144.2-73.7-195.4-48.2-51.9-114.7-80.4-187.3-80.4-61.8 0-127.8 38.5-201.7 117.9-2.5 2.6-5.9 4.1-9.5 4.1s-7.1-1.5-9.5-4.1C423.2 166 357.2 127.5 295.4 127.5z" fill="#141414" p-id="2811"></path><path d="M353.9 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2812"></path><path d="M659.3 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2813"></path><path d="M411.6 538.5c0 52.3 42.8 95 95 95 52.3 0 95-42.8 95-95v-31.7h-190v31.7z" fill="#5B5143" p-id="2814"></path><path d="M506.6 646.5c-59.6 0-108-48.5-108-108v-31.7c0-7.2 5.8-13 13-13h190.1c7.2 0 13 5.8 13 13v31.7c0 59.5-48.5 108-108.1 108z m-82-126.7v18.7c0 45.2 36.8 82 82 82s82-36.8 82-82v-18.7h-164z" fill="#141414" p-id="2815"></path><path d="M450.4 578.9a54.7 27.5 0 1 0 109.4 0 54.7 27.5 0 1 0-109.4 0Z" fill="#EA64F9" p-id="2816"></path><path d="M256 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2817"></path><path d="M703.3 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2818"></path></svg>';
export const MOBILE_TEXT_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="32" height="32" fill="none"><circle cx="512" cy="512" r="430" fill="#FAFCFB" stroke="#141414" stroke-width="36"/><path d="M690 300 C640 240 560 220 480 220 C360 220 280 290 280 390 C280 470 340 520 450 545 L560 570 C640 588 680 620 680 685 C680 770 605 825 490 825 C390 825 310 790 250 730" stroke="#141414" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M610 360 C560 320 500 315 450 330" stroke="#EA64F9" stroke-width="36" stroke-linecap="round" opacity="0.9"/><circle cx="720" cy="270" r="36" fill="#EFAFF9"/></svg>';
export const MOBILE_BLOCK_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="32" height="32" fill="none"><rect x="170" y="120" width="684" height="784" rx="120" fill="#FAFCFB" stroke="#141414" stroke-width="36"/><path d="M360 260 H560 C640 260 690 310 690 390 C690 450 650 500 590 515 C670 530 720 590 720 660 C720 760 650 840 530 840 H360 Z" stroke="#141414" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M380 320 H560 C610 320 640 350 640 390 C640 440 600 470 540 470 H380 Z" fill="#EFAFF9"/><path d="M380 560 H580 C640 560 680 600 680 660 C680 720 630 770 540 770 H380 Z" fill="#EA64F9"/></svg>';

/* 2026-12-19 (the toolbar-button act): a small transfer button in the editor bar, checked visibly. THE
   GLYPH IS PLAIN TEXT, ASCII `AI`, not SVG art: Vditor renders a custom entry's `icon` as `innerHTML` on
   a `button` (`vditor/src/ts/toolbar/MenuItem.ts:31-36`), and `genItem` hands every name that is not a
   vendor name to `Custom`, which binds `menuItem.click` (`ts/toolbar/index.ts:175-177`) -- the same path
   `save` travels. A `<text>` glyph in the same 24-box as the save glyph keeps the bar consistent; `AI`
   is the word this app already answers for the assistant
   (`layout.mode.assistant.label`). */
const TRANSFER_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><text x="12" y="16" text-anchor="middle" font-size="11" font-family="Arial, Helvetica, sans-serif" fill="currentColor">AI</text></svg>';

/* The two shared entries, built once (each toolbar used to carry its own copy). */
/* 2026-11-07 (`R8.3` GROUP D): the two `tip` words below are rows of `src/i18n/messages.ts` now, asked
   when a toolbar array is built. ONE MEASURED LIMIT, named: Vditor fixes an instance's language when the
   instance is BUILT (`vditor/src/index.ts:89`), so a language press changes these labels only on an editor
   rebuild -- the rebuild path is `./useMarkdownEditor.ts`'s layout watch, and the wider half of that wall
   (`R4`) is ruled but unwritten. */
export const saveEntry = (handlers: VditorToolbarHandlers) => ({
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

export const attachmentsEntry = (handlers: VditorToolbarHandlers) => ({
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

/* THE THIRD CUSTOM ENTRY (2026-12-19), built on the `saveEntry` idiom: `hotkey: ''`, a name Vditor does
   not own, `tipPosition: 's'`, an i18n tip (fixed at instance build, as above), `className: 'right'`, and
   a `click` that only calls the handler it was handed. The transfer body -- instance guard, selection
   read, preview-half fallback, store write, result Notify -- lives in `./useMarkdownEditor.ts`, shared
   with the `Ctrl+Shift+K` chord. */
export const transferEntry = (handlers: VditorToolbarHandlers) => ({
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
