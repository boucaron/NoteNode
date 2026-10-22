<!--
  P4.collapse-2e (docs/P4-PLAN.md sec E.1, D25 shape B + D26 option 1 + the D-17 ruling): the three NODE dialogs
  leave `BrowseView.vue`'s template - measured 88-104 on the committed 731-line tree (New node 88-93, Delete node
  96, Rename node 99-104, 11 binding sites) - into this file, markup / attributes / order / comments moved with them.

  Same re-spelling `2c` recorded for the chrome and `2d` for the note dialogs: a bare name becomes `model.x`.
  `:title="newNodeInput"` becomes `:title="model.newNodeInput"` and `:title="renameNodeInput"` becomes
  `:title="model.renameNodeInput"` - the owners' own names, with no alias in between (`stores/treeStore.test.ts`'s
  `:title="renameNodeInput"` pin moves to `BrowseDialogs.test.ts` with the `model.` spelling, re-pointed not
  softened).

  ALL eleven members belong to ONE owner: `src/features/node/useNodeDialogs.ts` answers 14 names and this component
  is fed 11 of them - the three `handle*` openers stay in `BrowseView.vue`, where the 19 menu entries name them as
  thunks (`P4.1`'s idiom) and `useNodeDialogs.test.ts` reads the view's destructuring. Nothing here is declared a
  second time; `browseDialogModels.ts` is the boundary and this file is one side of it.

  NO setup body, no ref, no computed, no composable call, no Quasar tag: the moved markup (88-104) renders three
  dialog components and nothing else. The `confirm*` handlers are `async` where they are declared - `NewNodeDialog`'s
  empty-name path still `alert`s and returns before the write (`useNewNodeDialog.ts`, `P4.5b` deviation), and that
  behaviour belongs to the handler, not to this renderer.
-->
<template>
  <!-- NEW NODE -->
  <NewNodeDialog
    v-model="model.newNodeDialogVisible"
    :title="model.newNodeInput"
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
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';

import type { ReactiveBrowseNodeDialogModel } from '../features/browse/browseDialogModels';
import DeleteNodeDialog from '../features/node/DeleteNodeDialog.vue';
import NewNodeDialog from '../features/node/NewNodeDialog.vue';
import RenameNodeDialog from '../features/node/RenameNodeDialog.vue';

export default defineComponent({
  name: 'BrowseNodeDialogs',
  components: { NewNodeDialog, DeleteNodeDialog, RenameNodeDialog },
  props: {
    /** D25/D26: ONE prop, typed to THIS surface (D-17) - 11 members for 11 reads. */
    model: {
      type: Object as PropType<ReactiveBrowseNodeDialogModel>,
      required: true,
    },
  },
  // No `setup` body: an owner per name, and none of them is this file.
});
</script>
