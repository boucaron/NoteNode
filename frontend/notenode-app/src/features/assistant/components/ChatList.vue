<script lang="ts" setup>
import { ref, watch, nextTick } from 'vue';
import Markdown from './Markdown.vue';
import VEditor from './VEditor.vue';
import { useAppLocale } from '../i18n/app';
import type { Session, SessionItem } from '../types';
import { useCheckRange } from '../composables/useCheckRange';
import { useChatClipboard } from '../composables/useChatClipboard';
import { useReasoningPanel } from '../composables/useReasoningPanel';
// COPY TO EDITOR (2026-12-19): the assistant -> editor press group (its gate, its one store write, its
// toasts) stands in `../composables/useSendToEditor.ts`; 0 editor import here, the seam is
// `src/stores/transferStore.ts`.
import { useSendToEditor } from '../composables/useSendToEditor';
// SPLIT 2026-12-18: three groups live in siblings under `../composables/` -- range selection
// (`useCheckRange.ts`), clipboard copies (`useChatClipboard.ts`), reasoning-panel state
// (`useReasoningPanel.ts`). Each is called below inside this setup, so every ref, watch and timeout still
// belongs to THIS component instance.

// The message list: pure presentational over the reactive session items; each binding forwards to a prop
// owned by App.vue's composable wiring. Contract-critical details:
//   - Each item is a PLAIN <div> with INLINE `borderRadius: '6px'` (Vue serializes it to
//     `border-radius: 6px`); Quasar components use CSS classes, so this inline style is the ONLY
//     `[style*="border-radius: 6px"]` match per item.
//   - The inline-edit <VEditor> falls back to a native <textarea> in the jsdom env. That box must be the
//     FIRST <textarea> (it precedes the footer composer), so `w.find('textarea')` resolves to it; it
//     carries no "Message" placeholder, so `w.find('textarea[placeholder*="Message"]')` stays unique to
//     the composer.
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

// (17 Dec 2026) the msg-role badge label goes through the locale table (roleUser / roleAssistant, 9
// locales). Every it.role COMPARISON and the wire payload keep the English enum (payload keys must stay
// English); a role outside user/assistant (e.g. 'system') passes through untranslated -- a named finding,
// 0 fixed here.
function roleLabel(role: string): string {
  if (role === 'user') return t('roleUser');
  if (role === 'assistant') return t('roleAssistant');
  return role;
}

// (17 Dec 2026) the bracketed in-flight state words go through the locale table too (stateSending /
// stateReceiving / stateError, 9 locales); the wire enum and every it.state COMPARISON keep the English.
function stateLabel(state: string): string {
  if (state === 'sending') return t('stateSending');
  if (state === 'receiving') return t('stateReceiving');
  // THE STOP ACT (2026-12-20): the bracketed word a user-halted reply wears -- same idiom, 9 locales.
  if (state === 'stopped') return t('stateStopped');
  if (state === 'error') return t('stateError');
  return state;
}

// Shift+click range selection stands in `../composables/useCheckRange.ts`; the getters below are the same
// prop reads `onCheck` made here.
const { noteShift, onCheck } = useCheckRange({
  session: () => props.session,
  sel: (seq: number) => props.sel(seq),
  toggle: (seq: number) => props.toggle(seq),
});

// The list container, used to auto-follow the newest message.
const listRef = ref<HTMLElement | null>(null);

// Auto-scroll: always follow an appended message; on a content change (streaming reply) follow only if
// already near the bottom, so reading history isn't yanked.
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

// "Thinking" = a live, unsettled assistant reply: a spinner beside its role label while sending/receiving.
function isThinking(it: SessionItem): boolean {
  return it.role === 'assistant' && (it.state === 'sending' || it.state === 'receiving');
}

// Reasoning-panel collapse state stands in `../composables/useReasoningPanel.ts`; the getter below is the
// same `items` read that watch made here.
const { reasonExpanded, toggleReasoning, reasoningTokenCount } = useReasoningPanel({
  items: () => props.session.items,
});

// Clipboard copies + the two transient 'Copied' refs stand in `../composables/useChatClipboard.ts`; the
// refs come back as refs, so the template bindings unwrap exactly as when the refs were declared here.
const { copiedSeq, copiedReasoningSeq, copyThinking, copyContent } = useChatClipboard();

// The reverse transfer's press (`../composables/useSendToEditor.ts`), asked by this file's three text surfaces --
// the reasoning body, the inline-edit draft and every message's action row. 0 state is added here: the group's
// own gate reads the editor panel at press time and refuses there.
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
          <!-- GAP 4 (2026-12-19): an empty draft now presses 0 -- `:disabled` on the empty trim, the
               Composer footer's house precedent, 0 toast. -->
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
        <!-- Show/hide control for the thinking phase: collapsed by default until tokens arrive, when the
             watch above auto-expands it; the button then hides it again. No reasoning tokens shows a clear
             empty state. -->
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
              <!-- 2026-12-19: the reasoning text takes the same two doors the reply text takes -- clipboard
                   here, the editor there. The `?? ''` is 0 new rule: this branch only renders when reasoning
                   exists; the type just has to be told so (`SessionItem['reasoning']` is `string | undefined`). -->
              <!-- GAP 4 (2026-12-19): whitespace-only reasoning too -- same Composer mirror, `:disabled` on
                   the empty trim, 0 toast. -->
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
          <!-- THE MESSAGE-TO-EDITOR BUTTON (2026-12-19): the reverse of the editor toolbar's `AI` button, on
               the same row and `copy-btn` skin as the Copy beside it -- 0 new selector, 0 new colour.
               Role-blind: the row is the action row of EVERY message. -->
          <!-- GAP 4 (2026-12-19): a streaming reply with no text yet now gets `:disabled` like the Composer
               draft button -- the empty guard moved out of the press, into sight. 0 toast. -->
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
