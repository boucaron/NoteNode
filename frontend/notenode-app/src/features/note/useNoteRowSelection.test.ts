import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { ref, toRaw } from 'vue';

import { useNoteRowSelection } from './useNoteRowSelection';
import { useUnsavedChangesGuard, type GuardOptions, type QuasarApi } from './useUnsavedChangesGuard';
import type { NoteEditorPort } from './noteEditorPort';
import { useNotesStore } from '../../stores/notesStore';
import type { Note } from '../../models/Note';

/*
 * P4.5a (defect **D-5**, docs/P4-PLAN.md §E.1) — the notes table's TWO selection paths, driven through the
 * real guard and the real store.
 *
 * Why this file exists at all: opening a note is one action reached two ways, and for the whole life of the
 * app only one of them was written. `onRowClick` guarded itself; the checkbox tick's emit went nowhere (the
 * layouts declared `onNoteSelected`, returned it from setup, and never bound it — dead code since `a265e6e`),
 * so a tick neither asked about unsaved changes nor loaded anything. `P4.4` moved the state, `P4.5` merged the
 * three copies of the guard, `P4.5a` writes the fourth path. Gotcha **D18** is why it is its own commit.
 *
 * What the mechanism is, and what it is not (`docs/P4-PLAN.md` §F.6 render probe, `logs/probe-p45-qtable.txt`):
 *  - **the deferred write is the mechanism.** Probe case A: with `selected=[]` the tick a user clicked renders
 *    0 checkboxes-marked and 0 selected rows. QTable draws its ticks from `props.selected` alone, so while the
 *    guard is up and nothing has been written the table still shows the OLD selection — the click visibly did
 *    nothing yet. The `'guard is deferred = the store is still not written'` test below is the unit-test half
 *    of that measured fact.
 *  - **the write-back on Cancel is belt-and-braces, not the mechanism.** Probe case E: with no `selected` prop
 *    at all (Quasar's own `() => []` default) nothing is marked either — QTable keeps no selection state of its
 *    own. Restoring the previous selection is what makes the old tick render again, but the un-tick itself
 *    already happened by never writing the proposed one.
 *  - **props → rendered DOM only** (gotcha **G46**): the probe could show what a prop renders, never what a
 *    click does and never a component reacting to its own prop change. So the click half — guard asked, action
 *    deferred, store written on Discard, store restored on Cancel — is pinned here instead, over the REAL
 *    `useUnsavedChangesGuard` (over a fake `$q`, the `useSearch.test.ts` fake) and the REAL `notesStore`.
 *
 * One shipped-behaviour note, pinned rather than smoothed over: this commit INTENTIONALLY changes what a tick
 * does. A tick now loads the note (`smoke-ui.md` step 12's "click the row, not the checkbox" workaround is
 * retired with it). The other deviation is small and named in the source header: the row that gets loaded is
 * resolved through `notesStore.findRow`, so the note that opens is the row the table is rendering — a selection
 * payload carrying an id the table has no row for (probe case C: such a selection renders nothing) writes the
 * selection and loads nothing, instead of opening a look-alike object that would break the row identity
 * `P4.fix-1` (D-2) depends on.
 */

/* ------------------------------------------------------------------ *
 * Fixtures — fresh rows per harness (gotcha G48: notesStore.patchRow mutates rows in place).
 * ------------------------------------------------------------------ */

const note = (id: string, overrides: Partial<Note> = {}): Note => ({
  id,
  title: `Note ${id}`,
  content: `stored content of ${id}`,
  parentNotenodeId: 'root-1',
  createDate: '2026-10-18T00:00:00.000Z',
  active: true,
  revision: 0,
  ...overrides,
});

/* ------------------------------------------------------------------ *
 * The harness: real store + real guard + a fake $q whose answer is held back until the test chooses it.
 * ------------------------------------------------------------------ */

interface DialogOptions {
  title?: string;
  message?: string;
  persistent?: boolean;
  ok?: { label: string };
  cancel?: { label: string };
}

interface EditorSpy {
  port: NoteEditorPort;
  /** Every row `loadRowContent` was handed, in call order. */
  loaded: Note[];
}

interface Harness {
  store: ReturnType<typeof useNotesStore>;
  editor: EditorSpy;
  /** The composable's `guard`: the REAL one, wrapped in a typed pass-through that records every call so the
   *  OPTIONS it is handed — the half that says "this path has something to undo" — are readable as data. */
  guard: (action: () => void, options?: GuardOptions) => void;
  guardCalls: { action: () => void; options?: GuardOptions }[];
  /** The guard's dirty check, counted: the guard is asked once per path, not once per question it asks. */
  dirtyChecks: () => number;
  dialogs: DialogOptions[];
  /** Dispatch the recorded dialog. The fake does NOT answer itself: the real dialog waits for a click, and
   *  holding the answer back is what makes "the write is deferred" observable. */
  answer: (choice: 'ok' | 'cancel') => void;
  rows: Note[];
}

