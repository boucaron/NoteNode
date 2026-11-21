<template>
  <q-dialog v-model="model">
    <q-card style="width: 90vw; max-width: 95vw">
      <q-card-section class="text-h6">{{ msg('dialog.attachments.title.label') }}</q-card-section>

      <q-table
        :rows="attachments"
        :columns="attachmentsColumns"
        row-key="sha256Signature"
        :rows-per-page-options="[attachmentsPagination.rowsPerPage]"
        :rows-number="attachmentsTotal"
        :pagination="attachmentsPagination"
        @update:pagination="onPagination"
        @request="onRequest"
        selection="single"
        v-model:selected="selected"
        @row-click="onRowClick"
      >
        <template v-slot:body-cell-isDeleted="props">
          <q-chip :color="props.row.isDeleted ? 'negative' : 'positive'" text-color="white" dense>
            {{ props.row.isDeleted ? msg('common.yes.label') : msg('common.no.label') }}
          </q-chip>
        </template>
      </q-table>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.close.label')" @click="onClose" />

        <!-- P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): the switch between the note on screen's
             attachments and every attachment this application holds. The LABEL is what the OTHER list is - the button
             names the change it makes, not the state it is in - and it is drawn only when there is a note to switch
             away from (`scope === 'none'`, no note open, means the list is already the whole one and a control that
             changes nothing is a control that lies). The decision itself is `useAttachments.ts`'s: this file renders,
             it requests nothing and owns no state, which is the claim `useAttachments.test.ts` pins as source text. -->
        <q-btn
          v-if="scope !== 'none'"
          dense
          size="md"
          flat
          color="primary"
          :label="
            scope === 'note' ? msg('dialog.attachments.scopeAll.label') : msg('dialog.attachments.scopeNote.label')
          "
          @click="onScopeToggle"
        />

        <q-btn dense size="md" flat color="primary" :label="msg('common.button.insert.label')" @click="onInsert" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, computed, PropType } from 'vue';
import { msg } from '../../i18n/messages';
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
    /* P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): which list this table is showing - 'note' (the attachments
     * the note on screen links), 'all' (every attachment) or 'none' (no note open, so the whole list and no switch).
     * Read here, decided by `useAttachments.ts`, and re-emitted only as a request to change it. */
    attachmentsScope: {
      type: String as PropType<'note' | 'all' | 'none'>,
      required: true,
    },
  },

  emits: [
    'update:modelValue',
    'update:selectedAttachment',
    'row-click',
    'close',
    'insert',
    'pagination',
    'scope-toggle',
  ],

  setup(props, { emit }) {
    const model = computed({
      get: () => props.modelValue,
      set: (v: boolean) => emit('update:modelValue', v),
    });

    const selected = computed({
      get: () => props.selectedAttachment,
      set: (v) => emit('update:selectedAttachment', v),
    });

    /* The scope is read, never written here: a renderer that decided which list it was showing would be a second owner
     * of a decision `useAttachments.ts` already owns (D26 rule 2, the same rule this file's `selected` follows). */
    const scope = computed(() => props.attachmentsScope);

    const onScopeToggle = () => {
      emit('scope-toggle');
    };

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

    /* THE PAGER'S OWN REQUEST, RELAYED -- the same act and the same word (`ASK 261` answered VERBATIM "A", F53, 21 Nov
       2026). With `rowsNumber` on the pagination object (`src/features/table/useServerPage.ts`, sec 59) Quasar answers
       a nav press in server-side mode: `setPagination` calls `sendServerRequest` and RETURNS
       (`node_modules/quasar/src/components/table/table-pagination.js:92-95`), emitting `request` (`:66-77`) and NO
       `update:pagination` -- so the binding above answers 0 press. The page number is relayed on the SAME `pagination`
       emit the non-server-side shape already used, and the owner that decides the page (`useAttachments.ts`'s
       `onAttachmentPagination`, handed down through `BrowseOtherDialogs.vue`) is the one that receives it. As above:
       the page is taken, the rest of the payload is dropped, and `unknown` is the parameter because the vendor's shape
       is not this dialog's to type -- 0 decision is made here, which is what `useAttachments.test.ts` pins this file
       for. */
    const onRequest = (payload: unknown) => {
      const request = payload as { pagination?: { page?: number } };

      emit('pagination', request.pagination ?? {});
    };

    return {
      model,
      selected,
      scope,
      onRowClick,
      onClose,
      onInsert,
      onPagination,
      onRequest,
      onScopeToggle,
      // `R8.3` (2026-11-07, the owner's word "The dialogs are not done, do it"): the heading, the chip's two words, the
      // scope switch and both buttons are asked from `src/i18n/messages.ts` at RENDER time.
      msg,
    };
  },
});
</script>
