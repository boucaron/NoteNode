<script lang="ts" setup>
import { ref, watch, nextTick } from 'vue';
import Markdown from './Markdown.vue';
import VEditor from './VEditor.vue';
import { useAppLocale } from '../i18n/app';
import type { Session, SessionItem } from '../types';
import { useCheckRange } from '../composables/useCheckRange';
import { useChatClipboard } from '../composables/useChatClipboard';
import { useReasoningPanel } from '../composables/useReasoningPanel';
// COPY TO EDITOR (2026-12-19 SECOND HALF, the owner's ordered REVERSE of the same day's editor -> assistant transfer):
// the press group of the assistant ->
// editor bridge. Its gate, its one store write and its two toasts stand in `../composables/useSendToEditor.ts`, the
// same sibling-under-`composables/` shape the three imports above carry -- so the three buttons this file gains call
// ONE body, and this component stays blind to the editor: 0 editor import, the seam is `src/stores/transferStore.ts`.
import { useSendToEditor } from '../composables/useSendToEditor';
// SPLIT 2026-12-18 (review row 8, the 250-line aim): three groups left this file for siblings under
// `../composables/` -- the shift+click range selection (`useCheckRange.ts`), the clipboard copies and
// their transient 'Copied' refs (`useChatClipboard.ts`), and the reasoning-panel collapse state
// (`useReasoningPanel.ts`). Each is called below, inside this setup, so every ref, watch and timeout
// still belongs to THIS component instance. 0 prop and 0 emit of this file changed, and the path stands,
// so the importer `../AssistantChat.vue` needed 0 edit. The moved text is verbatim in those files.

// The message list. Pure presentational over the reactive session items. Each
// binding forwards to a prop owned by App.vue's composable wiring (session,
// editing state, and the sel/toggle/modify/saveEdit/cancelEdit handlers), so the
// rendered DOM and its behavior are unchanged from the reference.
//
// Contract-critical details:
//   - The list is wrapped in a plain `q-page-container` div (Quasar skin).
//   - Each item is a PLAIN <div> with INLINE `borderRadius: '6px'` (Vue serializes
//     it to `border-radius: 6px`); Quasar components use CSS classes, so this
//     inline style is the ONLY `[style*="border-radius: 6px"]` match per item.
//   - The inline-edit box renders a <VEditor>, which in the test/jsdom env falls
//     back to a native <textarea>. That box must be the FIRST <textarea> (it
//     precedes the footer composer), so `w.find('textarea')` resolves to it; it
//     carries no "Message" placeholder, so `w.find('textarea[placeholder*="Message"]')`
//     stays unique to the composer.
const props = defineProps<{
  session: Session;
  editingSeq: number | null;
  editDraft: string;
  sel: (seq: number) => boolean;
  toggle: (seq: number) => void;
  modify: (seq: number) => void;
  saveEdit: (it: SessionItem) => void;
  cancelEdit: () => void;
}>();

const emit = defineEmits<{
  (e: 'update:editDraft', value: string): void;
}>();

const { t } = useAppLocale();

// (17 Dec 2026, the owner's word "also 'user' and 'assistant' are not translated in all
// languages => should be translated") The msg-role badge used to print the internal role enum
// whole -- the label goes through the locale table now (roleUser / roleAssistant, 9 locales).
// 0 else is touched: every it.role COMPARISON and the wire payload keep the English enum (the
// payload keys must stay English); a role outside user/assistant (e.g. 'system') passes
// through untranslated -- a named finding, 0 fixed here.
function roleLabel(role: string): string {
  if (role === 'user') return t('roleUser');
  if (role === 'assistant') return t('roleAssistant');
  return role;
}

// (17 Dec 2026, ASK 5 at the owner's word) the bracketed in-flight state words go
// through the locale table too (stateSending / stateReceiving / stateError, 9 locales).
// 0 else is touched: the wire enum and every it.state COMPARISON keep the English words.
function stateLabel(state: string): string {
  if (state === 'sending') return t('stateSending');
  if (state === 'receiving') return t('stateReceiving');
  // THE STOP ACT (2026-12-20): the bracketed word a user-halted reply wears -- same idiom, 9 locales.
  if (state === 'stopped') return t('stateStopped');
  if (state === 'error') return t('stateError');
  return state;
}

