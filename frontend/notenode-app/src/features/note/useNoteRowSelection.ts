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
 * `P4.5` (this commit) moves the row path verbatim. **The checkbox path is `P4.5a`** — the separate commit
 * that closes **D-5**, because **D18** forbids a fix riding inside a refactor commit: the layouts never bound
 * `@update:selected` at all, so `onTableSelection` is added there together with the two bindings that feed
 * it and the `notesStore.test.ts` pin that used to hold the old, unfed bindings.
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
  const onRowClick = (_evt: Event, row: Note, index: number) => {
    console.log('onRowClick row =', row, 'index =', index);

    guard(() => applySelection(row));
  };

  return {
    onRowClick,
  };
}
