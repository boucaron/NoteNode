import { onMounted, onUnmounted, ref, watch, type ComputedRef } from 'vue';
import { storeToRefs } from 'pinia';
import { Notify } from 'quasar';
import Vditor from 'vditor';
import 'vditor/dist/index.css';

import { NoteService } from '../../api/endpoints/noteService';
import { carriedRevision, carriedStamp, refusalSentence } from '../../api/revisionAdoption';
import { currentAppLocale, vditorLang } from '../../i18n/locale';
import { msg } from '../../i18n/messages';
import { useEditorStore } from '../../stores/editorStore';
import { useNotesStore } from '../../stores/notesStore';
import { useTransferStore } from '../../stores/transferStore';
import type { Note } from '../../models/Note';
import type { NoteEditorPort } from '../note/noteEditorPort';
import {
  desktopToolbarForWidth,
  editorContainerId,
  editorTheme,
  mobileToolbar,
  toolbarIsWide,
  uploadFailure,
  uploadSuccess,
  UPLOAD_ACCEPT,
  UPLOAD_FIELD_NAME,
  UPLOAD_MAX_BYTES,
  UPLOAD_MULTIPLE,
  UPLOAD_URL,
  type VditorToolbarHandlers,
} from './vditorConfig';
import {
  createMarkedNoteReadOnly,
  isMarkedByTheDelete,
  markedNoteInsertCopy,
  markedNoteSaveCopy,
} from './noteReadOnly';

/**
 * P4.6 (docs/P4-PLAN.md §E.1, MASTER_PLAN.md §8.1/§8.2) — the editor `Browse.vue` owned since before P4: the
 * `new Vditor(…)`, the mount, `P4.fix-2`'s 768 px rebuild, the save path (`Browse.vue`'s last axios site),
 * `hasContentChanged`, `loadRowContent`, the two insert helpers and `setEditorTheme`. `./vditorConfig.ts` owns
 * the toolbars and the upload hooks, `src/stores/editorStore.ts` the two plain values. This is what
 * `noteEditorPort.ts` was declared for (`P4.5`): a move, not a redesign — every literal, `console` line,
 * `Notify` copy, option value and check order came across as it was; no note-handler body changed. Deviations
 * (named again in the commit message, full rationale in `docs/P4-LOG.md` §1):
 *  1. the save goes onto `NoteService.updateNote` (D16/G44: the path is prefix-free, while the `'URL was = …
 *     error = …'` string keeps the prefix because it is dialog text, not a request (G27/G44).
 *  2. the dialog is opened with the message (`P4.5`'s idiom); the negative `Notify` still fires first, so the
 *     toast-then-dialog order the user sees is unchanged.
 *  3. the mount hook is this composable's own: Vditor is built before `Browse.vue`'s `onMounted` starts
 *     `handleRefresh()` — an ordering change nothing depends on.
 *  4. `handleSaveNote` asks `openNote()` for the note instead of spelling the four-part check again.
 *  5. `savePayloadFor` / `isEditorDirty` are exported pure so a test can pin them (the P4.2 pattern).
 * Stays in `Browse.vue`: the `Alt+W` shortcut (`P4.8`), the attachment dialog + its Insert button (`P4.7`) and
 * the dialog refs reached through the thunks below — the P4.1 menu's TDZ idiom.
 */

export interface MarkdownEditorDeps {
  /** `useLayoutPanels`'s flag: the container the editor mounts into, and the flag `P4.fix-2` watches (D-3). */
  isMobileLayout: ComputedRef<boolean>;
  /** `uiStore.isDark`, read through `useLayoutPanels`: the theme a rebuild starts from. */
  isDark: ComputedRef<boolean>;
  /** The rows the save patches in place (`notesStore.patchRow`), on the objects `QTable` renders (P4.4, D-2). */
  notesStore: ReturnType<typeof useNotesStore>;
  /** `Browse.vue`'s `showNetworkErrorDialog(message?)`: the network-error dialog and its message ref. */
  showNetworkError: (message?: string) => void;
  /** `Browse.vue`'s `showAttachmentDialog()` — the "List Attachments" button (`P4.7` owns that dialog). */
  showAttachments: () => void;
}

/** `Browse.vue`'s builder shape: `resetContentBaseline` is `true` only for the MOUNT — step 12's guard needs that. */
export interface BuildEditorInit {
  isMobile: boolean;
  initialValue: string;
  resetContentBaseline: boolean;
}

/** The seven fields `PATCH /notes/{id}` carries, in the order `Browse.vue` built them (the payload `patchRow` merges).
 *  P5.7 (2026-10-29/30): `revision` is the seventh, the counter the row on screen was read at - the number the backend
 *  compares before it lets the write through. A payload without it is a save the app refuses with 400 before it looks
 *  at the row, which is the honest answer about a request that cannot be judged. */
export function savePayloadFor(note: Note, content: string): Note {
  return {
    id: note.id,
    title: note.title,
    content,
    createDate: note.createDate,
    ...(note.parentNotenodeId === undefined ? {} : { parentNotenodeId: note.parentNotenodeId }),
    active: note.active,
    revision: note.revision,
  };
}

/** Dirty or not — one function for both spellings it was written in (`hasContentChanged()` compared
 *  `!==`, the save path compared `===`). An `undefined` `liveValue` (no instance) is "dirty", as before. */
export function isEditorDirty(baseline: string, liveValue: string | undefined): boolean {
  return baseline !== liveValue;
}

/* FENCE-AWARE TRANSFER (dated 2026-12-19, the owner's ordered fix, his report VERBATIM: "the selection should be
   taken INSIDE the vditor instance, there is a problem with ```md for instance"). WHAT A FENCE SELECTION ANSWERED
   BEFORE THIS ACT, read off the vendor tree:
    - THE IR HALF. This app mounts IR: `buildEditor` names no `mode:` option, so the vendor default stands
      (`mode: "ir",` at `node_modules/vditor/src/ts/util/Options.ts:47`). `getSelection()` routes to `getSelectText`
      (`node_modules/vditor/dist/index.js:9558-9563`), and that answers `getSelection().toString()` -- DOM text. The
      fence markers are NOT DOM text: read through the vendored parser (`public/vditor/dist/js/lute/lute.min.js`,
      `Md2VditorIRDOM` fed "```md`` newline hello **world**``` newline") a code block is a
      `div[data-type="code-block"]` carrying its ``` in a `span[data-type="code-block-open-marker"]` and a closing
      twin, its language in a `span[data-type="code-block-info"]`, its body in
      `pre.vditor-ir__marker--pre > code.language-md`, and a SECOND copy of that body in `pre.vditor-ir__preview`.
      The shipped CSS hides the marker spans (`public/vditor/dist/index.css:1779-1786`, `display: none;`) and draws
      the fence on the caret's node as pseudo-content (`:1767-1770`, `content: '```';`) -- 0 DOM text, so it can
      never reach any `toString()`. A drag over a ```md block therefore answered the CODE TEXT ALONE, fences and
      language gone, and the composer re-parsed that as prose: `../assistant/components/VEditor.vue` mounts its own
      Vditor (again the default `'ir'`), which read `hello **world**` as a PARAGRAPH and rendered its `**`.
    - THE PREVIEW HALF (the split view's `.vditor-preview`, and the `vditor-ir__preview` copy inside the same IR
      node). Same answer, same loss: measured `Md2HTML` output for the same fence is `<pre><code
      class="language-md">` with no fence and no info string -- and an IR drag that crosses the node reads its code
      text TWICE, because the node holds the source copy and the preview copy one after the other.
   WHAT THIS ACT ADDS: the three helpers below, and ONE call in the shared body -- when the range lies inside a
   single code fence, the transfer is REBUILT from the fence's own source element instead of the selection's text. */

