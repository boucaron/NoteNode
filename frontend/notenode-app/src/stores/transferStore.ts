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

  /** THE REVERSE WAKE TICK (2026-12-19 THIRD ACT, the owner's ordered REMAINS fix on the mobile "Copy to Editor"
   *  button, his words VERBATIM "really annoying"): the sibling of `wakeTick` above, aimed the other way. A counter
   *  and nothing else -- 0 payload, 0 meaning beyond "watchers of the reverse slot, look again". TWO call sites, each
   *  dated in its own file: the assistant's press bumps it as the REQUEST (a panel the editor has PUBLISHED but that
   *  answers 0 client rects -- the mobile editor half under `MobileLayout.vue`'s `v-show` -- is asked to come on
   *  screen), and `../features/navigation/useLayoutPanels.ts`, the only owner of `mobileMode`, bumps it a second time
   *  inside a `nextTick` as the ANSWER, after the render that lifts the `display: none` has run -- the deferral the
   *  19 Dec commit `8d5b945` measured for the forward direction and re-used here unchanged. The editor's watcher wakes
   *  on the pair (this tick, `pendingEditorText`) and re-runs its own decline-or-consume. WHAT STAYS BLIND: the
   *  assistant reads 0 mode, 0 wrapper, 0 layout, and (slot, tick) is the whole seam on both sides. */
  editorWakeTick: number;

  /* THE LANDING REPORT (2026-12-19 GAP ACT, the owner's ordered finish of the Copy-to-Editor gaps -- gap 2, "the toast
   *  lies before the insert lands"): the outcome the consume half reports back -- the character count of a text that
   *  REALLY inserted, `null` when no landing waits to be announced. It is written ONLY through `reportEditorLanding`
   *  below, by the editor's watcher, on the one path where the insert ran; a read-only refusal reports 0, because that
   *  refusal already speaks through the editor's own `refuseInsert` toast and 0 second sentence joins it. Read once
   *  and cleared by `consumeEditorLanding` -- the same one-shot rule as the two slots above, because the two
   *  components that call the press composable each watch this field and only the first read may speak. State only,
   *  like every field here: 0 storage, 0 request. */
  editorLandedCount: number | null;

  /** WHICH DOOR THE LAST PRESS TOOK (2026-12-19 GAP ACT, gap 2): `true` when the press queued for a hidden editor
   *  half -- that press's own toast is its press-time "queued N", the truth at press -- and `false` when it wrote for
   *  a panel that stands on screen. The landing announcement consults this instead of guessing: only an immediate
   *  press's landing is toasted, so the mobile queue the owner tested keeps its ONE press toast and a desktop press
   *  answers only what really landed. Written by `recordEditorPress`; every press records its own door, so no stale
   *  door carries into the next transfer. */
  editorPressQueued: boolean;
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
    // 2026-12-19 THIRD ACT (the REMAINS fix of the reverse transfer): the reverse tick, 0 for a page that has never
    // seen a queued press. State only, like the line above it, and it joins 0 storage.
    editorWakeTick: 0,
    // 2026-12-19 GAP ACT (gap 2): the landing report and the press's door. State only like every field here; they
    // start quiet for the same reason the slots do -- a page that never pressed has 0 landing to announce and no
    // press took any door.
    editorLandedCount: null,
    editorPressQueued: false,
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

    /** THE REVERSE WAKE (2026-12-19 THIRD ACT): the sibling of `wake()` above and the twin of it line for line -- it
     *  bumps its own tick and writes 0 slot, so a waiting transfer stands untouched through a wake and a taken slot
     *  stays taken. The press asks, the layout answers, and the one-shot rule of `consumePendingEditorText` is what
     *  makes the two bumps of one queued press land ONE insert instead of two. */
    wakeEditor() {
      this.editorWakeTick += 1;
    },

    /** THE PRESS RECORDS ITS OWN DOOR (2026-12-19 GAP ACT, gap 2): both branches of the press call it BEFORE they
     *  write the slot -- `(true)` from the queued branch, `(false)` from the immediate one. State only: it writes 0
     *  payload and asks 0 layout; it only remembers which toast that press owes itself. */
    recordEditorPress(queued: boolean) {
      this.editorPressQueued = queued;
    },

    /** THE CONSUME HALF REPORTS A REAL LANDING (2026-12-19 GAP ACT, gap 2): called by the editor's watcher AFTER
     *  `insertValue` ran its insert, with the character count read off the consumed text. A refused insert writes 0
     *  report -- the read-only refusal is `refuseInsert`'s own voice -- and this report is what the assistant's
     *  `copyToEditorSent` sentence waits for. */
    reportEditorLanding(count: number) {
      this.editorLandedCount = count;
    },

    /** THE ONE-SHOT READ OF THE REPORT (2026-12-19 GAP ACT, gap 2): the read and the clear are one act, like
     *  `consumePendingDraft` and `consumePendingEditorText` above, so one landing is announced at most once even
     *  though `ChatList.vue` and `Composer.vue` each run a watcher of the field. `null` means 0 landing to announce
     *  -- which is what a second watcher waking on an already-read report answers. */
    consumeEditorLanding(): number | null {
      const landed = this.editorLandedCount;
      this.editorLandedCount = null;
      return landed;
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
