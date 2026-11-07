<template>
  <q-dialog v-model="renameNodeDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">{{ msg('dialog.node.rename.label') }}</q-card-section>

      <q-card-section>
        <!-- 255 is not invented here: the rename writes notenode.name, varchar(255), and P5.8 commit 4 put
             @Size(max = 255) on the rename body too, so the input refuses the character before a request can fail. -->
        <q-input v-model="renameNodeInput" :label="msg('dialog.input.newName.label')" filled maxlength="255" />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.cancel.label')" @click="cancelNodeRename" />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          :label="msg('common.button.confirm.label')"
          @click="confirmNodeRename"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, ref, toRef, watch } from 'vue';
import { msg } from '../../i18n/messages';

export default defineComponent({
  name: 'RenameNodeDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },

    title: {
      type: String,
      default: '',
    },
  },

  emits: ['update:modelValue', 'confirm', 'cancel'],

  setup(props, { emit }) {
    const renameNodeDialogVisible = toRef(props, 'modelValue');

    const renameNodeInput = ref('');

    watch(
      () => props.modelValue,
      (visible) => {
        if (visible) {
          renameNodeInput.value = props.title ?? '';
        }
      },
    );

    const cancelNodeRename = () => {
      emit('cancel');
      emit('update:modelValue', false);
    };

    const confirmNodeRename = () => {
      const value = renameNodeInput.value.trim();

      if (!value) {
        return;
      }

      emit('confirm', value);
      emit('update:modelValue', false);
    };

    return {
      renameNodeDialogVisible,
      renameNodeInput,
      cancelNodeRename,
      confirmNodeRename,
      // `R8.3` GROUP C (2026-11-07): the heading, the input label and the two buttons are asked from
      // `src/i18n/messages.ts` at RENDER time, so the drawer's `Language` entry re-draws this dialog. `msg` is exposed
      // for that reason and no other.
      msg,
    };
  },
});
</script>
