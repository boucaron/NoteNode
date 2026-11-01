<template>
  <q-dialog v-model="newNoteDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6"> New Note </q-card-section>

      <q-card-section>
        <!-- 255 is not invented here: note.title is varchar(255) and P5.8 commit 4 put @Size(max = 255) on the
             request DTO, so the input refuses the character instead of letting a request be refused. -->
        <q-input v-model="newNoteInput" label="Title" filled maxlength="255" />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat label="Cancel" @click="cancelNewNote" />

        <q-btn dense size="md" flat color="primary" label="Confirm" @click="confirmNewNote" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, ref, toRef, watch } from 'vue';

export default defineComponent({
  name: 'NewNoteDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },
  },

  emits: ['update:modelValue', 'confirm', 'cancel'],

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
      cancelNewNote,
      confirmNewNote,
    };
  },
});
</script>
