<template>
  <q-dialog v-model="renameNodeDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">

      <q-card-section class="text-h6">
        Rename Node
      </q-card-section>

      <q-card-section>
        <q-input
          v-model="renameNodeInput"
          label="New Name"
          filled
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          dense
          size="md"
          flat
          label="Cancel"
          @click="cancelNodeRename"
        />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          label="Confirm"
          @click="confirmNodeRename"
        />
      </q-card-actions>

    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, ref, toRef, watch } from 'vue'

export default defineComponent({
  name: 'RenameNodeDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true
    },

    title: {
      type: String,
      default: ''
    }
  },

  emits: [
    'update:modelValue',
    'confirm',
    'cancel'
  ],

  setup(props, { emit }) {

    const renameNodeDialogVisible = toRef(props, 'modelValue')

    const renameNodeInput = ref('')

    watch(
      () => props.modelValue,
      (visible) => {
        if (visible) {
          renameNodeInput.value = props.title ?? ''
        }
      }
    )

    const cancelNodeRename = () => {
      emit('cancel')
      emit('update:modelValue', false)
    }

    const confirmNodeRename = () => {
      const value = renameNodeInput.value.trim()

      if (!value) {
        return
      }

      emit('confirm', value)
      emit('update:modelValue', false)
    }

    return {
      renameNodeDialogVisible,
      renameNodeInput,
      cancelNodeRename,
      confirmNodeRename
    }
  }
})
</script>