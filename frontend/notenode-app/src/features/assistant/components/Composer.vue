<script lang="ts" setup>
import { onBeforeUnmount, ref, watch } from 'vue';
import VEditor from './VEditor.vue';
import { useAppLocale } from '../i18n/app';
// THE PANEL BRIDGE (2026-12-18, option A MVP, the owner's ordered word "Implement MVP of option A"): the editor
// half writes a selection into this store; this footer reads it out. `src/stores/` is the only seam --
// `features/assistant/**` still imports 0 from `features/editor/**` and the reverse stands.
import { useTransferStore } from '../../../stores/transferStore';
// THE STOP BUTTON'S HAND (2026-12-20, the owner's ordered Stop act, the row 11 finding): the press body is the
// session store's own `stopReply()` -- the ONE shared body the 19 Dec ROUTE A act made the reply state (the same
// store `useSend.ts` presses through), so both footer halves press the same singleton and 0 second abort exists.
import { useAssistantSessionStore } from '../../../stores/assistantSessionStore';
// COPY TO EDITOR (2026-12-19 SECOND HALF, the owner's ordered REVERSE of this footer's own transfer): the DRAFT half of
// the assistant -> editor bridge. The press body -- gate, store write, the two toasts -- stands in
// `../composables/useSendToEditor.ts`; this footer hands it its own `msgInput` and nothing else. 0 rule of the forward
// direction moves: the `appendDraft` reader below, its (slot, tick) pair, its visible-half decline and its Send guard
// all stand exactly as committed, and 0 line of this footer's editor import changes.
import { useSendToEditor } from '../composables/useSendToEditor';

// The footer composer: a Vditor message editor bound to msgInput and the Send
// button. Pure presentational — forwards to App.vue's composable refs (msgInput,
// busy) and the send handler. The <VEditor> renders a native <textarea> in the
// test (jsdom) environment, which preserves the exact placeholder selector the
// suites type into and the footer's last-in-document-order <textarea> position;
// the browser build renders the full Vditor editor instead. The Send button
// label is localized; en_US keeps the default test locale's label as "Send".
/* CORRECTION OF THE HEADER LINES ABOVE, 2026-12-20 (fix 6 of the owner's ordered 1-6 Stop list; rule 9, a line is
   read before it is quoted). WHAT IS STALE AS MEASURED: the header's "Pure presentational" and the same line's
   pointer to App.vue's composable refs and send handler. (a) THE WIRING: this footer's refs come from `AssistantChat.vue`
   (`useSession()` at :36, the `<Composer>` binding at :224), and since the 19 Dec ROUTE A act those refs are the
   shared store's -- `src/stores/assistantSessionStore.ts` -- not `src/App.vue`'s. (b) "Pure presentational" no
   longer holds of the reply machinery: the Stop press of this act presses the shared store DIRECTLY --
   `brain.stopReply()` in the template, `useAssistantSessionStore()` above -- so this footer carries ONE reference
   to the reply state, not 0. WHAT STANDS UNMOVED, re-taken at this stop: the Send press still rides the `send`
   prop, the draft still rides `msgInput` + `update:msgInput`, `busy` still drives the Send/Stop swap, and the
   header above is left exactly as committed -- this block is the correction, 0 rule of it moved. */
const { t } = useAppLocale();

const props = defineProps<{
  msgInput: string;
  busy: boolean;
  send: () => Promise<void>;
}>();

const emit = defineEmits<{
  (e: 'update:msgInput', value: string): void;
}>();

// Ctrl/Cmd+Enter sends: the composer's placeholder text promises it (key
// 'composerPlaceholder' in src/i18n/app.ts) and this is where the promise is
// kept. The listener sits on the footer, not on <VEditor>: the composer's editor
// lives inside this footer (the jsdom <textarea>, or the browser's Vditor
// <pre>) and keydown bubbles, so one handler covers both builds. <VEditor> has
// a v-if/v-else fragment root, so a listener on the tag itself would not attach
// at all (Vue drops non-emit listeners on fragment roots).
// Guard = exactly the Send button's guard (`busy || !msgInput.trim()`): a chord
// can never send what the button would refuse. Plain Enter and Shift+Enter are
// untouched -- Vue's key guards only call this on ctrl+Enter or meta+Enter.
function trySend(): void {
  if (props.busy || !props.msgInput.trim()) return;
  void props.send();
}

