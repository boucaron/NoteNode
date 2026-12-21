<script lang="ts" setup>
import { onBeforeUnmount, ref, watch } from 'vue';
import VEditor from './VEditor.vue';
import { useAppLocale } from '../i18n/app';
// THE PANEL BRIDGE (2026-12-18, option A MVP, the owner's ordered word "Implement MVP of option A"): the editor half
// writes a selection into this store and this footer reads it out. `src/stores/` is the only seam -- 0 import of the
// assistant feature from the editor side, and the reverse stands.
import { useTransferStore } from '../../../stores/transferStore';
// THE STOP BUTTON'S HAND (2026-12-20, the owner's ordered Stop act, the row 11 finding): the press body is the session
// store's own `stopReply` -- the ONE shared body the 19 Dec ROUTE A act made the reply state, the same store
// `useSend.ts` presses through -- so both footer halves press one singleton and 0 second abort exists.
import { useAssistantSessionStore } from '../../../stores/assistantSessionStore';
// COPY TO EDITOR (2026-12-19 SECOND HALF, the owner's ordered REVERSE of this footer's own transfer): the DRAFT half of
// the assistant -> editor bridge. Its press body -- gate, store write, the two toasts -- stands in
// `../composables/useSendToEditor.ts`; this footer hands it its own `msgInput` and nothing else. 0 rule of the forward
// direction moves with it: the `appendDraft` reader, its (slot, tick) pair, its visible-half decline, its Send guard.
import { useSendToEditor } from '../composables/useSendToEditor';

// The footer composer: a Vditor message editor bound to msgInput and the Send button. The Send press rides the `send`
// prop, the draft rides `msgInput` / `update:msgInput`, `busy` drives the Send/Stop swap. <VEditor> renders a native
// <textarea> in the test environment, which keeps the exact placeholder selector the suites type into and the footer's
// last-in-document-order <textarea> position; the browser build renders the full Vditor editor instead. Labels are
// localized; en_US keeps the default test locale's "Send".
// CORRECTION OF THAT HEADER, 2026-12-20 (fix 6 of the owner's ordered 1-6 Stop list): it read "pure presentational --
// forwards to App.vue's composable refs and the send handler". FALSE AS MEASURED, and this block is the re-take: the
// refs come from `AssistantChat.vue` (`useSession()`, its `<Composer>` binding), and since the 19 Dec ROUTE A act they
// are the shared store's state -- `src/stores/assistantSessionStore.ts` -- not `src/App.vue`'s. The Stop press of that
// act presses that store DIRECTLY, so this footer carries ONE reference to the reply state, not 0. WHAT STANDS UNMOVED:
// the Send press, the draft wiring and the `busy` swap above, each re-taken at that stop.
const { t } = useAppLocale();

const props = defineProps<{
  msgInput: string;
  busy: boolean;
  send: () => Promise<void>;
}>();

const emit = defineEmits<{
  (e: 'update:msgInput', value: string): void;
}>();

// Ctrl/Cmd+Enter sends: the composer's placeholder text promises it (the 'composerPlaceholder' key in src/i18n/app.ts)
// and this is where the promise is kept. The listener sits on the footer, not on <VEditor>: the composer's editor lives
// inside this footer (the jsdom <textarea>, or the browser's Vditor <pre>) and keydown bubbles, so one handler covers
// both builds -- and <VEditor> has a v-if/v-else fragment root, where Vue drops a non-emit listener instead of
// attaching it. The guard is exactly the Send button's guard (`busy || !msgInput.trim()`), so a chord can never send
// what the button would refuse; plain Enter and Shift+Enter are untouched -- Vue's key guards call this only on
// ctrl+Enter or meta+Enter.
function trySend(): void {
  if (props.busy || !props.msgInput.trim()) return;
  void props.send();
}

