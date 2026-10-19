import { ref, type Ref } from 'vue';

import type { Note } from '../../models/Note';

/**
 * P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row: `handleHistory`, `historyDialogVisible`, `showHistory`,
 * `closeDialogHistory` leave `Browse.vue`) — the half of the History feature `Browse.vue` owns: the dialog's
 * visibility, the rule about WHEN it may open, and the menu / layout command that asks for it. The dialog's own
 * state, its request and its preview are in `./useHistoryPanel.ts` + `./useHistoryPreview.ts`; the dialog
 * component itself moved to `features/history/HistoryDialog.vue`. A move: same `console` lines, same four
 * conditions, same order (`historyDialogVisible.value = true` before the log, as written).
 *
 * **The guard is the interesting part of this file, and it is load-bearing for `D-5`.** `showHistory` returns
 * without opening anything when the notes table has no selection — and since `P4.5a` (`0655fd5`) an un-tick is
 * reachable, so "select nothing, press History" is a real path a user takes. `docs/baseline/smoke-ui.md` step 12
 * records what must happen then: nothing loads, no dialog, no error. The `length > 1` arm is the same guard for
 * the multi-selection QTable could hand over — one note per history dialog, always.
 *
 * `handleHistory` keeps its name because the two layouts emit `@history` and `Browse.vue` binds it; the name is
 * also what `Browse.vue`'s `return { … }` still lists (gotcha G39's `TS18004` is what happens when a name the
 * template binds is dropped from that block).
 */
export interface HistoryDeps {
  /** The notes table's selection, read straight off `storeToRefs(notesStore)` in `Browse.vue` (`P4.4`): the ONE
   *  row a history dialog is allowed to describe. */
  selectedNote: Ref<Note[]>;
}

export function useHistory(deps: HistoryDeps) {
  const { selectedNote } = deps;

  const historyDialogVisible = ref(false);

  /** `Browse.vue`'s `showHistory`, body unchanged. */
  const showHistory = () => {
    if (
      selectedNote.value === undefined ||
      selectedNote.value === null ||
      selectedNote.value.length === 0 ||
      selectedNote.value.length > 1
    ) {
      return;
    }
    // Show dialog box
    historyDialogVisible.value = true;
    console.log('selectedNote = ' + JSON.stringify(selectedNote.value[0]));
  };

  const closeDialogHistory = () => {
    historyDialogVisible.value = false;
  };

  /** `Browse.vue`'s `handleHistory`, body unchanged: the Desktop/Mobile layout `@history` emit and nothing else. */
  const handleHistory = () => {
    console.log('History');
    showHistory();
  };

  return {
    historyDialogVisible,
    showHistory,
    closeDialogHistory,
    handleHistory,
  };
}
