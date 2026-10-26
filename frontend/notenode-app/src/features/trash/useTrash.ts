import { ref } from 'vue';

/**
 * THE TRASH DIALOG'S OPENING, written 2026-10-26 as the browser half of the recycle bin
 * (`docs/P5-PLAN.md` item 21, the ruling that opened it and the six rulings that answered it: (b)4 both kinds in two
 * entries, (c)1 two new list addresses, (d)1 a note still active under a marked folder IS trash, (e)1 the restore
 * refusal is shown as it arrives, (f) one entry in the `Node` menu and one in the `Note` menu).
 *
 * WHAT THIS FILE OWNS, and it is deliberately the smallest half: the dialog's one visibility flag and the one name
 * that says which kind of trash was asked for. The rows, their columns, the two requests and the restore itself are
 * in `./useTrashPanel.ts`, and the markup is in `./TrashDialog.vue`. That is the split `src/features/history/`
 * already shows - `useHistory.ts` owns the opening and nothing else while `useHistoryPanel.ts` /
 * `useFolderHistoryPanel.ts` own the reading - and it is the split the 250-line budget (decision D20) asks for rather
 * than a preference: the file that opened this dialog from the menu, `src/features/ui/menuGroups.ts`, was 241 lines
 * with 9 to spare and the two entries this ruling needs do not fit in 9, so the array was split first and the entries
 * came after.
 *
 * THERE IS NO GUARD HERE, and that is a measured difference from the two `History` entries this one sits beside.
 * `src/features/history/useHistory.ts` opens nothing when the notes table has no selection, and its
 * `showFolderHistory` opens nothing when the tree has no selection, because a saved-version dialog is about the thing
 * you picked. A trash is not. A marked folder is not in the tree at all - `src/stores/treeStore.ts` answers `null` for
 * a key that is no longer in the tree, which is exactly what marking a folder leaves behind - so a trash entry that
 * asked for a selection could never be reached from the thing it lists. Both entries therefore open their dialog with
 * no selection of any kind, and the two menu groups that carry them are the first entries in those groups that ignore
 * the selection. That was measured and written into the plan before it was built, not discovered afterwards.
 *
 * ONE DIALOG FOR BOTH KINDS, on ruling (b)4: two menu entries, one dialog, one flag, and `trashTarget` as the only
 * name that says which one was asked for - the same shape `historyTarget` gave the History dialog on 2026-10-25. It is
 * written here, at the only two places that can open this dialog, and nowhere else.
 */

/** Which trash `./TrashDialog.vue` was opened for. Spelled as a union so the dialog, the panel and the menu entry all
 *  read one spelling of the two kinds. */
export type TrashTarget = 'note' | 'node';

export function useTrash() {
  const trashDialogVisible = ref(false);
  const trashTarget = ref<TrashTarget>('note');

  /** The one writer of both names, called by the two openers below and by nothing else. */
  const showTrash = (target: TrashTarget) => {
    trashTarget.value = target;
    trashDialogVisible.value = true;
  };

  /** The `Note` menu group's entry. The name follows the shipped idiom of the other openers this page's menu calls
   *  (`handleHistory`, `handleNodeHistory`, `handleDeleteNote`): a `handle*` the composition's thunk calls, declared by
   *  the owner of the dialog it opens and never reached by a component's markup. */
  const handleNoteTrash = () => {
    console.log('Note Trash');
    showTrash('note');
  };

  /** The `Node` menu group's entry, its twin. */
  const handleNodeTrash = () => {
    console.log('Node Trash');
    showTrash('node');
  };

  /* No `closeDialogTrash` here, and it is a measured reason rather than an omission: the dialog's Close button is
     `v-close-popup`, the same one `src/components/NetworkErrorDialog.vue` uses, and `v-close-popup` writes
     `update:modelValue` through the `v-model` binding in `src/components/BrowseOtherDialogs.vue`, which lands on the
     ref this file declared. A second way to close the same flag would be a second owner of it (D26 rule 2). */
  return {
    trashDialogVisible,
    trashTarget,
    showTrash,
    handleNoteTrash,
    handleNodeTrash,
  };
}