const makeHarness = (options: { dirty?: boolean; rows?: Note[] } = {}): Harness => {
  setActivePinia(createPinia());
  const store = useNotesStore();

  const rows = options.rows ?? [note('n-1'), note('n-2'), note('n-3')];
  store.applyLoadedNotes(rows);

  const loaded: Note[] = [];
  const editor: EditorSpy = {
    loaded,
    port: {
      currentNote: ref<Note | null>(null),
      contentBaseline: ref(''),
      openNote: () => null,
      writeContent: () => undefined,
      // stands for the real loadRowContent: setValue + re-read + currentNote = row. What the test needs is
      // only WHICH row reached the editor, and the order relative to the selection write.
      loadRowContent: (row) => {
        loaded.push(row);
      },
    },
  };

  const dialogs: DialogOptions[] = [];
  let pending: { onOk: (() => void) | null; onCancel: (() => void) | null } | null = null;

  const $q = {
    dialog: (dialogOptions: DialogOptions) => {
      dialogs.push(dialogOptions);
      pending = { onOk: null, onCancel: null };

      const handle = {
        onOk: (cb: () => void) => {
          pending!.onOk = cb;
          return handle;
        },
        onCancel: (cb: () => void) => {
          pending!.onCancel = cb;
          return handle;
        },
      };

      return handle;
    },
  } as unknown as QuasarApi;

  const counter = { dirty: 0 };
  const hasContentChanged = () => {
    counter.dirty += 1;
    return options.dirty === true;
  };
  const { guard } = useUnsavedChangesGuard({ $q, hasContentChanged });

  const guardCalls: { action: () => void; options?: GuardOptions }[] = [];
  const guardSpy = (action: () => void, options?: GuardOptions) => {
    // exactOptionalPropertyTypes: `options?: GuardOptions` means an explicit `undefined` and no key at all are two
    // shapes, so a guard called with one argument is recorded with one key. Reading `.options` back answers
    // `undefined` either way, which is what this file's own assertion at :270 checks.
    guardCalls.push(options === undefined ? { action } : { action, options });
    guard(action, options);
  };

  return {
    store,
    editor,
    guard: guardSpy,
    guardCalls,
    dirtyChecks: () => counter.dirty,
    dialogs,
    answer: (choice) => {
      const current = pending;
      if (!current) {
        throw new Error('no dialog is open to answer');
      }

      if (choice === 'ok') {
        current.onOk?.();
      } else {
        current.onCancel?.();
      }
    },
    rows,
  };
};

let logSpy: ReturnType<typeof vi.spyOn>;
let warnSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ------------------------------------------------------------------ *
 * The row path (P4.5's half, re-pinned from P4.5's shape so P4.5a cannot quietly change it).
 * ------------------------------------------------------------------ */

