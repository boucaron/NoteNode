import { defineStore } from 'pinia';
import { computed, reactive, ref, watch } from 'vue';

import { newSession } from '../features/assistant/session';
import {
  deleteSession,
  getSession,
  listSessions,
  loadActive,
  saveSession,
  setActive,
} from '../features/assistant/store';
import type { Session, SessionItem } from '../features/assistant/types';

/*
 * 2026-12-19 (ROUTE A -- the owner's ordered word VERBATIM "Delegate A to a worker and fix that already, I guess this
 * is the source", after his report VERBATIM "this is not the same assistant ai instance in the mobile mode") --
 * THE ASSISTANT BRAIN, ONE PER APP.
 *
 * THE SOURCE, re-taken at this stop: `useSession()` created ALL of the assistant state per CALL (its `sysInput`,
 * `msgInput`, `busy`, `activeId`, `selected`, `sessionsSig` refs, plus `useStoredEndpoint()`'s endpoint and
 * `useStoredKeyModel()`'s `keyInput` / `modelInput`), `AssistantChat.vue` calls it per MOUNT, and `BrowseView.vue`
 * mounts BOTH layouts (`<AssistantChat />` at `DesktopLayout.vue` :229 and at `MobileLayout.vue` :164) -- so the two
 * halves ran TWO brains sharing only `localStorage` (`fcp_sessions` / `fcp_active`, `features/assistant/store.ts`)
 * and the backend: two drafts, two active tabs, two deep `session` save-watchers writing the one `fcp_sessions` key
 * (last write wins), two endpoint watchers, two key/model sets.
 *
 * THE CHOICE, dated because it decides what a later hand may do: a Pinia store, NOT module-level refs. Pinia is
 * already this app's shape for state two features share (`editorStore.ts`, `transferStore.ts`), the singleton is then
 * a property of the harness and not of this file, and the suite keeps its isolation for free --
 * `setActivePinia(createPinia())` in `beforeEach` is what 22 test files here already do (re-taken at this stop), so 0
 * named reset is owed and 0 ref leaks from one test into the next. Module-level refs would be some 20 lines shorter
 * and would owe a hand-written reset and a hand-solved live-watcher problem: the bigger debt, so not taken. The
 * store's setup runs ONCE per Pinia instance, so a watch that ran once per mount -- twice here, because there are
 * two mounts -- is single-run by construction. The request-settings half stands beside this file in
 * `assistantRequestStore.ts` on the same terms: two stores inside the 250-line aim (D20) where one file stood 410.
 *
 * WHAT JOINS THIS STORE: the session state with its four persistence watches and the in-flight reply guard
 * (`beginReply` / `endReply` / `nextRid`) -- the reply-slot counter was per mount, and two counters could mint the
 * SAME `__rid` for two slots of one shared session, which is what `useSend.ts`'s superseded-orphan filter keys on.
 * The endpoint, the key, the model, the request settings and the /models list stand in `assistantRequestStore.ts`.
 *
 * WHAT STAYS PER MOUNT (the ruling named, not left to be discovered): `Composer.vue`'s transfer watch, visibility
 * gate and wake (unchanged by order), the settings / About / Close-tab flags, the inline edit state (`useEditing`),
 * the clipboard, reasoning-panel and shift-anchor state (`useChatClipboard`, `useReasoningPanel`, `useCheckRange`)
 * and the menu surface (`useMenuSurface`). Each reads only its own mount's props and writes only its own mount's
 * refs: 0 localStorage write, 0 fetch and 0 shared ref come out of them. The one listener pair that IS app-wide --
 * the window drop guard -- is reference-counted in `useWindowDropGuard.ts`.
 */