/* SUPERSEDED 2026-12-19 (the owner's ordered supersession of the act above, his word VERBATIM: "It does not make
   sense, you should get the data by retrieving it directly on the vditor instance!"): the DOM FENCE WALKER --
   `fenceRegionOf`, `fenceBodyOf`, `fenceLanguageOf`, `fencedTransferText` -- is DELETED with its four helper
   comments; the dated block above stands as committed. WHAT REPLACES IT: the transferred fence comes out of the
   INSTANCE -- `instance.getValue()`, typed `getValue(): string` at `node_modules/vditor/dist/index.d.ts:18`, which
   `dist/index.js:15876-15878` answers through `getMarkdown` (:5199-5210): the RAW SOURCE in every mode (IR
   `VditorIRDOM2Md`, WYSIWYG `VditorDOM2Md`, SV the textarea value) -- fences, info strings, exact source. It is the
   read `after()` (:472), both re-init watches (:495, :523), `loadRowContent` (:541), `writeContent` (:558),
   `hasContentChanged` (:561) and the save's `liveValue` (:592) already stand on. The range keeps its one job: to
   know WHAT was selected -- the chord gate and the preview-half fallback stand unmoved. */

/* SUPERSEDED 2026-12-19 (SECOND ACT -- the owner's ordered rebuild, his word VERBATIM: "The approach is dumb, the
   trick is to ask veditor to do a copy of the selection, grab the clipboard data, and push it. Problem solved.").
   THE BLOCK ABOVE STANDS AS COMMITTED. WHAT LEAVES THE FILE WITH THIS ACT, named rather than dropped: the fence
   line-scan helper and its doc comment (39 lines), the selection read off the instance, the trimmed-range-text
   PAYLOAD fallback it fell back to, the refusal built on that read, and the four dated in-body notes of `97a6273`,
   `d251358` and `5c33e01` (PREVIEW-HALF FALLBACK, its CORRECTION, THE FENCE HALF OF THE READ, THE FENCE READ FROM
   THE INSTANCE'S OWN VALUE) -- the prose of those acts stands in the commits that carry them. WHAT STANDS UNMOVED:
   the containment idea and its helper `containedSelectionRange` below, the chord and its keys, the store, the
   toolbar button and its two dictionary rows (`617f3de`, `fa1a010`).

   WHY ASKING FOR A COPY IS ENOUGH, read off the pinned vendor (`node_modules/vditor/dist/index.js`, 4.0.1) and 0
   of it re-implemented here: `copyEvent` binds the IR copy handler on the editor element (:9645-9646) and that
   handler ENDS by writing the selection's own markdown into the event it was handed -- `IR.prototype.copy`
   :12184-12197 ends with `setData("text/plain", ... VditorIRDOM2Md(tempElement.innerHTML).trim())` (:12196) and
   `setData("text/html", "")` (:12197), the markdown coming from `lute`. Its element is `pre.vditor-reset`
   (:12172, `this.element` at :12173), hung under the container at :7102. The split view's preview half carries its
   own handler on `div.vditor-reset` (created :12488-12489, handler bound :12494, `copyToX` at :12502,
   `preventDefault` at :12503), and `WYSIWYG.prototype.copy` (:15390-15426, bound through the same `copyEvent` at
   :15254) writes the same pair for the
   wysiwyg mode. Fences, info strings and the exact source: `lute` already did what the deleted line-scan was.

   WHERE THE LISTENER GOES, because the event flow decides it and not the wish: `IR.prototype.copy` calls
   `event.stopPropagation()` (:12189) and `event.preventDefault()` (:12190) BEFORE its `setData`. `stopPropagation`
   cuts the trip to the ANCESTORS only -- the listeners bound on the SAME node still run, in registration order,
   and only `stopImmediatePropagation` cuts those -- so a listener on the container ALONE never sees an IR copy.
   THIS one binds on the container AND on the vendor's own copy nodes under it (`.vditor-reset` names both: the IR
   `pre` at :12172 and the preview `div` at :12489), and since it binds at press time it registers AFTER `copyEvent`
   bound the vendor's (at build, :12181): it runs after the `setData` and reads the markdown back off the same
   `ClipboardEvent`. `preventDefault` suppresses the default clipboard write only -- it moves 0 byte of
   `clipboardData`. 0 permission is asked: `navigator.clipboard` is read 0 time in this file, and
   `document.execCommand('copy')` is the vendor's own call (`copyToX` :12741, the code-block copy button :3040),
   deprecated-but-alive in Chromium.

   WHAT THE READ CANNOT SEE, named not hidden: a selection dragged in the PREVIEW half hands this handler no
   `text/plain` at all -- that handler `copyToX`s a clone (:12718-12744) instead of calling `setData` -- so such a
   press lands on the nothing-selected refusal below. The rendered-text fallback `97a6273` built for that half dies
   with the line-scan and 0 replacement is invented for it: the fence fix the owner reported lives in the IR half,
   where the vendor's own conversion lands. THE ONE SIDE EFFECT, named too: the same `setData` fills the user's
   system clipboard as well as this handler's read.

   CITATION CORRECTION, same act (a pointer is a claim, so a wrong one is named and not quietly fixed): the first
   draft of this block carried FOUR pointers the re-read at this stop refused -- :9645-9647, :12166-12171, :12475 and
   :15390-15407. THE NUMBERS ABOVE ARE THE RE-TAKEN ONES: `copyEvent` :9645-9646, the IR `pre` :12172 with its
   `this.element` :12173, the preview `div` :12488-12489 with its handler :12494-12503, `WYSIWYG.prototype.copy`
   :15390-15426. */