// Shift+click range selection -- the group and its session watch now stand VERBATIM in
// `../composables/useCheckRange.ts`; the getters below are the same prop reads `onCheck` made here.
const { noteShift, onCheck } = useCheckRange({
  session: () => props.session,
  sel: (seq: number) => props.sel(seq),
  toggle: (seq: number) => props.toggle(seq),
});

// The list container, used to auto-follow the newest message.
const listRef = ref<HTMLElement | null>(null);

// Auto-scroll: when a new message is pushed (array length grows) always follow;
// when only an existing message's content changes (streaming reply), follow only
// if the user is already near the bottom so reading history isn't yanked.
watch(
  () => props.session.items,
  async (newItems, oldItems) => {
    await nextTick();
    const el = listRef.value;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 64;
    const appended = !oldItems || newItems.length > oldItems.length;
    if (appended || nearBottom) {
      try {
        el.scrollTo({ top: el.scrollHeight });
      } catch {
        /* non-scrollable env */
      }
    }
  },
  { deep: true },
);

// A message is "thinking" while it holds a live assistant reply that has not
// settled — show a spinner beside its role label during sending/receiving.
function isThinking(it: SessionItem): boolean {
  return it.role === 'assistant' && (it.state === 'sending' || it.state === 'receiving');
}

// Reasoning-panel collapse state -- the state, its three helpers and the auto-expand watch now stand
// VERBATIM in `../composables/useReasoningPanel.ts`; the getter below is the same `items` read that watch
// made here.
const { reasonExpanded, toggleReasoning, reasoningTokenCount } = useReasoningPanel({
  items: () => props.session.items,
});

// Clipboard copies + the two transient 'Copied' refs -- VERBATIM in `../composables/useChatClipboard.ts`.
// The refs come back as refs, so the template bindings `copiedSeq === it.seq` and
// `copiedReasoningSeq === it.seq` unwrap exactly as they did when the refs were declared here.
const { copiedSeq, copiedReasoningSeq, copyThinking, copyContent } = useChatClipboard();

// The reverse transfer's press (`../composables/useSendToEditor.ts`): asked by this file's three text surfaces -- the
// reasoning body, the inline-edit draft and every message's action row. 0 state is added here: the group's own gate
// reads the editor panel at press time and refuses there, so 0 new ref joins this component.
const { sendToEditor } = useSendToEditor();
</script>

