import { defineStore } from 'pinia';

/**
 * THE ONE bridge between the two panels of the Browse page: cross-panel selection transfer, editor -> assistant
 * draft (2026-12-18, option A MVP), and its reverse, assistant -> editor (2026-12-19).
 *
 * WHY A STORE AND NOT AN IMPORT: `src/features/editor/**` and `src/features/assistant/**` import 0 from each
 * other, and the house shape for two features that must share state is a store -- `editorStore.ts` is the
 * editor's own. The editor writes here, the assistant composer reads here, and neither names the other.
 *
 * ONE-SHOT BY SHAPE, the point of every `consume*` below: the read takes the value out AND empties the slot in
 * the same act, so a press lands exactly once -- a re-render, a remount or a second watcher waking on the same
 * slot cannot replay the same selection. In-page state only: 0 storage; a transfer lives as long as the page.
 *
 * WHAT THIS IS NOT: no request (state only, like `editorStore.ts` and `notesStore.ts`), nothing sent to the
 * model, and no draft-growing rule of its own -- the one-newline join stays in `Composer.vue`'s `appendDraft`.
 */
export interface TransferState {
  /** The selection waiting for the assistant draft; `null` when nothing is waiting. */
  pendingDraft: string | null;

  /** THE WAKE TICK: a counter and nothing else -- 0 payload, 0 meaning beyond "watchers of the slot, look
   *  again". Bumped by the layout the moment a hidden assistant footer becomes visible
   *  (`../features/navigation/useLayoutPanels.ts`, the only call site); the composer's watcher wakes on the
   *  pair (tick, slot) and re-runs its decline-or-consume; a wake over an already-taken slot reads `null` and
   *  lands nothing. */
  wakeTick: number;

  /** THE REVERSE SLOT (2026-12-19): the assistant writes a text it shows or composes (a reply, its reasoning, a
   *  draft) and the editor takes it out ONCE and inserts it into the live Vditor. ONE-SHOT by the same rule as
   *  `pendingDraft`; `null` until the first press. */
  pendingEditorText: string | null;

  /** WHICH EDITOR PANEL THE LIVE INSTANCE STANDS IN: `''` until the editor publishes one, then the id of the
   *  container the instance was built into (`vditor` / `vditorMobile`). A NAME, not an element -- `uiStore.ts`'s
   *  rule: a store holding an element would hold the editor. The asker does its own `getElementById` read, and
   *  the name keeps the two features import-free (`EDITOR_CONTAINER_IDS` stays in
   *  `../features/editor/vditorConfig.ts`). */
  editorPanelId: string;

  /** Whether an editor instance is LIVE RIGHT NOW: true between the instance's `after()` and its `destroy()`,
   *  false before the first build and through a rebuild. Written at the editor's four build/destroy sites; read
   *  only by the assistant's press-side refusal. */
  editorReady: boolean;

  /** THE REVERSE WAKE TICK: the sibling of `wakeTick`, aimed the other way -- 0 payload. TWO call sites: the press
   *  bumps it as the REQUEST (a panel the editor has published but that answers 0 client rects is asked to come on
   *  screen), and the layout bumps it a second time inside `nextTick` as the ANSWER, after the render that lifts
   *  `display: none` (the `8d5b945` deferral, re-used unchanged). The editor's watcher wakes on the pair (tick,
   *  `pendingEditorText`) and re-runs its decline-or-consume. WHAT STAYS BLIND: the assistant reads 0 mode, 0
   *  wrapper, 0 layout; (slot, tick) is the whole seam on both sides. */
  editorWakeTick: number;

  /** THE LANDING REPORT (2026-12-19, gap 2 -- "the toast lies before the insert lands"): the character count of a
   *  text that REALLY inserted, `null` when no landing waits to be announced. Written ONLY through
   *  `reportEditorLanding`, by the editor's watcher, on the one path where the insert ran -- a read-only refusal
   *  reports 0 because it already speaks through the editor's own `refuseInsert` toast. Read once and cleared by
   *  `consumeEditorLanding`: `ChatList.vue` and `Composer.vue` each watch the field and only the first read may
   *  announce. */
  editorLandedCount: number | null;

  /** WHICH DOOR THE LAST PRESS TOOK (2026-12-19, gap 2): `true` when the press queued for a hidden editor half
   *  (that press's own toast is its press-time truth) and `false` when it wrote for a panel that stands on
   *  screen. The landing announcement consults this instead of guessing: only an immediate press's landing is
   *  toasted, so the mobile queue keeps its ONE press toast. Written by `recordEditorPress`, one door per press. */
  editorPressQueued: boolean;
}

