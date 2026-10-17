<template>
  <q-dialog v-model="model">
    <q-card style="width: 90vw; max-width: 95vw;">

      <q-card-section class="text-h6">
        Attachments and Uploads
      </q-card-section>

      <q-table
        :rows="attachments"
        :columns="attachmentsColumns"
        row-key="sha256Signature"
        :rows-per-page-options="[10]"
        selection="single"
        v-model:selected="selected"
        @row-click="onRowClick"
      >
        <template v-slot:body-cell-isDeleted="props">
          <q-chip
            :color="props.row.isDeleted ? 'negative' : 'positive'"
            text-color="white"
            dense
          >
            {{ props.row.isDeleted ? 'Yes' : 'No' }}
          </q-chip>
        </template>
      </q-table>

      <q-card-actions align="right">
        <q-btn
          dense
          size="md"
          flat
          label="Close"
          @click="onClose"
        />

        <q-btn
          dense
          size="md"
          flat
          color="primary"
          label="Insert"
          @click="onInsert"
        />
      </q-card-actions>

    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, computed, PropType } from 'vue'
import type { QTableColumn } from 'quasar'
import type { NoteAttachment } from '../models/NoteAttachment'

export default defineComponent({
  name: 'AttachmentDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true
    },

    attachments: {
      type: Array as PropType<NoteAttachment[]>,
      required: true
    },

    attachmentsColumns: {
      type: Array as PropType<QTableColumn[]>,
      required: true
    },

    selectedAttachment: {
      type: Array as PropType<NoteAttachment[]>,
      required: true
    }
  },

  emits: [
    'update:modelValue',
    'update:selectedAttachment',
    'row-click',
    'close',
    'insert'
  ],

  setup(props, { emit }) {

    const model = computed({
      get: () => props.modelValue,
      set: (v: boolean) => emit('update:modelValue', v)
    })

    const selected = computed({
      get: () => props.selectedAttachment,
      set: (v) => emit('update:selectedAttachment', v)
    })

    const onRowClick = (_evt: Event, row: NoteAttachment) => {
      emit('row-click', row)
    }

    const onClose = () => {
      emit('close')
      emit('update:modelValue', false)
    }

    const onInsert = () => {
      emit('insert', props.selectedAttachment)
      emit('update:modelValue', false)
    }

    return {
      model,
      selected,
      onRowClick,
      onClose,
      onInsert
    }
  }
})
</script>