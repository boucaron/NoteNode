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
 * The editor composable, moved out of `Browse.vue` whole at P4.6 (docs/P4-PLAN.md section E.1): a move, not a
 * redesign -- every literal, `console` line, `Notify` copy, option value and check order came across unchanged. It
 * owns the `new Vditor(...)`, the mount, the rebuild routes, the save path, `hasContentChanged`, `loadRowContent`,
 * the two insert helpers and `setEditorTheme`; `./vditorConfig.ts` owns the toolbars and the upload hooks,
 * `src/stores/editorStore.ts` the two plain values, `noteEditorPort.ts` the accessors. Deviations still visible in
 * the body: the save goes onto `NoteService.updateNote` (D16/G44: the path is prefix-free) while the network-error
 * dialog keeps the `/api` prefix because it is dialog text, not a request (G27/G44); the negative `Notify` still
 * fires before the dialog opens; Vditor is built in this composable's own `onMounted`; `handleSaveNote` asks
 * `openNote()` instead of spelling the four-part check; `savePayloadFor` / `isEditorDirty` are exported pure.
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

/** The seven fields `PATCH /notes/{id}` carries, in the order `Browse.vue` built them (the payload `patchRow`
 *  merges). `revision` (P5.7 row 5) is the seventh: the counter the row on screen was read at, which the backend
 *  compares before it lets the write through -- a payload without it is a save the app refuses with 400. */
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

/* TRANSFER -- WHY ONLY THE VENDOR'S OWN COPY CAN CARRY A FENCE. This app mounts Vditor's default IR mode
   (`mode: "ir"`, `node_modules/vditor/src/ts/util/Options.ts:47`), so a drag answers DOM text, and a fence is not
   DOM text: a code block becomes a `div[data-type="code-block"]` whose ``` markers are spans the shipped CSS draws
   as pseudo-content and whose body is duplicated in `pre.vditor-ir__preview` -- 0 fence text for any `toString()`.
   The two attempts built on that reading are GONE -- the DOM walker `fenceRegionOf` / `fenceBodyOf` /
   `fenceLanguageOf` / `fencedTransferText` and the value line-scan `fenceBlockHolding`, their 0 counts pinned in
   `./useMarkdownEditor.test.ts` -- and what survives is the containment idea in `containedSelectionRange`: a range
   keeps its one job, to know WHAT was selected.
   THE TRICK, read off the pinned vendor (`node_modules/vditor/dist/index.js`, 4.0.1), 0 of it re-implemented here:
   `copyEvent` binds the IR copy handler on the editor element (:9645-9646); `IR.prototype.copy` (:12184-12197)
   ENDS by writing the selection's own markdown into the event it was handed -- `setData("text/plain", ...
   VditorIRDOM2Md(tempElement.innerHTML).trim())` (:12196) plus `setData("text/html", "")` (:12197), from `lute`,
   on `pre.vditor-reset` (:12172, `this.element` :12173) hung under the container at :7102. The preview half has its
   own handler on `div.vditor-reset` (:12488-12489, bound :12494, `copyToX` :12502) and `WYSIWYG.prototype.copy`
   (:15390-15426, same `copyEvent` at :15254) writes the same pair: `lute` already did what the deleted scan was.
   WHERE THE LISTENER GOES -- the event flow decides it, not the wish: `IR.prototype.copy` calls `stopPropagation()`
   (:12189) and `preventDefault()` (:12190) BEFORE its `setData`, and `stopPropagation` cuts the trip to the
   ANCESTORS only (a listener on the SAME node still runs in registration order; only `stopImmediatePropagation`
   cuts those), so a listener on the container ALONE never sees an IR copy. THIS one binds the container AND the
   vendor's copy nodes under it (`.vditor-reset` names both) at press time, hence AFTER `copyEvent` bound the
   vendor's (:12181), and reads the markdown back off the same `ClipboardEvent`. `preventDefault` moves 0 byte of
   `clipboardData`, and 0 permission is asked: `navigator.clipboard` 0 read here, `document.execCommand('copy')`
   being the vendor's own call (`copyToX` :12741, the code-block copy button :3040).
   WHAT THE READ CANNOT SEE: a preview-half selection hands this handler no `text/plain` (that handler `copyToX`s a
   clone, :12718-12744, instead of calling `setData`) and lands on the nothing-selected refusal below; and the same
   `setData` fills the user's system clipboard as well as this read. */

