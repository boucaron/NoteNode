<template>
  <!-- THE `Properties` DIALOG (2026-10-30, your word "1 both" for item 28 of docs/P5-PLAN.md section 2: the folder list
       carries the detailed who-and-when in its hover text AND in a `Properties` menu entry, and the Note group gets the
       entry too). The whole account of why it reads a store rather than a prop, and why it is mounted once, is in this
       file's `script` block - written there because a comment inside a template block is counted as markup by the test
       that pins this component's shape (gotcha G50).

       IT IS THE ROW, NOT A SECOND ACCOUNT OF IT. Every value below is read off the row the menu entry was asked about:
       the same object the table renders or the tree renders, which is the same object `api/revisionAdoption.ts`'s
       `adoptStamp` wrote the last stamp into, which is the same object the backend answered. Nothing here asks a request
       and nothing here re-derives a value, so this dialog cannot disagree with the panel behind it.

       THE TWO WORDS ARE NOT INVENTED HERE. `Last changed` is printed through
       `../features/changeAttribution/changeLabels.ts` - the name, then ` · `, then the moment to the second, with
       `nobody` for a name the row does not carry and `never` for a moment it does not carry. That is the one spelling this
       application uses for the pair, shared with the folder row's hover text, the note list's cell and the History
       window's restore line.

       WHAT THIS DIALOG DOES NOT SAY, and it is named rather than left to be discovered: it does NOT name who brought an
       old saved version back. That fact lives in `note_restore`, is answered by `GET /notesVersionRestores/{noteId}` and
       is printed by the History window (`../features/history/HistoryDialog.vue` with `../features/history/useRestoreRecord.ts`) -
       because a `Properties` dialog that asked for it would be a dialog that issues a request and goes stale the moment
       a restore happens somewhere else, while the row values above stay live for as long as the dialog is open. -->
  <q-dialog v-model="visible">
    <q-card style="width: 600px; max-width: 95vw">
      <q-card-section class="text-h6">{{ heading }}</q-card-section>

      <q-card-section>
        <div v-for="line in lines" :key="line.label" class="row items-baseline q-mb-xs">
          <div class="col-4 text-caption text-grey-8">{{ line.label }}</div>
          <div class="col-8">{{ line.value }}</div>
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.close.label')" v-close-popup @click="close" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
/**
 * THE `Properties` DIALOG OF BOTH MENU GROUPS (2026-10-30, your word "1 both"). Opened from the `Properties` entry of
 * the `Note` group or of the `Node` group (`src/features/ui/menuGroups.ts`), through the two thunks
 * `src/features/browse/useBrowseComposition.ts` hands those entries, and rendered exactly once from
 * `src/components/BrowseOtherDialogs.vue`.
 *
 * WHY IT READS `src/stores/propertiesStore.ts` INSTEAD OF TAKING A PROP. Every other dialog in this app is fed a name
 * its host reads (`NetworkErrorDialog`'s `message`, `RestoreRefusalDialog`'s `detail`, `AboutDialog`'s `user`). A
 * `Properties` dialog has no single host that owns its subject: two menu groups open it, over two different selections
 * in two different stores. The store is the one owner of "which row this dialog was asked about" (decision D26 rule 2),
 * and reaching a store from a component is not new to this tree - `src/components/NotesPanel.vue` and
 * `src/components/TreePanel.vue` already reach `useTrashStore`, `src/features/history/FolderHistoryPane.vue` reaches
 * `useTreeStore`, and `src/features/browse/useBrowseModel.ts` reaches `useUserStore`. What is NOT done here is writing:
 * this file reads the subject and asks the store to clear it when the dialog closes, and the two menu thunks are the
 * only writers of a subject arriving.
 *
 * MOUNTED ONCE, FOR THE MEASURED REASON `RestoreRefusalDialog.vue` records at length: this page renders BOTH layout
 * halves at all times (`DesktopLayout.vue` root class `gt-sm`, `MobileLayout.vue` root class `lt-md`, hidden from each
 * other by CSS only) and each half mounts its own tree panel and its own notes panel, while a Quasar dialog is teleported
 * out to a node beside `body` (`quasar/src/composables/private.use-portal/use-portal.js:129,197`) where a hidden ancestor
 * cannot hide it. A `Properties` dialog written inside the two panels would answer one menu click with two dialogs.
 *
 * NO REQUEST, NO URL, NO `const url = ...` LINE, which is what keeps the sweep `src/api/client.test.ts` runs over the
 * files outside `src/api` that spell the proxy prefix unchanged by this file. The dialog shows what its row already
 * carries, and the read of `note_restore` that the ruling also asked for is the History window's read, not this one's.
 *
 * `visible` is a getter over the subject, not a second boolean: the dialog is open exactly while a subject exists, and
 * closing it writes `null` through the store's own `closeProperties`. Two names for one fact is the pair that drifts.
 */
