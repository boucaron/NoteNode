import { watch } from 'vue';
import { Notify } from 'quasar';

import { useTransferStore } from '../../../stores/transferStore';
import { useAppLocale } from '../i18n/app';

/* ASSISTANT -> EDITOR (2026-12-19 SECOND HALF: the ordered "Copy to Editor" act, the reverse of the 19 Dec
   editor -> assistant transfer). One rule asked by four surfaces -- ChatList.vue's action row, reasoning panel and
   inline-edit box, and Composer.vue's draft -- so the gate, the write and the toasts live here once, called from
   each component's own setup (the house shape of `useChatClipboard.ts` / `useCheckRange.ts`).

   PATTERN, the forward one: a positive toast ending in the character count read off what was handed over (the
   `editor.transfer.sent.copy` prefix idiom) and a warning toast for the refusal the press can see, both
   `Notify.create` with the 5000 ms timeout the editor's transfer button uses. The refusal copy is assistant words
   in this module's own dictionary (`../i18n/app.ts`, nine locales): 0 row joins `src/i18n/messages.ts`, so its
   pinned `MESSAGE_KEYS` count stands.

   THE GATE IS ASKED BEFORE THE WRITE (2026-12-19 visible-half lesson, aimed the other way): a press over an editor
   that is not live or not on screen must not be handed a slot; the owner is told, in his own language, that the
   editor is not on screen. */

/* THREE BRANCHES (2026-12-19 THIRD ACT, the owner's ordered fix of the mobile REMAINS gap): on a phone-width
   window the editor half builds its Vditor from page load under the `v-show` at `MobileLayout.vue:77` and is
   `display: none`, so the old two-branch gate refused every press the owner could actually make.
    1. No published panel: the refusal stands -- warning toast, 0 write, 0 slot.
    2. Published and on screen (desktop): the write and the positive count toast, unmoved.
    3. Published but hidden (mobile): the payload writes the reverse slot, this press bumps the store's
       `editorWakeTick` as the request, and `copyToEditorQueued` answers with the same count idiom as branch 2.
       `../features/navigation/useLayoutPanels.ts` (the only owner of `mobileMode`) watches the tick, lands on the
       editor half, and bumps the tick a second time inside a `nextTick`, so the editor's watcher re-runs its
       decline-or-consume after the render lifts the `display: none` (the `8d5b945` lesson: a synchronous wake is
       spent on a footer that is still collapsed, and 0 later wake ever comes).
   The press never waits: no promise, timer or poll joins this file -- it writes and asks, the watcher lands.
   What stays apart: 0 `features/editor/**` import, 0 element id spelled here, 0 new client-rect call site,
   0 row of `src/i18n/messages.ts`. */

export interface UseSendToEditorReturn {
  /** False when the live editor is absent or under a hidden panel. Since the 2026-12-19 THIRD ACT a false answer
   *  over a PUBLISHED panel is the defer, not the refusal. */
  editorPanelIsOnScreen(): boolean;
  /** Whether the editor has published a live panel on this page at all, on screen or not (2026-12-19 THIRD ACT):
   *  the fact that separates "no editor to land on" (0 write) from "editor here, half hidden" (queue and wake). */
  editorPanelIsPublished(): boolean;
  /** Hand one text to the editor, or refuse visibly. An empty text is silent, like the store's own empty half. */
  sendToEditor(text: string): void;
}

export function useSendToEditor(): UseSendToEditorReturn {
  const { t } = useAppLocale();
  const transferStore = useTransferStore();

  /* THE PRESS-TIME READS, twins of `Composer.vue`'s `isComposerVisible()` asked of the OTHER panel. The name comes
   * from the seam (the editor publishes it at its `after()`), the element read is this hand's own, and 0 id is
   * spelled here: `features/assistant/**` imports 0 from `features/editor/**`. `editorReady` comes first because an
   * id alone says nothing about whether an instance stands in that panel. A panel never published has no name to
   * ask for, so "is there an editor on this page" is read off the store's announcement alone. */
  function editorPanelIsPublished(): boolean {
    return transferStore.editorReady;
  }

  function editorPanelIsOnScreen(): boolean {
    if (!transferStore.editorReady) return false;
    const el = document.getElementById(transferStore.editorPanelId);
    return el !== null && el.getClientRects().length > 0;
  }

  function sendToEditor(text: string): void {
    // Empty text: 0 transfer, the same silent guard `sendToAssistant` keeps for a chord over no selection.
    const value = text.trim();
    if (value === '') return;

    // 0 published panel means 0 editor anywhere on the page: 0 write, nothing queued for a panel never had.
    if (!editorPanelIsPublished()) {
      Notify.create({ type: 'warning', message: t('copyToEditorRefused'), timeout: 5000 });
      return;
    }

    /* THE DEFER (2026-12-19 THIRD ACT): a published panel answering 0 client rects -- the mobile editor half under
       `display: none`. The payload writes the reverse slot and the tick bump asks the layout to bring its editor
       half on screen; the layout's second (deferred) bump lets the editor's watcher consume it once the half is
       really visible. The slot is one-shot and survives within the page: an unmounted editor instance leaves the
       payload waiting via the watcher's own decline rather than swallowing it. */
    if (!editorPanelIsOnScreen()) {
      // Record the door before the slot write (2026-12-19 GAP ACT, gap 2); "queued N" below is the whole visible
      // answer this press owes. A queued press lands quiet: the watcher at the foot of this file reads the door.
      transferStore.recordEditorPress(true);
      transferStore.sendToEditor(value);
      transferStore.wakeEditor();
      Notify.create({
        type: 'positive',
        message: t('copyToEditorQueued') + String(transferStore.pendingEditorText?.length ?? 0),
        timeout: 5000,
      });
      return;
    }

    /* The write stands unmoved; the count sentence left the press (2026-12-19 GAP ACT, gap 2): the editor's
       watcher runs after this press and its own refusal (a marked note, `refuseInsert`) already speaks -- the owner
       was reading "Sent to editor: N" and "insert refused" side by side. The count is now said by the landing
       report below, only when the insert really ran. */
    transferStore.recordEditorPress(false);
    transferStore.sendToEditor(value);
  }

  /* THE LANDING ANNOUNCE (2026-12-19 GAP ACT, gap 2). A watcher and 0 await: the insert is decided in the editor's
     consume half, and this file's rule (0 promise, 0 timer, 0 poll) stands, so the consume half reports through
     the store (`reportEditorLanding` / `consumeEditorLanding`) and this watcher speaks off the report -- the same
     (slot, tick) seam shape the app already watches. WHY ONCE: the report is one-shot like the slots it mirrors,
     and each caller (ChatList.vue, Composer.vue) owns its own watcher, so the first read wins: 0 double toast.
     WHY 0 TOAST FOR A REFUSED INSERT: a refusal writes 0 report and the editor's own negative toast already
     speaks -- a read-only note gets one outcome, not a contradictory pair. The queued branch is unmoved: "queued
     N" is the truth at press, and the `editorPressQueued` guard keeps 0 second toast off the mobile flow. */
  watch(
    () => transferStore.editorLandedCount,
    () => {
      const count = transferStore.consumeEditorLanding();
      if (count === null) return; // 0 landing reported -- 0 word said
      if (transferStore.editorPressQueued) return; // a queued press already answered itself, at press
      Notify.create({
        type: 'positive',
        message: t('copyToEditorSent') + String(count),
        timeout: 5000,
      });
    },
  );

  return { editorPanelIsOnScreen, editorPanelIsPublished, sendToEditor };
}
