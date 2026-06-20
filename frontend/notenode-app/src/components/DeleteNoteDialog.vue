<template>
  <q-dialog v-model="deleteNoteDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">

      <q-card-section class="text-h6">
        Delete Note
      </q-card-section>

      <q-card-section class="row items-center">
        <q-icon
          name="warning"
          size="42px"
          color="warning"
          class="q-mr-md"
        />

        <p>
          Are you sure you want to delete this note?
          <br>
          You can undo this later.
        </p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          dense
          size="md"
          flat
          label="Cancel"
          @click="cancelDeleteNote"
        />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          label="Confirm"
          @click="confirmDeleteNote"
        />
      </q-card-actions>

    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, toRef } from 'vue'

export default defineComponent({
  name: 'DeleteNoteDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true
    }
  },

  emits: [
    'update:modelValue',
    'confirm',
    'cancel'
  ],

  setup(props, { emit }) {

    const deleteNoteDialogVisible = toRef(props, 'modelValue')

    const cancelDeleteNote = () => {
      emit('cancel')
      emit('update:modelValue', false)
    }

    const confirmDeleteNote = () => {
      emit('confirm')
      emit('update:modelValue', false)
    }

    return {
      deleteNoteDialogVisible,
      cancelDeleteNote,
      confirmDeleteNote
    }
  }
})
</script>