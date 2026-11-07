<template>
  <q-dialog v-model="newNoteDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">{{ msg('dialog.note.new.label') }}</q-card-section>

      <q-card-section>
        <!-- 255 is not invented here: note.title is varchar(255) and P5.8 commit 4 put @Size(max = 255) on the
             request DTO, so the input refuses the character instead of letting a request be refused. -->
        <q-input v-model="newNoteInput" :label="msg('common.title.label')" filled maxlength="255" />
      </q-card-section>

      <!-- D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES"): THE PICKER, and the same three names the
           two move dialogs are drawn from - a tree array, one picked key, one select route. `treeData` is the VERY array the
           sidebar renders (`treeStore.roots`, D-1): this dialog builds no second tree and owns no copy of one, so the row it
           highlights and the row the create is filed under are the same row by construction. The key is `newNoteParentKey`,
           which `../useNoteNewAndDeleteDialogs.ts` pre-fills from the sidebar's selection when the dialog opens, so a user
           who touches nothing gets the folder they have always got. NO STATE HERE (D26 rule 2): this markup declares no ref,
           it renders the owner's. -->
      <q-card-section class="row items-center scroll">
        <p class="q-mb-sm">{{ msg('dialog.note.newParent.copy') }}</p>

        <q-tree
          :nodes="treeData"
          node-key="key"
          :selected="newNoteParentKey"
          @update:selected="onNewNoteParentSelect"
          dense
        >
          <!-- THE SAME MARKING the sidebar and both move dialogs render, read from the same array with the same slot and the
               same `folderStateLabel` (`../trash/trashLabels.ts`). It is a LABEL and decides nothing about the offer: the
               refusal of a folder the delete marked is asked one level up, in `confirmNewNote`, by the sentence this
               application already answers (`This folder is deleted and cannot hold a new note: restore it, or choose another
               one.`), which is why the struck row with its `Deleted` badge stays on the screen and still gets its sentence
               rather than a silent substitution. One account of the rule, one place that refuses (D26 rule 2). -->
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
        <q-btn dense size="md" flat :label="msg('common.button.cancel.label')" @click="cancelNewNote" />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          :label="msg('common.button.confirm.label')"
          @click="confirmNewNote"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, ref, toRef, watch, type PropType } from 'vue';

import type { AppTreeNode } from '../../models/TreeNode';
import { folderStateLabel } from '../trash/trashLabels';
import { msg } from '../../i18n/messages';

/**
 * D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES" to "should the SPA get a folder picker inside the
 * New-note (and New-node) dialog"): this dialog gained the picker the two MOVE dialogs have always had - the same `q-tree`
 * over the SAME array the sidebar renders, the same struck-through `Deleted` badge slot, the same one picked key and one
 * select route - and it keeps everything it was. The title input and its 255, the Cancel / Confirm pair, the
 * reset-on-open watch and the `confirm` emit are `P4`'s shape, moved nowhere; what is new is that the dialog can now say
 * WHERE the note goes as well as what it is called.
 *
 * It is a RENDERER, not an owner (D26 rule 2, the rule `../move/MoveFolderDialog.vue` and `../node/DeleteNodeDialog.vue`
 * follow): no ref is declared here, no state is created here, and every name the template reads was declared by the file
 * that hands it in - `newNoteDialogVisible` / `newNoteParentKey` / `onNewNoteParentSelect` are
 * `../useNoteNewAndDeleteDialogs.ts`'s and `treeData` is `src/stores/treeStore.ts`'s (D-1). It issues no request and imports
 * no client: `folderStateLabel` is a label, the only thing this file asks of another module.
 */
export default defineComponent({
  name: 'NewNoteDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },

    /** The SAME array the sidebar renders, not a copy of it (`treeStore.roots`, D-1) - the ref both move dialogs carry too. */
    treeData: {
      type: Array as PropType<AppTreeNode[]>,
      required: true,
    },

    /** One QTree node key, `null` when nothing is picked yet - THIS dialog's own pick, pre-filled by its owner. */
    newNoteParentKey: {
      type: String as PropType<string | null>,
      default: null,
    },
  },

  emits: ['update:modelValue', 'confirm', 'cancel', 'selected'],

  setup(props, { emit }) {
    /* -----------------------
      dialog visibility
    ------------------------ */
    const newNoteDialogVisible = toRef(props, 'modelValue');

    /* -----------------------
      input state
    ------------------------ */
    const newNoteInput = ref<string>('');

    /* reset input when opening */
    watch(
      () => props.modelValue,
      (visible: boolean) => {
        if (visible) {
          newNoteInput.value = '';
        }
      },
    );

    /* -----------------------
      actions
    ------------------------ */
    /** D3: the picker's emit, and nothing else - the refusal of what is offered belongs to the owner (see the template). */
    const onNewNoteParentSelect = (key: string | null) => {
      emit('selected', key ?? null);
    };

    const cancelNewNote = () => {
      emit('update:modelValue', false);
    };

    const confirmNewNote = () => {
      emit('confirm', newNoteInput.value);
      emit('update:modelValue', false);
    };

    return {
      newNoteDialogVisible,
      newNoteInput,
      onNewNoteParentSelect,
      /** The marked-folder label, the one thing that tells a soft deleted folder from a live one (`../trash/trashLabels.ts`,
       *  read off the row's own `active`), `null` for a live folder - which is why an unmarked row prints no badge here. */
      folderLabel: (node: AppTreeNode['data']) => folderStateLabel(node),
      cancelNewNote,
      confirmNewNote,
      /** `R8.3` GROUP C (2026-11-07): every word this markup shows is asked from `src/i18n/messages.ts` at RENDER time,
       *  so the drawer's `Language` entry re-draws this dialog's heading, its input label, its question and its two
       *  buttons with no reload. `msg` is exposed for that reason and for no other. */
      msg,
    };
  },
});
</script>
