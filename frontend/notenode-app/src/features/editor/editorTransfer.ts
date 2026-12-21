/* THE PANEL TRANSFER, editor half (the 2026-12-21 split of `./useMarkdownEditor.ts`, which stood 108 lines past the
   500-line redesign line): the editor's own selection going OUT to the assistant draft (the `Ctrl+Shift+K` chord and
   the toolbar button, ONE shared body), and the assistant's text coming BACK IN through the core's insert hook.
   `src/stores/transferStore.ts` owns the slots; `./useMarkdownEditor.ts` owns the instance this half only ever asks
   about, and the `insertValue` hook it writes through. Every line moved as it stood except the two guards that used to
   read the instance ref directly: they ask `editorIsLive()`, the yes/no read the core hands this file -- the
   `./noteReadOnly.ts` idiom, keeping 0 `Vditor` import here. */

import { Notify } from 'quasar';
import { watch, type ComputedRef } from 'vue';

import { msg } from '../../i18n/messages';
import { useTransferStore } from '../../stores/transferStore';
import type { MarkedNoteReadOnly } from './noteReadOnly';
import { editorContainerId } from './vditorConfig';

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

export interface EditorTransferDeps {
  /** `useLayoutPanels`'s flag: which container the live instance was built into (`#vditor` / `#vditorMobile`). */
  isMobileLayout: ComputedRef<boolean>;
  /** Whether an instance stands, asked of the file that owns it. This half reads 0 thing off the instance -- the
   *  `./noteReadOnly.ts` idiom: 0 `Vditor` import here -- it only refuses while 0 stands (the rebuild sliver). */
  editorIsLive(): boolean;
  /** The core's read-only switch, asked ONLY for the landing report below (the insert hook refuses on its own). */
  readOnlyNote: MarkedNoteReadOnly;
  /** The core's ONE insert hook -- the upload `success` path and the attachment dialog's Insert button call it too. */
  insertValue(markdown: string, render: boolean): void;
}

export interface EditorTransfer {
  /** The `Ctrl+Shift+K` chord: `./useMarkdownEditor.ts` registers it on the window and removes it with the instance. */
  sendSelectionToAssistant(event: KeyboardEvent): void;
  /** The toolbar button's answer, called by `./vditorConfig.ts` through `toolbarHandlers`. */
  handleTransferToAssistant(): void;
}

/** The transfer, built for one live editor: the two entry points, and the watcher that runs the reverse half. */
export function createEditorTransfer(deps: EditorTransferDeps): EditorTransfer {
  const transferStore = useTransferStore();
  const { isMobileLayout, editorIsLive, readOnlyNote, insertValue } = deps;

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
    // THE INSTANCE GUARD, asked of the file that owns the instance: 0 instance stands in the rebuild sliver.
    if (!editorIsLive()) return false;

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
     surface). The CONSUME half of the same one-shot bridge, on the editor side of the seam: 2026-12-21 moved it here out
     of `./useMarkdownEditor.ts`, which keeps owning the instance this hand only asks about. `../assistant/composables/
     useSendToEditor.ts` writes the slot and this half takes it out once. THE INSERT
     IS THE ONE THIS APP ALREADY HAS -- the `insertValue` hook the core hands this file, which the upload `success`
     path and the attachment dialog's Insert button also call: 0 second insert path, 0 new write rule, and its
     read-only refusal answers a marked note VISIBLY with the copy `./noteReadOnly.ts` carries (0 dictionary row
     keyed, 0 `Notify` added here). `render` is `true`: markdown arriving, not a raw DOM string. DECLINE BEFORE
     CONSUME: with 0 live instance this hand reads NOTHING and writes NOTHING, so the slot stands exactly as the
     press left it -- a rebuild that destroys the instance mid-flight cannot swallow a transfer, and the press side
     already answered that press visibly. A slot left standing is replaced by the next press: the one-shot slot is
     replace-on-write both ways. Vditor inserts at the editor's own range, so the text lands where the caret is, as
     an attachment insert does; 0 baseline moves, so the 'Unsaved Changes / Discard' guard (step 12) sees the dirty
     edit it is. */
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
   *  comes from the seam (the container the core published), the element read is this hand's own. */
  const editorPanelIsOnScreen = () => {
    const el = document.getElementById(transferStore.editorPanelId);
    return el !== null && el.getClientRects().length > 0;
  };

  const takeTextFromAssistant = () => {
    if (!editorIsLive()) return; // THE DECLINE, before any read of the slot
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

  return { sendSelectionToAssistant, handleTransferToAssistant };
}