import { computed } from 'vue';
import { storeToRefs } from 'pinia';

import { changedLine, changedMoment } from '../features/changeAttribution/changeLabels';
import { folderStateLabel, noteStateLabel } from '../features/trash/trashLabels';
/* `R8.3` (2026-11-07, the owner's word "The dialogs are not done, do it"): the ask itself. This file is
 * `<script setup>`, so the name imported here is the name its markup reads -- no `setup` return is needed, which is
 * the other half of gotcha G39. */
import { msg } from '../i18n/messages';
import { usePropertiesStore } from '../stores/propertiesStore';
import type { Note } from '../models/Note';
import type { NoteNode } from '../models/NoteNode';

const store = usePropertiesStore();
const { subject } = storeToRefs(store);

const visible = computed({
  get: () => subject.value !== null,
  set: (open: boolean) => {
    if (!open) {
      store.closeProperties();
    }
  },
});

const close = () => {
  store.closeProperties();
};

const row = computed(() => subject.value?.row ?? null);
const isNote = computed(() => subject.value?.kind === 'note');

const heading = computed(() =>
  isNote.value ? msg('dialog.properties.noteTitle.label') : msg('dialog.properties.folderTitle.label'),
);

/**
 * The name of the thing, from the model that has it: a note row spells it `title`, a folder row spells it `name`, and
 * nothing here pretends those are one field.
 */
const nameValue = computed(() => {
  const held = row.value;

  if (held === null) {
    return '';
  }

  return isNote.value ? (held as Note).title : (held as NoteNode).name;
});

/** `Live` / `Deleted`, through the one account of a deleted row this application has (`trashLabels.ts`), so this dialog
 *  cannot call a marked row something the tree already struck through. */
const stateValue = computed(() => {
  const held = row.value;

  if (held === null) {
    return '';
  }

  return isNote.value ? noteStateLabel(held as Note) : folderStateLabel(held as NoteNode) || 'Live';
});

/** The two facts this piece exists to make visible, as one line: the login name the server read off the credentials that
 *  wrote the row, and the moment it wrote it - or `nobody · never` for a row this application has never written. */
const changedValue = computed(() => (row.value === null ? '' : changedLine(row.value)));

const lines = computed(() => {
  const held = row.value;

  if (held === null) {
    return [];
  }

  return [
    { label: isNote.value ? msg('common.title.label') : msg('common.name.label'), value: nameValue.value },
    // The identifier, printed because it is the handle every write of this app names, and the one thing a reader needs
    // to check a row against the database or another window.
    { label: msg('dialog.properties.identifier.label'), value: held.id ?? '' },
    { label: msg('dialog.properties.state.label'), value: stateValue.value },
    // A naive local value (`create_date`, no offset) - `changedMoment` prints the wall clock it spells, the D-28 rule
    // `features/history/formatHistoryDate.ts` records, and `''` prints nothing rather than `1970-01-01`.
    { label: msg('dialog.properties.created.label'), value: held.createDate ? changedMoment(held.createDate) : '' },
    { label: msg('dialog.properties.revision.label'), value: String(held.revision) },
    { label: msg('dialog.properties.lastChanged.label'), value: changedValue.value },
  ];
});
</script>
