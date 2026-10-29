<template>
  <q-dialog v-model="model">
    <q-card style="width: 90vw; max-width: 95vw">
      <q-card-section class="text-h6"> Attachments and Uploads </q-card-section>

      <q-table
        :rows="attachments"
        :columns="attachmentsColumns"
        row-key="sha256Signature"
        :rows-per-page-options="[attachmentsPagination.rowsPerPage]"
        :rows-number="attachmentsTotal"
        :pagination="attachmentsPagination"
        @update:pagination="onPagination"
        selection="single"
        v-model:selected="selected"
        @row-click="onRowClick"
      >
        <template v-slot:body-cell-isDeleted="props">
          <q-chip :color="props.row.isDeleted ? 'negative' : 'positive'" text-color="white" dense>
            {{ props.row.isDeleted ? 'Yes' : 'No' }}
          </q-chip>
        </template>
      </q-table>

      <q-card-actions align="right">
        <q-btn dense size="md" flat label="Close" @click="onClose" />

        <q-btn dense size="md" flat color="primary" label="Insert" @click="onInsert" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, computed, PropType } from 'vue';
import type { QTableColumn } from 'quasar';
import type { NoteAttachment } from '../../models/NoteAttachment';

export default defineComponent({
  name: 'AttachmentDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },

    attachments: {
      type: Array as PropType<NoteAttachment[]>,
      required: true,
    },

    attachmentsColumns: {
      type: Array as PropType<QTableColumn[]>,
      required: true,
    },

    selectedAttachment: {
      type: Array as PropType<NoteAttachment[]>,
      required: true,
    },

    /* P5.10 (server-driven pagination): the count of the whole list and the page Quasar is shown, both handed up by
     * the owner that asks for the page (`../useAttachments.ts` via `model`). The `[10]` this table pinned its size
     * selector to is gone: a one-entry `rows-per-page-options` is Quasar's own way of drawing a pager with no size
     * selector, and the entry is the owner's number, not one written here. */
    attachmentsTotal: { type: Number, required: true },
    attachmentsPagination: {
      type: Object as PropType<{ page: number; rowsPerPage: number }>,
      required: true,
    },
  },

  emits: ['update:modelValue', 'update:selectedAttachment', 'row-click', 'close', 'insert', 'pagination'],

  setup(props, { emit }) {
    const model = computed({
      get: () => props.modelValue,
      set: (v: boolean) => emit('update:modelValue', v),
    });

    const selected = computed({
      get: () => props.selectedAttachment,
      set: (v) => emit('update:selectedAttachment', v),
    });

    const onRowClick = (_evt: Event, row: NoteAttachment) => {
      emit('row-click', row);
    };

    const onClose = () => {
      emit('close');
      emit('update:modelValue', false);
    };

    const onInsert = () => {
      emit('insert', props.selectedAttachment);
      emit('update:modelValue', false);
    };

    /* P5.10: Quasar's own pagination payload, handed up untouched - which page is wanted is decided by the owner that
     * asks for the page, exactly as this dialog decides nothing about the selection it relays. */
    const onPagination = (payload: { page?: number }) => {
      emit('pagination', payload);
    };

    return {
      model,
      selected,
      onRowClick,
      onClose,
      onInsert,
      onPagination,
    };
  },
});
</script>
