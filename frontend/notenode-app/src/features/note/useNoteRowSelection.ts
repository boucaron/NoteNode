import { useNotesStore } from '../../stores/notesStore';
import type { Note } from '../../models/Note';
import type { NoteEditorPort } from './noteEditorPort';
import type { UnsavedChangesGuard } from './useUnsavedChangesGuard';

/**
 * `P4.5` (docs/P4-PLAN.md §E.1): the notes table's row path leaves `Browse.vue`, and both paths that open a
 * note live here — the P4.5 row requires the guard to wrap **both**.
 *
 * Why the two paths behave differently (measured in `quasar/src/components/`, not guessed):
 *  - **the row.** `QTable` puts its `onClick` on the `<tr>` (`QTable.js:553-557`) and only emits
 *    `rowClick`; a row click never toggles the checkbox by itself — `Browse.vue`'s handler is what writes
 *    `notesStore.selected`.
 *  - **the checkbox.** `QCheckbox` runs `stopAndPrevent(e)` (`use-checkbox.js:158-167`), so a tick does not
 *    bubble to the `<tr>`; what it emits is `update:selected` (`table-row-selection.js:54-62`). The layouts
 *    never bound that, so the checkbox half of D-5 was missing: **`P4.5a`** added it as its own commit
 *    because D18 forbids a fix riding inside a refactor commit.
 *
 * The Cancel half is pinned by the render probe (docs/P4-PLAN.md §F.6, `logs/probe-p45-qtable.txt`):
 *  - **case A.** The table renders its ticks from `props.selected` alone, so NOT writing the proposed
 *    selection IS the un-tick; the guard runs while the table still shows the old state.
 *  - **case E.** `QTable` keeps no selection state of its own, so `onDiscardRejected`'s write-back only
 *    makes the restored tick RENDER — the un-tick itself already happened by never writing.
 *  - **case D.** A different object with the same id still marks the row, so restoring by row key is
 *    sound. Row object identity matters elsewhere: D-2's `HistoryDialog` `{ deep: true }` watcher leans on
 *    it, and `notesStore.patchRow` mutates rows in place.
 */
export interface NoteRowSelectionDeps {
  /** The selection the row path writes; `QTable` renders its ticks from it (`table-row-selection.js:18-20`). */
  notesStore: ReturnType<typeof useNotesStore>;
  /** The `Unsaved Changes / Discard` guard the row path raises before opening another note. A row click never
   *  changed the selection by itself, so Cancel has nothing to undo. */
  guard: UnsavedChangesGuard;
  /** The editor half of opening a note (`src/features/note/noteEditorPort.ts`). */
  editor: NoteEditorPort;
}

export function useNoteRowSelection(deps: NoteRowSelectionDeps) {
  const { notesStore, guard, editor } = deps;

  /** Opening a note is always the same two writes: put the row's text in the editor, then make the table
   *  show it as selected — same order `Browse.vue`'s `applySelection` had. */
  const applySelection = (row: Note) => {
    editor.loadRowContent(row);
    notesStore.selectRow(row);
  };

  /** `Browse.vue`'s `onRowClick` (`P4.5`): same signature (QTable hands `(event, row, index)`), same guard in
   *  front of the same action. The search feature's `findAndSelectNode` calls it directly with a
   *  synthetic event. */
  const onRowClick = (_evt: Event, row: Note, _index: number) => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 2 debug console.log lines removed here; 0 behavior moved beyond the printing.

    guard(() => applySelection(row));
  };

  /** **`P4.5a`** — the checkbox path, D-5's missing half, fed by the layouts' `@update:selected` bindings
   *  (`update:selectedNote` up to `Browse.vue`'s `@update:selectedNote="onTableSelection($event)"`). The
   *  payload is Quasar's (`table-row-selection.js:54-62`): with `selection="single"` it is the added rows,
   *  or `[]` when the tick is removed. Two things follow, and they are the whole shape of this handler:
   *  - **an empty payload is an un-tick, not an action**: nobody has unsaved changes to lose by
   *    un-checking a box, so it writes straight through — a guard here would ask the user to discard their
   *    edits in order to deselect.
   *  - **a non-empty payload is an action, and the guard defers it.** `previous` is captured BEFORE the
   *    guard runs because the guard may run the action later (Discard) or never (Cancel); the write lives
   *    inside the action, which keeps the table showing the old selection while the dialog is up (probe
   *    case A). `onDiscardRejected` puts the old selection back so the render matches the store (case E).
   *
   * The row is resolved through `notesStore.findRow` rather than taken from the payload, the way the search
   * pick does (`Browse.vue`'s `findAndSelectNode`): a selection match is by row key (probe case D), and
   * opening a note must open **the row the table is rendering**, not a look-alike — that identity is what
   * `P4.fix-1` (D-2) depends on. A payload Quasar cannot have produced for `selection="single"` (no row for
   * that id at all) loads nothing rather than loading `undefined`.
   */
  const onTableSelection = (selection: Note[]) => {
    if (selection.length === 0) {
      notesStore.setSelected([]);
      return;
    }

    const previous = notesStore.selected;
    const row = notesStore.findRow(selection[0]?.id ?? null);

    guard(
      () => {
        notesStore.setSelected(selection);

        if (!row) {
          console.warn('onTableSelection - no row for the selected id, nothing to load:', selection[0]?.id);
          return;
        }

        editor.loadRowContent(row);
      },
      { onDiscardRejected: () => notesStore.setSelected(previous) },
    );
  };

  return {
    onRowClick,
    onTableSelection,
  };
}
