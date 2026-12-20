import type { ComputedRef, Ref } from 'vue';
import { Notify } from 'quasar';
import type { Session, SessionItem, RequestExtra } from '../types';
import type { Msg } from '../memory';
import { appendItem, nextSeq } from '../session';
import { streamChat } from '../llm';
import { saveSession } from '../store';
import { useAppLocale } from '../i18n/app';
import { useAssistantSessionStore } from '../../../stores/assistantSessionStore';

/** The request body slice `useSend` reads from `useRequestSettings`. */
export type RequestPayload = { messages: Msg[]; stream: boolean };

/** Dependencies wired from useSession + useRequestSettings in App.vue. */
export interface UseSendDeps {
  session: Ref<Session>;
  payload: ComputedRef<RequestPayload>;
  requestExtra: () => RequestExtra;
  endpoint: Ref<string>;
  keyInput: Ref<string>;
  busy: Ref<boolean>;
  msgInput: Ref<string>;
}

export function useSend(deps: UseSendDeps) {
  const { session, payload, requestExtra, endpoint, keyInput, busy, msgInput } = deps;
  // 2026-12-19 (ROUTE A -- the owner's ordered word VERBATIM "Delegate A to a worker and fix that already, I guess
  // this is the source"): the two locals that stood HERE -- the one in-flight `AbortController` and the reply-slot
  // counter (identity-safe drop) -- are the store's now, through `beginReply` / `endReply` / `nextRid` in
  // `src/stores/assistantSessionStore.ts`. They were per CALL state, and `AssistantChat.vue` is called per MOUNT by
  // two layouts, so both halves used to hold a counter starting at 0: once ONE session object carried both halves,
  // both could mint `rid1`, and the superseded-orphan drop below filters the session by `__rid`. Same rule, one
  // owner now. The deps, the two exported functions and the stream handling stand unchanged.
  const brain = useAssistantSessionStore();
  // 2026-12-20 (the Stop act): the toast that answers a Stop press speaks this module's own dictionary, the way
  // `useSendToEditor.ts` does.
  const { t } = useAppLocale();

  async function send() {
    const text = msgInput.value.trim();
    if (!text) return;
    const items = appendItem(session.value.items, 'user', text);
    session.value.items = items;
    msgInput.value = '';
    await reply(items);
  }

  // `_userItems` is intentionally unused: the reply always projects from the
  // live session, the argument only documents the call site's intent.
  async function reply(_userItems: SessionItem[]) {
    // Capture owning session at entry: a later Modify can switch the active
    // session away, so the orphan slot must be dropped from THIS session.
    const target = session.value;
    // one in-flight reply at a time, app-wide: this aborts whatever is running and hands out the new controller
    const controller = brain.beginReply();
    busy.value = true;
    // Append a fresh reply slot at the END so the edited entry stays the last
    // visible item; hidden tail is excluded from resend (projection) but kept.
    const slot: SessionItem = {
      seq: nextSeq(target.items),
      role: 'assistant',
      content: '',
      hidden: false,
      state: 'sending',
      __rid: brain.nextRid(),
    };
    target.items = [...target.items, slot];
    // Mutate the reactive proxy (not the raw slot) so each streamed chunk
    // re-renders live instead of all-at-once at stream end.
    // TYPECHECK FIX 2026-12-18 (`noUncheckedIndexedAccess`): the last element is typed `SessionItem | undefined`, and
    // the line above just appended `slot` -- the non-null assertion names that fact, it guards nothing and changes
    // nothing.
    const live = target.items[target.items.length - 1]!;
    let superseded = false;
    // Stopped by the user (the 2026-12-20 Stop act): the press lands on the store's `stopReply`, and `wasStopped`
    // tells a USER halt from the superseded orphan drop below -- a kept-partial slot instead of a dropped one.
    let stopped = false;
    try {
      live.state = 'receiving';
      await streamChat(
        endpoint.value,
        payload.value.messages,
        (d) => {
          live.content += d;
        },
        keyInput.value,
        requestExtra(),
        controller.signal,
        (r) => {
          live.reasoning = (live.reasoning || '') + r;
        },
      );
      if (!live.content) live.content = '(empty response)';
    } catch (e) {
      // Superseded by a newer reply -> drop our orphan slot (no error shown).
      // Stopped by the user -> the stopped branch of the `finally` keeps the slot (2026-12-20 Stop act).
      const msg: string = e instanceof Error ? e.message : String(e);
      if (controller.signal.aborted) {
        if (brain.wasStopped(controller)) stopped = true;
        else superseded = true;
      } else {
        live.content = 'error: ' + msg;
        live.state = 'error';
      }
    } finally {
      /* BUSY IS THE STORE'S REFCOUNT NOW (2026-12-20, bug 2 of the owner's ordered 1-4 Stop fixes): the
       * `busy.value = false` that stood on the next line is REMOVED, and it is removed HERE because this is where
       * it did the damage. An OLDER reply -- superseded, aborted, its reader rejection still on the way -- lands
       * this `finally` AFTER a newer send has begun, and the write cleared the busy flag of the reply that was
       * actually streaming: the footer swapped back to Send mid-stream and a Stop press then found 0 target. What
       * stands: `busy.value = true` at the top of this function, and the store's `endReply` below, which releases
       * only the controller it is handed and drops busy when 0 controller is left
       * (`src/stores/assistantSessionStore.ts`, BUSY REFCOUNT). */
      // Only clear the pointer if it's still ours; a newer reply owns it.
      brain.endReply(controller);
      // Set the settled state — but keep an 'error' the catch just set, so the
      // failure is surfaced instead of being clobbered by 'complete'.
      if (!superseded && !stopped && live.state !== 'error') live.state = 'complete';
      if (stopped && live.state !== 'error') {
        /* THE STOP ACT (2026-12-20, the owner's ordered Stop, the row 11 finding): the partial answer STAYS in the
         * session -- content and reasoning keep the text that arrived, the way the hidden tail `useEditing.ts`
         * keeps the turns a Modify folded out of context. The slot wears the visible 'stopped' mark (a settled
         * state, not a spinner: `ChatList.vue` brackets it, the house state-word idiom), its text joins the next
         * request as any completed answer does, and the slot is saved under its OWN session id even when the owner
         * has clicked to another tab meanwhile -- the same write the superseded branch beside it makes. RE-POINTED
         * 2026-12-20 (bug 4 of the owner's ordered 1-4 list): this block used to claim 0 byte is silently thrown
         * away. WHAT IS KEPT AND WHAT IS NOT, as `llm.ts` now spells it: every COMPLETE SSE line up to the cut is
         * kept -- the lines the read loop drained, plus the decoder's flushed tail and any complete `data: ` line
         * left in the buffer when the abort lands; what is DROPPED is 0 more than the incomplete line -- a
         * `data: ` fragment whose JSON never closed, which carries no readable text. Reasoning deltas ride the
         * same rule. */
        /* ERROR PRECEDENCE (2026-12-20, bug 3 of the owner's ordered 1-4 list): the `live.state !== 'error'` half
         * of the guard above is this branch's order rule. An error the catch just set, or one that landed on this
         * slot while the halt was arriving, STANDS: the slot keeps its error text and its error mark, and 0
         * 'positive' toast answers a halt that actually failed -- a stop press must not report a failure as a
         * kept partial. */
        live.state = 'stopped';
        // 2026-12-20 (bug 1 of the owner's ordered 1-4 list): a session switch mid-stream moves the store's deep
        // save-watch to the NEW tab, so the kept partial of the switched-away session reaches disk only through
        // this write -- the guard and the call the superseded branch beside it already makes.
        if (target !== session.value) saveSession(target);
        // The prefix row + the character count kept, the `copyToEditorSent` idiom (all nine locales).
        Notify.create({ type: 'positive', message: t('stopReplySent') + String(live.content.length), timeout: 5000 });
      }
      if (superseded) {
        target.items = target.items.filter((x) => x.__rid !== slot.__rid);
        if (target !== session.value) saveSession(target);
      }
    }
  }

  // Resend the whole session to regenerate. No busy() guard: a rapid
  // edit/save supersedes any in-flight reply via the AbortController.
  async function sendAll() {
    const items = session.value.items;
    if (!items.length) return;
    reply([...items]);
  }

  return { send, sendAll };
}
