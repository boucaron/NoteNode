<!--
  P4.collapse-2e (docs/P4-PLAN.md sec E.1, D25 shape B + D26 option 1 + the D-17 ruling): the three NODE dialogs
  leave `BrowseView.vue`'s template - measured 88-104 on the committed 731-line tree (New node 88-93, Delete node
  96, Rename node 99-104, 11 binding sites) - into this file, markup / attributes / order / comments moved with them.

  Same re-spelling `2c` recorded for the chrome and `2d` for the note dialogs: a bare name becomes `model.x`.
  `:title="newNodeInput"` becomes `:title="model.newNodeInput"` and `:title="renameNodeInput"` becomes
  `:title="model.renameNodeInput"` - the owners' own names, with no alias in between (`stores/treeStore.test.ts`'s
  `:title="renameNodeInput"` pin moves to `BrowseDialogs.test.ts` with the `model.` spelling, re-pointed not
  softened).

  ALL SEVENTEEN members belong to TWO owners: eleven to `src/features/node/useNodeDialogs.ts` and six to
  `src/features/move/useMoveFolderDialog.ts` (2026-10-30, docs/P5-PLAN.md section 2 item 26, your answer 4 - the folder move
  got its own file so the two band files would not grow). The openers stay in the composition, where the menu thunks name
  them (`P4.1`'s idiom) and each owner's own test file reads them. Nothing here is declared a
  second time; `browseDialogModels.ts` is the boundary and this file is one side of it - and `treeData` crosses that
  boundary twice, once for each move dialog, because both dialogs render the ONE array the sidebar renders (D-1).

  **RE-POINTED 2026-11-02 by D3** (docs/P5.1-PLAN.md section 29's queue, your word "YES"): SEVENTEEN became NINETEEN and the
  owners are still TWO - the two new members (`newNodeParentKey`, `onNewNodeParentSelect`) belong to
  `src/features/node/useNodeDialogs.ts`, which is the composer of the half that owns the New node dialog
  (`src/features/node/useNewNodeDialog.ts` declares them, `useNodeDialogs.ts` merges them through). And `treeData` crosses
  the boundary THREE times now, not twice: both move dialogs AND the New node dialog's picker render the ONE array the two
  layouts render (D-1), which is why this group's 19 members are read 20 times - `BrowseDialogs.test.ts` pins both numbers.

  NO setup body, no ref, no computed, no composable call, no Quasar tag: the moved markup (88-104) renders four dialog
  components and nothing else. The `confirm*` handlers are `async` where they are declared - `NewNodeDialog`'s
  empty-name path still `alert`s and returns before the write (`useNewNodeDialog.ts`, `P4.5b` deviation), and the Move
  folder confirm awaits the write and the tree re-read before it closes (`useMoveFolderDialog.ts`, item 26) - that
  behaviour belongs to the handler, not to this renderer.
-->
<template>
  <!-- NEW NODE (D3, 2026-11-02, your word "YES"): the picker's three names join the four this tag used to carry - the tree
       array (the SAME ref both move dialogs render, `treeStore.roots`, D-1) and this dialog's own picked key and select
       route, both owned by `src/features/node/useNewNodeDialog.ts`. An EMPTY picker is not a gap in the wiring: on this
       dialog it is a ROOT (docs/P5.1-PLAN.md section 21 item 2). -->
  <NewNodeDialog
    v-model="model.newNodeDialogVisible"
    :title="model.newNodeInput"
    :tree-data="model.treeData"
    :new-node-parent-key="model.newNodeParentKey"
    @selected="model.onNewNodeParentSelect"
    @confirm="model.confirmNewNode"
    @cancel="model.cancelNewNode"
  />

  <!-- DELETE NODE -->
  <DeleteNodeDialog
    v-model="model.deleteNodeDialogVisible"
    @confirm="model.confirmDeleteNode"
    @cancel="model.cancelDeleteNode"
  />

  <!-- RENAME NODE -->
  <RenameNodeDialog
    v-model="model.renameNodeDialogVisible"
    :title="model.renameNodeInput"
    @confirm="model.confirmNodeRename"
    @cancel="model.cancelNodeRename"
  />

  <!-- MOVE FOLDER (2026-10-30, docs/P5-PLAN.md section 2 item 26, opened on your word "Start the folder move"). The folder
       twin of the note group's Move dialog: the same tree array the sidebar renders, this dialog's OWN picked key (not the
       note move's), no client-side loop guard and no client-side guard over the folder being MOVED - the backend refuses
       and its sentence is what the user reads - and one refusal this half does write: a folder the delete has marked is
       not accepted as the DESTINATION (`useMoveFolderDialog.ts`'s `onMoveFolderTargetSelect`, your word of 2026-10-30 on
       item 26's third open question). -->
  <MoveFolderDialog
    v-model="model.moveFolderDialogVisible"
    :tree-data="model.treeData"
    :move-target-key="model.moveFolderTargetKey"
    @selected="model.onMoveFolderTargetSelect"
    @confirm="model.confirmMoveFolder"
    @cancel="model.cancelMoveFolder"
  />
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';

import type { ReactiveBrowseNodeDialogModel } from '../features/browse/browseDialogModels';
import DeleteNodeDialog from '../features/node/DeleteNodeDialog.vue';
import NewNodeDialog from '../features/node/NewNodeDialog.vue';
import RenameNodeDialog from '../features/node/RenameNodeDialog.vue';
import MoveFolderDialog from '../features/move/MoveFolderDialog.vue';

export default defineComponent({
  name: 'BrowseNodeDialogs',
  components: { NewNodeDialog, DeleteNodeDialog, RenameNodeDialog, MoveFolderDialog },
  props: {
    /** D25/D26: ONE prop, typed to THIS surface (D-17) - 19 members for 20 reads (11 since `2e`, 6 more since item 26, 2
     *  more since D3 on 2026-11-02; the extra read is `treeData`, shared by three pickers - see the header). */
    model: {
      type: Object as PropType<ReactiveBrowseNodeDialogModel>,
      required: true,
    },
  },
  // No `setup` body: an owner per name, and none of them is this file.
});
</script>
