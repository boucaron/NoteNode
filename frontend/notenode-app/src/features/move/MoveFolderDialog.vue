<template>
  <q-dialog v-model="moveFolderDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">{{ msg('dialog.folder.move.label') }}</q-card-section>

      <q-card-section class="row items-center">
        <q-icon name="warning" size="42px" color="warning" class="q-mr-md" />

        <p>{{ msg('dialog.folder.moveTarget.copy') }}</p>
      </q-card-section>

      <q-card-section class="row items-center scroll">
        <q-tree :nodes="treeData" node-key="key" :selected="moveTargetKey" @update:selected="onTargetSelect" dense>
          <!-- THE SAME MARKING THE SIDEBAR RENDS, read from the same array (D-1) with the same slot
               `src/components/TreePanel.vue` uses and the same `folderStateLabel` `MoveNoteDialog.vue` grew on
               2026-10-27. It marks what is offered and decides NOTHING about the offer: this slot is a LABEL, and the
               refusal of a marked DESTINATION (your word of 2026-10-30, item 26's third open question) is written one
               level up, in `./useMoveFolderDialog.ts`'s `onMoveFolderTargetSelect` - which is why the struck-through row
               with its `Deleted` badge is still on the screen and still cannot be picked. The backend keeps its own
               marked-folder refusal too, for the case no markup can see: a target that was live when it was picked and
               was deleted by somebody else before the write arrived. No loop check and no root check is drawn here
               either - the owner of those rules is `NoteNodeMoveService`, and a guard written in two places is a guard
               that can disagree with itself. -->
          <template v-slot:default-header="scope">
            <div :class="folderLabel(scope.node.data) ? 'text-strike' : ''">
              {{ scope.node.label }}

              <q-badge v-if="folderLabel(scope.node.data)" color="grey-7" class="q-ml-xs vertical-middle">
                {{ folderLabel(scope.node.data) }}
              </q-badge>
            </div>
          </template>
        </q-tree>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.cancel.label')" @click="cancelMoveFolder" />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          :label="msg('common.button.confirm.label')"
          @click="confirmMoveFolder"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, computed, PropType } from 'vue';

import type { AppTreeNode } from '../../models/TreeNode';
import { folderStateLabel } from '../trash/trashLabels';
import { msg } from '../../i18n/messages';

/**
 * ITEM 26 (2026-10-30, docs/P5-PLAN.md section 2, your answer 4): the folder twin of `../note/MoveNoteDialog.vue`, and
 * its shape on purpose - the same `q-tree` over the SAME array the sidebar renders (`treeStore.roots`, D-1's single
 * model), the same one selected key, the same Cancel / Confirm pair, the same marking slot. What differs is the word on
 * the offer ("the folder to move this folder into", because a folder moves into a folder) and who owns the pick: the
 * target key this dialog is handed belongs to `./useMoveFolderDialog.ts`, not to `treeStore.moveTargetKey`, which is
 * the note move's pick and stays its own.
 *
 * NO STATE HERE. Every ref this markup reads is declared by the owner that hands it in, and this file renders: an owner
 * per name (D26 rule 2), the same rule `../node/DeleteNodeDialog.vue` and `BrowseNodeDialogs.vue` follow.
 */
export default defineComponent({
  name: 'MoveFolderDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },

    /** The SAME array the sidebar renders (`treeStore.roots`), not a copy of it (D-1). */
    treeData: {
      type: Array as PropType<AppTreeNode[]>,
      required: true,
    },

    /** One QTree node key, `null` when nothing is picked yet. */
    moveTargetKey: {
      type: String as PropType<string | null>,
      default: null,
    },
  },

  emits: ['update:modelValue', 'confirm', 'cancel', 'selected'],

  setup(props, { emit }) {
    const moveFolderDialogVisible = computed({
      get: () => props.modelValue,
      set: (value: boolean) => emit('update:modelValue', value),
    });

    /** The marked-folder label, the one thing that tells a soft deleted folder from a live one
     *  (`../trash/trashLabels.ts`, your word of 2026-10-27: the row's own `active`). `null` for a live folder, which is
     *  why an unmarked row prints no badge here either. */
    const folderLabel = (node: AppTreeNode['data']) => folderStateLabel(node);

    const onTargetSelect = (key: string | null) => {
      emit('selected', key ?? null);
    };

    const cancelMoveFolder = () => {
      emit('cancel');
      emit('update:modelValue', false);
    };

    const confirmMoveFolder = () => {
      emit('confirm');
      emit('update:modelValue', false);
    };

    return {
      moveFolderDialogVisible,
      onTargetSelect,
      cancelMoveFolder,
      confirmMoveFolder,
      folderLabel,
      // `R8.3` GROUP C (2026-11-07): heading, question and the two buttons are asked from `src/i18n/messages.ts` at
      // RENDER time, so the drawer's `Language` entry re-draws this dialog with no reload.
      msg,
    };
  },
});
</script>
