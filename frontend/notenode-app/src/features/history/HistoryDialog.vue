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
            :selected="selectedHistoryEntry"
            @update:selected="onHistorySelected"
            @row-click="onRowHistorySelect"
          >
            <template v-slot:body-cell-createDate="props">
              <q-td>
                <!-- D-18 (2026-10-22, docs/P4-LOG.md sec 4): this cell now prints the timestamp to the SECOND, on
                     ONE line. What the history endpoint really sends is a NAIVE LOCAL value with microseconds and no
                     offset - e.g. 2025-04-01T23:29:46.085548 - and this cell re-prints that same value as
                     YYYY-MM-DD HH:MM:SS instead of throwing the time part away. History only: the two notes tables,
                     their date cells and their own hover attributes are untouched, and this cell gained NO hover
                     text and NO popup - the value is simply visible. How it got that shape is this step's own record:
                     a first attempt used Quasar's own popup, then the same popup moved to the right edge with an 8 px
                     offset, and this step's browser pass rejected BOTH, in the user's words: "the dialog is shrinking
                     and growing very quickly when the tooltip is selected", then "there is a scroll that is shown on
                     the right of the dialog nearly on the outside, really strange, it happens when the tooltip is
                     shown", then "This is worse actually, so we will have to revert back. It seems there is an
                     overflow that is propagated on the list and it affects the whole layout after, so the q-tooltip
                     was fine". The plain hover attribute the notes tables use was built after that and rejected by
                     the same pass ("It does not work"), so nothing of the popup family was committed and the value is
                     now shown in the open. The cell element around the text matters as validity, not as style: QTable
                     puts a body-cell slot's OWN nodes straight into the row (quasar QTable.js:500-513), so both the
                     old bare text this slot emitted and this wrapper need a real cell to live in - the shape candidate
                     D-14 measured and never fixed. Measured, not assumed AT THE D-18 STEP and re-pointed here by D-29
                     (candidate, phase P5, rung P5.0b, 2026-10-23): the short formatter THIS file used to keep - deleted
                     by its own cleanup commit, no longer in this file - shifted a naive value into UTC before cutting the
                     time off, so on this +0200 box a row written at 00:30 local read as the PREVIOUS DAY
                     (2025-04-01T00:30:00.085548 showed 2025-03-31); the formatter used here reads the local parts back
                     out and cannot shift the clock - which is why some rows' DAY changed at that step, named there
                     rather than left for a walk to notice. -->
                {{ formatDetailDate(props.row.createDate) }}
              </q-td>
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
   P4.6 created. Only one binding in the template above changed, and it is a FIX, not part of the move: D-13
   (docs/P4-LOG.md §4's defect list, user report 2026-10-19) replaced `v-model:selected` with `:selected` +
   `@update:selected` so the checkbox route goes through the panel's `onHistorySelected` instead of writing
   Quasar's payload straight onto the ref — see ./useHistoryPanel.ts's D-13 block for what each click now ends as.
   Not one other binding changed, and this file's `return { … }` keeps every name the template reads (one more,
   `onHistorySelected`), which is what keeps gotcha G39's `TS18004` from appearing here. The one `any` the lint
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
      onHistorySelected,
    } = useHistoryPanel({ selectedNote, preview });

    /* D-29 (candidate recorded by P4 at its tag close; phase P5; rung P5.0b, 2026-10-23): the dialog's OWN short
       formatter is DELETED in its own commit, which is what "cleanup candidate" means (decision D18 - a cleanup is not a
       licence to delete a shipped function inside somebody else's commit). Nothing in this file's markup ever called it:
       the date cell below prints the DETAILED formatter. What the deleted body did was `new Date(createDate)` followed by
       the UTC-round-trip reader and a cut at the date - the same round trip candidate D-28 is about in
       src/utils/dateUtils.ts, and this commit does NOT touch that file (D18 again: the fix and the cleanup are two
       commits, not one). Why this copy was ever kept beside the util is recorded in docs/P4-LOG.md sec 4.3 and
       docs/P5-LOG.md rather than restated here: the two were NOT the same function - for a falsy input the util answers
       `''` while this one evaluated `new Date(null)` and rendered `1970-01-01` - and unifying them is a behaviour change
       that this commit still does not make. What lands here is one declaration, its entry in the setup return block and
       the last writer of the UTC reader in this file; the declaration and the return entry go TOGETHER, because deleting
       one and leaving the other is exactly the TS18004 failure gotcha G39 records. */

    /* D-18 (docs/P4-LOG.md sec 4, 2026-10-22): the history cell's own DETAILED formatter, and after D-29 (2026-10-23)
       the ONLY formatter this file has. It prints what the endpoint sent, on the clock this box is on: a naive
       local date-time with no offset is parsed as LOCAL wall-clock time by the language itself (measured here, not
       assumed: the value above reads back as 23:29:46 on a +0200 box, while reading the same instant as UTC puts it
       2 h earlier), and the six parts are read back out of it instead of the instant being shifted to UTC and then
       cut. Every part is padded to two digits so the one line stays readable and sorts by string the way the naive
       value already does. Its falsy behaviour is the shipped one in kind: NO guard is added here either, so a row
       with nothing in the field prints 1970-01-01 plus the local midnight offset exactly as it printed 1970-01-01
       before - inventing a guard would be a behaviour change riding inside a display change (D18). It is not exported
       and it is not src/utils/dateUtils.ts. */
    const formatDetailDate = (createDate: Date) => {
      const d = new Date(createDate);
      const pad = (n: number) => String(n).padStart(2, '0');
      const day = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      const time = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      return day + ' ' + time;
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
       `deep: true` is required by the rule P4.fix-1 recorded: Quasar's QTable mutates the `selected` array in
       place (push/splice) and re-emits the same reference, so a shallow watch on the ref never fires.
       After D-13 this dialog's own writes replace the array, so the watcher also fires on identity — which makes
       `deep: true` belt-and-braces HERE, and it is kept anyway because it is the pinned P4.fix-1 rule and
       dropping it is how D-2 silently re-opens. `useHistory.test.ts` asserts it is still present, still on
       `selectedHistoryEntry`, still deep. The only word that changed below is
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
      formatDetailDate,
      selectedHistoryEntry,
      onRowHistorySelect,
      onHistorySelected,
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