// --- DROP + PASTE GUARD (17 Dec 2026, the owner's word "Now check if we can have a drag
// and drop of text, or a file (if an image we will reject it) in the editor panel" then
// "Do it"). The footer answers dragover/drop/paste on the CAPTURE side -- capture fires
// on this ancestor BEFORE Vditor's own handlers on the editor element (measured in
// public/vditor/dist/index.js: dropEvent at :9624 binds drop on the editor and answers
// only Files/text/html; its paste path -- the headless probe PROVED -- inserted a
// dropped PNG into the draft as `![pixel.png](data:image/png;base64,...)`). Capturing +
// stopPropagation here means Vditor never sees the shapes this guard handles.
// The rules, as ordered:
//   text/plain        -> appended to the draft (one newline between existing text and drop)
//   text-like files   -> read with File.text() and appended (text/* or a txt/md/json/csv/log name)
//   image/*           -> REJECTED with an inline hint line (drop AND paste -- the owner's
//                        "(if an image we will reject it)" closed both doors)
//   other files       -> silently swallowed (preventDefault stops navigate-away)
//   Vditor-internal drags (the editor marks its own dataTransfer 'application/editor',
//   index.js constants DROP_EDITOR at :9632 -- moving a selection inside the editor)
//   pass through UNTOUCHED: 0 preventDefault, 0 stopPropagation, so the browser's native
//   contenteditable move and Vditor's re-render both stand.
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
   through its OWN `appendDraft` above -- the one draft-growing rule this app has, the same one the drop and paste
   paths use, so the newline-join lives in one place and is not re-spelled here. WHAT IT IS NOT: no send. The Send
   button, its label and its guard (`busy || !msgInput.trim()`) stand untouched, and a chord can never send anything.
   `consumePendingDraft()` clears the slot as it reads, so the transfer fires once: the write wakes this handler, the
   consume's own null write wakes it a second time and it appends nothing. `immediate: true` catches a transfer written
   while this footer did not exist yet -- `showAssistant` is a `v-if` in `DesktopLayout.vue` / `MobileLayout.vue`, so a
   hidden panel means no composer to append to, and the text waits for the panel to open. */
/* THE VISIBLE HALF TAKES THE SLOT (2026-12-19, the owner's ordered fix; his report VERBATIM -- the toolbar AI button
   "works and the success toast fires ... but the text NEVER appears in the visible Message composer"). WHY THE TEXT
   VANISHED, read out of this tree and not guessed: `src/views/BrowseView.vue` mounts BOTH layout halves --
   `<DesktopLayout>` at :19 (root class `gt-sm`, `DesktopLayout.vue:43`) and `<MobileLayout>` at :49 (root class
   `lt-md`, `MobileLayout.vue:2`, which `node_modules/quasar/dist/quasar.css:12129-12133` switches to
   `display: none !important` from 1024 px up). Both halves are in the DOM and only one is on screen -- the same double
   mount `../components/BrowseOtherDialogs.vue:34` names for the tree and the notes table. `showAssistant` is
   `ref(false)` at `../features/navigation/useLayoutPanels.ts:360` and its only writer is the desktop `lightbulb`, so on
   a wide screen the MOBILE half's `<AssistantChat />` is mounted from page load (its assistant wrapper is `v-show` at
   `MobileLayout.vue:119` -- shown, never unmounted), while THIS footer exists only once the panel is opened. Vue runs a
   component `watch` as a pre-flush job carrying that component's uid (`job.id = instance.uid` at
   `node_modules/@vue/runtime-core/dist/runtime-core.esm-bundler.js:6581`, the queue ordered by `findInsertionIndex` at
   :293, uids handed out in creation order at :8437), so the hidden mobile footer -- mounted earlier, lower uid -- woke
   FIRST and its own consume took the one-shot slot: the text landed in a draft behind a `display:none` ancestor, and
   this footer's wake read `null` and appended nothing. THE RULE THIS ACT ADDS, one line: a footer whose own element
   answers 0 client rects declines the slot and writes NOTHING, so the slot stands for the half the owner is looking
   at. WHAT STANDS UNMOVED: the one-shot consume, `immediate: true`, the newline rule, the Send guard and 0 element
   order. `el === null` is NOT a refusal -- a `watch` with `immediate: true` runs inside setup, before any template ref
   exists, which is exactly the "transfer written while this footer did not exist yet" case the block above owns. This
   harness mounts 0 component (0 jsdom, `src/api/client.test.ts` names why), so the claim is pinned as source text in
   `src/stores/transferStore.test.ts`. */