// --- DROP + PASTE GUARD (17 Dec 2026, the owner's "Now check if we can have a drag and drop of text, or a file (if an
// image we will reject it) in the editor panel" then "Do it"). The footer answers dragover/drop/paste on the CAPTURE
// side: capture fires on this ancestor BEFORE Vditor's own handlers on the editor element (its drop handler is bound
// there in `public/vditor/dist/index.js` and answers only Files/text/html, and a headless probe PROVED its paste path
// inserted a dropped PNG into the draft as a `data:image/png;base64` markdown image). Capture + stopPropagation here
// means Vditor never sees the shapes below.
// The rules, as ordered: a text/plain drop and a text-like file (a text/ type or a txt/md/markdown/json/csv/log name,
// read with File.text()) are appended with one newline between existing text and the drop; an image/ shape is REJECTED
// with an inline hint line, on drop AND on paste -- the owner's word closed both doors; any other file is silently
// swallowed (preventDefault stops navigate-away); a drag the editor marks as its own -- the dataTransfer type
// DROP_EDITOR below, its own constant for moving a selection inside the editor -- passes through UNTOUCHED, 0
// preventDefault and 0 stopPropagation, so the browser's native contenteditable move and Vditor's re-render stand.
const DROP_EDITOR = 'application/editor';
const dropHint = ref('');
let hintTimer: ReturnType<typeof setTimeout> | undefined;

function showDropHint(): void {
  dropHint.value = 'image';
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    dropHint.value = '';
  }, 4000);
}
onBeforeUnmount(() => clearTimeout(hintTimer));

function isTextLike(f: File): boolean {
  return f.type.startsWith('text/') || /\.(txt|md|markdown|json|csv|log)$/i.test(f.name);
}

function appendDraft(text: string): void {
  if (!text) return;
  const cur = props.msgInput;
  emit('update:msgInput', cur ? cur.replace(/\s+$/, '') + '\n' + text : text);
}

function isInternalDrag(e: DragEvent): boolean {
  const dt = e.dataTransfer;
  return !!dt && Array.from(dt.types).includes(DROP_EDITOR);
}

/* EDITOR -> DRAFT (2026-12-18, option A MVP): the Browse editor's `Ctrl+Shift+K` writes the selected markdown into
   `src/stores/transferStore.ts` (`useMarkdownEditor.ts` owns that chord and its scope). This footer reads the slot
   through its OWN `appendDraft` above -- the one draft-growing rule this app has, shared with the drop and paste paths,
   so the newline-join lives in one place. WHAT IT IS NOT: no send. The Send button, its label and its guard
   (`busy || !msgInput.trim()`) stand untouched, and a chord can never send anything. `consumePendingDraft()` clears the
   slot as it reads, so a transfer fires once: the write wakes this handler, the consume's own null write wakes it again
   and appends nothing. `immediate: true` catches a transfer written while this footer did not exist yet -- the
   assistant panel is a `v-if` in `DesktopLayout.vue`, so a closed panel means no composer and the text waits. */
/* THE VISIBLE HALF TAKES THE SLOT (2026-12-19, the owner's ordered fix; his report -- the toolbar AI button "works and
   the success toast fires ... but the text NEVER appears in the visible Message composer"). WHY THE TEXT VANISHED:
   `src/views/BrowseView.vue` mounts BOTH layout halves -- `DesktopLayout` (root class `gt-sm`) and `MobileLayout`
   (root class `lt-md`, which Quasar switches to `display: none !important` from 1024 px up) -- so both footers are in
   the DOM and only one is on screen, and the mobile half's `<AssistantChat />` is mounted from page load behind a
   `v-show` (shown, never unmounted) while THIS footer exists only once the panel is opened. Vue runs a component's
   `watch` as a pre-flush job ordered by that component's uid, so the hidden mobile footer -- mounted earlier, lower
   uid -- woke FIRST and its own consume took the one-shot slot: the text landed in a draft behind a `display:none`
   ancestor and this footer's wake read `null`. THE RULE THIS ACT ADDS, one line: a footer whose own element answers 0
   client rects declines the slot and writes NOTHING, so the slot stands for the half the owner is looking at. WHAT
   STANDS UNMOVED: the one-shot consume, `immediate: true`, the newline rule, the Send guard and 0 element order.
   `el === null` is NOT a refusal -- a `watch` with `immediate: true` runs inside setup, before any template ref
   exists, which is exactly the "transfer written while this footer did not exist yet" case the block above owns. This
   harness mounts 0 component (0 jsdom, `src/api/client.test.ts` names why), so the claim is pinned as source text in
   `src/stores/transferStore.test.ts`. CUT BY THIS PASS: this act's re-take block of `:NNN` pointers -- the claims it
   named stand here, 0 position restated, per the ruling that a comment cites a symbol. */