/** Range 0 of the WINDOW selection, and only when BOTH of its ends sit inside `container` -- the both-ends rule the
 *  PREVIEW-HALF FALLBACK below already insisted on, taken out of the fallback so the CHORD GATE can ask the same
 *  question of the SELECTION instead of of the event target (the tester's finding, named: a chord typed while the
 *  caret sits in the preview half had its `event.target` on the EDITOR element the preview half is inside, but a
 *  drag that leaves that element -- the split view's `.vditor-preview`, `public/vditor/dist/index.css:551` -- put
 *  the keydown target outside it, so the 2026-12-18 gate refused BEFORE the fallback could run). The container is
 *  still `#vditor` / `#vditorMobile`, so the assistant composer stays refused: its text lives in its own element,
 *  outside that container (`../assistant/components/VEditor.vue`), and 0 of its nodes is contained by it. */
const containedSelectionRange = (container: HTMLElement | null): Range | null => {
  if (container === null) return null;
  const sel = window.getSelection();
  if (sel === null || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) return null;
  return range;
};

/** RULING (b) OF 2026-10-29 (docs/P5-PLAN.md item 24, your word "refuse"): the copy a save whose row carries no
 * identifier answers with. The refusal happens in `handleSaveNote`, before any payload and before any request. */
/* RE-POINTED 2026-11-07 (`R8.3`, group D): the const this comment documented is GONE -- the sentence is the row
 * `editor.noIdentifier.copy`, asked at the refusal itself, for the reason every row of this file has: a const read at
 * import time is a word a language press cannot move. The ruling above stands exactly as written. */