/* CORRECTION OF THE BLOCK ABOVE, same act, 2026-12-19 (rule 9: a pointer is read before it is quoted). Three file
   pointers above were written from a partial read and re-taken here with `grep -n` on this tree: `<DesktopLayout`
   stands at `src/views/BrowseView.vue:21` and `<MobileLayout` at `:48` (the block above said :19 / :49), and the mobile
   assistant wrapper `v-show="mobileMode === 'assistant'"` stands at `MobileLayout.vue:133` (the block above said
   :119). NAMED, NOT QUIETLY FIXED, per the house rule that committed text is never rewritten. 0 CLAIM of that block
   moved: both halves mount, the mobile half's Composer is mounted whatever the mode chip answers, and the hidden half
   used to take the one-shot slot first. */
/* THE WAKE PAIR (2026-12-19, same ordered act, the owner's report VERBATIM -- "in mobile mode it does not work").
   THE MOBILE HALF OF THE BREAK, read out of this tree: this footer sits inside the assistant wrapper that
   `MobileLayout.vue:133` gates with `v-show="mobileMode === 'assistant'"`, so on a phone-width window it is MOUNTED
   FROM PAGE LOAD and answers 0 client rects whenever the mode chip reads tree or editor. A transfer pressed there
   wakes the watcher below, the visibility gate above DECLINES it (correct -- that is the rule the block above adds),
   and the slot stands waiting. What was missing: a watcher of the slot alone wakes only when the SLOT VALUE changes,
   and flipping the chip to assistant changes 0 value in the slot -- the now-visible footer never re-read it. THE FIX,
   one source pair: the watcher below now wakes on the slot AND on `transferStore`'s `wakeTick`, a counter the store
   bumps through its `wake()` action; the one call site is the mobile branch of `toggleSidebar` in
   `../features/navigation/useLayoutPanels.ts` (the chip's handler), at the point the mode becomes assistant. THE
   FOOTER STAYS BLIND: it reads 0 mode, 0 wrapper, 0 other component -- (slot, tick) is the whole seam. WHY ONE
   PRESS STILL LANDS ONCE: a wake over an already-taken slot reads null below and appends nothing, and the two
   footers that watch the tick are never both visible -- the gate leaves the hidden one 0 take. THE DESKTOP HALF IS
   UNMOVED: `wake()` rides only the mobile branch, so a visible desktop footer still consumes on the write itself.
   WHY 0 TIMER / 0 POLL / 0 OBSERVER IS ENOUGH: the scheduler fact cited above orders this component's watcher job
   AFTER the layout render that lifts the `display: none` (lower uid runs first), so the wake job reads client
   rects that already answer for the fresh visibility. */
