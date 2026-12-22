/* The editor half of the panel transfer (split off `./useMarkdownEditor.ts` 2026-12-21): the editor's selection
   OUT to the assistant draft (the `Ctrl+Shift+K` chord and the toolbar button, ONE shared body), and the
   assistant's text back IN through the core's `insertValue` hook. `src/stores/transferStore.ts` owns the slots;
   the instance belongs to `./useMarkdownEditor.ts` and this half only ever asks it through `editorIsLive()` --
   the `./noteReadOnly.ts` idiom: 0 `Vditor` import here. */

import { Notify } from 'quasar';
import { watch, type ComputedRef } from 'vue';

import { msg } from '../../i18n/messages';
import { useTransferStore } from '../../stores/transferStore';
import type { MarkedNoteReadOnly } from './noteReadOnly';
import { editorContainerId } from './vditorConfig';

/* WHY THE VENDOR'S OWN COPY IS THE ONLY READ THAT CARRIES A FENCE (2026-12-19 SECOND ACT; the fence walker and
   the value line-scan of the same day are GONE, their 0 counts pinned in `./useMarkdownEditor.test.ts`). IR mode
   (`mode: "ir"`, `node_modules/vditor/src/ts/util/Options.ts:47`): a code block is a `div[data-type="code-block"]`
   whose ``` markers are CSS pseudo-content and whose body is duplicated in `pre.vditor-ir__preview` -- 0 fence
   text for any DOM `toString()`. The vendor's copy handler already answers markdown; every `:` cite below is the
   pinned `node_modules/vditor/dist/index.js`, 4.0.1. `copyEvent` binds the IR handler on the editor element
   (:9645-9646); `IR.prototype.copy` (:12184-12197) ENDS by `setData("text/plain", ...VditorIRDOM2Md(...).trim())`
   (:12196) + `setData("text/html", "")` (:12197); the preview half (:12488-12502) and `WYSIWYG.prototype.copy`
   (:15390-15426) write the same pair. BIND RULE: `copy` calls `stopPropagation()` (:12189) BEFORE its `setData`,
   and `stopPropagation` cuts the trip to the ANCESTORS only, so a container-only listener never sees an IR copy --
   this code binds the container AND the vendor's copy nodes (`.vditor-reset` names both) at press time, hence
   AFTER `copyEvent` bound the vendor's (:12181), and reads the markdown off the same `ClipboardEvent`. 0
   permission is asked: `navigator.clipboard` 0 read; `document.execCommand('copy')` is the vendor's own call
   (`copyToX` :12741, the code-block copy button :3040). WHAT THE READ CANNOT SEE: a preview-half selection answers
   no `text/plain` (that handler `copyToX`s a clone instead of calling `setData`, :12718-12744) and lands on the
   nothing-selected refusal; the same `setData` fills the user's system clipboard too. */

/** Range 0 of the WINDOW selection, and only when BOTH of its ends sit inside `container`. Gated on the
 *  SELECTION, not on the event target: a preview-half selection puts the keydown target outside the editor
 *  element, so a target gate refuses the chord before its copy can run (2026-12-19, the tester's finding).
 *  `#vditor` / `#vditorMobile`, so the assistant composer stays refused -- its text lives in its own element
 *  (`../assistant/components/VEditor.vue`). */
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
  /** Whether an instance stands, asked of the file that owns it (false only in the rebuild sliver). This half
   *  reads 0 thing off the instance itself -- the `./noteReadOnly.ts` idiom: 0 `Vditor` import here. */
  editorIsLive(): boolean;
  /** The core's read-only switch, asked ONLY for the landing report below (the insert hook refuses on its own). */
  readOnlyNote: MarkedNoteReadOnly;
  /** The core's ONE insert hook -- the upload `success` path and the attachment dialog's Insert button call it too. */
  insertValue(markdown: string, render: boolean): void;
}

export interface EditorTransfer {
  /** The `Ctrl+Shift+K` chord: `./useMarkdownEditor.ts` registers it on the window and removes it with the instance. */
  sendSelectionToAssistant(event: KeyboardEvent): void;
  /** The toolbar button's answer, called by `./editorToolbarEntries.ts` through `toolbarHandlers` (RE-POINTED
   *  2026-12-22 BY THE THIRD SPLIT: the entry builders left `./vditorConfig.ts` for the sibling that holds them). */
  handleTransferToAssistant(): void;
}

