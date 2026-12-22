<template>
  <!-- THE RESTORE REFUSAL DIALOG (ask 27, 2026-10-28; rulings 27a-27d: ONE dialog for both surfaces, both caption
       lines gone, this card shape, the folder refusal following the note one). The account of why this dialog exists,
       where it is mounted and what stays true after close lives in the script block below, not here: a comment inside
       the template is counted as markup by the test pinning this component's shape (gotcha G50). The body prints the
       backend's own sentence from the `detail` prop, verbatim, with nothing added under it (rejected 2026-10-28). -->
  <q-dialog v-model="visible">
    <q-card style="width: 600px; max-width: 95vw">
      <q-card-section class="text-h6">{{ msg('dialog.restore.refusal.copy') }}</q-card-section>

      <q-card-section>
        <p>{{ detail }}</p>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat :label="msg('common.button.close.label')" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
/**
 * THE REFUSED RESTORE'S DIALOG (ask 27, 2026-10-28, docs/P5-PLAN.md sec 0 item 27): restoring a deleted note inside
 * a deleted node gets a dialog carrying the backend's message, not a caption line under the history. Rulings: ONE
 * dialog for both surfaces (27a); both caption lines GONE while the two store names stay as what feeds this dialog
 * (27b); THIS shape (27c option A) - `NetworkErrorDialog.vue`'s card, same size, same headline / body /
 * single-Close structure, the message handed in as a prop and never rewritten; the folder refusal follows (27d).
 *
 * WHY THIS FILE EXISTS BESIDE `NetworkErrorDialog.vue`: since 2026-10-31 that dialog draws `Refused` for an answer
 * carrying a sentence and the shipped network wording for one that did not (the kind decided by `revisionAdoption`,
 * recorded by the one response interceptor, never by a call site), so the frame is no longer the reason. What is
 * left is the ARRIVAL: this dialog opens when the trash store receives a restore sentence, and a toast is not one.
 *
 * THE RULE THIS FILE KEEPS: the dialog carries the refused request's sentence and nothing else. The first shape added
 * a plain-English paragraph under it and the owner rejected it on 2026-10-28: the explanation a refusal needs is the
 * backend's sentence, local advice under it is noise. Nothing here re-adds one.
 *
 * MOUNTED ONCE PER REFUSAL NAME - measured: both layout halves render at all times (`BrowseView.vue` mounts
 * `DesktopLayout` and `MobileLayout`, hidden from each other by CSS only) and each mounts its own panels, so a
 * dialog inside a panel mounts twice; a Quasar dialog does not stay under its parent -
 * `quasar/src/composables/private.use-portal/use-portal.js:129,197` teleports its nodes beside `body`, where a
 * hidden ancestor cannot hide them - so per-panel mounting would stack two dialogs on one refusal. The mount lives
 * in `src/components/BrowseOtherDialogs.vue`, which `BrowseView.vue` renders exactly once (counted by
 * `BrowseDialogs.test.ts`). One route to it: the menu entry and the old table button both landed on
 * `useTrashPanel.ts`'s `handleNoteRestore` (folder pair on `handleNodeRestore`) through `useBrowseComposition.ts`;
 * ask 30 (2026-10-28) removed the second landing place.
 *
 * HOW IT OPENS, and why it owns no store: `useTrashPanel.ts` is the only writer of the two sentences
 * (`setNoteRestoreRefusal` / `setFolderRestoreRefusal` in `src/stores/trashStore.ts`) and clears its own name
 * BEFORE the request goes out, so every attempt ends either with nothing written or with that name going from empty
 * to a sentence; the watcher on the prop opens on exactly that transition - no opener, no flag. The sentence arrives
 * as a prop the way `NetworkErrorDialog`'s `message` and `NotAuthorizedDialog`'s `detail` do: a dialog writing its
 * own sentence would be a second copy of a sentence the backend owns (the 2026-10-25 error ruling, kept in
 * `NotAuthorizedDialog.vue`'s header).
 *
 * WHAT STAYS TRUE AFTER CLOSE: closing does not empty the store name - the attempt is its one writer and a second
 * way to wipe it would be a second owner (decision D26 rule 2; `clearRefusals` went with the trash dialog on
 * 2026-10-27). Nothing prints the value until the next refusal re-arms the watcher, and there is no immediate read:
 * a component mounted on a stale sentence would show a past refusal as a fresh one. The dialog is dismissible rather
 * than the 403 dialog's persistent shape - Close, Escape and a click outside all end it.
 */
import { ref, watch } from 'vue';
import { msg } from '../i18n/messages';

/** THE ONE PROP, and the reason it is a prop: `detail` is what the refused request actually carried. Typed `string` and
 *  never optional - an empty string means "nothing has been refused", the same meaning the store name carries (both
 *  names start empty), and the watcher below reads that emptiness as "stay shut". */
const props = defineProps<{
  detail: string;
}>();

const visible = ref(false);

/* Open on the arrival, shut on the clear. A refused attempt therefore shows exactly one dialog, an accepted one shows
   none, and the same sentence refused twice in a row re-arms the transition because the writer empties the name first. */
watch(
  () => props.detail,
  (sentence) => {
    visible.value = sentence !== '';
  },
);
</script>