export const useTransferStore = defineStore('transfer', {
  state: (): TransferState => ({
    pendingDraft: null,
    wakeTick: 0,
    // The reverse slot and the two facts the editor publishes about its own panel (2026-12-19): in-page state
    // like the two lines above it, 0 storage.
    pendingEditorText: null,
    editorPanelId: '',
    editorReady: false,
    // The reverse tick: 0 for a page that has never seen a queued press.
    editorWakeTick: 0,
    // The landing report and the press's door (2026-12-19, gap 2): quiet for the same reason -- a page that never
    // pressed has 0 landing to announce and no press took any door.
    editorLandedCount: null,
    editorPressQueued: false,
  }),

  actions: {
    /** The editor's half of the bridge (2026-12-18). An empty string stores nothing, so a chord pressed over no
     *  selection is a silent no-op on this side too -- the chord is not a promise of a toast, and 0 dictionary
     *  row is keyed for it. */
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

    /** THE WAKE: bumps the tick and writes 0 slot -- a waiting transfer stands untouched through a wake, and a
     *  taken slot stays taken. The layout's half of the bridge: the composer stays blind to layout internals and
     *  only ever watches (slot, tick). */
    wake() {
      this.wakeTick += 1;
    },

    /** THE REVERSE WRITE (2026-12-19), the twin of `sendToAssistant`: an empty string stores nothing (silent
     *  no-op, 0 dictionary row keyed for it), and a later press REPLACES what is waiting. */
    sendToEditor(text: string) {
      if (!text) return;
      this.pendingEditorText = text;
    },

    /** THE REVERSE READ, and the one-shot half: it reads the slot and clears it, so the value it returns is
     *  returned to one caller only. `null` means nothing is waiting -- which is what a second wake over a taken
     *  slot answers. */
    consumePendingEditorText(): string | null {
      const pending = this.pendingEditorText;
      this.pendingEditorText = null;
      return pending;
    },

    /** THE REVERSE WAKE, the twin of `wake()`: it bumps its own tick and writes 0 slot. The press asks, the
     *  layout answers, and the one-shot rule of `consumePendingEditorText` is what makes the two bumps of one
     *  queued press land ONE insert instead of two. */
    wakeEditor() {
      this.editorWakeTick += 1;
    },

    /** THE PRESS RECORDS ITS OWN DOOR (2026-12-19, gap 2): both branches of the press call it BEFORE they write
     *  the slot -- `(true)` from the queued branch, `(false)` from the immediate one. It writes 0 payload and asks
     *  0 layout; it only remembers which toast that press owes itself. */
    recordEditorPress(queued: boolean) {
      this.editorPressQueued = queued;
    },

    /** THE CONSUME HALF REPORTS A REAL LANDING (2026-12-19, gap 2): called by the editor's watcher AFTER
     *  `insertValue` ran its insert, with the character count read off the consumed text. A refused insert writes
     *  0 report -- the read-only refusal is `refuseInsert`'s own voice -- and this report is what the assistant's
     *  `copyToEditorSent` sentence waits for. */
    reportEditorLanding(count: number) {
      this.editorLandedCount = count;
    },

    /** THE ONE-SHOT READ OF THE REPORT (2026-12-19, gap 2): the read and the clear are one act, like the two slot
     *  consumes above, so one landing is announced at most once even though `ChatList.vue` and `Composer.vue`
     *  each run a watcher of the field. `null` means 0 landing to announce. */
    consumeEditorLanding(): number | null {
      const landed = this.editorLandedCount;
      this.editorLandedCount = null;
      return landed;
    },

    /** THE EDITOR'S ANNOUNCEMENT: written in `useMarkdownEditor.ts`'s `after()` -- the vendor's own "the instance
     *  is ready" hook -- with the container id that instance was built into: an instance is live, and here is the
     *  panel it lives in. */
    publishEditorPanel(containerId: string) {
      this.editorPanelId = containerId;
      this.editorReady = true;
    },

    /** THE EDITOR'S WITHDRAWAL: written at its `destroy()` sites and its unmount. It flips the flag and writes 0
     *  slot -- a transfer that is already waiting is not this act's to throw away, and the container id stays as
     *  the name of the panel the next build will take. */
    withdrawEditorPanel() {
      this.editorReady = false;
    },
  },
});