/** The transfer, built for one live editor: the two entry points, and the watcher that runs the reverse half. */
export function createEditorTransfer(deps: EditorTransferDeps): EditorTransfer {
  const transferStore = useTransferStore();
  const { isMobileLayout, editorIsLive, readOnlyNote, insertValue } = deps;

  /* EDITOR -> ASSISTANT DRAFT (option A MVP, 2026-12-18): the chord hands the editor's OWN selection to
     `src/stores/transferStore.ts`; `../assistant/components/Composer.vue` reads that slot into its draft through
     the `appendDraft` rule it already owns. 0 text reaches the model. WHY THIS CHORD: Vditor 4.0.1 binds keys
     through `matchHotKey(` calls ONLY (the Cmd and Shift+Cmd sets, and the two `menuItem.hotkey` reads at
     :9782 / :9793, which answer nothing because this app sets no `menu`) and NO call site names `K` -- :15008 is
     the `hotkey:` LABEL of the `link` toolbar item (`src/ts/toolbar/MenuItem.ts:17-21`), which binds no key. The
     matcher reads ctrl-or-meta, insists on `!event.altKey`, and `../navigation/useShortcuts.ts` answers Alt only:
     no collision is possible. THE SCOPE is the containment rule above, read on the window because this composable
     mounts no element of its own. THREE SILENT REFUSALS in order: not the chord; no instance; nothing selected
     inside the container -- a read-only note is NOT one, since this writes nothing back. */
  /* TRANSFER CORE (the toolbar-button act, 2026-12-19: the chord did not work in the owner's live browser, so a
     small button joins the toolbar and both callers run ONE body, 0 second copy of the read). THE GUARDS are the
     three refusals above, in the same order; the container guard answers for both callers (for the chord it is
     already proven non-null). The chord keeps its silence; the button answers visibly in the wrapper below. */
  const transferSelectionToAssistant = (): boolean => {
    // THE INSTANCE GUARD, asked of the file that owns the instance: 0 instance stands in the rebuild sliver.
    if (!editorIsLive()) return false;

    const container = document.getElementById(editorContainerId(isMobileLayout.value));

    /* THE COPY TRICK (cited above): the THREE GUARDS keep the old order -- `range.toString()` is read for its
       EMPTINESS only and carries 0 payload. Then bind, ask for the copy, unbind, push what came back, unbinding
       BY HAND rather than with a once-flag: the preview half's handler dispatches a NESTED `execCommand('copy')`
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
    /* THE GATE (relaxed 2026-12-19 on the tester's finding): the original gate read the target's containment,
       which a preview-half selection fails, refusing the chord before its copy could run. The gate now asks the
       SELECTION; the ORDER stands -- chord keys, this gate, then the shared body. */
    if (containedSelectionRange(container) === null) return;

    // the READ and the store write live in `transferSelectionToAssistant()`, shared with the button, 0 second copy.
    if (!transferSelectionToAssistant()) return;
    event.preventDefault();
  };

  /* THE BUTTON'S ANSWER (2026-12-19, the owner's ask: the transfer must be CHECKABLE VISIBLY): the `Notify` fires
     HERE, on the idiom the insert- and save-refusal toasts stand on, both words dictionary rows
     (`editor.transfer.sent.copy` / `editor.transfer.empty.copy`), the toolbar entry in `./editorToolbarEntries.ts`
     (RE-POINTED 2026-12-22 BY THE THIRD SPLIT) staying as thin as `saveEntry`. Success -> a POSITIVE toast ending
     in the count read back from the slot the
     transfer just filled; nothing readable, or 0 live instance -> the `tags.attach.noSelection.copy` warning
     idiom, which leaves the chord's silence where it was. */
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

  /* ASSISTANT -> EDITOR (2026-12-19, the ordered REVERSE of the transfer above: a Copy to Editor button in every
     assistant surface; moved here from `./useMarkdownEditor.ts` on the 2026-12-21 split). The CONSUME half of the
     one-shot bridge: `../assistant/composables/useSendToEditor.ts` writes the slot, this half takes it out once.
     THE INSERT IS THE ONE THIS APP ALREADY HAS -- the `insertValue` hook the core hands this file, which the upload
     `success` path and the attachment dialog's Insert button also call: 0 second insert path, and its read-only
     refusal answers a marked note VISIBLY with the copy `./noteReadOnly.ts` carries (0 dictionary row keyed,
     0 `Notify` added here). `render` is `true`: markdown arriving. DECLINE BEFORE CONSUME: with 0 live instance
     this hand reads NOTHING and writes NOTHING, so the slot stands exactly as the press left it -- a rebuild that
     destroys the instance mid-flight cannot swallow a transfer; the one-shot slot is replace-on-write both ways.
     Vditor inserts at the editor's own range, 0 baseline moves, so the 'Unsaved Changes / Discard' guard (step 12)
     sees the dirty edit it is. */
  /* THE SECOND DECLINE AND THE WAKE TICK (2026-12-19 THIRD ACT + the REMAINS fix, measured off the layout): the
     rule above holds for 0 instance but not for a phone-width window -- `MobileLayout.vue` keeps the mobile editor
     half under `v-show="mobileMode === 'editor'"`, so the instance builds from page load while its container
     answers 0 client rects, and `useSendToEditor.ts` now QUEUES for that half: THE SLOT CAN BE WRITTEN WHILE THIS
     PANEL IS COLLAPSED. WHAT LANDS IT: (1) the decline below, the composer's own rule (`Composer.vue`'s
     `isComposerVisible()`) asked of the element this file already reads by name -- so the payload WAITS instead of
     going into a collapsed Vditor whose caret a hidden element cannot answer; (2) `transferStore.editorWakeTick`,
     bumped TWICE per queued press, once by the press and once by `../navigation/useLayoutPanels.ts` inside
     `nextTick` (after the render flush that lifts the `display: none`), the second wake re-running
     decline-or-consume with the half visible. A desktop editor answers rects at the press and takes the immediate
     branch, 0 desktop behaviour moves; a wake over an already-taken slot reads `null` and inserts nothing, so the
     two bumps of one press land ONE copy. */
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