describe('the row path: onRowClick', () => {
  it('hands the row to the editor FIRST, then makes the table select it (applySelection order, as Browse.vue had it)', () => {
    const h = makeHarness();
    const row = h.rows[1]!;

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onRowClick({} as Event, row, 1);

    expect(h.editor.loaded).toEqual([row]);
    expect(h.store.selected).toEqual([row]);
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): old truth kept -- this row
     pinned the two shipped `onRowClick row =` log lines. Those lines left `./useNoteRowSelection.ts` with the
     strip (dated comment in the file); what remains is the shape the handler must keep. */
  it('is QTable-s-shaped: (event, row, index) — and ships no log line any more (old truth: Browse.vue logged)', () => {
    const h = makeHarness();
    const row = h.rows[0]!;
    const evt = { type: 'click' } as Event;

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onRowClick(evt, row, 0);

    const logged = logSpy.mock.calls.map((call: unknown[]) => call[0]);
    expect(logged).toEqual([]);
  });

  it('a clean editor runs the action with no dialog at all (this is the path the app always used)', () => {
    const h = makeHarness({ dirty: false });
    const row = h.rows[2]!;

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onRowClick({} as Event, row, 2);

    expect(h.dialogs).toHaveLength(0);
    expect(h.store.selected).toEqual([row]);
  });

  it('a dirty editor + Discard raises the pinned copy and then opens the note', () => {
    const h = makeHarness({ dirty: true });
    const row = h.rows[1]!;

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onRowClick({} as Event, row, 1);

    expect(h.dialogs).toEqual([
      {
        title: 'Unsaved Changes',
        message: 'You have unsaved changes. Do you want to discard them?',
        persistent: true,
        ok: { label: 'Discard' },
        cancel: { label: 'Cancel' },
      },
    ]);
    expect(h.editor.loaded).toEqual([]);

    h.answer('ok');

    expect(h.store.selected).toEqual([row]);
    expect(h.editor.loaded).toEqual([row]);
  });

  it('a dirty editor + Cancel opens nothing and asks for NOTHING to be undone (a row click never touched the selection)', () => {
    const h = makeHarness({ dirty: true });
    h.store.selectRow(h.rows[0]!);
    const selectionTheTableRenders = h.store.selected;

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onRowClick(
      {} as Event,
      h.rows[1]!,
      1,
    );

    h.answer('cancel');

    // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the guard logged
    // 'User rejected action due to unsaved changes.'; the refusal now rides the selection lines below alone.
    expect(logSpy).not.toHaveBeenCalled();
    // the selection the table renders from is the one it had before the click - not a copy, not the row
    // that was clicked
    expect(h.store.selected).toEqual([h.rows[0]]);
    expect(toRaw(h.store.selected[0])).toBe(h.rows[0]);
    // the very same selection array: a Cancel on this path wrote nothing back, because a row click had never
    // written anything in the first place
    expect(h.store.selected).toBe(selectionTheTableRenders);
    expect(h.editor.loaded).toEqual([]);
    // the half that proves the two paths are genuinely different: the row path passes no options at all
    expect(h.guardCalls[0]!.options).toBeUndefined();
  });

  it('is the same function the search pick calls with a synthetic event (Browse.vue findAndSelectNode)', () => {
    const h = makeHarness();
    const row = h.store.findRow('n-2')!;
    const selection = useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port });

    // Browse.vue: onRowClick({} as Event, row, notesStore.rows.indexOf(row))
    selection.onRowClick({} as Event, row, h.store.rows.indexOf(row));

    expect(h.editor.loaded).toEqual([row]);
    expect(h.store.selected[0]).toBe(row);
  });
});

/* ------------------------------------------------------------------ *
 * The tick path (D-5's missing half, added by P4.5a).
 * ------------------------------------------------------------------ */

