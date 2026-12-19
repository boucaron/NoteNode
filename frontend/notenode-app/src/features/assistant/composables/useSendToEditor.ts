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
   slot. That is the 19 Dec visible-half lesson aimed the other way -- on 19 Dec the fix was that a HIDDEN COMPOSER must
   not take a slot; today it is that a hidden or absent EDITOR must not be handed one. Nothing is swallowed and nothing
   is waited for: the owner is told, in his own language, that the editor is not on screen. */

export interface UseSendToEditorReturn {
  /** False when the live editor is absent or under a hidden panel -- the refusal the button's toast speaks. */
  editorPanelIsOnScreen(): boolean;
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

    // THE SECOND REFUSAL, visible: 0 write, so 0 payload can be swallowed by a panel the owner is not looking at.
    if (!editorPanelIsOnScreen()) {
      Notify.create({ type: 'warning', message: t('copyToEditorRefused'), timeout: 5000 });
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

  return { editorPanelIsOnScreen, sendToEditor };
}
