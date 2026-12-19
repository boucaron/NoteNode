import type { Session } from './types';

/** In-memory store: persisted sessions keyed by id. */
type Store = Record<string, Session>;

/* 2026-12-19 (REMAINS row 3 item 2, the owner's ordered FIX): the two session keys moved to the ONE `notenode.*`
 * namespace -- `fcp_sessions` -> `notenode.sessions`, `fcp_active` -> `notenode.activeSession`, every reader and
 * writer here switched. The legacy rows are copied once at boot by `../../stores/legacyStorageMigration.ts`
 * (copies, never deletes; the delete is the owner's future act) and 0 value shape moved: the same JSON blob and
 * the same id string, under new names. The old names stand in the committed prose of `../stores/
 * assistantSessionStore.ts` as the record of the era that wrote them. */
const RK = 'notenode.sessions';
const AK = 'notenode.activeSession';

function all(): Store {
  try {
    return JSON.parse(localStorage.getItem(RK) || '{}') as Store;
  } catch {
    return {} as Store;
  }
}

function save(o: Store): void {
  localStorage.setItem(RK, JSON.stringify(o));
}

/** Last persisted active session id, or `null` if unset. */
export function loadActive(): string | null {
  return localStorage.getItem(AK);
}

export function setActive(id: string): void {
  localStorage.setItem(AK, id);
}

/** Session by id, or `undefined` when unknown/absent. */
export function getSession(id: string | null): Session | undefined {
  if (!id) return undefined;
  return all()[id];
}

export function saveSession(s: Session): void {
  const o = all();
  o[s.id] = s;
  save(o);
  if (!loadActive()) setActive(s.id);
}

export function listSessions(): Session[] {
  return Object.values(all());
}

/** Remove one session from the store (Close tab, 17 Dec 2026). 0-op on unknown ids. */
export function deleteSession(id: string): void {
  const o = all();
  if (!(id in o)) return;
  delete o[id];
  save(o);
}

export function exportAll(): void {
  const blob = new Blob([JSON.stringify({ sessions: all(), exportedAt: new Date().toISOString() }, null, 2)], {
    type: 'application/json',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sessions.json';
  a.click();
}

export function importAll(text: string): void {
  const { sessions } = JSON.parse(text) as { sessions: Store };
  if (sessions) {
    save(sessions);
    // TYPECHECK FIX 2026-12-18 (`noUncheckedIndexedAccess`): `Object.keys(sessions)[0]` is typed
    // `string | undefined`. The `as string` is the ONLY honest minimal reading here: guarding instead would skip the
    // `setActive` call a store with 0 sessions used to make, and that is a behavior change this hand has no authority
    // to make.
    setActive(Object.keys(sessions)[0] as string);
  }
}