describe('the checkbox path: onTableSelection', () => {
  it('an empty payload is an un-tick, not an action: it writes straight through, no guard, no dialog — even with a dirty editor', () => {
    const h = makeHarness({ dirty: true });
    const selection = useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port });

    h.store.selectRow(h.rows[0]!);
    selection.onTableSelection([]);

    expect(h.store.selected).toEqual([]);
    expect(h.guardCalls).toHaveLength(0);
    expect(h.dialogs).toHaveLength(0);
    expect(h.editor.loaded).toEqual([]);
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- every selection handler logged
     what it saw; the strip left no log line in this file. */
  it('takes the payload it was handed (old truth: the shipped style logged every payload)', () => {
    const h = makeHarness();

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onTableSelection([]);

    expect(logSpy).not.toHaveBeenCalled();
  });

  it('a clean editor writes the payload the table proposed and loads the row — no dialog (the tick now LOADS)', () => {
    const h = makeHarness();
    const row = h.rows[1]!;

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onTableSelection([row]);

    expect(h.dialogs).toHaveLength(0);
    expect(h.store.selected).toEqual([row]);
    expect(h.editor.loaded).toEqual([row]);
  });

  it('THE MECHANISM: while the guard is up, the store is still not written — the click has rendered nothing yet (probe case A)', () => {
    const h = makeHarness({ dirty: true });
    const previousRow = h.rows[0]!;
    const tickedRow = h.rows[2]!;
    h.store.selectRow(previousRow);

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onTableSelection([tickedRow]);

    // the dialog is open ...
    expect(h.dialogs).toHaveLength(1);
    // ... and the selection the table RENDERS from is still the old one: the tick the user clicked is not
    // in it, so QTable draws the old tick and not the new one. Not writing IS the un-tick.
    expect(h.store.selected).toEqual([previousRow]);
    expect(h.store.selected).not.toContain(tickedRow);
    expect(h.editor.loaded).toEqual([]);
  });

  it('Discard writes it and loads it', () => {
    const h = makeHarness({ dirty: true });
    const previousRow = h.rows[0]!;
    const tickedRow = h.rows[2]!;
    h.store.selectRow(previousRow);

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onTableSelection([tickedRow]);
    h.answer('ok');

    expect(h.store.selected).toEqual([tickedRow]);
    expect(h.editor.loaded).toEqual([tickedRow]);
  });

  it('Cancel leaves it unwritten and puts the PREVIOUS selection back (belt-and-braces, per probe case E)', () => {
    const h = makeHarness({ dirty: true });
    const previousRow = h.rows[0]!;
    const tickedRow = h.rows[2]!;
    h.store.selectRow(previousRow);

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onTableSelection([tickedRow]);
    h.answer('cancel');

    // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the guard's shipped
    // 'User rejected action due to unsaved changes.' line; the put-back stands pinned below.
    expect(logSpy).not.toHaveBeenCalled();
    expect(h.store.selected).toEqual([previousRow]);
    // the row object itself, not a copy of it (toRaw: Pinia hands out reactive proxies, gotcha G48). QTable
    // matches by row key (probe case D), but D-2's deep watcher needs the row the table already renders.
    expect(toRaw(h.store.selected[0])).toBe(previousRow);
    expect(h.editor.loaded).toEqual([]);
  });

  it('the tick path is the one that HAS something to undo: it passes onDiscardRejected, the row path does not', () => {
    const h = makeHarness({ dirty: true });
    const selection = useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port });

    selection.onRowClick({} as Event, h.rows[0]!, 0);
    selection.onTableSelection([h.rows[1]!]);

    const rowCall = h.guardCalls[0]!;
    const tickCall = h.guardCalls[1]!;

    expect(rowCall.options).toBeUndefined();
    expect(typeof tickCall.options!.onDiscardRejected).toBe('function');
  });

  it('the previous selection is captured BEFORE the guard runs, not when Cancel happens (the write lives inside the action)', () => {
    const h = makeHarness({ dirty: true });
    const previousRow = h.rows[0]!;
    h.store.selectRow(previousRow);

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onTableSelection([h.rows[1]!]);

    // nothing has been written, so the value captured up front is still the value that must come back
    expect(h.store.selected).toEqual([previousRow]);

    h.answer('cancel');

    expect(h.store.selected).toEqual([previousRow]);
  });

  it('a selection whose id the table has no row for writes the selection and loads NOTHING (probe case C renders nothing; a look-alike would break D-2)', () => {
    const h = makeHarness();
    const ghost = note('ghost', { content: 'not a row of this table' });

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onTableSelection([ghost]);

    expect(h.store.selected).toEqual([ghost]);
    expect(h.editor.loaded).toEqual([]);
    expect(warnSpy).toHaveBeenCalledWith('onTableSelection - no row for the selected id, nothing to load:', 'ghost');
  });

  it('loads THE ROW the table renders, not the payload copy (probe case D: the match is by row key, the identity is what matters)', () => {
    const h = makeHarness();
    const storeRow = h.store.findRow('n-2')!;
    const sameIdDifferentObject = note('n-2', { content: 'as it came back from the emit' });

    expect(sameIdDifferentObject).not.toBe(storeRow);

    useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port }).onTableSelection([
      sameIdDifferentObject,
    ]);

    expect(h.editor.loaded).toEqual([storeRow]);
    expect(toRaw(h.store.selected[0])).toBe(sameIdDifferentObject);
  });

  it('asks the dirty check once per call, on both paths (the guard is asked, not consulted twice)', () => {
    const h = makeHarness({ dirty: false });
    const selection = useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port });

    selection.onRowClick({} as Event, h.rows[0]!, 0);
    selection.onTableSelection([h.rows[1]!]);
    selection.onTableSelection([]);

    expect(h.guardCalls).toHaveLength(2); // the empty payload never reaches it
    expect(h.dirtyChecks()).toBe(2);
  });

  it('the un-tick half works after a Discard, without ever asking again (nothing is dirty once the note is loaded)', () => {
    const h = makeHarness({ dirty: true });
    const selection = useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port });

    selection.onTableSelection([h.rows[1]!]);
    h.answer('ok');
    selection.onTableSelection([]);

    expect(h.store.selected).toEqual([]);
    expect(h.dialogs).toHaveLength(1); // the one Discard dialog, and nothing for the un-tick
  });
});

/* ------------------------------------------------------------------ *
 * Both paths share the one guard copy (the P4.5 merge, re-pinned from the fourth path).
 * ------------------------------------------------------------------ */

describe('one guard, four paths', () => {
  it('the dialog both paths raise is the single copy, spelled once (in useUnsavedChangesGuard.ts)', () => {
    const h = makeHarness({ dirty: true });
    const selection = useNoteRowSelection({ notesStore: h.store, guard: h.guard, editor: h.editor.port });

    selection.onRowClick({} as Event, h.rows[0]!, 0);
    h.answer('cancel');
    selection.onTableSelection([h.rows[1]!]);

    expect(h.dialogs).toHaveLength(2);
    expect(h.dialogs[0]).toEqual(h.dialogs[1]);
    expect(h.dialogs[0]!.message).toBe('You have unsaved changes. Do you want to discard them?');
  });
});