export const useAssistantSessionStore = defineStore('assistantSession', () => {
  // THE SESSION STATE -- moved 2026-12-19 out of `useSession.ts`.
  const sysInput = ref('');
  const msgInput = ref('');
  const busy = ref(false);
  const activeId = ref(loadActive());
  const selected = ref(new Set<number>());
  // Bumped whenever the stored session SET changes (a session is created, the set is imported). sessionList() reads
  // it, so a caller that calls it inside a computed or a render tracks the set -- that re-renders the TabBar.
  const sessionsSig = ref(0);
  const session = computed<Session>(() => reactive(getSession(activeId.value) || newSession()));

  function resetEphemeral() {
    selected.value = new Set<number>();
  }
  function sel(seq: number) {
    return selected.value.has(seq);
  }
  function toggle(seq: number) {
    if (selected.value.has(seq)) selected.value.delete(seq);
    else selected.value.add(seq);
  }
  function ensure() {
    if (!getSession(activeId.value)) {
      const s = newSession(null, sysInput.value);
      saveSession(s);
      setActive(s.id);
      activeId.value = s.id;
      sessionsSig.value++;
    }
    sysInput.value = session.value.system || '';
  }

  /** Create + persist + activate ONE session -- a new tab on the same page. `parentId` carries lineage; `items`
   *  arrive already detached (the caller copied), so nothing aliases another session's array. */
  function createSession(parentId: string | null, system: string, items: SessionItem[] = []): Session {
    const s = newSession(parentId, system);
    s.items = items;
    saveSession(s);
    setActive(s.id);
    activeId.value = s.id;
    sessionsSig.value++;
    return s;
  }

  /** Close one tab: its session leaves the store for good. The active tab moves to its NEIGHBOR in store order;
   *  closing the LAST standing tab lands on the state a boot with 0 sessions sees (ensure() creates one). */
  function closeSession(id: string): void {
    if (!getSession(id)) return;
    const idx = listSessions().findIndex((s) => s.id === id);
    deleteSession(id);
    if (id === activeId.value) {
      const rest = listSessions();
      const neighbor = rest.length ? rest[Math.min(Math.max(idx - 1, 0), rest.length - 1)] : null;
      if (neighbor) {
        setActive(neighbor.id);
        activeId.value = neighbor.id;
      } else {
        activeId.value = null;
        ensure();
      }
    }
    sessionsSig.value++;
  }

  /** All stored sessions, in store order -- which IS tab order. */
  function sessionList(): Session[] {
    void sessionsSig.value;
    return listSessions();
  }

  /** Set (or clear) a tab title. Empty text falls back to the derived label. When the renamed session is the ACTIVE
   *  one the mutation lands on the reactive `session` object itself: the deep save-watch ships it whole, so writing
   *  only the store copy would be overwritten by the next save of the stale object. */
  function renameSession(id: string, title: string): void {
    const t = title.trim();
    const target = id === activeId.value ? session.value : getSession(id);
    if (!target) return;
    if (t) target.title = t;
    else delete target.title;
    saveSession(target);
    sessionsSig.value++;
  }

  /** Tell the TabBar the set changed without creating anything (import). */
  function notifySessions() {
    sessionsSig.value++;
  }

  // THE PERSISTENCE WATCHES -- one registration each per Pinia instance, where the two mounts held two each. On a
  // tab click the ephemeral UI state resets (the editing reset stands in `useEditing`, per mount, on its own refs).
  watch(activeId, () => {
    selected.value = new Set<number>();
    sysInput.value = session.value.system || '';
  });
  watch(
    () => session.value.system,
    (v) => (sysInput.value = v || ''),
  );
  watch(sysInput, (v) => {
    session.value.system = v;
  });
  watch(
    session,
    (s) => {
      if (!s) return;
      saveSession(s);
      // Same signal as a created session: tab content can change (first user message -> tab label), so the TabBar
      // recomputes on save too.
      sessionsSig.value++;
    },
    { deep: true },
  );

  // THE IN-FLIGHT REPLY GUARD -- was `useSend.ts`'s two closure locals: one AbortController and one reply-slot
  // counter, app-wide, not reactive state and not storage. Two per-mount counters could mint the same `rid1` for two
  // slots of the SAME shared session, and `useSend.ts` drops a superseded orphan by `__rid`.
  let activeController: AbortController | null = null;
  let ridN = 0;
  /* BUSY REFCOUNT (2026-12-20, bug 2 of the owner's ordered 1-4 Stop fixes). WHAT WAS BROKEN: `busy` was written
   * `false` by the end-of-reply `finally` of WHATEVER reply landed last, and by the Stop press too. An OLDER reply
   * that was superseded is aborted but its reader rejection is still on the way -- so its `finally` could arrive
   * AFTER a newer send had begun, and it cleared the busy flag of the reply that was actually streaming: the footer
   * swapped back to Send mid-stream, and a Stop press then found 0 target. THE FIX, one Set beside the pointer: it
   * holds every controller handed out and not yet released. `beginReply` adds its own and raises busy; `endReply`
   * releases only the controller it is handed -- the identity rule of the pointer stands byte-unchanged -- and drops
   * busy ONLY when 0 controller is left; `stopReply` releases only ITS controller, so a stop of an older reply
   * cannot clear the busy of a newer in-flight send. A superseded controller stays in the set until its own
   * `endReply` arrives, which is what keeps busy honest while its rejection is still in flight. DOUBLE RELEASE IS
   * SAFE: `Set.delete` on an absent controller is a no-op, so a controller released twice answers 0 second
   * decrement and 0 second busy write. 0 exported name moved: `beginReply`, `endReply`, `nextRid`, `busy` -- and
   * `busy` stays the writable ref every reader has always read. */
  const liveControllers = new Set<AbortController>();

  /** Abandon any in-flight reply (the abort the old closure did inline) and hand out the controller of the new one:
   *  ONE reply in flight per app, whichever half pressed. */
  function beginReply(): AbortController {
    if (activeController) activeController.abort();
    const controller = new AbortController();
    activeController = controller;
    liveControllers.add(controller);
    busy.value = true;
    return controller;
  }
  /** Clear the pointer only if it is still ours; a newer reply owns it. */
  function endReply(controller: AbortController): void {
    if (activeController === controller) activeController = null;
    liveControllers.delete(controller); // idempotent: the double-release guard
    if (liveControllers.size === 0) busy.value = false; // busy stands while ANY reply is still live
  }
  function nextRid(): string {
    return 'rid' + ++ridN;
  }

  /* STOP THE CURRENT REPLY (2026-12-20, the owner's ordered Stop act, closing the row 11 finding "beginReply
   * aborts only the PREVIOUS stream fetch; there is no user-facing Stop"). The user-facing abort of the LIVE
   * reply: same controller, same pointer discipline as `endReply`. The abort closes the fetch -- for a streaming
   * OpenAI-compatible endpoint the closed connection IS the server-side stop (measured live 2026-12-20: the
   * generation stops when the client hangs up). `stoppedControllers` records WHICH controller the user stopped so
   * `useSend.ts` keeps that slot's partial text; a controller abandoned by a newer reply stands absent from the
   * set and its orphan drops exactly as before. `busy` clears with the same semantics the end-of-reply `finally`
   * carries, and the pointer releases under the `endReply` identity rule -- so 0 newer reply is aborted by a stop
   * that raced past it, and a press over an idle app is a 0-op. */
  /* 2026-12-20, bug 2 of the owner's ordered 1-4 Stop fixes: the `busy.value = false` line this body used to write
   * is GONE -- the press now releases only ITS controller through `endReply`, and the refcount block above drops
   * busy when 0 controller is left. Same press, same abort, 0 newer busy write. */
  const stoppedControllers = new WeakSet<AbortController>();
  function stopReply(): boolean {
    if (!activeController) return false; // 0 reply in flight -- 0 abort, 0 write, 0 toast word spent
    const controller = activeController;
    stoppedControllers.add(controller);
    controller.abort();
    endReply(controller);
    return true;
  }
  function wasStopped(controller: AbortController): boolean {
    return stoppedControllers.has(controller);
  }

  // THE BOOT ACT, once per Pinia: `useSession()` reached `ensure()` from an `onMounted` hook -- once per mount, so
  // twice on this tree. The state is the store's now, so the store makes the first session itself. Same writes, ONE.
  ensure();

  return {
    sysInput,
    msgInput,
    busy,
    activeId,
    selected,
    sessionsSig,
    session,
    ensure,
    createSession,
    renameSession,
    closeSession,
    sessionList,
    notifySessions,
    resetEphemeral,
    sel,
    toggle,
    beginReply,
    endReply,
    nextRid,
    stopReply,
    wasStopped,
  };
});
