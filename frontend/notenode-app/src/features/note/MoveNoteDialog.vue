<template>
  <q-dialog v-model="moveNoteDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6"> Move Note </q-card-section>

      <q-card-section class="row items-center">
        <q-icon name="warning" size="42px" color="warning" class="q-mr-md" />

        <p>Please select the Node where you want to move this note.</p>
      </q-card-section>

      <q-card-section class="row items-center scroll">
        <q-tree
          :nodes="treeData"
          node-key="key"
          :selected="moveTargetKey"
          @update:selected="onMoveTargetSelect"
          dense
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat label="Cancel" @click="cancelMoveNote" />

        <q-btn dense size="md" flat color="primary" label="Confirm" @click="confirmMoveNote" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, computed, PropType } from 'vue';

import type { AppTreeNode } from '../../models/TreeNode';

/**
 * P4.4 — the Move-note dialog reads **the sidebar's tree** (docs/P4-PLAN.md §E.1, the `P4.4` row: "this
 * is where D-1's second tree dies").
 *
 * It used to be handed `moveNoteTreeData` / `moveNoteNodeMap`: a second copy of the tree that
 * `fetchNodeTrees()` built from the same `/notenodes/active` response and that node create/rename/delete
 * never patched. That is defect **D-1** (walk step 11) — the dialog kept offering nodes that had just been
 * deleted, and the workaround was `Node → Refresh`. There is now one model (`src/stores/treeStore.ts`) and
 * one array behind both trees, so a deletion is a deletion everywhere or nowhere.
 *
 * The selection is one key too. `moveNoteSelectedKeys` was the PrimeVue-era collection shape
 * (`v-model:moveNoteSelectedKeys`, then wrapped into `moveNoteSelectedModel` in P2), which is the same
 * mistake `P4.fix-4` fixed for the sidebar (D-9): QTree builds its selected set as `[props.selected]`
 * (`QTree.js:434`), so an array key selected nothing. `:selected` + `@update:selected` is now explicit in
 * both trees, and `Browse.vue` answers it on the store.
 */
export default defineComponent({
  name: 'MoveNoteDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },

    /** The SAME array the sidebar renders (`treeStore.roots`), not a copy of it. */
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
    const moveNoteDialogVisible = computed({
      get: () => props.modelValue,
      set: (value: boolean) => emit('update:modelValue', value),
    });

    /* One direction, one handler. The binding this replaces asked for two at once
       (`v-model:selected="moveNoteSelectedModel"` AND `@update:selected="onMoveNoteSelect"` on the same
       event), which is why the pick reached the parent twice through two different paths (the writable
       computed and the `selected` event). The store is the single place it lands now. */
    const onMoveTargetSelect = (key: string | null) => {
      emit('selected', key ?? null);
    };

    const cancelMoveNote = () => {
      emit('cancel');
      emit('update:modelValue', false);
    };

    const confirmMoveNote = () => {
      emit('confirm');
      emit('update:modelValue', false);
    };

    return {
      moveNoteDialogVisible,
      onMoveTargetSelect,
      cancelMoveNote,
      confirmMoveNote,
    };
  },
});
</script>
