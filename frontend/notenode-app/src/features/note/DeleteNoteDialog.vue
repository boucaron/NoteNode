<template>
  <q-dialog v-model="deleteNoteDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6">{{ msg('dialog.note.delete.label') }}</q-card-section>

      <q-card-section class="row items-center">
        <q-icon name="warning" size="42px" color="warning" class="q-mr-md" />

        <p>
          {{ msg('dialog.note.deleteAsk.copy') }}
          <br />
          {{ msg('dialog.delete.undoLater.copy') }}
        </p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.cancel.label')" @click="cancelDeleteNote" />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          :label="msg('common.button.confirm.label')"
          @click="confirmDeleteNote"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, toRef } from 'vue';
import { msg } from '../../i18n/messages';

export default defineComponent({
  name: 'DeleteNoteDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },
  },

  emits: ['update:modelValue', 'confirm', 'cancel'],

  setup(props, { emit }) {
    const deleteNoteDialogVisible = toRef(props, 'modelValue');

    const cancelDeleteNote = () => {
      emit('cancel');
      emit('update:modelValue', false);
    };

    const confirmDeleteNote = () => {
      emit('confirm');
      emit('update:modelValue', false);
    };

    return {
      deleteNoteDialogVisible,
      cancelDeleteNote,
      confirmDeleteNote,
      // `R8.3` GROUP C (2026-11-07): the heading, the two sentences and the two buttons now come from
      // `src/i18n/messages.ts` at RENDER time -- asked, not spelled. `msg` is exposed for that reason alone.
      msg,
    };
  },
});
</script>