<template>
  <div ref="listRef" class="native-list">
    <div v-for="it in session.items" :key="it.seq" class="msg-item" :style="{ borderRadius: '6px' }">
      <div v-if="editingSeq === it.seq" class="msg-edit">
        <VEditor
          :value="editDraft"
          :busy="false"
          :placeholder="t('editPlaceholder')"
          mount-class="vditor-edit"
          native-class="vditor-edit-native"
          @update:value="emit('update:editDraft', $event)"
        />
        <div class="q-toolbar msg-actions">
          <button @click="copyContent(editDraft, it.seq)">
            <q-icon name="content_copy" class="q-mr-xs" /><span>{{ t('copy') }}</span>
          </button>
          <!-- GAP 4 (2026-12-19 GAP ACT, the owner's ordered Copy-to-Editor finish): an empty draft pressed 0 and said
               0 -- the composable's silent empty guard, invisible. The Composer footer's draft button is the house
               precedent: `:disabled` on the empty trim, 0 toast, 0 dictionary row. Mirrored here; the button is
               otherwise the same element. -->
          <button type="button" :disabled="!editDraft.trim()" @click="sendToEditor(editDraft)">
            <q-icon name="edit_note" class="q-mr-xs" /><span>{{ t('copyToEditor') }}</span>
          </button>
          <button @click="saveEdit(it)">
            <q-icon name="save" class="q-mr-xs" /><span>{{ t('save') }}</span>
          </button>
          <button @click="cancelEdit">
            <q-icon name="close" class="q-mr-xs" /><span>{{ t('cancel') }}</span>
          </button>
        </div>
      </div>
      <label v-else class="msg-role">
        <div class="msg-role-head">
          <input type="checkbox" :checked="sel(it.seq)" @click="noteShift" @change="onCheck(it, $event)" />
          <strong>{{
            it.role === 'assistant' && it.state && it.state !== 'complete'
              ? roleLabel(it.role) + ' (' + stateLabel(it.state) + ')'
              : roleLabel(it.role)
          }}</strong>
          <span v-if="isThinking(it)" class="thinking-spinner" role="status" aria-hidden="true" />
        </div>
        <span class="msg-content" :style="{ opacity: it.hidden ? 0.4 : 1 }"><Markdown :content="it.content" /></span>
        <!-- Always-visible show/hide control for the thinking phase on assistant
             replies. Collapsed by default until tokens arrive, when the watch
             above auto-expands it; the button then hides it again. An assistant
             reply with no reasoning tokens shows a clear empty state. -->
        <div v-if="it.role === 'assistant'" class="reasoning-box">
          <button type="button" class="reasoning-toggle" @click="toggleReasoning(it.seq)">
            {{ reasonExpanded(it.seq) ? t('hideThinking') : t('showThinking')
            }}<span v-if="reasoningTokenCount(it.reasoning) > 0"> ({{ reasoningTokenCount(it.reasoning) }})</span>
          </button>
          <div v-if="reasonExpanded(it.seq)" class="reasoning-body">
            <span v-if="!it.reasoning">{{ t('noThinking') }}</span>
            <template v-else>
              <Markdown :content="it.reasoning" />
              <button type="button" class="reasoning-copy" @click.stop="copyThinking(it)">
                <q-icon name="content_copy" class="q-mr-xs" /><span>{{
                  copiedReasoningSeq === it.seq ? t('copied') : t('copyThinking')
                }}</span>
              </button>
              <!-- 2026-12-19 SECOND HALF: the reasoning text takes the same two doors the reply text takes -- clipboard here, the
                   editor there. The `?? ''` is 0 new rule: this branch only renders when reasoning exists, and it is
                   the type that has to be told so (`SessionItem['reasoning']` is `string | undefined`). -->
              <!-- GAP 4 (2026-12-19 GAP ACT): whitespace-only reasoning pressed 0 too -- same Composer mirror,
                   `:disabled` on the empty trim, 0 toast. -->
              <button
                type="button"
                class="reasoning-copy"
                :disabled="!it.reasoning?.trim()"
                @click.stop="sendToEditor(it.reasoning ?? '')"
              >
                <q-icon name="edit_note" class="q-mr-xs" /><span>{{ t('copyToEditor') }}</span>
              </button>
            </template>
          </div>
        </div>
        <div class="q-toolbar msg-actions">
          <button type="button" class="copy-btn" @click="copyContent(it.content, it.seq)">
            <q-icon name="content_copy" class="q-mr-xs" /><span>{{
              copiedSeq === it.seq ? t('copied') : t('copy')
            }}</span>
          </button>
          <!-- THE MESSAGE-TO-EDITOR BUTTON (2026-12-19 SECOND HALF): the reverse of the editor toolbar's
               `AI` button, drawn on the same row the `Copy` button already stands on and carrying the same `copy-btn`
               skin -- 0 new selector, 0 new colour. Role-blind like the Copy beside it: the row is the action row of
               EVERY message, and the text worth a note is often the one the owner typed. -->
          <!-- GAP 4 (2026-12-19 GAP ACT): a streaming reply with no text yet pressed 0 in silence -- the guard was
               inside the press, out of sight. `it.content` answering an empty trim now gets `:disabled` like the
               Composer draft button: disabled, 0 toast, the Composer precedent followed. -->
          <button type="button" class="copy-btn" :disabled="!it.content.trim()" @click="sendToEditor(it.content)">
            <q-icon name="edit_note" class="q-mr-xs" /><span>{{ t('copyToEditor') }}</span>
          </button>
          <button v-if="it.role === 'user'" class="modify-btn" @click="modify(it.seq)">
            <q-icon name="edit" class="q-mr-xs" /><span>{{ t('modify') }}</span>
          </button>
        </div>
      </label>
    </div>
    <div v-if="!session.items.length" class="msg-empty">
      {{ t('noMessagesYet') }}
    </div>
  </div>
</template>
