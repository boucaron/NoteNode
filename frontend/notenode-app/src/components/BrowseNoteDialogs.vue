<!--
  P4.collapse-2d (docs/P4-PLAN.md sec E.1, D25 shape B + D26 option 1 + the D-17 ruling): the four NOTE dialogs
  leave `BrowseView.vue`'s template - measured 63-85 on the committed 731-line tree (Rename 63-68, New 71, Delete
  74, Move 78-85, 15 binding sites) - into this file, markup, attributes, order and comments moved with them.

  THE ONE RE-SPELLING, said out loud the way `2c` said it for the chrome: every name the moved markup read bare now
  reads it off the one prop, `model.x`. `:title="renameInput"` becomes `:title="model.renameNoteInput"` - the OWNER's
  name, where `BrowseView.vue` carried the `renameNoteInput: renameInput` alias solely to spell the markup, and that
  alias leaves with the markup (the alias was markup's servant, not a name with an owner of its own).

  WHAT IS IN `model` and who owns it (D26 rule 2 - this component declares nothing): twelve names are
  `src/features/note/useNoteDialogs.ts`'s, `treeData` / `moveTargetKey` are `src/stores/treeStore.ts`'s - the very
  array both layouts render and the one key the Move dialog picks (D-1, closed in `P4.4`) - and `onMoveNoteSelect`
  is `src/features/browse/useBrowseTreeWiring.ts`'s. The interface that lists them is
  `src/features/browse/browseDialogModels.ts`; its 15 members are exactly the names this template reads, which is
  the whole content of the D-17 ruling.

  **RE-POINTED 2026-11-02 by D3** (docs/P5.1-PLAN.md section 29's queue, your word "YES"): 15 became 17 members and the
  markup reads `model.` EIGHTEEN times, not seventeen - because `treeData` is now read TWICE by this group (the New note
  dialog's picker and the Move note dialog's picker render the ONE array the two layouts render, which is D-1 holding, not
  a second tree being built). `BrowseDialogs.test.ts` pins 17 members, 17 sites and 18 reads, and says which two sites share
  one member. Two names joined this surface: `newNoteParentKey` and `onNewNoteParentSelect`, both declared by
  `src/features/note/useNoteNewAndDeleteDialogs.ts` - the note half's owner of the New note dialog, which is also the file
  that refuses a parent it cannot file under.

  NO Quasar tag is imported or registered here: measured, the moved markup (56-118 in the view) renders eleven
  dialog components and no Quasar tag of its own, so there is nothing for `@quasar/vite-plugin` to be told about.
  NO setup body, no ref, no computed, no composable call: this component owns no state and creates none. Its three
  `v-model` writes on the note dialogs' visibility are property writes on a `reactive` view, which decision D27's
  `shallowOnly` lets through app-wide while a prop reassignment still errors.
-->
<template>
  <!-- RENAME NOTE -->
  <RenameNoteDialog
    v-model="model.renameNoteDialogVisible"
    :title="model.renameNoteInput"
    @confirm="model.confirmNoteRename"
    @cancel="model.cancelNoteRename"
  />

  <!-- NEW NOTE -->
  <!-- NEW NOTE (D3, 2026-11-02, your word "YES"): the picker's three names join the four this tag used to carry - the tree
       array (the SAME ref the MOVE dialog below reads, `treeStore.roots`, D-1) and this dialog's own picked key and select
       route, both owned by `src/features/note/useNoteNewAndDeleteDialogs.ts`. -->
  <NewNoteDialog
    v-model="model.newNoteDialogVisible"
    :tree-data="model.treeData"
    :new-note-parent-key="model.newNoteParentKey"
    @selected="model.onNewNoteParentSelect"
    @confirm="model.confirmNewNote"
  />

  <!-- DELETE NOTE -->
  <DeleteNoteDialog
    v-model="model.deleteNoteDialogVisible"
    @confirm="model.confirmDeleteNote"
    @cancel="model.cancelDeleteNote"
  />

  <!-- MOVE NOTE (P4.4, closes D-1): `:tree-data` is the very array the two layouts render - one model,
       two views - and the picked node is one key on the tree store, not a second collection. -->
  <MoveNoteDialog
    v-model="model.moveNoteDialogVisible"
    :tree-data="model.treeData"
    :move-target-key="model.moveTargetKey"
    @selected="model.onMoveNoteSelect"
    @confirm="model.confirmMoveNote"
    @cancel="model.cancelMoveNote"
  />
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';

import type { ReactiveBrowseNoteDialogModel } from '../features/browse/browseDialogModels';
import DeleteNoteDialog from '../features/note/DeleteNoteDialog.vue';
import MoveNoteDialog from '../features/note/MoveNoteDialog.vue';
import NewNoteDialog from '../features/note/NewNoteDialog.vue';
import RenameNoteDialog from '../features/note/RenameNoteDialog.vue';

export default defineComponent({
  name: 'BrowseNoteDialogs',
  components: { RenameNoteDialog, NewNoteDialog, DeleteNoteDialog, MoveNoteDialog },
  props: {
    /** D25/D26: ONE prop, and (D-17) it is typed to THIS surface - 15 members, the 15 reads below, no more. A
     *  `model.` read of anything the interface does not list fails `vue-tsc`. */
    model: {
      type: Object as PropType<ReactiveBrowseNoteDialogModel>,
      required: true,
    },
  },
  // No `setup` body on purpose: every name the template reads was declared by another file, and the writes below
  // land on the refs those files own.
});
</script>
