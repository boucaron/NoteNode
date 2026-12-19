import { Notify } from 'quasar';

import { useTransferStore } from '../../../stores/transferStore';
import { useAppLocale } from '../i18n/app';

/* ASSISTANT -> EDITOR (2026-12-19 SECOND HALF, the owner's ordered act: a "Copy to Editor" affordance in the assistant, the REVERSE
   of the 19 Dec editor -> assistant transfer, "in EVERY place it is needed"). WHY A COMPOSABLE AND NOT TWO COPIES:
   the press body is one rule asked by four surfaces -- the per-message action row, the reasoning panel and the
   inline-edit box of `../components/ChatList.vue`, and the draft in `../components/Composer.vue`. The house shape for a
   group that several assistant components share is a sibling under `./` (`useChatClipboard.ts` is the clipboard group,
   `useCheckRange.ts` the range group), so the gate, the write and the two toasts are written ONCE here and called
   there. Each call runs inside the calling component's own setup, the way those two already do.

   WHY THE PRESS ANSWERS VISIBLY HERE AND NOT THE EDITOR: the refusal this act must speak is a fact about the target,
   and the only moment that fact is knowable is the press -- `editorReady` and the panel's own client rects, asked then.
   The editor's half (`../editor/useMarkdownEditor.ts`, 2026-12-19 SECOND HALF) consumes on a watcher, later, and its own refusal
   (a read-only note) already speaks through `refuseInsert` and the copy `../editor/noteReadOnly.ts` carries. So the two
   new sentences this act needs are assistant words, and they join the module's OWN dictionary (`../i18n/app.ts`, all
   nine locales) rather than `src/i18n/messages.ts`: 0 row of the shared dictionary joins, and the `MESSAGE_KEYS` count
   that file pins stands unmoved. THE PATTERN IS THE FORWARD ONE, kept: a POSITIVE toast ending in the character count
   read off what was just handed over (the `editor.transfer.sent.copy` prefix idiom) and a WARNING toast for the refusal
   the press can see, both `Notify.create` with the 5000 ms timeout the editor's transfer button uses.

   THE GATE, and why it is asked BEFORE the write: a press over an editor that is not live or not on screen writes 0
   slot. That is the 19 Dec visible-half lesson aimed the other way -- on 19 Dec the fix was that a HIDDEN COMPOSER must not take a slot; today it is that a hidden or absent EDITOR must not
   be handed one. Nothing is swallowed and nothing is waited for: the owner is told, in his own language, that the
   editor is not on screen. */

/* CORRECTED IN ITS LAST SENTENCE, 2026-12-19 THIRD ACT (the owner's ordered fix of the REMAINS gap he reported, his
   words on the mobile button VERBATIM "Copy to Editor" is "really annoying"); rule 9, the sentence is quoted before it
   is moved. "NOTHING IS SWALLOWED AND NOTHING IS WAITED FOR" WAS NEVER TRUE OF THE MOBILE HALF AND IS GONE HERE: on a
   phone-width window it was TRUE-AS-FOLLOWS -- the editor is waited for, visibly, and the payload is queued. WHAT THE
   BLOCK ABOVE MEASURES TODAY ON THAT WINDOW: `editorReady` answers TRUE, because the mobile editor half builds its
   Vditor from page load under the `v-show` at `MobileLayout.vue:77`, and the panel it published answers 0 client
   rects, because that half is `display: none`. So the gate above refused every press the owner can actually make --
   the assistant half is the one on screen and the editor half is the one that is not -- and the button said "The
   editor is not on screen" and wrote 0 slot every time. THE FIX, THREE BRANCHES WHERE THE BLOCK ABOVE HAS TWO, on the
   forward direction's own wake mechanism:
    1. 0 EDITOR ANYWHERE ON THE PAGE (no published panel): the refusal above stands exactly as written -- warning
       toast, 0 write, 0 slot. Nothing is queued for a panel this page has never had.
    2. PUBLISHED AND ON SCREEN (the desktop case, and the mobile case with the chip already on the editor half): the
       write and the positive count toast, UNMOVED.
    3. PUBLISHED BUT HIDDEN (the mobile assistant half): the payload WRITES the reverse slot, this press bumps the
       store's new `editorWakeTick` as the REQUEST, and the new `copyToEditorQueued` prefix row answers with the same
       count idiom as branch 2. The layout half -- `../features/navigation/useLayoutPanels.ts`, the only owner of
       `mobileMode` -- watches that tick, lands on the editor half, and bumps the tick a SECOND time inside a
       `nextTick`, so the editor's watcher re-runs its decline-or-consume AFTER the render that lifts the
       `display: none`. THE `8d5b945` LESSON IS THE REASON FOR THE SECOND BUMP, quoted from that file rather than
       reinvented: "the synchronous wake is spent on a footer that is still collapsed, and 0 later wake ever comes".
   WHY THE PRESS STILL NEVER WAITS: this body is synchronous, the mode flip belongs to the layout, and 0 promise, 0
   timer and 0 poll joins this file -- the press writes and asks, the watcher lands. WHAT STAYS APART: 0
   `features/editor/**` import, 0 element id spelled here (branch 3 reads the store's own published name), 0 new
   client-rect call SITE -- the one element read below is still asked at one place -- and 0 row of
   `src/i18n/messages.ts`: the new row joins this module's own nine tables as the three above it did. */

