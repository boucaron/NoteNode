import { defineStore } from 'pinia';

/**
 * 2026-12-18 (option A MVP -- cross-panel selection transfer, editor -> assistant draft -- the owner's ordered word
 * "Implement MVP of option A") -- the ONE bridge between the two panels of the Browse page.
 *
 * WHY A STORE AND NOT AN IMPORT: `src/features/editor/**` and `src/features/assistant/**` import 0 from each other
 * (re-taken at this stop: `grep -rn "features/assistant" src/features/editor` answers 0 and
 * `grep -rn "features/editor" src/features/assistant` answers 0 -- the one exception is
 * `features/history/useHistoryPreview.ts` asking `editorTheme` from `editor/vditorConfig.ts`, which is a
 * history -> editor read and not an editor -> assistant one). The house shape for two features that must share state
 * is a store: `editorStore.ts` is what `useMarkdownEditor.ts` and the note features share for exactly this reason.
 * So the editor writes here and the assistant composer reads here, and neither names the other.
 *
 * ONE-SHOT BY SHAPE, which is the whole point of `consumePendingDraft`: the write puts the text in the slot, the read
 * takes it out AND empties the slot in the same act. A press therefore lands exactly once -- a re-render, a remount
 * of the composer, or a second watcher waking on the same slot cannot replay the same selection. `src/stores/session.ts`
 * keeps a `fcp_*` localStorage namespace for a cross-window payload; this is the in-page twin of that idea and it
 * writes 0 storage: a transfer lives as long as the page does and is gone when the page is gone.
 *
 * WHAT THIS IS NOT: it is no request (state only, like `editorStore.ts` and `notesStore.ts`), it sends nothing to the
 * model, and it owns no draft-growing rule. The one-newline join stays in `Composer.vue`'s own `appendDraft`, which the
 * drop and paste paths already use, so the draft grows one way in this app.
 */
export interface TransferState {
  /** The selection waiting for the assistant draft -- `null` when nothing is waiting. Initialised to `null`,
   *  which is what a page that has never seen the chord is. */
  pendingDraft: string | null;

  /** THE WAKE TICK (2026-12-19, the owner's ordered fix, his report VERBATIM "in mobile mode it does not work").
   *  A counter and nothing else: 0 payload, 0 meaning beyond "watchers of the slot, look again". A layout bumps
   *  it the moment a hidden assistant footer becomes visible -- on the mobile half that is the mode chip landing
   *  on assistant, `../features/navigation/useLayoutPanels.ts`, the only call site. The composer's watcher wakes
   *  on the pair (this tick, the slot above) and re-runs its own decline-or-consume; the one-shot rule below
   *  means a wake over an already-taken slot reads `null` and lands nothing. */
  wakeTick: number;

  /* THE REVERSE SLOT (2026-12-19 SECOND HALF, the owner's ordered act: a "Copy to Editor" affordance in the assistant, the
   *  REVERSE of the 19 Dec editor -> assistant transfer). Same shape, other direction: the assistant writes text it
   *  shows or composes (an assistant reply, its reasoning, a draft) and the editor takes it out ONCE and inserts it
   *  into the live Vditor. ONE-SHOT by the same rule as `pendingDraft`: the read takes the text and empties the slot
   *  in the same act, so one press lands once whatever re-renders follow it. Initialised to `null`: a page that has
   *  never seen the button has nothing waiting. */
  pendingEditorText: string | null;

  /** WHICH EDITOR PANEL THE LIVE INSTANCE STANDS IN (2026-12-19 SECOND HALF): `''` until the editor publishes one, then the id of
   *  the container the instance was built into (`vditor` / `vditorMobile`). THE REASON IT TRAVELS AS A STRING AND NOT
   *  AS AN ELEMENT: `uiStore.ts`'s rule, which `useMarkdownEditor.ts` quotes for the instance itself -- a store holding
   *  an element would hold the editor. So the seam hands over a NAME and the asker does its own `getElementById` read,
   *  the way `Composer.vue` does its own `getClientRects()` read. Without the name the assistant would have to spell an
   *  id it does not own -- `EDITOR_CONTAINER_IDS` lives in `../features/editor/vditorConfig.ts`, and the two features
   *  still import 0 from each other. */
  editorPanelId: string;

  /** Whether an editor instance is LIVE RIGHT NOW (2026-12-19 SECOND HALF): true between the instance's own `after()` and its
   *  `destroy()`, false before the first build and through a rebuild. State only -- the editor writes it at its four
   *  build/destroy sites and nothing reads it but the assistant's press-side refusal. */
  editorReady: boolean;
}

export const useTransferStore = defineStore('transfer', {
  state: (): TransferState => ({
    pendingDraft: null,
    wakeTick: 0,
    // 2026-12-19 SECOND HALF (assistant -> editor, the owner's ordered "Copy to Editor" act): the reverse slot and the
    // two facts the editor publishes about its own panel. In-page state like the two lines above it, 0 storage.
    pendingEditorText: null,
    editorPanelId: '',
    editorReady: false,
  }),

  actions: {
    /** The editor's half of the bridge. An empty string stores nothing, so a chord pressed over no selection is a
     *  silent no-op on this side too -- the chord is not a promise of a toast, and 0 dictionary row is keyed for it. */
    sendToAssistant(text: string) {
      if (!text) return;
      this.pendingDraft = text;
    },

    /** The assistant's half, and the one-shot half: it reads the slot and clears it, so the value it returns is
     *  returned to one caller only. `null` means nothing is waiting. */
    consumePendingDraft(): string | null {
      const pending = this.pendingDraft;
      this.pendingDraft = null;
      return pending;
    },

    /** THE WAKE (2026-12-19): bumps the tick and writes 0 slot -- a waiting transfer stands untouched through a
     *  wake, and a taken slot stays taken. It is the layout's half of the bridge: the composer stays blind to
     *  layout internals and only ever watches (slot, tick). */
    wake() {
      this.wakeTick += 1;
    },

    /** THE REVERSE WRITE (2026-12-19 SECOND HALF): the assistant's half of the reverse bridge, mirroring `sendToAssistant` line for
     *  line -- an empty string stores nothing, so a press over an empty draft is a silent no-op on this side too and
     *  0 dictionary row is keyed for it. A later press REPLACES what is waiting, as the forward slot does. */
    sendToEditor(text: string) {
      if (!text) return;
      this.pendingEditorText = text;
    },

    /** THE REVERSE READ, and the one-shot half: it reads the slot and clears it, so the value it returns is returned
     *  to one caller only. `null` means nothing is waiting -- which is what a second wake over a taken slot answers. */
    consumePendingEditorText(): string | null {
      const pending = this.pendingEditorText;
      this.pendingEditorText = null;
      return pending;
    },

    /** THE EDITOR'S ANNOUNCEMENT (2026-12-19 SECOND HALF): written in `useMarkdownEditor.ts`'s `after()` -- the vendor's own "the
     *  instance is ready" hook -- with the container id that instance was built into. It names both halves of "usable":
     *  an instance is live and here is the panel it lives in. */
    publishEditorPanel(containerId: string) {
      this.editorPanelId = containerId;
      this.editorReady = true;
    },

    /** THE EDITOR'S WITHDRAWAL (2026-12-19 SECOND HALF): written at its `destroy()` sites and its unmount. It flips the flag and
     *  writes 0 slot -- a transfer that is already waiting is not this act's to throw away, and the container id stays
     *  as the name of the panel the next build will take. */
    withdrawEditorPanel() {
      this.editorReady = false;
    },
  },
});
