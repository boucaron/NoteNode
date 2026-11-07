<template>
  <q-dialog v-model="newNodeDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">{{ msg('dialog.node.new.label') }}</q-card-section>

      <q-card-section>
        <!-- 255 is not invented here: notenode.name is varchar(255) and P5.8 commit 4 put @Size(max = 255) on the
             node request DTO, so the input refuses the character instead of letting a request be refused. -->
        <q-input v-model="newNodeInput" :label="msg('common.title.label')" filled maxlength="255" />
      </q-card-section>

      <!-- D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES"): THE PICKER, the twin of the New note
           dialog's and of the two move dialogs' - a tree array, one picked key, one select route. `treeData` is the VERY
           array the sidebar renders (`treeStore.roots`, D-1): no second tree is built here and no copy is owned here, so the
           row highlighted in the dialog and the row the new folder is filed under are the same row by construction.
           `newNodeParentKey` may be EMPTY, and that is the root door this dialog must keep open (docs/P5.1-PLAN.md
           section 21 item 2): an empty picker is not "nothing chosen yet", it is "a root". NO STATE HERE (D26 rule 2). -->
      <q-card-section class="row items-center scroll">
        <p class="q-mb-sm">{{ msg('dialog.node.newParent.copy') }}</p>

        <q-tree
          :nodes="treeData"
          node-key="key"
          :selected="newNodeParentKey"
          @update:selected="onNewNodeParentSelect"
          dense
        >
          <!-- THE SAME MARKING the sidebar and both move dialogs render, from the same array, with the same
               `folderStateLabel` (`../trash/trashLabels.ts`). A LABEL, and it decides nothing about the offer: the refusal of
               a folder the delete marked is asked one level up, in `confirmNewNode`, by this application's own sentence
               (`This folder is deleted and cannot hold a new folder: restore it, or choose another one.`). Refusing the pick
               HERE would fall back to an empty picker, and on this dialog an empty picker is a ROOT - which is a different
               row from the one the user clicked for. So the struck row stays on the screen, the pick is recorded, and the
               confirm refuses it once (D26 rule 2). -->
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
        <q-btn dense size="md" flat :label="msg('common.button.cancel.label')" @click="cancelNewNode" />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          :label="msg('common.button.confirm.label')"
          @click="confirmNewNode"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, toRef, ref, watch, type PropType } from 'vue';

import type { AppTreeNode } from '../../models/TreeNode';
import { folderStateLabel } from '../trash/trashLabels';
import { msg } from '../../i18n/messages';

/**
 * D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES"): the folder twin of `../note/NewNoteDialog.vue`'
 * picker - the same `q-tree` over the SAME array the sidebar renders, the same struck-through `Deleted` badge, the same one
 * picked key and one select route - and the same rule about who owns what: this file is a RENDERER (D26 rule 2, the rule
 * `../move/MoveFolderDialog.vue` follows). It declares no ref and creates no state; `newNodeDialogVisible`,
 * `newNodeParentKey` and `onNewNodeParentSelect` belong to `../useNewNodeDialog.ts` and `treeData` to
 * `src/stores/treeStore.ts` (D-1). It issues no request and imports no client; `folderStateLabel` is a label. The title
 * input and its 255, the `title` prop and its reset-on-open watch, the Cancel / Confirm pair and its `cancel` emit are
 * `P4`'s shape, unmoved.
 *
 * THE ONE DIFFERENCE FROM THE NOTE TWIN, and it is the ruling rather than a detail: this picker is allowed to be EMPTY.
 * `newNodeParentKey = null` is what "nothing picked" means on this dialog, and what it means to the application is a ROOT
 * (docs/P5.1-PLAN.md section 21 item 2), which is why the line above the tree says so out loud.
 */
export default defineComponent({
  name: 'NewNodeDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },

    title: {
      type: String,
      default: '',
    },

    /** The SAME array the sidebar renders, not a copy of it (`treeStore.roots`, D-1) - the ref both move dialogs and the
     *  New note dialog's picker carry too. */
    treeData: {
      type: Array as PropType<AppTreeNode[]>,
      required: true,
    },

    /** One QTree node key; `null` is not a missing pick, it is a ROOT. Pre-filled by this dialog's owner. */
    newNodeParentKey: {
      type: String as PropType<string | null>,
      default: null,
    },
  },

  emits: ['update:modelValue', 'confirm', 'cancel', 'selected'],

  setup(props, { emit }) {
    const newNodeDialogVisible = toRef(props, 'modelValue');

    const newNodeInput = ref('');

    watch(
      () => props.modelValue,
      (visible) => {
        if (visible) {
          newNodeInput.value = props.title ?? '';
        }
      },
    );

    const cancelNewNode = () => {
      emit('update:modelValue', false);
      emit('cancel');
    };

    /** D3: the picker's emit, and nothing else - the refusal of what is offered belongs to the owner (see the template). */
    const onNewNodeParentSelect = (key: string | null) => {
      emit('selected', key ?? null);
    };

    const confirmNewNode = () => {
      emit('confirm', newNodeInput.value);
      emit('update:modelValue', false);
    };

    return {
      newNodeDialogVisible,
      newNodeInput,
      onNewNodeParentSelect,
      /** The marked-folder label, the one thing that tells a soft deleted folder from a live one
       *  (`../trash/trashLabels.ts`, the row's own `active`), `null` for a live folder - which is why an unmarked row prints
       *  no badge here either. */
      folderLabel: (node: AppTreeNode['data']) => folderStateLabel(node),
      cancelNewNode,
      confirmNewNode,
      /** `R8.3` GROUP C (2026-11-07): every word this markup shows is asked from `src/i18n/messages.ts` at RENDER time,
       *  so a press of the drawer's `Language` entry re-draws this dialog's heading, its input label, its question and
       *  its two buttons with no reload. `msg` is exposed for that reason and for no other. */
      msg,
    };
  },
});
</script>