/* THE WAKE PAIR (2026-12-19, same ordered act; the owner's report -- "in mobile mode it does not work"). THE MOBILE
   HALF OF THE BREAK: this footer sits inside the assistant wrapper `MobileLayout.vue` gates with
   `v-show="mobileMode === 'assistant'"`, so at a phone width it is MOUNTED FROM PAGE LOAD and answers 0 client rects
   whenever the mode chip reads tree or editor. A transfer pressed there wakes the watcher below, the visibility gate
   above DECLINES it (correct -- that is the rule the block above adds) and the slot stands waiting; what was missing
   is that a watcher of the slot alone wakes only when the SLOT VALUE changes, and flipping the chip to assistant
   changes 0 value in it, so the now-visible footer never re-read it. THE FIX, one source pair: the watcher below wakes
   on the slot AND on `transferStore`'s `wakeTick`, a counter the store bumps through its `wake()` action, whose one
   call site is the mobile branch of `toggleSidebar` in `../features/navigation/useLayoutPanels.ts` at the point the
   mode becomes assistant. THE FOOTER STAYS BLIND: it reads 0 mode, 0 wrapper, 0 other component -- (slot, tick) is
   the whole seam. WHY ONE PRESS STILL LANDS ONCE: a wake over an already-taken slot reads null below and appends
   nothing, and the two footers that watch the tick are never both visible -- the gate leaves the hidden one 0 take.
   THE DESKTOP HALF IS UNMOVED: `wake()` rides only the mobile branch, so a visible desktop footer still consumes on
   the write itself. THE ORDERING CLAIM OF THE FIRST WRITE, RE-MEASURED THE SAME DAY (second act, at the owner's word
   "not working IN MOBILE MODE"; live chromium Pixel 7 emulation, 0 login, every `/api` route answered by a scratch
   stub): a SYNCHRONOUS wake fires while the wrapper is STILL `display: none`, so this footer's gate asks once, answers
   false and `consumePendingDraft` is never asked -- the slot stands and the composer stays empty. The fix is that wake
   deferred one render (`nextTick`) in `../navigation/useLayoutPanels.ts`, 0 line of this footer moved to answer it.
   WHAT THIS FILE KEEPS: the (slot, tick) pair, the decline-before-consume order and the blind footer -- which is why
   0 timer, 0 poll and 0 observer are needed here. */
const composerEl = ref<HTMLElement | null>(null);

/** False only when this footer sits under a `display:none` ancestor -- the BrowseView half the owner is not on. */
function isComposerVisible(): boolean {
  const el = composerEl.value;
  return el === null || el.getClientRects().length > 0;
}

const transferStore = useTransferStore();
// 2026-12-20: the reply machinery, read off the shared store -- this footer forwards the Stop press to it.
const brain = useAssistantSessionStore();
// 2026-12-19 SECOND HALF: the press side of the reverse transfer, for this footer's own button below. Its gate asks the
// editor panel at press time, so 0 state and 0 ref join this component.
const { sendToEditor } = useSendToEditor();
// 2026-12-19: the pair (slot, tick) -- a slot write wakes this, and so does a layout wake over a waiting slot.
watch(
  [() => transferStore.pendingDraft, () => transferStore.wakeTick],
  () => {
    // 2026-12-19: the half that is not on screen declines here, BEFORE the consume, so the slot survives for the half
    // that is looking at it.
    if (!isComposerVisible()) return;
    const pending = transferStore.consumePendingDraft();
    if (pending === null) return;
    appendDraft(pending);
  },
  { immediate: true },
);

