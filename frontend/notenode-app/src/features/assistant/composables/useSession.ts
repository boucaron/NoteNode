import { storeToRefs } from 'pinia';
import type { ComputedRef, Ref } from 'vue';

import { useAssistantSessionStore } from '../../../stores/assistantSessionStore';
import { useStoredEndpoint } from './useStoredEndpoint';
import { useStoredKeyModel } from './useStoredKeyModel';
import type { Session, SessionItem } from '../types';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): two helper groups moved out to siblings of this
// file -- `./useStoredEndpoint.ts` (the persisted endpoint ref + its normalizing watch) and
// `./useStoredKeyModel.ts` (the `apiKey` / `model` refs and their five handlers). They are called here,
// inside `useSession()`, so this file's public surface (`useSession` + `UseSessionReturn`) is UNCHANGED
// and the importer `../AssistantChat.vue` needed 0 edit. The moved text is verbatim in those files.

// Session state: the foundational composable. Owns the header inputs, the reactive
// `session` computed, persistence + ephemeral resets -- and, since 17 Dec 2026 (the
// session-mechanic act, the owner's word "start" on the tab plan), the ONE-PAGE
// model: every session lives in the shared store, every session is a tab of the
// TabBar, and moving between sessions is a tab click on this same page.
// What this act REMOVED, named so the record is complete: the fork-window world --
// `window.open` popups with `#fork=1` / `#new=1` hashes, the isolated `forkStore`
// localStorage namespace (`fcp_fork_store` / `fcp_fork_active`), the one-time
// cross-tab payload (`fcp_fork_pending`), `forkMode` / `forkSig` / `forkActiveId`,
// the in-window create/list/index/setActive family, and the back/forward stepping
// (ForkNav's Previous/Next buttons). Fork became an in-store copy-session whose
// parent_id points at its source; New became a new empty session = a new tab.

// 2026-12-19 (ROUTE A -- the owner's ordered word VERBATIM "Delegate A to a worker and fix that already, I guess this
// is the source", after his report VERBATIM "this is not the same assistant ai instance in the mobile mode"). The two
// blocks above stand as the record of this file up to that stop; this block is the state as of it. THE STATE LEFT THIS
// FILE: every ref the call below used to make (`sysInput`, `msgInput`, `busy`, `activeId`, `selected`, `sessionsSig`,
// and, through the two siblings, the endpoint and the key / model pair) now stands in `src/stores/assistantSessionStore.ts`,
// together with the four persistence watches and the `ensure()` boot. WHAT CHANGED BECAUSE OF THAT: `AssistantChat.vue`
// is called by TWO mounted layouts (`DesktopLayout.vue` :229, `MobileLayout.vue` :164), so this function used to build a
// WHOLE assistant brain per mount -- two drafts, two active tabs, two deep save-watchers writing the one `fcp_sessions`
// key. Both mounts now call the same store, so `useSession()` is an ACCESSOR: 0 ref made here, 0 watch registered here,
// 0 localStorage read here. Two things that used to run per mount and run once now: `ensure()` (it stood in an
// `onMounted` hook; the store makes the first session at its own creation, same writes, one of them) and the watches
// (they stand in the store setup, which runs once per Pinia instance). `UseSessionReturn` and the two sibling calls
// stand unchanged, so `../AssistantChat.vue` and its template needed 0 edit for this act.

export interface UseSessionReturn {
  endpoint: Ref<string>;
  sysInput: Ref<string>;
  msgInput: Ref<string>;
  busy: Ref<boolean>;
  activeId: Ref<string | null>;
  selected: Ref<Set<number>>;
  keyInput: Ref<string>;
  modelInput: Ref<string>;
  sessionsSig: Ref<number>;
  session: ComputedRef<Session>;
  ensure(): void;
  onModelInput(e: Event): void;
  setModel(v: string): void;
  onKeyInput(e: Event): void;
  clearKey(): void;
  clearModel(): void;
  createSession(parentId: string | null, system: string, items?: SessionItem[]): Session;
  renameSession(id: string, title: string): void;
  closeSession(id: string): void;
  sessionList(): Session[];
  notifySessions(): void;
  resetEphemeral(): void;
  sel(seq: number): boolean;
  toggle(seq: number): void;
}

export function useSession(): UseSessionReturn {
  const store = useAssistantSessionStore();
  const { sysInput, msgInput, busy, activeId, selected, sessionsSig, session } = storeToRefs(store);

  // The endpoint group and the key / model group are still reached through their own files, at the same two points
  // of this setup; both now hand back the store's own refs, which is why the names below are the same names the
  // callers have always read.
  const endpoint = useStoredEndpoint();
  const stored = useStoredKeyModel();
  const { keyInput, modelInput, setModel, onModelInput, onKeyInput, clearKey, clearModel } = stored;

  return {
    endpoint,
    sysInput,
    msgInput,
    busy,
    activeId,
    selected,
    keyInput,
    modelInput,
    sessionsSig,
    session,
    ensure: store.ensure,
    onModelInput,
    setModel,
    onKeyInput,
    clearKey,
    clearModel,
    createSession: store.createSession,
    renameSession: store.renameSession,
    closeSession: store.closeSession,
    sessionList: store.sessionList,
    notifySessions: store.notifySessions,
    resetEphemeral: store.resetEphemeral,
    sel: store.sel,
    toggle: store.toggle,
  };
}