/* SECOND CORRECTION OF THE SAME ROW, 2026-12-19 (at the owner's ordered word "not working IN MOBILE MODE"); rule 9,
   a pointer is read before it is quoted, and the sentence above about ordering is quoted rather than quietly moved.
   IT IS FALSE AS MEASURED, and 0 line of this footer moved to answer it -- the fix is one deferred call in
   `../navigation/useLayoutPanels.ts`, dated in that file. THE READING (live app, chromium Pixel 7 emulation 412 x
   839, 0 login, every `/api/**` answered by a scratch stub; scratch `~/Downloads/nn_mobile_repro_20261219/`):
   the editor's transfer press fills the slot on the mobile half and this footer declines it with 0 client rects --
   correct, that is the gate. The chip press then bumps `wakeTick` while the assistant wrapper is STILL `display:
   none` (the wrapper flips 3 ms later and this footer first measures a box 17 ms after the press), this footer's
   own visibility gate above asks once, answers false, and `consumePendingDraft` is never asked: the slot stands
   and the composer stays empty. Re-running the SAME wake one render later makes this footer take the slot with
   0 change here (its gate, its one consume and its `immediate: true` all stand). WHAT THIS FILE KEEPS: the
   (slot, tick) pair, the decline-before-consume order and the blind footer -- it still reads 0 mode, 0 wrapper,
   0 other component. */
const composerEl = ref<HTMLElement | null>(null);

/** False only when this footer sits under a `display:none` ancestor -- the BrowseView half the owner is not on. */
function isComposerVisible(): boolean {
  const el = composerEl.value;
  return el === null || el.getClientRects().length > 0;
}

const transferStore = useTransferStore();
// 2026-12-20: the reply machinery, read off the shared store -- the footer forwards the Stop press to it (the
// Send press still rides the `send` prop, exactly as before).
const brain = useAssistantSessionStore();
// 2026-12-19 SECOND HALF: the press side of the reverse transfer, called by the footer's own new button below. Its gate
// asks the editor panel at press time, so 0 state and 0 ref join this component.
const { sendToEditor } = useSendToEditor();
// 2026-12-19: the pair (slot, tick) -- a slot write wakes this, and so does a layout wake over a waiting slot
// (the block above names the mobile case).
watch(
  [() => transferStore.pendingDraft, () => transferStore.wakeTick],
  () => {
    // 2026-12-19: the half that is not on screen declines here, BEFORE the consume, so the slot survives for the half
    // that is -- the block above names why the hidden half used to win it.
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
    <!-- THE DRAFT-TO-EDITOR BUTTON (2026-12-19 SECOND HALF), the reverse of the editor toolbar's `AI` button: it hands
         the WHOLE draft to the editor instead of taking text out of it. Its guard is the empty half of the Send
         guard only -- 0 send, so a request in flight is untouched by this button -- and it stands AFTER the editor
         mount and BEFORE the Send button, so the footer's element order stands
         (`src/features/assistant/styles/composerScroller.test.ts` pins Send
         after the mount). -->
    <button
      :disabled="!msgInput.trim()"
      :aria-label="t('copyToEditor')"
      class="copy-editor-btn"
      @click="sendToEditor(msgInput)"
    >
      <q-icon name="edit_note" class="q-mr-xs" /><span>{{ t('copyToEditor') }}</span>
    </button>
    <!-- THE STOP BUTTON (2026-12-20, the owner's ordered Stop act): while a reply streams, the footer's Send slot
         answers a STOP button in its place -- same flex row, same slot, a `v-if`/`v-else` pair, so the IDLE footer
         is byte-for-byte today's footer: the Send button, its guard and its label expression stand untouched, and
         0 rule of the copy-to-editor button beside them moved. The press calls the shared store body (one abort
         per app, 0-op when idle); the partial reply stays in the session marked 'stopped' -- `useSend.ts` and
         `assistantSessionStore.ts` carry the rule. -->
    <button v-if="busy" :aria-label="t('stop')" class="q-btn stop-btn" @click="brain.stopReply()">
      <q-icon name="stop" class="q-mr-xs" /><span>{{ t('stop') }}</span>
    </button>
    <button v-else :disabled="busy || !msgInput.trim()" :aria-label="t('send')" class="q-btn send-btn" @click="send">
      <q-icon name="send" class="q-mr-xs" /><span>{{ busy ? t('thinking') : t('send') }}</span>
    </button>
  </footer>
</template>
