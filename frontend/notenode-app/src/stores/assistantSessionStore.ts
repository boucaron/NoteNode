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
 * THE ASSISTANT BRAIN, ONE PER APP: the session state with its four persistence watches and the in-flight reply
 * guard. The twin is `assistantRequestStore.ts` (endpoint, key, model, request settings, /models list); the two
 * stores stand inside the 250-line aim (D20).
 *
 * Why it exists (2026-12-19, ROUTE A): `useSession()` built ALL assistant state per call and `BrowseView.vue`
 * mounts `<AssistantChat />` TWICE (DesktopLayout + MobileLayout), so the two halves ran two brains sharing only
 * `localStorage` and the backend: two drafts, two active tabs, two deep save-watchers on the one key. The decision
 * it dates: a Pinia store, NOT module-level refs -- Pinia is already this app's shape for shared state
 * (`editorStore.ts`, `transferStore.ts`), the singleton is the harness's property, and the per-test isolation
 * (`setActivePinia(createPinia())` in `beforeEach`) comes free. Module-level refs would be shorter but owe a
 * hand-written reset and a hand-solved live-watcher problem. The setup runs ONCE per Pinia instance, so a watch
 * that ran once per mount -- twice here -- is single-run by construction.
 *
 * WHAT JOINS: the session state, the four persistence watches and the reply guard (`beginReply` / `endReply` /
 * `nextRid`) -- the reply-slot counter was per mount, and two counters could mint the SAME `__rid` for two slots of
 * one shared session, which is what `useSend.ts`'s superseded-orphan filter keys on.
 *
 * WHAT STAYS PER MOUNT: `Composer.vue`'s transfer watch, visibility gate and wake, the settings / About / Close-tab
 * flags, the inline edit state (`useEditing`), the clipboard, reasoning-panel and shift-anchor state
 * (`useChatClipboard`, `useReasoningPanel`, `useCheckRange`) and the menu surface (`useMenuSurface`): each reads
 * only its own mount's props and writes only its own mount's refs -- 0 localStorage write, 0 fetch, 0 shared ref.
 * The one app-wide listener pair, the window drop guard, is reference-counted in `useWindowDropGuard.ts`.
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
  /* BUSY REFCOUNT (2026-12-20, Stop fix 2 of the owner's ordered 1-4). `busy` used to be cleared by whatever
   * reply's `finally` landed last: an aborted-but-still-rejecting OLDER reply could clear the busy of the NEWER
   * send still streaming (footer swapped to Send mid-stream, a Stop press then found 0 target). The fix: the Set
   * holds every controller handed out and not yet released; `endReply` releases only the controller it is handed
   * and drops busy ONLY at 0 left; a superseded controller stays until its own `endReply` arrives, so busy stands
   * while its rejection is in flight. Double release is a no-op: `Set.delete` on an absent controller. */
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

  /* STOP THE CURRENT REPLY (2026-12-20 Stop act, closing the row-11 finding that `beginReply` aborted only the
   * PREVIOUS fetch; fix 2 of the same ordered list moved the busy write out of this body): the user-facing abort of
   * the LIVE reply -- same controller, same pointer discipline as `endReply`, 0 busy write of its own. The abort
   * closes the fetch: for a streaming OpenAI-compatible endpoint the closed connection IS the server-side stop
   * (measured live 2026-12-20). `stoppedControllers` records WHICH controller the user stopped so `useSend.ts`
   * keeps that slot's partial text; a controller abandoned by a newer reply stands absent and its orphan drops as
   * before. */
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

  // THE BOOT ACT, once per Pinia: `useSession()` ran it from `onMounted` -- once per mount, twice on this tree.
  // The state is the store's now, so the store makes the first session itself. Same writes, ONE.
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
