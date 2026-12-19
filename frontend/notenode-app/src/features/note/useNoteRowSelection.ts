import { useNotesStore } from '../../stores/notesStore';
import type { Note } from '../../models/Note';
import type { NoteEditorPort } from './noteEditorPort';
import type { UnsavedChangesGuard } from './useUnsavedChangesGuard';

/**
 * P4.5 — the notes table's **row** path leaves `Browse.vue` (`docs/P4-PLAN.md` §E.1, `P4.5` row: the guard
 * "must wrap **both** paths"). This file is where both of them live, because opening a note is one action
 * reached two different ways and `D-5` exists exactly because only one of them was ever written.
 *
 * The two paths, measured in `quasar/src/components/table/` rather than guessed:
 *
 *  - **the row.** `QTable.js:553-557` puts an `onClick` on the `<tr>` (only when the parent passed
 *    `onRowClick`, which is also how `@row-click` reaches it — `onRowClick` is a declared prop,
 *    `QTable.js:146`) and that handler does nothing but `emit('rowClick', evt, row, pageIndex)`. A row click
 *    therefore never toggles the checkbox by itself; `Browse.vue`'s handler is what ticks it, by writing
 *    `notesStore.selected`.
 *  - **the checkbox.** `QCheckbox` runs `stopAndPrevent(e)` in its own `onClick`
 *    (`quasar/src/components/checkbox/use-checkbox.js:158-167`), so a tick does **not** bubble to the
 *    `<tr>`: the row path never runs for it. What it does emit is `update:selected`
 *    (`table-row-selection.js:54-62`, `payload = singleSelection ? (added ? rows : []) : …`).
 *
 * `P4.5` moved the row path verbatim. **The checkbox path is `P4.5a`** — the separate commit that closes
 * **D-5**, because **D18** forbids a fix riding inside a refactor commit: the layouts never bound
 * `@update:selected` at all, so `onTableSelection` was added there together with the two bindings that feed
 * it and the `notesStore.test.ts` pin that used to hold the old, unfed bindings.
 *
 * Why the Cancel half of the tick path looks the way it does (`docs/P4-PLAN.md` §F.6 render probe,
 * `logs/probe-p45-qtable.txt`, seven cases measured on this installed Quasar):
 *  - **case A — the mechanism.** With `selection="single"`, `row-key="id"` and `selected=[]`, the tick a user
 *    clicked renders **nothing**: 0 `q-checkbox__inner--truthy`, 0 `<tr class="…selected…">`, all three
 *    `aria-checked="false"`. The table renders its ticks from `props.selected` alone, so **not writing the
 *    proposed selection IS the un-tick** — the guard runs while the table is still showing the old state.
 *  - **case E — belt-and-braces, not the mechanism.** With no `selected` prop at all (Quasar's own default
 *    `() => []`, `table-row-selection.js:9-12`) nothing is marked either: `QTable` keeps **no selection state
 *    of its own**. `onDiscardRejected` therefore writes the previous selection back, but that write-back is
 *    only what makes the restored tick *render*; the un-tick itself already happened by never writing.
 *  - **case D.** A different object with the same id still marks the row, so restoring the previous
 *    selection by row key is sound; the array identity does not matter, the row objects do (D-2's
 *    `HistoryDialog` `{ deep: true }` watcher leans on them, `notesStore.patchRow` mutates them in place).
 */
export interface NoteRowSelectionDeps {
  /** The selection the row path writes (`notesStore.selected` is what `QTable` renders its ticks from —
   *  `table-row-selection.js:18-20`, `new Set(props.selected.map(getRowKey))`). */
  notesStore: ReturnType<typeof useNotesStore>;
  /** `useUnsavedChangesGuard()`'s `guard`: the row path raises the `Unsaved Changes / Discard` dialog before
   *  it opens another note, and nothing has to be undone on Cancel because a row click never changed the
   *  selection by itself. */
  guard: UnsavedChangesGuard;
  /** The editor half of opening a note (`src/features/note/noteEditorPort.ts`). */
  editor: NoteEditorPort;
}

export function useNoteRowSelection(deps: NoteRowSelectionDeps) {
  const { notesStore, guard, editor } = deps;

  /** Opening a note is always the same two writes: put the row's text in the editor, then make the table show
   *  it as selected. Same order `Browse.vue`'s `applySelection` had. */
  const applySelection = (row: Note) => {
    editor.loadRowContent(row);
    notesStore.selectRow(row);
  };

  /** `Browse.vue`'s `onRowClick`, moved verbatim: same signature (QTable hands `(event, row, index)`), same
   *  log line, same guard in front of the same action. The search feature's `findAndSelectNode` calls it
   *  directly with a synthetic event, and `P4.5` keeps doing that through this one function. */
  const onRowClick = (_evt: Event, row: Note, _index: number) => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 2 debug console.log lines removed here; 0 behavior moved beyond the printing.

    guard(() => applySelection(row));
  };

  /** `P4.5a` — the checkbox path, **D-5**'s missing half. Fed by the `@update:selected` bindings the two
   *  layouts added on their `<q-table>`, which emit `update:selectedNote` up to `Browse.vue`'s
   *  `@update:selectedNote="onTableSelection($event)"`.
   *
   * The payload is Quasar's own (`table-row-selection.js:54-62`): with `selection="single"` it is the added
   * rows, or `[]` when the tick is removed. Two things follow, and they are the whole shape of this handler:
   *  - **an empty payload is an un-tick, not an action.** Nobody has unsaved changes to lose by un-checking a
   *    box, so it writes straight through — no guard, no dialog, nothing opened. A guard here would ask the
   *    user to discard their edits in order to *deselect*.
   *  - **a non-empty payload is an action, and the guard defers it.** `previous` is captured BEFORE the
   *    guard runs, because the guard may run the action later (on Discard) or never (on Cancel); the write
   *    lives inside the action, which is what keeps the table showing the old selection while the dialog is
   *    up (probe case A). `onDiscardRejected` puts the old selection back so the render matches the store
   *    (probe case E: the table keeps no state of its own).
   *
   * The row that gets loaded is resolved through `notesStore.findRow` rather than taken from the payload,
   * the same way the search pick does it (`Browse.vue`'s `findAndSelectNode`): a selection match is by row
   * key (probe case D), and opening a note must open **the row the table is rendering**, not a look-alike —
   * that identity is what `P4.fix-1` (D-2) depends on. A payload Quasar cannot have produced for
   * `selection="single"` (no row for that id at all) loads nothing rather than loading `undefined`.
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