export interface UseSendToEditorReturn {
  /** False when the live editor is absent or under a hidden panel -- the refusal the button's toast speaks.
   *  2026-12-19 THIRD ACT: the name and its answer stand; what moved is which BRANCH of `sendToEditor` below reads
   *  it -- a false answer over a PUBLISHED panel is now the defer, not the refusal. */
  editorPanelIsOnScreen(): boolean;
  /** Whether the editor has published a live panel on this page at all, on screen or not (2026-12-19 THIRD ACT): the
   *  fact that separates "no editor to land on" (0 write, the refusal above) from "editor here, half hidden" (the
   *  queue and the wake). */
  editorPanelIsPublished(): boolean;
  /** Hand one text to the editor, or refuse visibly. An empty text is silent, like the store's own empty half. */
  sendToEditor(text: string): void;
}

export function useSendToEditor(): UseSendToEditorReturn {
  const { t } = useAppLocale();
  const transferStore = useTransferStore();

  /** THE PRESS-TIME READ, the twin of `Composer.vue`'s `isComposerVisible()` asked of the OTHER panel: the name comes
   *  from the seam (the editor publishes it at its `after()`), the element read is this hand's own, and 0 id is
   *  spelled here -- `features/assistant/**` still imports 0 from `features/editor/**`. `editorReady` comes first
   *  because an id alone says nothing about whether an instance stands in that panel. */
  /** 2026-12-19 THIRD ACT: the whole of "is there an editor on this page", read off the editor's own announcement --
   *  0 element asked here, because a panel that has never been published has no name to ask for. The name below keeps
   *  its own dated note untouched above it. */
  function editorPanelIsPublished(): boolean {
    return transferStore.editorReady;
  }

  /** THE PRESS-TIME READ, the twin of `Composer.vue`'s `isComposerVisible()` asked of the OTHER panel: the name comes
   *  from the seam (the editor publishes it at its `after()`), the element read is this hand's own, and 0 id is
   *  spelled here -- `features/assistant/**` still imports 0 from `features/editor/**`. `editorReady` comes first
   *  because an id alone says nothing about whether an instance stands in that panel. */
  function editorPanelIsOnScreen(): boolean {
    if (!transferStore.editorReady) return false;
    const el = document.getElementById(transferStore.editorPanelId);
    return el !== null && el.getClientRects().length > 0;
  }

  function sendToEditor(text: string): void {
    // THE FIRST REFUSAL, silent on purpose: an empty text is 0 transfer, the same silent half `sendToAssistant` keeps
    // for a chord over no selection. Every button that calls this is a text button, so this is the guard, not the word.
    const value = text.trim();
    if (value === '') return;

    // THE FIRST REFUSAL, VISIBLE, and it stands UNMOVED for the case it can still answer (2026-12-19 THIRD ACT): 0
    // published panel means 0 editor anywhere on the page, so 0 write -- there is no half to queue a payload for.
    if (!editorPanelIsPublished()) {
      Notify.create({ type: 'warning', message: t('copyToEditorRefused'), timeout: 5000 });
      return;
    }

    /* THE DEFER (2026-12-19 THIRD ACT, the REMAINS fix): a published panel answering 0 client rects -- the mobile
       editor half under `display: none`. THE PRESS LANDS HERE THE ONLY WAY THE OWNER CAN SEE IT WORK: the payload
       WRITES the reverse slot, the tick bump ASKS the layout to bring its editor half on screen, and the layout's
       second (deferred) bump is what lets the editor's watcher consume it once the half is really visible. The slot
       is one-shot and survives within the page like the forward slot: if the editor instance is not mounted yet, the
       watcher's own decline leaves it waiting rather than swallowing it. */
    if (!editorPanelIsOnScreen()) {
      transferStore.sendToEditor(value);
      transferStore.wakeEditor();
      Notify.create({
        type: 'positive',
        message: t('copyToEditorQueued') + String(transferStore.pendingEditorText?.length ?? 0),
        timeout: 5000,
      });
      return;
    }

    transferStore.sendToEditor(value);
    // THE ANSWER, on the forward direction's own shape: the count is read back off the slot the transfer just filled.
    Notify.create({
      type: 'positive',
      message: t('copyToEditorSent') + String(transferStore.pendingEditorText?.length ?? 0),
      timeout: 5000,
    });
  }

  return { editorPanelIsOnScreen, editorPanelIsPublished, sendToEditor };
}