export function useMarkdownEditor(deps: MarkdownEditorDeps) {
  const editorStore = useEditorStore();
  // 2026-12-18 (option A MVP, the owner's ordered word "Implement MVP of option A"): the panel bridge. This feature
  // imports 0 from `../assistant/**` and none of it imports from here -- the store in between is the only seam.
  const transferStore = useTransferStore();
  const { isMobileLayout, isDark, notesStore } = deps;
  const { currentNote, contentBaseline } = storeToRefs(editorStore);

  // The instance lives here, not in the store (`uiStore.ts`'s rule): a store holding it would hold an editor.
  const vditorInstance = ref<Vditor | null>(null);
  // ASK 6 (b) 2026-10-27: a marked row opens READ-ONLY. `./noteReadOnly.ts` carries the ruling, the measured Vditor
  // facts and both refusals; the switch sits here because the instance is what carries the mode.
  const readOnlyNote = createMarkedNoteReadOnly(() => vditorInstance.value);
  // Thunks on purpose: the toolbars are built at mount, the handlers are declared below.
  const toolbarHandlers: VditorToolbarHandlers = {
    onSave: () => handleSaveNote(),
    onShowAttachments: () => deps.showAttachments(),
    // 2026-12-19 (the toolbar-button act): the third custom button, same thunk idiom as the two above.
    onTransferToAssistant: () => handleTransferToAssistant(),
  };
  /** P5.2 pin 5 (2026-11-02): the two hooks below refused SILENTLY from 2026-10-27 until this pin - the row lost the
   *  text and said nothing. ONE refusal, called by BOTH hooks, so the hooks are not two accounts of one refusal. */
  const refuseInsert = () => {
    console.warn('insert refused - the note on screen is read-only, and nothing was inserted');
    Notify.create({ type: 'negative', message: markedNoteInsertCopy(), timeout: 5000 });
  };

  /** `insertDialogAttachment`'s path: Vditor's `insertValue(value, render)` with the flag the dialog passed. */
  const insertValue = (markdown: string, render: boolean) => {
    if (readOnlyNote.isOn()) {
      refuseInsert(); // ask 6 (b): Vditor's insert writes through a DOM Range
      return;
    }
    vditorInstance.value?.insertValue(markdown, render);
  };
  /** The upload `success` insert: one argument, because `render` defaults to `true`, as the original did. */
  const insertMarkdown = (markdown: string) => {
    if (readOnlyNote.isOn()) {
      refuseInsert(); // ask 6 (b)
      return;
    }
    vditorInstance.value?.insertValue(markdown);
  };
  /** `useLayoutPanels`'s `setEditorTheme` hook: day and night re-theme whichever instance is live. */
  const setEditorTheme = (theme: 'dark' | 'classic') => {
    vditorInstance.value?.setTheme(theme);
  };

  /* THE BAR IS BUILT FOR THE BOX IT STANDS IN -- 2026-12-20 (the owner's ordered iPad fix, option 2). The rule, the
     threshold and the measured 8-row case live in `./vditorConfig.ts` (the vendor facts are cited there: an item list is
     a BUILD option, `IToolbarConfig` is only `{hide, pin}`, and a `.vditor-toolbar__item` floats, so a bar that runs out
     of width drops to a new line instead of shrinking). WHAT THIS FILE ADDS is the two hands that make it live:
     (1) the width the build is decided from -- the `clientWidth` of the element the instance is built into, read ONCE per
     build (706 -> 688 -> 4 icon lines measured live at a 1024 window with the assistant closed; 278 -> 260 -> 4 icon
     lines with it open, which is the shape this act replaces); and
     (2) ONE `ResizeObserver` on the desktop container, which re-runs the build this file already runs twice -- at 768 px
     and on a language press -- only when the box CROSSES `TOOLBAR_FULL_MIN_CONTAINER_WIDTH`. A drag or a window resize
     that stays on one side of 460 rebuilds 0 time and costs 0 caret; the crossing pays the same price the 768 px crossing
     already pays (the text is carried over, the baseline is NOT re-set, the caret / selection / Vditor's undo stack go).
     THE OBSERVER IS NOT A THIRD VUE WATCHER: this file's watcher count is pinned by `./useMarkdownEditor.test.ts` and
     stays where it was, and `ResizeObserver` is the browser's own size signal -- it answers the assistant toggle, a panel
     drag and a window resize with one mechanism instead of three hooks into three state owners. THE MOBILE HALF IS LEFT
     ALONE ON PURPOSE: `mobileToolbar` is a fixed three-group list that no width decides, so the observer 0 watches the
     mobile container and 0 rebuild lands below 1024. Where the browser has no `ResizeObserver` at all -- this `node`
     harness -- 0 observer is built and 0 call is made. */
  const editorToolbarBoxWidth = (isMobile: boolean) => {
    const box = document.getElementById(editorContainerId(isMobile));
    return box === null ? 0 : box.clientWidth;
  };

  /** The shape the LIVE instance was built under: `null` while 0 instance stands, and for the mobile bar, whose list no
   *  width decides. Only the crossing of this value is worth a rebuild; 0 change of it rebuilds nothing. */
  let toolbarWasWide: boolean | null = null;

  /* EDITOR -> ASSISTANT DRAFT (2026-12-18, option A MVP -- cross-panel selection transfer, the owner's ordered word
     "Implement MVP of option A"). `Ctrl+Shift+K` hands the editor's OWN selection to `src/stores/transferStore.ts`;
     `../assistant/components/Composer.vue` reads that slot into its draft through the `appendDraft` rule it already
     owns (one newline). Nothing is sent to the model by this handler: the text lands in the composer and the user
     presses Send.

     WHY THIS CHORD, checked against the vendor and against this app:
      - Vditor 4.0.1 binds keys through its `matchHotKey(` calls ONLY: 25 of them in
        `node_modules/vditor/dist/index.js` -- Cmd over `= - Enter X Z Y A`, Shift+Cmd over `U D X F G = - L C R ; J`,
        and the two `menuItem.hotkey` reads at :9782 / :9793 (this app sets no `menu`, so they answer nothing). NO call
        site names `K`. What a reader may find at :15008 is the `hotkey:` LABEL of the toolbar's `link` item -- the
        vendor's own two-key glyph, put into the hover text by `src/ts/toolbar/MenuItem.ts:17-21` and shipped by
        `./vditorConfig.ts:94` -- and `toolbar/index.ts` binds 0 keydown for such a label. The matcher itself reads
        ctrl-or-meta, insists on `!event.altKey`, and matches the shift flag against the shift flag
        (`if (isCtrl(event) && event.key.toLowerCase() === key.toLowerCase() && !event.altKey` at :6734-6735), so a
        Shift-carrying chord cannot answer a single-modifier hotkey at all.
      - this app's own keyboard half (`../navigation/useShortcuts.ts`) answers Alt only
        (`const appHotkey = (event.altKey || event.metaKey) && !event.ctrlKey;`), so it cannot fire on a Ctrl chord.

     THE SCOPE, and what it is copied from: `Composer.vue` guards its Send chord on the footer element that owns the
     composer (`@keydown.ctrl.enter.prevent="trySend"`), so a key typed outside that footer never reaches it. This
     composable mounts no element of its own to hang a template listener on, so the same rule is read as CONTAINMENT on
     the window: the event target must sit inside the container the live instance was built into (`editorContainerId`
     -> `#vditor` / `#vditorMobile`, both always mounted, `./vditorConfig.ts:25-27`). A `Ctrl+Shift+K` typed in the
     assistant composer, a table cell, a tree field, a rename input or a dialog is outside that container: 0 store
     write, 0 `preventDefault` -- the keystroke stays whatever it was typed into.

     THREE SILENT REFUSALS, in the order the handler asks them: not the chord; no instance, or the key was typed
     outside the editor container; nothing selected. `getSelection()` is typed `string`
     (`node_modules/vditor/dist/index.d.ts:30`) but answers `undefined` in preview mode (`src/index.ts:191-201`), so the
     `undefined` case is checked rather than cast away -- 0 `any`, which `eslint.config.mjs` makes an error. A read-only
     note is NOT a refusal here: this reads text out and writes nothing back, and `./noteReadOnly.ts` refuses writes. */
  /* TRANSFER CORE (2026-12-19, the toolbar-button act -- the owner's ordered word: the chord "does not work at
     all" in his live browser, so a SMALL BUTTON joins the editor toolbar and the transfer must run ONE body.
     This function IS that body: the `Ctrl+Shift+K` handler below and the toolbar button's `Notify` wrapper below
     both call it, 0 second copy of the read. THE GUARDS keep the old handler's order -- no live instance answers
     false (the 2026-12-18 refusal STAYS FIRST); the instance read answering `undefined`/`''` falls to the PREVIEW-
     HALF FALLBACK (2026-12-19 amendment), whose own dated comment moved VERBATIM with its code; still nothing
     answers false; else the store write and true. `container !== null &&` joins the fallback's containment line
     only because the core no longer sits behind the chord's own containment gate -- for the chord the container
     is already proven non-null, for the button it is whichever live container the instance was built into. The
     chord keeps its silence (0 `Notify` from the core -- the THREE SILENT REFUSALS above stand unchanged); the
     button answers visibly, in `handleTransferToAssistant` beside the wrapper's own dated note. */
  /* SUPERSEDED IN PART 2026-12-19 (second act, the copy trick): the PREVIEW-HALF FALLBACK this block names is GONE,
     and so is the instance selection read it guarded. ONE body, two callers, the guard ORDER, the chord's silence
     and the button's visible answer stand exactly as written above. */
  const transferSelectionToAssistant = (): boolean => {
    const instance = vditorInstance.value;
    if (instance === null) return false;

    const container = document.getElementById(editorContainerId(isMobileLayout.value));

    /* THE COPY TRICK (2026-12-19, second act -- the vendor citations and the event flow stand in the dated block
       above, beside the superseded acts). THREE GUARDS keep the old order: no live instance (above), no range
       contained at BOTH ends, no readable text -- `range.toString()` is read for its EMPTINESS only and carries 0
       payload anywhere in this body. Then: bind, ask for the copy, unbind, push what came back. THE LISTENERS ARE
       UNBOUND BY HAND rather than with a once-flag for one measured reason: the preview half's own handler
       dispatches a NESTED `execCommand('copy')` (:12741) whose event bubbles through the container too, and a
       once-flag would be spent on that inner event instead of on the outer one. */
    if (container === null) return false; // the helper answers `null` for a 0 container; this line is the type's
    const range = containedSelectionRange(container);
    if (range === null) return false;
    if (range.toString().trim() === '') return false;

    let captured = '';
    const grabCopy = (event: Event) => {
      const data = (event as ClipboardEvent).clipboardData;
      const text = data === null ? '' : data.getData('text/plain');
      if (text !== '') captured = text;
    };
    const copyNodes = [container, ...Array.from(container.querySelectorAll('.vditor-reset'))];
    copyNodes.forEach((node) => node.addEventListener('copy', grabCopy));
    document.execCommand('copy');
    copyNodes.forEach((node) => node.removeEventListener('copy', grabCopy));

    if (captured === '') return false;

    transferStore.sendToAssistant(captured);
    return true;
  };

  const sendSelectionToAssistant = (event: KeyboardEvent) => {
    const isChordKey = event.key.toLowerCase() === 'k';
    // The vendor's own reading: Cmd on macOS, Ctrl elsewhere, and never together with Alt (G37's AltGr compose key
    // reports ctrlKey AND altKey).
    const ctrlOrCmd = (event.ctrlKey || event.metaKey) && !event.altKey;
    if (!isChordKey || !event.shiftKey || !ctrlOrCmd) return;

    const container = document.getElementById(editorContainerId(isMobileLayout.value));
    /* THE GATE, RELAXED 2026-12-19 (the owner's ordered fix -- the tester's finding this act closes: the chord
       "gates on event.target containment -- a preview-half selection leaves the keydown target outside the editor
       element so the chord refuses before the fallback runs"). THE GATE NOW ASKS THE SELECTION, NOT THE TARGET:
       `containedSelectionRange` answers a range only when BOTH of its ends sit inside the live container, so a
       preview-half chord passes and a chord typed in the assistant composer, a table cell, a tree field, a rename
       input or a dialog still answers `null` -- every one of those sits outside `#vditor`. `event.target` is read
       0 time here now. THE ORDER STANDS: the chord keys first, this gate next, and the shared body's no-instance
       refusal is STILL the first thing that body asks. */
    if (containedSelectionRange(container) === null) return;

    // 2026-12-19 (the toolbar-button act): the READ and the store write moved into `transferSelectionToAssistant()`,
    // shared with the toolbar button -- 0 second copy. THE REFUSAL ORDER OF THIS HANDLER IS UNMOVED: the chord keys,
    // the containment gate above (still before any instance read), then the shared body, whose no-instance and
    // nothing-selected refusals answer false; `preventDefault` still fires on the success path only.
    if (!transferSelectionToAssistant()) return;
    event.preventDefault();
  };

  /* THE BUTTON'S ANSWER (2026-12-19, dated -- the owner's ask: the transfer must be CHECKABLE VISIBLY, so a
     failure is tellable from a success). THE `Notify` fires HERE, in this composable, on the idiom its
     insert-refusal and save-refusal toasts already stand on (every copy asked from the dictionary); the toolbar
     entry in `./vditorConfig.ts` stays as thin as `saveEntry` -- its `click` only calls the handler it was handed.
     THE TWO WORDS ARE DICTIONARY ROWS
     (`editor.transfer.sent.copy` / `editor.transfer.empty.copy`, all nine locales): success -> a POSITIVE
     toast ending in the character count, read back from the store slot the transfer just filled (`pendingDraft`
     holds exactly the text `sendToAssistant` wrote; the composer consumes it later); nothing readable -> a
     WARNING toast, the `tags.attach.noSelection.copy` warning idiom. THE ONE CASE THE TWO WORDS SHARE, named and
     not smoothed: a press while 0 instance is live answers the same warning -- the button stands on the editor's
     own toolbar, so that is the rebuild-window sliver between `destroy()` and the next build, and the chord's
     silent no-instance refusal is untouched by this act. */
  const handleTransferToAssistant = () => {
    if (transferSelectionToAssistant()) {
      Notify.create({
        type: 'positive',
        message: msg('editor.transfer.sent.copy') + String(transferStore.pendingDraft?.length ?? 0),
        timeout: 5000,
      });
      return;
    }
    Notify.create({ type: 'warning', message: msg('editor.transfer.empty.copy'), timeout: 5000 });
  };

  /* ASSISTANT -> EDITOR (2026-12-19 SECOND HALF, the owner's ordered REVERSE of the same day's editor -> assistant
     transfer -- a "Copy to Editor" button in
     every assistant surface that shows or composes text). WHAT LANDS HERE is the CONSUME half of the same one-shot
     bridge, in the one file that owns the live instance: `../assistant/composables/useSendToEditor.ts` writes the slot
     and this composable takes it out once and hands it to Vditor. THE INSERT IS THE ONE THIS APP ALREADY HAS: the
     `insertValue` hook above, the same hook the upload `success` path and the attachment dialog's Insert button call
     -- 0 second insert path, 0 new write rule, and its read-only refusal hook (the negative toast) answers
     a marked note VISIBLY with the copy `./noteReadOnly.ts` already carries, so this act keys 0 dictionary row of
     `src/i18n/messages.ts` and adds 0 `Notify` of its own. `render` is passed `true` explicitly: this is markdown
     arriving, not a raw DOM string.

     DECLINE BEFORE CONSUME, the 19 Dec visible-half lesson spelled for this side: with 0 live instance this handler
     reads NOTHING and writes NOTHING, so the slot stands exactly as the press left it -- a rebuild that destroys the
     instance mid-flight cannot swallow a transfer, and the press side has already answered that press visibly (the
     refusal toast is `useSendToEditor.ts`'s, asked against `editorReady` and the panel's own client rects BEFORE the
     write). WHY 0 WAKE IS ENOUGH HERE, unlike the composer: the composer sits behind a `v-show` its own feature cannot
     see, so it needs the layout's tick; this watcher is woken by the only write the slot ever gets, and the press is
     refused unless an instance was live and on screen at the press. A slot left standing is replaced by the next press,
     the same way a draft-side slot left standing is.

     WHAT THE INSERT DOES TO THE CARET, named not hidden: Vditor's `insertValue` inserts AT THE EDITOR'S RANGE
     (`node_modules/vditor/dist/index.js:16024-16053`, and `getEditorRange` :4833-4854 -- the window selection when it
     lies inside the editor, else the mode's saved range, else a collapsed range at the top of the element after a
     focus). So the text lands where the caret is, exactly as an attachment insert lands there today. 0 baseline moves:
     this writes the editor and NOT `contentBaseline`, so the 'Unsaved Changes / Discard' guard (step 12) sees the insert
     as the dirty edit it is and the save path stays the only writer of the note. */
  /* THE SECOND DECLINE, AND THE TICK THAT RE-RUNS THIS HAND (2026-12-19 THIRD ACT, the owner's ordered REMAINS fix on
     the mobile "Copy to Editor" button, his words VERBATIM "Copy to Editor" is "really annoying"); rule 9 -- the row
     above is quoted before it is moved. "WHY 0 WAKE IS ENOUGH HERE, unlike the composer: this watcher is woken by the
     only write the slot ever gets, and the press is refused unless an instance was live and on screen at the press"
     reads TRUE of its first half and FALSE of its last clause, MEASURED OFF THE LAYOUT: on a phone-width window the
     press was refused PRECISELY BECAUSE an instance was live and its panel off screen -- `MobileLayout.vue:77` keeps
     the mobile editor half under `v-show="mobileMode === 'editor'"`, so the instance builds from page load and its
     container answers 0 client rects. And `../assistant/composables/useSendToEditor.ts`, same act, now QUEUES for that
     half instead of refusing it, which means THE SLOT CAN BE WRITTEN WHILE THIS PANEL IS COLLAPSED. WHAT LANDS IT:
     1. THE SECOND DECLINE below, the composer's own rule (`Composer.vue`'s `isComposerVisible()`) asked of the element
        this file already reads by name twice (`document.getElementById(editorContainerId(...))`, :300 and :338): while
        the panel answers 0 client rects this hand reads 0 slot and clears 0 slot, so the payload WAITS instead of
        being pushed into a collapsed Vditor whose caret a hidden element cannot answer.
     2. THE PAIR below. `transferStore.editorWakeTick` is bumped TWICE per queued press and named in
        `../stores/transferStore.ts`: once by the press (the request that the layout bring its editor half on screen)
        and once by `../navigation/useLayoutPanels.ts` inside `nextTick` -- i.e. after the render flush that lifts the
        `display: none`, the `8d5b945` deferral this file does not re-argue. That second wake re-runs the decline-or-
        consume with the half visible, and the text inserts.
     WHY 0 DESKTOP BEHAVIOUR MOVES: a desktop editor answers client rects at the press, the press takes its immediate
     branch, and this hand is still woken by the write alone -- 19 Dec's single-source answer, unchanged. THE ONE-SHOT
     RULE STANDS THROUGH THE WAKE: a wake over an already-taken slot reads `null` below and inserts nothing, which is
     what makes the two bumps of one queued press land ONE copy. 0 toast, 0 dictionary row and 0 selection read joins
     this file -- the visible answer stays the assistant's. */
  /** THE VISIBILITY READ OF THIS FEATURE'S OWN PANEL, the twin of `useSendToEditor.ts`'s press-time gate: the id comes
   *  from the seam (it is the container this composable published), the element read is this hand's own, and 0 id is
   *  spelled here. */
  const editorPanelIsOnScreen = () => {
    const el = document.getElementById(transferStore.editorPanelId);
    return el !== null && el.getClientRects().length > 0;
  };

  const takeTextFromAssistant = () => {
    if (vditorInstance.value === null) return; // THE DECLINE, before any read of the slot
    if (!editorPanelIsOnScreen()) return; // THE SECOND DECLINE (2026-12-19 THIRD ACT), asked before the consume too
    const pending = transferStore.consumePendingEditorText();
    if (pending === null) return;
    // THE LANDING REPORT (2026-12-19 GAP ACT, gap 2): the same fact `insertValue` asks one line below is asked
    // here FIRST, so the report rides only the path that really inserted. A read-only refusal keeps `refuseInsert`'s
    // own voice -- 0 report, 0 second toast -- and the assistant-side count sentence waits for a landing it never
    // sees. THE HOOK BELOW STANDS BYTE-UNCHANGED and 0 second insert path joins this file.
    const refusedAtHand = readOnlyNote.isOn();
    insertValue(pending, true);
    if (!refusedAtHand) transferStore.reportEditorLanding(pending.length);
  };

  // 2026-12-19 THIRD ACT: the pair (slot, tick), the same seam the composer watches -- the block above names why the
  // slot alone stopped being enough once a press could queue for a hidden editor half.
  watch([() => transferStore.pendingEditorText, () => transferStore.editorWakeTick], () => {
    takeTextFromAssistant();
  });

  // The one registration and the one removal, on the `useShortcuts.ts` idiom: the SAME function object both ways, so
  // an unmount really does detach this composable's listener.
  onMounted(() => {
    window.addEventListener('keydown', sendSelectionToAssistant);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', sendSelectionToAssistant);
    transferStore.withdrawEditorPanel(); // 2026-12-19 SECOND HALF: this composable's instance stops being usable with it
    stopWatchingToolbarBoxWidth(); // 2026-12-20 (option 2): the observer goes with the instance it watched
  });

  /* D-3 fix (P4.fix-2), moved unchanged: a builder, so the watcher can re-run the identical setup for the
     other container — same options, same upload handler; only the container id and the toolbar array differ. */
  const buildEditor = ({ isMobile, initialValue, resetContentBaseline }: BuildEditorInit) => {
    /* 2026-12-20 (option 2): the width this build is decided from -- the box the instance is about to be built into, read
       ONCE -- and the shape that width decided. `null` for the mobile half: its bar is a fixed list no width decides. */
    const editorBoxWidth = editorToolbarBoxWidth(isMobile);
    toolbarWasWide = isMobile ? null : toolbarIsWide(editorBoxWidth);

    vditorInstance.value = new Vditor(editorContainerId(isMobile), {
      value: initialValue, // '# Loading' at mount, the live editor text on a re-init
      /* P7 row 1 (ASK 45 "(c)"): Vditor builds every runtime asset URL as `cdn + '/dist/...'`, and its own default
         cdn is `https://unpkg.com/vditor@<version>` (measured in docs/P7-PLAN.md section 9). Pointing it here makes
         the app serve those assets from public/vditor/dist, which scripts/sync-vditor-assets.sh copies out of
         node_modules and which is git-ignored. Without that copy the editor fetches its 3.7 MB markdown parser,
         its language file and its toolbar icons from a public CDN on every mount. */
      cdn: '/vditor',
      height: 'auto',
      // P8 row `R8.3` (2026-11-07, ruled "(B)"): the language is the locale's, read in `../../i18n/locale.ts` and not
      // spelled here any more. Absent the key the answer is the English spelling this line used to hold, and Vditor loads
      // its language file from the `cdn` above -- `/vditor/dist/js/i18n/`, 12 files measured this stop, both names covered.
      lang: vditorLang(),
      /* NIGHT AT BOOT CHANGES THE CONDITION OF THIS LINE, 2026-11-10 (`P8` working session 45, option (B) of
         `docs/P8-PLAN.md` section 74). THE TRAILING SENTENCE STANDS AS COMMITTED and it was true until this act:
         `./vditorConfig.ts:34` states the day/night flag is never true at mount, and it was so because only a menu
         press could set the flag. The composable that owns the flag now runs the night handler ONCE at boot on a
         dark-reporting machine (`prefersDarkAtBoot`, `../navigation/useLayoutPanels.ts`) and it is built at
         `../browse/useBrowseComposition.ts:89` -- BEFORE this call and before the `onMounted` below -- so on such a
         machine the theme answered HERE is `'dark'` AT MOUNT: the face the P7 contrast fix in `src/style.css` was
         written for, and not a colour bug. A light-reporting machine answers `'classic'` exactly as it did
         yesterday, because the boot act takes the night side only. NOT PROVEN HERE (G50: this suite mounts
         nothing): the dark-at-mount editor is a live reading for the owner's eye, and IF HE RULES IT UNWANTED the
         change is one line -- a ruling for a later act, and not this hand's to take. */
      theme: editorTheme(isDark.value), // always 'classic' at mount: isDark can only be true after a re-init
      toolbarConfig: { hide: false, pin: true },
      toolbar: isMobile ? mobileToolbar(toolbarHandlers) : desktopToolbarForWidth(toolbarHandlers, editorBoxWidth), // 2026-12-20 (option 2): full or narrow, by the box
      upload: {
        url: UPLOAD_URL,
        fieldName: UPLOAD_FIELD_NAME,
        multiple: UPLOAD_MULTIPLE,
        max: UPLOAD_MAX_BYTES, // 1 GB limit for testing
        accept: UPLOAD_ACCEPT, // Optional: restrict to file types
        success: uploadSuccess(insertMarkdown),
        error: uploadFailure,
      },
      after() {
        // ONLY on the first build: a re-init must NOT re-baseline, or an unsaved edit would look saved and
        // switch off the 'Unsaved Changes / Discard' guard (step 12) after a resize.
        if (resetContentBaseline) {
          contentBaseline.value = vditorInstance.value?.getValue() ?? '';
        }
        readOnlyNote.rebuilt(currentNote.value); // every build is an EDITABLE instance: re-apply the mode (D-3)
        // 2026-12-19 SECOND HALF: the instance announces itself USABLE here, in the vendor's own ready hook,
        // with the container it was built into -- the assistant's press asks this name, not an id it does not own.
        transferStore.publishEditorPanel(editorContainerId(isMobile));
      },
    });
  };

  /* THE CROSSING, AND THE ONE REBUILD IT BUYS -- 2026-12-20 (the owner's ordered iPad fix, option 2). THE BODY BELOW IS
     THE ONE THIS FILE ALREADY RUNS TWICE (the 768 px layout watcher below and the language watcher after it):
     carry the text out of the instance, withdraw the panel the assistant is reading, destroy, build again, 0 re-baseline
     (step 12's 'Unsaved Changes / Discard' guard stays alive exactly as it does on those two routes). It stands as its
     own function rather than a third copy of those lines for one reason: the price of a rebuild (caret, selection,
     Vditor's own undo stack) should be spelled ONCE in this file, next to the crossing that pays it.
     WHY IT IS ONLY RUN ON A CROSSING: `toolbarWasWide` is the shape the live instance was built under, and the observer
     below acts when -- and only when -- the measured box answers the OTHER side of `TOOLBAR_FULL_MIN_CONTAINER_WIDTH`. A
     drag, a window resize or an assistant toggle that stays on one side of the line re-shapes 0 bar, moves 0 caret and
     costs 0 rebuild; the build itself re-measures the same box, so a rebuild cannot wake the observer into a second one. */
  let toolbarBoxObserver: ResizeObserver | null = null;

  const rebuildForToolbarWidth = () => {
    const instance = vditorInstance.value;
    // 0 rebuild over 0 instance: the sliver between a `destroy()` and the next `after()` is not a rebuild window.
    if (instance === null) return;

    const carried = instance.getValue() ?? contentBaseline.value ?? '';
    transferStore.withdrawEditorPanel(); // the same sliver the two rebuild watches name: 0 instance stands, 0 panel offered
    instance.destroy();
    vditorInstance.value = null;
    buildEditor({ isMobile: isMobileLayout.value, initialValue: carried, resetContentBaseline: false });
  };

  const watchToolbarBoxWidth = () => {
    // The browser's own size signal, asked once for the desktop container -- which is always mounted (only CSS hides one
    // of the two editor containers, `./vditorConfig.ts`'s `EDITOR_CONTAINER_IDS` note). Where no `ResizeObserver` exists
    // -- this `node` harness, an SSR pass -- 0 observer is built and 0 rebuild can ever be asked for.
    if (typeof ResizeObserver === 'undefined') return;
    const box = document.getElementById(editorContainerId(false));
    if (box === null) return; // 0 container drawn: 0 box to watch

    toolbarBoxObserver = new ResizeObserver(() => {
      if (isMobileLayout.value) return; // the mobile bar is a fixed three-group list: 0 width decision, 0 rebuild below 1024
      const wide = toolbarIsWide(editorToolbarBoxWidth(false));
      if (wide === toolbarWasWide) return; // 0 rebuild while the bar keeps the shape it was built for
      rebuildForToolbarWidth();
    });

    toolbarBoxObserver.observe(box);
  };

  const stopWatchingToolbarBoxWidth = () => {
    if (toolbarBoxObserver === null) return;
    toolbarBoxObserver.disconnect();
    toolbarBoxObserver = null; // 0 observer outlives the instance whose box it watched
  };

  onMounted(() => {
    buildEditor({
      isMobile: isMobileLayout.value,
      initialValue: msg('history.preview.loading.copy'),
      resetContentBaseline: true,
    });
    watchToolbarBoxWidth(); // 2026-12-20 (option 2): the bar re-shapes when its box crosses the threshold
  });

  /* D-3 fix (P4.fix-2), moved verbatim — the `watch(isMobileLayout, …)` `useLayoutPanels.test.ts` pins. Both
     layouts are always mounted (only CSS hides one), so crossing 768 px rebuilds into the container that just
     became visible, carrying the live text over and NOT re-baselining. */
  watch(isMobileLayout, (nowMobile, _wasMobile) => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 5 debug console.log lines removed here; 0 behavior moved beyond the printing.

    const carried = vditorInstance.value?.getValue() ?? contentBaseline.value ?? '';

    transferStore.withdrawEditorPanel(); // 2026-12-19 SECOND HALF: 0 instance stands between the destroy and the next `after()`
    vditorInstance.value?.destroy();
    vditorInstance.value = null;

    buildEditor({ isMobile: nowMobile, initialValue: carried, resetContentBaseline: false });
  });

  /* STAGE D's rebuild half (2026-11-08, `R8.3`, the owner's word "Build it", answering the ask this hand put): Vditor
     fixes the language of an instance when that instance is BUILT (`node_modules/vditor/src/index.ts:89`), so a
     language press could not reach the 33 toolbar names `./vditorConfig.ts` asks Vditor to name -- their hover words
     come from `/vditor/dist/js/i18n/<lang>.js`, read once at build -- nor this app's own 2 `tip:` rows, which are
     asked when a toolbar array is built. A rebuild moves both, because `buildEditor` re-reads the language and the
     toolbar array on every build. THE SHAPE is the rebuild above, on purpose: the live text is carried over, the
     baseline is NOT re-set (step 12 stays alive), and `after()` re-applies the read-only mode. WHAT IT COSTS, named
     and not buried: a language press drops the caret, the selection and Vditor's own undo/redo stack, and the editor
     re-parses -- the price this app already pays when a window crosses 768 px. No line of `src/i18n/locale.ts` is
     needed for it: the getter reads that module's own `ref` (its line 189) through `currentAppLocale()`, so the
     reactivity lands here and the mechanism file stands at its 247 lines. WHAT THIS IS NOT: the words a user SEES --
     `vitest.config.ts` runs `environment: 'node'`, so the rebuild itself is pinned as SOURCE TEXT in
     `./useMarkdownEditor.test.ts` and the toolbar words remain the owner's reading on vite 10880. */
  watch(
    () => currentAppLocale(),
    (nextLocale, wasLocale) => {
      if (nextLocale === wasLocale || vditorInstance.value === null) return;

      const carried = vditorInstance.value.getValue() ?? contentBaseline.value ?? '';

      transferStore.withdrawEditorPanel(); // 2026-12-19 SECOND HALF: the same sliver, on the language route
      vditorInstance.value.destroy();
      vditorInstance.value = null;

      buildEditor({ isMobile: isMobileLayout.value, initialValue: carried, resetContentBaseline: false });
    },
  );

  /** `Browse.vue`'s `loadRowContent`, body unchanged — including the warning it logs when handed nothing. */
  const loadRowContent = (rowData: Note | null | undefined) => {
    if (!rowData) {
      console.warn('loadRowContent called with null or undefined rowData');
      return;
    }

    const content = rowData.content || ''; // default to empty string if content missing
    vditorInstance.value?.setValue(content); // Set the editor content
    editorStore.setContentBaseline(vditorInstance.value?.getValue() || ''); // Update reactive content value
    editorStore.setCurrentNote(rowData); // Store current note
    readOnlyNote.applyFor(rowData); // ask 6 (b): a marked row opens read-only, a live row editable
  };

  /* The four-part editor check, spelled out once (`noteEditorPort.ts` names it): `vditorInstance` live AND
     `currentNote` set, or no note. The note features never see the instance, the baseline or `getValue()`. */
  const openNote = (): Note | null =>
    vditorInstance.value !== undefined &&
    vditorInstance.value !== null &&
    currentNote.value !== null &&
    currentNote.value !== undefined
      ? currentNote.value
      : null;

  const writeContent = (content: string) => {
    vditorInstance.value?.setValue(content);
    contentBaseline.value = vditorInstance.value?.getValue() ?? '';
  };

  const hasContentChanged = (): boolean => isEditorDirty(contentBaseline.value, vditorInstance.value?.getValue());

  const handleSaveNote = () => {
    const note = openNote();
    const instance = vditorInstance.value;

    if (note === null || instance === null) {
      return;
    }

    // ASK 6 (b) 2026-10-27: a marked note is read-only, so this write is refused - no payload, no request, and
    // `Alt+W` / `Cmd+W` (`useShortcuts.ts`) lands here for the same reason the toolbar's `save` button does.
    if (isMarkedByTheDelete(note)) {
      console.warn('handleSaveNote - the note on screen is marked deleted, nothing is sent');
      Notify.create({ type: 'negative', message: markedNoteSaveCopy(), timeout: 5000 });
      return;
    }

    // RULING (b) OF 2026-10-29, your word "refuse": a row with no identifier has nothing to edit, so this refuses HERE
    // instead of asking `PATCH /notes/null` and taking its 400. `src/models/Note.ts` types an absent identifier as
    // `null`, so `null` is the only spelling a row of this app can carry - and `NoteService.updateNote` is typed
    // `string` (not `string | null`) so no caller of it can even name that request. No baseline moved, no payload
    // built, no request sent.
    const noteId = note.id;
    if (noteId === null) {
      console.warn('handleSaveNote - the note on screen carries no identifier, nothing is sent');
      Notify.create({ type: 'negative', message: msg('editor.noIdentifier.copy'), timeout: 5000 });
      return;
    }

    const liveValue = instance.getValue();

    // Prevent to save the same content
    if (!isEditorDirty(contentBaseline.value, liveValue)) {
      console.warn('handleSave() - still the same content - skipping');
      return;
    }

    editorStore.setContentBaseline(liveValue);
    const payload = savePayloadFor(note, contentBaseline.value);

    // Not a request: the text of the network-error dialog (`client.test.ts` counts it); the request itself is
    // `/notes/{id}` on the shared client — the prefix is the client's, not this file's (G44). P5.6, 2026-10-29.
    const url = '/api/notes/' + noteId;

    NoteService.updateNote(noteId, payload)
      .then(function (response) {
        // handle success
        Notify.create({
          type: 'positive',
          message: msg('editor.note.saved.copy'),
          timeout: 3000,
        });

        if (response !== null && response !== undefined) {
          // P5.7 (docs/P5-PLAN.md section 6 row 5): the counter the ANSWER carries becomes the counter this client
          // holds, in both places it holds a row - the table row `patchRow` patches in place and the editor's own
          // `currentNote`, which is what the next save reads. Without this, the save that just succeeded would make
          // the next save of the same note refuse itself.
          const written: Note = {
            ...payload,
            revision: carriedRevision(response, payload.revision),
            // Item 28 (2026-10-30, your word "3 (a)"): the save is a write of the row, and every write of this table now
            // stamps who wrote it and when - so the row this client keeps after a save carries the stamp the ANSWER
            // carries instead of the one it read when the list was loaded. The held value is the row the TABLE is showing
            // (`findRow`), not the payload: a payload is the body this client sent, and a body carries no name - the
            // server reads the who out of the credentials. Without this line the last-changed text goes stale on the
            // very action that just happened.
            ...carriedStamp(response, notesStore.findRow(payload.id) ?? payload),
          };

          if (!notesStore.patchRow(written.id, written)) {
            console.error('After save - cannot find the row in the list to update...');
          }

          editorStore.setCurrentNote(written);
        }
      })
      .catch(function (error) {
        // handle error
        console.error('Error ' + error);

        // P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5): the copy the user sees is the SENTENCE the backend
        // wrote - the 409 "This note has been changed by someone else since it was last seen: the save was refused."
        // and its 400 twin, "A note save must name the revision it writes from: this request carries none." - because a
        // refusal that reaches the screen as the request library's "Request failed with status code 409" says nothing
        // about the note on screen. `detail` is where this application puts what it means (the ruling of 2026-10-25),
        // and this is the same reading `../trash/useTrashPanel.ts` has done for the restore refusal since 2026-10-26.
        // With nothing to read - no body, a 500 with no `detail` - the shipped copy below is untouched.
        const sentence = refusalSentence(error);

        Notify.create({
          type: 'negative',
          message: sentence || error?.message || msg('editor.save.failed.copy'),
          timeout: 5000,
        });

        // the same message text `Browse.vue` built (deviation 2: one call sets it and opens the dialog)
        // KEYED 2026-11-07 (`R8.3` group D's leftover, the owner's "Yes all of it"): the words around the address and
        // around the thrown value ask the dictionary (`dialog.networkError.urlStart.copy` / `.errorWord.copy`). The
        // address and the error themselves follow no language -- one is the request, the other is what it answered with.
        deps.showNetworkError(
          msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error,
        );
      })
      .finally(function () {
        // always executed
      });
  };
  const editor: NoteEditorPort = { currentNote, contentBaseline, openNote, writeContent, loadRowContent };

  return { currentNote, editor, handleSaveNote, hasContentChanged, loadRowContent, insertValue, setEditorTheme };
}