/** Range 0 of the WINDOW selection, and only when BOTH of its ends sit inside `container`. The chord gate asks it
 *  of the SELECTION, not of the event target: a drag that leaves the split view's `.vditor-preview` puts the
 *  keydown target OUTSIDE the editor element, so a target gate refuses such a chord before its copy can run. The
 *  container is still `#vditor` / `#vditorMobile`, so the assistant composer stays refused -- its text lives in its
 *  own element (`../assistant/components/VEditor.vue`), outside it. */
const containedSelectionRange = (container: HTMLElement | null): Range | null => {
  if (container === null) return null;
  const sel = window.getSelection();
  if (sel === null || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) return null;
  return range;
};

/** RULING (b) (docs/P5-PLAN.md item 24): the copy a save whose row carries no identifier answers with, asked at the
 *  refusal itself as the dictionary row `editor.noIdentifier.copy` -- a const read at import time is a word a
 *  language press cannot move (`R8.3` group D). The refusal happens in `handleSaveNote`, before payload and request. */

export function useMarkdownEditor(deps: MarkdownEditorDeps) {
  const editorStore = useEditorStore();
  // The panel bridge (option A MVP): this feature imports 0 from `../assistant/**` and none of it imports from here.
  const transferStore = useTransferStore();
  const { isMobileLayout, isDark, notesStore } = deps;
  const { currentNote, contentBaseline } = storeToRefs(editorStore);

  // The instance lives here, not in the store (`uiStore.ts`'s rule): a store holding it would hold an editor.
  const vditorInstance = ref<Vditor | null>(null);
  // A marked row opens READ-ONLY (ask 6 (b)): `./noteReadOnly.ts` carries the ruling and both refusals; the switch
  // sits here because the instance carries the mode.
  const readOnlyNote = createMarkedNoteReadOnly(() => vditorInstance.value);
  // Thunks on purpose: the toolbars are built at mount, the handlers are declared below.
  const toolbarHandlers: VditorToolbarHandlers = {
    onSave: () => handleSaveNote(),
    onShowAttachments: () => deps.showAttachments(),
    onTransferToAssistant: () => handleTransferToAssistant(),
  };
  /** ONE refusal, called by BOTH insert hooks, so the hooks are not two accounts of one refusal
   *  (P5.2 pin 5: before this pin the two hooks refused SILENTLY -- the row lost the text and said nothing). */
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

  /* THE BAR IS BUILT FOR THE BOX IT STANDS IN (the owner's ordered iPad fix, option 2). The rule, the threshold and
     the measured fit cases live in `./vditorConfig.ts`, which cites the vendor facts there (an item list is a BUILD
     option and a `.vditor-toolbar__item` floats, so a bar out of width drops to a new line). WHAT THIS FILE ADDS:
     the `clientWidth` of the element the instance is built into, read ONCE per build, and ONE `ResizeObserver` on
     the desktop container, which re-runs the rebuild rule below when the box CROSSES
     `TOOLBAR_FULL_MIN_CONTAINER_WIDTH` and 0 time otherwise. THE OBSERVER IS NOT A THIRD VUE WATCHER (the watcher
     count is a pin in `./useMarkdownEditor.test.ts`): the browser's own size signal answers the assistant toggle, a
     panel drag and a window resize with one mechanism. THE MOBILE HALF IS LEFT ALONE -- `mobileToolbar` is a fixed
     list no width decides -- and where no `ResizeObserver` exists (this `node` harness) 0 observer is built. */
  const editorToolbarBoxWidth = (isMobile: boolean) => {
    const box = document.getElementById(editorContainerId(isMobile));
    return box === null ? 0 : box.clientWidth;
  };

  /** The shape the LIVE instance was built under: `null` while 0 instance stands, and for the mobile
   *  bar, whose list no width decides. Only the crossing of this value is worth a rebuild. */
  let toolbarWasWide: boolean | null = null;

  /* EDITOR -> ASSISTANT DRAFT (option A MVP -- cross-panel selection transfer): `Ctrl+Shift+K` hands the editor's
     OWN selection to `src/stores/transferStore.ts`, and `../assistant/components/Composer.vue` reads that slot into
     its draft through the `appendDraft` rule it already owns. 0 text reaches the model: it lands in the composer
     and the user presses Send. WHY THIS CHORD, checked against the vendor: Vditor 4.0.1 binds keys through its
     `matchHotKey(` calls ONLY (Cmd over `= - Enter X Z Y A`, Shift+Cmd over `U D X F G = - L C R ; J`, and the two
     `menuItem.hotkey` reads at :9782 / :9793, which answer nothing because this app sets no `menu`) and NO call
     site names `K`; what a reader may find at :15008 is the `hotkey:` LABEL of the `link` toolbar item
     (`src/ts/toolbar/MenuItem.ts:17-21`), which binds no key. The matcher reads ctrl-or-meta, insists on
     `!event.altKey` and matches shift against shift (:6734-6735), and `../navigation/useShortcuts.ts` answers Alt
     only: no binding here can collide with a chord. THE SCOPE is the containment rule above, read on the window
     because this composable mounts no element of its own. THREE SILENT REFUSALS in order: not the chord; no
     instance; nothing selected inside the container -- a read-only note is NOT one, since this writes nothing back. */
  /* TRANSFER CORE (the toolbar-button act): the chord did not work in the owner's live browser, so a SMALL BUTTON
     joins the editor toolbar and the transfer runs ONE body -- this function, called by the chord handler and by
     the button's `Notify` wrapper below, 0 second copy of the read. THE GUARDS are the three refusals above, in
     the same order, and the container guard answers for both callers (for the chord it is already proven non-null).
     The chord keeps its silence (0 `Notify` from this core); the button answers visibly in the wrapper below. */
  const transferSelectionToAssistant = (): boolean => {
    const instance = vditorInstance.value;
    if (instance === null) return false;

    const container = document.getElementById(editorContainerId(isMobileLayout.value));

    /* THE COPY TRICK (cited above): the THREE GUARDS keep the old order -- `range.toString()` is read for its
       EMPTINESS only and carries 0 payload. Then bind, ask for the copy, unbind, push what came back, unbinding BY
       HAND rather than with a once-flag: the preview half's handler dispatches a NESTED `execCommand('copy')`
       (:12741) whose event bubbles through the container too, and a once-flag would be spent on that inner event. */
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
    // The vendor's own reading: Cmd on macOS, Ctrl elsewhere, and never with Alt (G37's AltGr reports both flags).
    const ctrlOrCmd = (event.ctrlKey || event.metaKey) && !event.altKey;
    if (!isChordKey || !event.shiftKey || !ctrlOrCmd) return;

    const container = document.getElementById(editorContainerId(isMobileLayout.value));
    /* THE GATE (relaxed on the tester's finding): the original gate read the target's containment, and a
       preview-half selection leaves that target outside the editor element, so it refused before its copy could
       run. THE GATE NOW ASKS THE SELECTION; the ORDER stands -- chord keys, this gate, then the shared body. */
    if (containedSelectionRange(container) === null) return;

    // the READ and the store write live in `transferSelectionToAssistant()`, shared with the button, 0 second copy.
    if (!transferSelectionToAssistant()) return;
    event.preventDefault();
  };

  /* THE BUTTON'S ANSWER (the owner's ask: the transfer must be CHECKABLE VISIBLY, so a failure is tellable from a
     success): the `Notify` fires HERE, on the idiom the insert- and save-refusal toasts stand on, both words
     dictionary rows (`editor.transfer.sent.copy` / `editor.transfer.empty.copy`), the toolbar entry in
     `./vditorConfig.ts` staying as thin as `saveEntry`. Success -> a POSITIVE toast ending in the count read back
     from the slot the transfer just filled; nothing readable, or 0 live instance (the rebuild-window sliver) -> the
     `tags.attach.noSelection.copy` warning idiom, which leaves the chord's silence where it was. */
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

  /* ASSISTANT -> EDITOR (the ordered REVERSE of the transfer above: a Copy to Editor button in every assistant
     surface). The CONSUME half of the same one-shot bridge, in the one file that owns the live instance:
     `../assistant/composables/useSendToEditor.ts` writes the slot and this composable takes it out once. THE INSERT
     IS THE ONE THIS APP ALREADY HAS -- the `insertValue` hook above, which the upload `success` path and the
     attachment dialog's Insert button also call: 0 second insert path, 0 new write rule, and its read-only refusal
     answers a marked note VISIBLY with the copy `./noteReadOnly.ts` carries (0 dictionary row keyed, 0 `Notify`
     added here). `render` is `true`: markdown arriving, not a raw DOM string. DECLINE BEFORE CONSUME: with 0 live
     instance this hand reads NOTHING and writes NOTHING, so the slot stands exactly as the press left it -- a
     rebuild that destroys the instance mid-flight cannot swallow a transfer, and the press side already answered
     that press visibly. A slot left standing is replaced by the next press: the one-shot slot is replace-on-write
     both ways. Vditor inserts at the editor's own range, so the text lands where the caret is, as an attachment
     insert does; 0 baseline moves, so the 'Unsaved Changes / Discard' guard (step 12) sees the dirty edit it is. */
  /* THE SECOND DECLINE, AND THE TICK THAT RE-RUNS THIS HAND (the ordered REMAINS fix on the mobile Copy to Editor
     button): the rule above holds for 0 instance but not for a phone-width window, MEASURED OFF THE LAYOUT --
     `MobileLayout.vue` keeps the mobile editor half under `v-show="mobileMode === 'editor'"`, so the instance builds
     from page load while its container answers 0 client rects, and `useSendToEditor.ts` now QUEUES for that half:
     THE SLOT CAN BE WRITTEN WHILE THIS PANEL IS COLLAPSED. WHAT LANDS IT: (1) the decline below, the composer's own
     rule (`Composer.vue`'s `isComposerVisible()`) asked of the element this file already reads by name twice -- so
     the payload WAITS instead of going into a collapsed Vditor whose caret a hidden element cannot answer; (2) the
     pair below: `transferStore.editorWakeTick` is bumped TWICE per queued press, once by the press and once by
     `../navigation/useLayoutPanels.ts` inside `nextTick` (after the render flush that lifts the `display: none`),
     and that second wake re-runs the decline-or-consume with the half visible. A desktop editor answers rects at the
     press and takes the immediate branch, so 0 desktop behaviour moves; and a wake over an already-taken slot reads
     `null` and inserts nothing, which is what makes the two bumps of one press land ONE copy. */
  /** THE VISIBILITY READ OF THIS FEATURE'S OWN PANEL, the twin of `useSendToEditor.ts`'s press-time gate: the id
   *  comes from the seam (the container this composable published), the element read is this hand's own. */
  const editorPanelIsOnScreen = () => {
    const el = document.getElementById(transferStore.editorPanelId);
    return el !== null && el.getClientRects().length > 0;
  };

  const takeTextFromAssistant = () => {
    if (vditorInstance.value === null) return; // THE DECLINE, before any read of the slot
    if (!editorPanelIsOnScreen()) return; // THE SECOND DECLINE (2026-12-19 THIRD ACT), asked before the consume too
    const pending = transferStore.consumePendingEditorText();
    if (pending === null) return;
    // THE LANDING REPORT (gap 2): the fact `insertValue` asks one line below is asked HERE first, so the report rides
    // only the path that really inserted. A read-only refusal keeps `refuseInsert`'s own voice: 0 report, 0 toast.
    const refusedAtHand = readOnlyNote.isOn();
    insertValue(pending, true);
    if (!refusedAtHand) transferStore.reportEditorLanding(pending.length);
  };

  // the pair (slot, tick): the block above names why the slot alone stopped being enough once a press could queue.
  watch([() => transferStore.pendingEditorText, () => transferStore.editorWakeTick], () => {
    takeTextFromAssistant();
  });

  // The one registration and the one removal, on the `useShortcuts.ts` idiom: the SAME function object both ways.
  onMounted(() => {
    window.addEventListener('keydown', sendSelectionToAssistant);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', sendSelectionToAssistant);
    transferStore.withdrawEditorPanel(); // this composable's instance stops being usable with it
    stopWatchingToolbarBoxWidth(); // the observer goes with the instance it watched
  });

  /* D-3 fix (P4.fix-2), moved unchanged: a builder, so the watcher can re-run the identical setup for
     the other container -- same options, same upload handler; only the container id and toolbar differ. */
  const buildEditor = ({ isMobile, initialValue, resetContentBaseline }: BuildEditorInit) => {
    // the width this build is decided from: the box the instance is about to be built into, read ONCE.
    const editorBoxWidth = editorToolbarBoxWidth(isMobile);
    toolbarWasWide = isMobile ? null : toolbarIsWide(editorBoxWidth);

    vditorInstance.value = new Vditor(editorContainerId(isMobile), {
      value: initialValue, // '# Loading' at mount, the live editor text on a re-init
      /* Vditor builds every runtime asset URL as `cdn + '/dist/...'`, and its own default cdn is
         `https://unpkg.com/vditor@<version>` (measured in docs/P7-PLAN.md section 9). Pointing it here serves those
         assets from public/vditor/dist, which scripts/sync-vditor-assets.sh copies out of node_modules
         (git-ignored). Without that copy the editor asks a public CDN for its parser, language file and icons on
         every mount. */
      cdn: '/vditor',
      height: 'auto',
      // The language is the locale's, read in `../../i18n/locale.ts` and not spelled here; absent the env key the
      // answer is the English spelling this line used to hold.
      lang: vditorLang(),
      /* NIGHT AT BOOT CHANGES THE CONDITION OF THIS LINE: `./vditorConfig.ts` states the day/night flag is never
         true at mount, which held because only a menu press could set it. The composable that owns the flag now runs
         the night handler ONCE at boot on a dark-reporting machine (`prefersDarkAtBoot`,
         `../navigation/useLayoutPanels.ts`, built at `../browse/useBrowseComposition.ts` -- BEFORE this call), so
         such a machine answers `'dark'` HERE AT MOUNT: the face the P7 contrast fix in `src/style.css` was written
         for, not a colour bug; a light-reporting machine answers `'classic'` as before. NOT PROVEN HERE (G50: this
         suite mounts nothing): the dark-at-mount editor is a live reading for the owner's eye. */
      theme: editorTheme(isDark.value), // 'classic' at mount on light-reporting machines; see above
      toolbarConfig: { hide: false, pin: true },
      toolbar: isMobile ? mobileToolbar(toolbarHandlers) : desktopToolbarForWidth(toolbarHandlers, editorBoxWidth), // full or narrow, by the box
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
        // the instance announces itself USABLE here, in the vendor's own ready hook, publishing the container.
        transferStore.publishEditorPanel(editorContainerId(isMobile));
      },
    });
  };

  /* THE REBUILD RULE, spelled ONCE because three routes pay it (768 px, a language press, a toolbar-width crossing):
     carry the live text out of the instance, withdraw the panel the assistant is reading, destroy, build again with
     `resetContentBaseline` left false, so the 'Unsaved Changes / Discard' guard (step 12) stays alive; the price is
     the caret, the selection and Vditor's own undo stack. THE CROSSING BODY below is the third route, and it acts
     only when the measured box answers the OTHER side of `TOOLBAR_FULL_MIN_CONTAINER_WIDTH`: a toggle or resize that
     stays on one side re-shapes 0 bar and moves 0 caret, and the build itself re-measures that box, so a rebuild
     cannot wake the observer into a second one. */
  let toolbarBoxObserver: ResizeObserver | null = null;

  const rebuildForToolbarWidth = () => {
    const instance = vditorInstance.value;
    if (instance === null) return;

    const carried = instance.getValue() ?? contentBaseline.value ?? '';
    transferStore.withdrawEditorPanel(); // the same sliver the two rebuild watches name: 0 instance stands, 0 panel offered
    instance.destroy();
    vditorInstance.value = null;
    buildEditor({ isMobile: isMobileLayout.value, initialValue: carried, resetContentBaseline: false });
  };

  const watchToolbarBoxWidth = () => {
    // The browser's own size signal, asked once for the desktop container, which is always mounted (only CSS hides
    // one of the two). Where no `ResizeObserver` exists -- this `node` harness, an SSR pass -- 0 observer is built.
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
    watchToolbarBoxWidth(); // the bar re-shapes when its box crosses the threshold
  });

  /* D-3 fix (P4.fix-2), moved verbatim -- the `watch(isMobileLayout, ...)` `useLayoutPanels.test.ts` pins. Both
     layouts are always mounted (only CSS hides one), so crossing 768 px rebuilds into the visible container. */
  watch(isMobileLayout, (nowMobile, _wasMobile) => {
    // console strip (REMAINS row 3 item 3): the debug logs this watcher used to print are gone; 0 behavior moved.

    const carried = vditorInstance.value?.getValue() ?? contentBaseline.value ?? '';

    transferStore.withdrawEditorPanel(); // 2026-12-19 SECOND HALF: 0 instance stands between the destroy and the next `after()`
    vditorInstance.value?.destroy();
    vditorInstance.value = null;

    buildEditor({ isMobile: nowMobile, initialValue: carried, resetContentBaseline: false });
  });

  /* THE LANGUAGE REBUILD (`R8.3` STAGE D's rebuild half): Vditor fixes the language of an instance when that
     instance is BUILT, so a language press could not reach the toolbar names `./vditorConfig.ts` asks Vditor to name
     (their hover words come from `/vditor/dist/js/i18n/<lang>.js`, read once at build) nor this app's own `tip:`
     rows, asked when a toolbar array is built. A rebuild moves both because `buildEditor` re-reads the language and
     the toolbar array on every build, and it is the rebuild rule above. No line of `src/i18n/locale.ts` is needed:
     the getter reads that module's own `ref` through `currentAppLocale()`. WHAT THIS IS NOT: the words a user SEES
     -- `vitest.config.ts` runs `environment: 'node'`, so the rebuild is pinned as SOURCE TEXT in this file's test. */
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

    // a marked note is read-only, so this write is refused: no payload, no request, and `Alt+W` / `Cmd+W`
    // (`useShortcuts.ts`) lands here for the same reason the toolbar's `save` button does.
    if (isMarkedByTheDelete(note)) {
      console.warn('handleSaveNote - the note on screen is marked deleted, nothing is sent');
      Notify.create({ type: 'negative', message: markedNoteSaveCopy(), timeout: 5000 });
      return;
    }

    // RULING (b): a row with no identifier has nothing to edit, so this refuses HERE instead of asking
    // `PATCH /notes/null` and taking its 400 -- `src/models/Note.ts` types an absent identifier as `null` and
    // `NoteService.updateNote` is typed `string`. No baseline moved, no payload built, no request sent.
    const noteId = note.id;
    if (noteId === null) {
      console.warn('handleSaveNote - the note on screen carries no identifier, nothing is sent');
      Notify.create({ type: 'negative', message: msg('editor.noIdentifier.copy'), timeout: 5000 });
      return;
    }

    const liveValue = instance.getValue();

    if (!isEditorDirty(contentBaseline.value, liveValue)) {
      console.warn('handleSave() - still the same content - skipping');
      return;
    }

    editorStore.setContentBaseline(liveValue);
    const payload = savePayloadFor(note, contentBaseline.value);

    // Not a request: the text of the network-error dialog (`client.test.ts` counts it); the request itself is
    // `/notes/{id}` on the shared client -- the prefix is the client's, not this file's (G27/G44).
    const url = '/api/notes/' + noteId;

    NoteService.updateNote(noteId, payload)
      .then(function (response) {
        Notify.create({
          type: 'positive',
          message: msg('editor.note.saved.copy'),
          timeout: 3000,
        });

        if (response !== null && response !== undefined) {
          // the counter the ANSWER carries becomes the counter this client holds, in both places it holds a row - the
          // `patchRow` table row and the `currentNote` the next save reads (P5.7 row 5).
          const written: Note = {
            ...payload,
            revision: carriedRevision(response, payload.revision),
            // the stamp is adopted the same way, from the ANSWER: the fallback is the row the TABLE is showing
            // (`findRow`), not a body this client sent, which carries no name - the server reads the who (item 28).
            ...carriedStamp(response, notesStore.findRow(payload.id) ?? payload),
          };

          if (!notesStore.patchRow(written.id, written)) {
            console.error('After save - cannot find the row in the list to update...');
          }

          editorStore.setCurrentNote(written);
        }
      })
      .catch(function (error) {
        console.error('Error ' + error);

        // the copy the user sees is the SENTENCE the backend wrote - the 409 "This note has been changed by someone
        // else since it was last seen: the save was refused." and its 400 twin - because the request library's
        // "Request failed with status code 409" says nothing about the note on screen. `detail` is where this
        // application puts what it means, the same reading `../trash/useTrashPanel.ts` applies to a restore refusal.
        const sentence = refusalSentence(error);

        Notify.create({
          type: 'negative',
          message: sentence || error?.message || msg('editor.save.failed.copy'),
          timeout: 5000,
        });

        // the same message text `Browse.vue` built (deviation 2: one call sets it and opens the dialog). KEYED
        // (group D's leftover): the words around the address and the thrown value ask the dictionary; the address
        // and the error themselves follow no language -- one is the request, the other is an answer.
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
