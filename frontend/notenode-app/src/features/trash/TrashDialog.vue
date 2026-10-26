<script setup lang="ts">
/**
 * THE TRASH DIALOG (2026-10-26, `docs/P5-PLAN.md` item 21, rulings (b)4, (d)1 and (e)1 - the user's word).
 *
 * ONE DIALOG, TWO BODIES, which is the shape the History dialog already carries: the `Node` menu's `Trash` entry and
 * the `Note` menu's `Trash` entry open this same component and `trashTarget` says which body to mount - the folder
 * table or the note table. Nothing else about the two openings differs, and nothing here decides which rows belong in
 * a trash: that is one query in `backend/` (`NoteRepository.findTrashNotes`) and the backend's filter on the folder
 * side.
 *
 * WHAT THIS FILE DOES NOT OWN: no state, no request, no column. Those are `./useTrashPanel.ts`'s, called here the way
 * `src/features/history/FolderHistoryPane.vue` calls `./useFolderHistoryPanel.ts` - a component mounting its own
 * feature panel rather than threading nine names through the browse page's dialog view. Only TWO names cross the
 * boundary from `src/features/browse/useBrowseDialogViews.ts`, both because the markup reads them: the visibility flag
 * and the target. That keeps `BrowseOtherDialogs.vue`'s surface 15 members to 17 rather than 15 to 24, which is the
 * D-17 ruling (a child's model prop is typed to what that child renders) doing its job instead of being worked around.
 *
 * THE REFUSAL LIVES IN THIS DIALOG, and that is ruling (e)1 read against what the app already has, measured before it
 * was written. The application has two error dialogs and neither of them is this refusal:
 *  - `src/components/NotAuthorizedDialog.vue` is the two-button dialog (Log out / Log in again), persistent, rendered
 *    by `src/App.vue`, and it opens only for the pair 403 AND the sentence \"Not authorized\" (`src/api/permissionRefusal.ts`).
 *    A restore refused because the folder above is still marked answers 409 with a different sentence, so that check
 *    does not recognise it and should not.
 *  - `src/components/NetworkErrorDialog.vue` is titled `Network Error` and is what the browse page shows when a request
 *    fails. A refusal is not a network failure: the server answered, and answered with a reason.
 * So the sentence is printed here, in the dialog that asked for the restore, exactly as `detail` carried it - the
 * ruling of 2026-10-25 that every refusal of this application speaks in one shape and keeps its own words. A failure
 * that gets no answer at all still goes to the panel's own network pair, rendered at the foot of this file.
 */
import { computed, toRef, watch } from 'vue';

import NetworkErrorDialog from '../../components/NetworkErrorDialog.vue';

import { formatDetailDate } from '../history/formatHistoryDate';
import { useTrashPanel } from './useTrashPanel';
import type { TrashTarget } from './useTrash';

const props = defineProps<{
  modelValue: boolean;
  /** Which trash this opening is for: `'node'` from the `Node` menu, `'note'` from the `Note` menu. */
  trashTarget: TrashTarget;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

const model = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const {
  trashNotes,
  trashFolders,
  noteTrashColumns,
  folderTrashColumns,
  restoreRefusal,
  networkErrorDialogVisible,
  networkErrorDialogMessage,
  loadTrash,
  restoreTrashNote,
  restoreTrashFolder,
  isNoteTrash,
} = useTrashPanel({ target: toRef(props, 'trashTarget') });

/* Re-read on every opening. A trash is a list of what the data looks like NOW - a restore in one opening must not be
   visible as a row in the next one - and the re-read is also what clears the refusal sentence a previous opening may
   have left on screen. `immediate` because `q-dialog` mounts its body only when it opens, the same reason
   `FolderHistoryPane.vue` writes it. */
watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      loadTrash();
    }
  },
  { immediate: true },
);
</script>

