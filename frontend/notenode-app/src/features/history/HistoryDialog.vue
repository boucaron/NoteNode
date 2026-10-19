<template>
  <!-- HISTORY -->
  <q-dialog v-model="historyDialogVisible">
    <q-card style="width: 90vw; max-width: 95vw">
      <q-card-section class="text-h6">History</q-card-section>

      <div class="row">
        <div class="col-3">
          <q-table
            dense
            flat
            :rows="historyEntries"
            :columns="noteHistoryColumns"
            row-key="id"
            selection="single"
            v-model:selected="selectedHistoryEntry"
            @row-click="onRowHistorySelect"
          >
            <template v-slot:body-cell-createDate="props">
              {{ formatShortDate(props.row.createDate) }}
            </template>
          </q-table>
        </div>

        <div class="col-9">
          <q-card flat bordered class="full-width q-pa-sm">
            <div id="vditorHistory"></div>
          </q-card>
        </div>
      </div>

      <q-card-actions align="right">
        <q-btn dense size="sm" flat label="Close" @click="closeDialogHistory" />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- NETWORK ERROR -->
  <NetworkErrorDialog v-model="networkErrorDialogVisible" :message="networkErrorDialogMessage" />
</template>

<script lang="ts">
/* P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row, `git mv` from src/components/): this dialog is now the RENDERER of
   the history feature. The state, the table column, the request and the network-error pair are in
   ./useHistoryPanel.ts; the preview editor (its own `new Vditor(…)`, its toolbar, its theme) is in
   ./useHistoryPreview.ts, which consumes `editorTheme()` from src/features/editor/vditorConfig.ts — the module
   P4.6 created. Not one binding in the template above changed, and this file's `return { … }` keeps every name
   the template reads, which is what keeps gotcha G39's `TS18004` from appearing here. The one `any` the lint
   gate still reported (`Browse.vue`'s attachment dialog) is cleared in the same commit, which is what lets
   `@typescript-eslint/no-explicit-any` become `error` (decision D9). */
import { defineComponent, toRef, PropType, watch } from 'vue';

import NetworkErrorDialog from '../../components/NetworkErrorDialog.vue';
import type { Note } from '../../models/Note';
import { useHistoryPanel } from './useHistoryPanel';
import { useHistoryPreview } from './useHistoryPreview';

export default defineComponent({
  name: 'HistoryDialog',
  components: {
    NetworkErrorDialog,
  },

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },
    selectedNote: {
      type: Array as PropType<Note[]>,
      required: true,
    },
    isDark: { type: Boolean, required: true },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const historyDialogVisible = toRef(props, 'modelValue');
    const selectedNote = toRef(props, 'selectedNote');
    const isDark = toRef(props, 'isDark');

    /* The preview editor, moved out verbatim (its options, its `after()` hook, its `console` lines). `isDark`
       is handed over as this dialog's own prop ref, so the one direction `stores/uiStore.ts` writes down stays
       intact: store -> `Browse.vue` -> this prop -> the preview (read-only from here). */
    const preview = useHistoryPreview({ isDark });
    const {
      vditorHistoryInstance,
      vditorHistoryContent,
      getVDitorHistoryContent,
      setVDitorHistoryContent,
      updateDarkMode,
      setPreviewContent,
    } = preview;

    const {
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      historyEntries,
      noteHistoryColumns,
      selectedHistoryEntry,
      loadHistory,
      onRowHistorySelect,
    } = useHistoryPanel({ selectedNote, preview });

    /* `HistoryDialog`'s own `formatShortDate`, kept verbatim instead of switching to src/utils/dateUtils.ts —
       the util the two layouts use. They are NOT the same function: for a falsy input the util returns `''`,
       this one evaluates `new Date(null)` and renders `1970-01-01`. Unifying them is a behaviour change, and a
       move commit is not where a behaviour change belongs (decision D18); the difference is recorded here so
       the next one can be taken on purpose. */
    const formatShortDate = (createDate: Date) => {
      const d = new Date(createDate);
      const dShort = d.toISOString().split('T')[0];
      return dShort;
    };

    const closeDialogHistory = () => {
      emit('update:modelValue', false);
    };

    /* The dialog opens -> load the history (and rebuild the preview 100 ms later). `loadHistory` is
       `useHistoryPanel`'s; `Browse.vue`'s `useHistory().showHistory` is what decided this could happen at all
       (nothing selected, or more than one row, and the dialog never opens). */
    watch(historyDialogVisible, (visible) => {
      if (visible) {
        loadHistory();
      }
    });

    watch(
      () => props.isDark,
      () => {
        updateDarkMode();
      },
    );

    /* D-2 fix (P4.fix-1), kept exactly as it shipped: the selection checkbox and the row click must converge on
       one path. Before this, only @row-click wrote the preview, so ticking the selection checkbox changed
       `selectedHistoryEntry` and left the preview showing the previous entry.
       `deep: true` is required: Quasar's QTable mutates the `selected` array in place (push/splice)
       and emits the *same* array reference, so a shallow watch on the ref never fires.
       `useHistory.test.ts` asserts this watcher is still here and still on `selectedHistoryEntry` — dropping it
       silently re-opens D-2 (docs/P4-LOG.md §1, `P4.fix-1` + `P4.5a`). The only word that changed below is
       `vditorHistoryInstance.value?.setValue(…)` -> `setPreviewContent(…)`, the preview composable's own name
       for the same `setValue` call. */
    watch(
      selectedHistoryEntry,
      (entries) => {
        const entry = entries.length > 0 ? entries[entries.length - 1] : undefined;
        if (entry !== undefined) {
          console.log('selectedHistoryEntry watcher -> preview');
          setPreviewContent(entry.content);
          updateDarkMode();
        }
      },
      { deep: true },
    );

    return {
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      historyEntries,
      noteHistoryColumns,
      vditorHistoryInstance,
      getVDitorHistoryContent,
      setVDitorHistoryContent,
      vditorHistoryContent,
      formatShortDate,
      selectedHistoryEntry,
      onRowHistorySelect,
      closeDialogHistory,
      historyDialogVisible,
      updateDarkMode,
    };
  },
});
</script>

<style scoped>
/* Dark mode customization for Vditor with your new trick */
.vditor--dark {
  /* --panel-background-color: #d1d1d1; */ /* Light gray background for better contrast */
  --panel-background-color: #2f363d; /* Very dark gray background - same color as editing */
}
</style>