function onDragOver(e: DragEvent): void {
  if (isInternalDrag(e)) return;
  // Without a prevented dragover the browser refuses the drop outright.
  e.preventDefault();
  e.stopPropagation();
}

function onDrop(e: DragEvent): void {
  if (isInternalDrag(e)) return;
  const dt = e.dataTransfer;
  if (!dt) return;
  e.preventDefault();
  e.stopPropagation();
  const files = dt.files ? Array.from(dt.files) : [];
  if (files.some((f) => f.type.startsWith('image/'))) {
    showDropHint();
    return;
  }
  const textFiles = files.filter(isTextLike);
  if (textFiles.length) {
    void Promise.all(textFiles.map((f) => f.text())).then((parts) => appendDraft(parts.join('\n')));
    return;
  }
  appendDraft(dt.getData('text/plain'));
}

function onPaste(e: ClipboardEvent): void {
  // Only the image shape is intercepted -- text pastes stand on Vditor's own proven path.
  const files = e.clipboardData ? Array.from(e.clipboardData.files) : [];
  if (files.some((f) => f.type.startsWith('image/'))) {
    e.preventDefault();
    e.stopPropagation();
    showDropHint();
  }
}
</script>

<template>
  <footer
    ref="composerEl"
    class="q-footer native-composer"
    @dragover.capture="onDragOver"
    @drop.capture="onDrop"
    @paste.capture="onPaste"
    @keydown.ctrl.enter.prevent="trySend"
    @keydown.meta.enter.prevent="trySend"
  >
    <p v-if="dropHint" class="composer-drop-hint">
      {{ t('dropImageRejected') }}
    </p>
    <VEditor :value="msgInput" :busy="busy" @update:value="emit('update:msgInput', $event)" />
    <!-- THE DRAFT-TO-EDITOR BUTTON (2026-12-19 SECOND HALF): the reverse of the editor toolbar's `AI` button. It hands
         the WHOLE draft to the editor instead of taking text out of it. Its guard is the empty half of the Send guard
         only (0 send, so a request in flight is untouched by this button), and it stands AFTER the editor mount and
         BEFORE the Send button -- the footer order `../styles/composerScroller.test.ts` pins. -->
    <button
      :disabled="!msgInput.trim()"
      :aria-label="t('copyToEditor')"
      class="copy-editor-btn"
      @click="sendToEditor(msgInput)"
    >
      <q-icon name="edit_note" class="q-mr-xs" /><span>{{ t('copyToEditor') }}</span>
    </button>
    <!-- THE STOP BUTTON (2026-12-20, the owner's ordered Stop act): while a reply streams the Send slot answers a STOP
         button in its place -- same flex row, same slot, one `v-if`/`v-else` pair, so the IDLE footer stands
         byte-for-byte as before this act: 0 rule of the Send button, its guard, its label or the copy-to-editor button
         beside it moved. The press calls the shared store body (one abort per app, 0-op when idle); the partial reply
         stays in the session marked 'stopped' -- `useSend.ts` and `assistantSessionStore.ts` carry the rule. -->
    <button v-if="busy" :aria-label="t('stop')" class="q-btn stop-btn" @click="brain.stopReply()">
      <q-icon name="stop" class="q-mr-xs" /><span>{{ t('stop') }}</span>
    </button>
    <button v-else :disabled="busy || !msgInput.trim()" :aria-label="t('send')" class="q-btn send-btn" @click="send">
      <q-icon name="send" class="q-mr-xs" /><span>{{ busy ? t('thinking') : t('send') }}</span>
    </button>
  </footer>
</template>
