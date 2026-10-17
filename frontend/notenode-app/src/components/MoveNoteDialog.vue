<template>
  <q-dialog v-model="moveNoteDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">

      <q-card-section class="text-h6">
        Move Note
      </q-card-section>

      <q-card-section class="row items-center">
        <q-icon
          name="warning"
          size="42px"
          color="warning"
          class="q-mr-md"
        />

        <p>
          Please select the Node where you want to move this note.
        </p>
      </q-card-section>

      <q-card-section class="row items-center scroll">
        <q-tree
          ref="moveNoteTreeRef"
          :nodes="moveNoteTreeData"
          node-key="key"
          v-model:selected="moveNoteSelectedModel"
          @update:selected="onMoveNoteSelect"
          dense
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          dense
          size="md"
          flat
          label="Cancel"
          @click="cancelMoveNote"
        />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          label="Confirm"
          @click="confirmMoveNote"
        />
      </q-card-actions>

    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import {
  defineComponent,
  computed,
  PropType
} from 'vue'

import { QTreeNode } from 'quasar'

export default defineComponent({
  name: 'MoveNoteDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true
    },

    moveNoteTreeData: {
      type: Array as PropType<QTreeNode[]>,
      required: true
    },

    moveNoteSelectedKeys: {
      type: [Array, String] as PropType<any>,
      required: true
    }
  },

  emits: [
    'update:modelValue',
    'update:moveNoteSelectedKeys',
    'confirm',
    'cancel',
    'selected'
  ],

  setup(props, { emit }) {

    const moveNoteDialogVisible = computed({
      get: () => props.modelValue,
      set: (value: boolean) =>
        emit('update:modelValue', value)
    })

    // writable local for the parent's v-model:moveNoteSelectedKeys - it must not be named
    // like the prop, or the setup binding shadows the prop (vue/no-dupe-keys)
    const moveNoteSelectedModel = computed({
      get: () => props.moveNoteSelectedKeys,
      set: (value: any) =>
        emit('update:moveNoteSelectedKeys', value)
    })

    const onMoveNoteSelect = (key: any) => {
      emit('selected', key)
    }

    const cancelMoveNote = () => {
      emit('cancel')
      emit('update:modelValue', false)
    }

    const confirmMoveNote = () => {
      emit('confirm')
      emit('update:modelValue', false)
    }

    return {
      moveNoteDialogVisible,
      moveNoteSelectedModel,
      onMoveNoteSelect,
      cancelMoveNote,
      confirmMoveNote
    }
  }
})
</script>