<template>
  <q-dialog v-model="model">
    <q-card style="width: 90vw; max-width: 95vw">
      <q-card-section class="text-h6">{{ isNoteTrash() ? 'Trash - notes' : 'Trash - folders' }}</q-card-section>

      <q-card-section>
        <!-- RULING (d)1, said in the dialog's own words so a row is not read as what it is not: the note list carries a
             note that is still active when the folder it hung under was marked, and the State column names that case.
             There is no purge and no delete-for-good button anywhere in this application, on the ruling of 2026-10-25:
             Restore marks a row active again and nothing else is offered here. -->
        <p v-if="isNoteTrash()">
          Notes a delete took out of sight. A note shown as \"Under a deleted folder\" is whole and was never marked
          itself - only the folder above it was - and bringing the folder back is what makes it reachable again.
        </p>
        <p v-else>
          Folders a delete took out of the tree. Bringing one back brings everything under it back, because the tree
          reaches a child only through a folder that is active.
        </p>
      </q-card-section>

      <!-- THE REFUSAL, ruling (e)1: the 409 is allowed to come back and is shown, in the server's own sentence. It is
           not worked around, not reordered by this file and not answered by a disabled button - the order is written in
           the sentence, and the sentence is printed here. -->
      <q-card-section v-if="restoreRefusal">
        <q-card flat bordered class="q-pa-sm">
          <p class="text-weight-medium">The restore was refused</p>
          <pre class="trash-refusal-text">{{ restoreRefusal }}</pre>
        </q-card>
      </q-card-section>

      <q-table
        v-if="isNoteTrash()"
        dense
        flat
        :rows="trashNotes"
        :columns="noteTrashColumns"
        row-key="id"
        :rows-per-page-options="[10]"
      >
        <!-- The SAME formatter both history tables print (`../history/formatHistoryDate.ts`): the ruling in
             docs/P5-PLAN.md section 3 fixes this application's dialog date text - a day, a space, a clock time to the
             second, read on this machine's clock, and 1970-01-01 00:00:00 for an empty value - and section 5 of the same
             file already names two date formatters that disagree. A third one written here would make the disagreement
             a pair, so the existing body is read and nothing new is invented. -->
        <template v-slot:body-cell-createDate="props">
          <q-td>{{ formatDetailDate(props.row.createDate) }}</q-td>
        </template>

        <template v-slot:body-cell-restore="props">
          <q-td>
            <q-btn dense flat size="sm" color="primary" label="Restore" @click="restoreTrashNote(props.row)" />
          </q-td>
        </template>
      </q-table>

      <q-table
        v-else
        dense
        flat
        :rows="trashFolders"
        :columns="folderTrashColumns"
        row-key="id"
        :rows-per-page-options="[10]"
      >
        <template v-slot:body-cell-createDate="props">
          <q-td>{{ formatDetailDate(props.row.createDate) }}</q-td>
        </template>

        <template v-slot:body-cell-restore="props">
          <q-td>
            <q-btn dense flat size="sm" color="primary" label="Restore" @click="restoreTrashFolder(props.row)" />
          </q-td>
        </template>
      </q-table>

      <q-card-actions align="right">
        <!-- One button, `v-close-popup`, the shape `NetworkErrorDialog.vue` uses: it writes `update:modelValue`, the
             binding in `BrowseOtherDialogs.vue` carries that onto the ref `./useTrash.ts` declared, and no second way
             to close this flag is built. -->
        <q-btn dense size="md" flat label="Close" v-close-popup />
      </q-card-actions>
    </q-card>

    <!-- The panel's OWN network pair, the one it keeps for a request that got no answer, the same private pair
         `FolderHistoryPane.vue` renders for the folder-history table. -->
    <NetworkErrorDialog v-model="networkErrorDialogVisible" :message="networkErrorDialogMessage" />
  </q-dialog>
</template>

<style scoped>
/* The refusal sentence, wrapped rather than clipped: the backend's own copy is one long line naming an identifier, and
   an identifier that cannot be read cannot be matched to a row. `pre-wrap` plus `break-word` is the same choice the
   folder-history pane made for the same reason (docs/P4-LOG.md sec 4's D-18 pass rejected a wide, unwrapped cell on
   the note side). */
.trash-refusal-text {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
  line-height: 1.6;
}
</style>
