<template>
  <q-dialog v-model="moveNoteDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">{{ msg('dialog.note.move.label') }}</q-card-section>

      <q-card-section class="row items-center">
        <q-icon name="warning" size="42px" color="warning" class="q-mr-md" />

        <p>{{ msg('dialog.note.moveTarget.copy') }}</p>
      </q-card-section>

      <q-card-section class="row items-center scroll">
        <q-tree :nodes="treeData" node-key="key" :selected="moveTargetKey" @update:selected="onMoveTargetSelect" dense>
          <!-- THE SAME MARKING THE SIDEBAR RENDS (P5-PLAN.md item 22, closed 2026-10-27): one array (D-1) takes the
               same `default-header` slot `src/components/TreePanel.vue` uses. With no slot QTree prints
               `node.label` and nothing else (`getNodeMedia`, quasar `src/components/tree/QTree.js:1350-1355`),
               which is what made a soft deleted target here look exactly like a live one while the sidebar struck
               it and badged it `Deleted`. The marking reads the same `folderStateLabel`, on the same row flag, and
               decides NOTHING about the offer: the refusal of a marked destination (ruled 2026-10-30, this dialog
               2026-10-31) is `../browse/useBrowseTreeWiring.ts`'s `onMoveNoteSelect`, so the struck row with its
               `Deleted` badge stays on the screen and stays out of the pick. -->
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
        <q-btn dense size="md" flat :label="msg('common.button.cancel.label')" @click="cancelMoveNote" />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          :label="msg('common.button.confirm.label')"
          @click="confirmMoveNote"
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
 * P4.4 — the Move-note dialog reads **the sidebar's tree** (docs/P4-PLAN.md §E.1, the `P4.4` row: "this
 * is where D-1's second tree dies").
 *
 * D-1 (walk step 11), closed here: the `moveNoteTreeData` / `moveNoteNodeMap` copy this dialog was handed
 * came from the same `/notenodes/active` response but no node create/rename/delete patched it, so it kept
 * offering nodes that had just been deleted (`Node → Refresh` was the workaround). One model
 * (`src/stores/treeStore.ts`), one array, both trees: a deletion is a deletion everywhere or nowhere.
 *
 * D-9 (as `P4.fix-4` on the sidebar): the selection is ONE key, not the collection
 * `moveNoteSelectedKeys`. QTree builds its selected set as `[props.selected]` (`QTree.js:434`), so an array
 * key selected nothing; `:selected` + `@update:selected` is explicit in both trees.
 *
 * THE MARKING, AND ONLY THE MARKING (P5-PLAN.md item 22, ask 2 answer (a), 2026-10-27): D-1 made this
 * dialog read the sidebar's own array, so a marked folder showed here as pickable while only the sidebar
 * struck and badged it, and the same `default-header` slot closed that half. The refusal of a marked
 * destination is `../browse/useBrowseTreeWiring.ts`'s `onMoveNoteSelect` (ruled 2026-10-30, here
 * 2026-10-31) and, since 2026-10-31, the server's 409 with the service's own sentence: a folder live at the
 * pick can be marked before the request arrives, which no dialog could ever promise.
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

    /* One direction, one handler: the binding this replaced asked for `v-model:selected` AND
       `@update:selected` on the same event, so the pick reached the parent twice - through the writable
       computed and through the `selected` event. The store is the single place it lands now. */
    /** THE TREE'S WORD FOR ONE FOLDER: the sidebar's own `folderStateLabel`, the one thing that tells a soft
     *  deleted folder from a live one (`src/features/trash/trashLabels.ts`, ruling of 2026-10-27: the row's own
     *  `active`). `null` for a live folder, which is why an unmarked row prints no badge here either. */
    const folderLabel = (node: AppTreeNode['data']) => folderStateLabel(node);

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
      folderLabel,
      // R8.3 group C (2026-11-07): heading, question and both buttons are asked from `src/i18n/messages.ts` at
      // render time, so the drawer's `Language` entry re-draws this dialog with no reload.
      msg,
    };
  },
});
</script>
