<template>
  <!-- THE FOLDER HALF OF THE HISTORY DIALOG's body (Piece B, 2026-10-25). -->
  <div class="row">
    <div class="col-6">
      <q-table
        dense
        flat
        :rows="folderHistoryEntries"
        :columns="folderHistoryColumns"
        row-key="id"
        selection="single"
        :selected="selectedFolderHistoryEntry"
        @update:selected="onFolderHistorySelected"
        @row-click="onRowFolderHistorySelect"
        :rows-number="folderHistoryTotal"
        :pagination="folderHistoryPagination"
        :rows-per-page-options="[folderHistoryPagination.rowsPerPage]"
        @update:pagination="onFolderHistoryPagination"
        @request="onFolderHistoryRequest"
      >
        <template v-slot:body-cell-active="props">
          <!-- The flag says a WORD instead of `true` / `false` (ask 23 and ask 24, 2026-10-28) via the helper the
               panel's state file exports -- the same two words the tree and the notes table print. The column's
               `field` still hands over the boolean; since P5.10 no column of this table is sortable (reason in
               ./useFolderHistoryPanel.ts's header). -->
          <q-td>{{ folderHistoryActiveWords(props.row.active) }}</q-td>
        </template>
        <template v-slot:body-cell-createDate="props">
          <q-td>
            <!-- The SAME formatter the note table's own cell calls, in the file both cells read
                 (./formatHistoryDate.ts): the ruling in docs/P5-PLAN.md section 3 fixes the date text - a day, a
                 space, a clock time to the second on this machine's clock, 1970-01-01 00:00:00 for an empty value.
                 The D-18 rejections (docs/P4-LOG.md sec 4: no popup, no hover attribute, no second formatter) apply
                 exactly as to the note table. The cell is a real `<q-td>` for the measured reason that file names:
                 QTable puts a body-cell slot's own nodes straight into the row. -->
            {{ formatDetailDate(props.row.createDate) }}
          </q-td>
        </template>
      </q-table>
    </div>

    <div class="col-6">
      <q-card flat bordered class="full-width q-pa-sm">
        <!-- THE RIGHT-HAND PANE, plain text per option (1) of the ruling on this piece: a saved folder state has
             nothing to preview - the answer carries a name, a parent, a date, an active flag, the operation that
             wrote the row and the link to the row that replaced it, and no text - so the pane prints those stored
             values instead of feeding an editor. No preview editor is built or mounted here: neither this file nor
             ./useFolderHistoryPanel.ts imports ./useHistoryPreview.ts. -->
        <pre class="folder-history-text">{{ selectedFolderHistoryText }}</pre>
      </q-card>
    </div>
  </div>

  <!-- THE DIALOG'S OWN NETWORK ERROR, the same component the note half renders: ./useFolderHistoryPanel.ts owns
       its own message and its own flag, exactly as ./useHistoryPanel.ts owns the note half's. -->
  <NetworkErrorDialog v-model="networkErrorDialogVisible" :message="networkErrorDialogMessage" />
</template>

<script lang="ts">
/* This pane is the folder body the reused History dialog mounts. It is a NEW file rather than more markup inside
   `HistoryDialog.vue` for a measured reason: that dialog sat at 238 lines against this project's 250-line budget
   (decision D20), and the folder body - table, date cell, plain-text pane, network-error pair - did not fit the
   12 lines that were left. The rule for a file over budget is to split it, never to excuse it: `HistoryDialog.vue`
   keeps its shell, Close button, `History` title, note table and preview, and chooses which body to mount.

   WHY THE PANE READS THE TREE STORE, where the other dialogs of this view are fed a model prop instead. The folder
   this dialog is about is the tree's own selection, and `src/stores/treeStore.ts` is the single owner of that name
   (decision D26 rule 2: the pane READS the owner, it does not re-declare a copy). Passing it down through
   `BrowseOtherDialogs.vue` and `HistoryDialog.vue` would be four more lines in a file with twelve to spare, and
   the same exception was ruled once before: `src/features/ui/useMenu.ts` reaches `src/stores/session.ts` for the
   `Log out` entry. The guard that decides whether this dialog may open is NOT here: it is
   `./useHistory.ts`'s `showFolderHistory`.

   The state, the five columns, the single selection, the one request and the failure copy are in
   `./useFolderHistoryPanel.ts` - the twin of `./useHistoryPanel.ts` - and the date formatter is in
   `./formatHistoryDate.ts`, which `HistoryDialog.vue`'s own cell reads too. */
import { defineComponent, watch } from 'vue';
import { storeToRefs } from 'pinia';

import NetworkErrorDialog from '../../components/NetworkErrorDialog.vue';
import { useTreeStore } from '../../stores/treeStore';
import { formatDetailDate } from './formatHistoryDate';
import { folderHistoryActiveWords } from './historyActiveWords';
import { useFolderHistoryPanel } from './useFolderHistoryPanel';

export default defineComponent({
  name: 'FolderHistoryPane',
  components: { NetworkErrorDialog },

  props: {
    /** The dialog's own visibility, handed down by `HistoryDialog.vue`: the pane loads when it turns true, because
     *  `q-dialog` mounts its body when it opens and this pane is mounted by that body's `v-if`. */
    visible: { type: Boolean, required: true },
  },

  setup(props) {
    const treeStore = useTreeStore();
    const { selectedNode } = storeToRefs(treeStore);

    const {
      folderHistoryEntries,
      folderHistoryTotal,
      folderHistoryPagination,
      onFolderHistoryPagination,
      folderHistoryColumns,
      selectedFolderHistoryEntry,
      selectedFolderHistoryText,
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      loadFolderHistory,
      onRowFolderHistorySelect,
      onFolderHistorySelected,
    } = useFolderHistoryPanel({
      folder: selectedNode,
      // The tree's own index, read through its owner: an identifier in, the name back, the identifier itself when
      // the tree no longer holds that folder (a history row can name one the live tree does not have).
      folderLabelFor: (nodeId) => (nodeId ? (treeStore.index[nodeId]?.label ?? nodeId) : ''),
    });

    /* One folder per dialog, and the rows belong to that folder alone: `immediate` because a `q-dialog` mounts this
       body only once it is open, so `visible` is already true at mount and a watch without it would never fire. The
       state is not carried from one folder to the next: the panel's `loadFolderHistory` clears the rows, and the
       selection is cleared here for the same reason - a tick left over from the folder read before would print that
       folder's values beside this folder's table. What replaces it is a tick of this folder's own newest saved row,
       written by the panel when its answer lands (2026-10-26, the same change the note side took). */
    watch(
      () => props.visible,
      (visible) => {
        if (visible) {
          selectedFolderHistoryEntry.value = [];
          loadFolderHistory();
        }
      },
      { immediate: true },
    );

    /* THE PAGER'S OWN REQUEST (21 Nov 2026, ASK 261 option A, F53) -- the same half the note table got in
       ./HistoryDialog.vue: this pane's table is served by the same `useServerPage` page state. With a `rowsNumber`
       on the pagination object Quasar answers a nav press by calling `sendServerRequest` and returning
       (`table-pagination.js:92-95`), emitting `request` (`:66-77`) and NO `update:pagination` -- the binding this
       pane already carried answered 0 press. The page number goes to the owner that decides it,
       `useFolderHistoryPanel`'s `onFolderHistoryPagination`, and 0 decision is made in this file. `unknown` is the
       parameter because the vendor's shape is not this pane's to type. */
    function onFolderHistoryRequest(payload: unknown) {
      const request = payload as { pagination?: { page?: number } };

      onFolderHistoryPagination(request.pagination ?? {});
    }

    return {
      folderHistoryEntries,
      folderHistoryTotal,
      folderHistoryPagination,
      onFolderHistoryPagination,
      onFolderHistoryRequest,
      folderHistoryColumns,
      selectedFolderHistoryEntry,
      selectedFolderHistoryText,
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      onRowFolderHistorySelect,
      onFolderHistorySelected,
      formatDetailDate,
      folderHistoryActiveWords,
    };
  },
});
</script>

<style scoped>
/* The plain-text pane, set as text and not as markdown: no editor, no rendered HTML, no toolbar. `pre-wrap` so a
   long parent name or identifier wraps inside its own card instead of pushing the dialog wider - the failure mode
   the D-18 browser pass in docs/P4-LOG.md sec 4 rejected on the note side. */
.folder-history-text {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
  line-height: 1.6;
}
</style>
