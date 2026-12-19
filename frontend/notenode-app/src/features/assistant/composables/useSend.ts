import type { ComputedRef, Ref } from 'vue';
import type { Session, SessionItem, RequestExtra } from '../types';
import type { Msg } from '../memory';
import { appendItem, nextSeq } from '../session';
import { streamChat } from '../llm';
import { saveSession } from '../store';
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
      const msg: string = e instanceof Error ? e.message : String(e);
      if (controller.signal.aborted) superseded = true;
      else {
        live.content = 'error: ' + msg;
        live.state = 'error';
      }
    } finally {
      busy.value = false;
      // Only clear the pointer if it's still ours; a newer reply owns it.
      brain.endReply(controller);
      // Set the settled state — but keep an 'error' the catch just set, so the
      // failure is surfaced instead of being clobbered by 'complete'.
      if (!superseded && live.state !== 'error') live.state = 'complete';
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
