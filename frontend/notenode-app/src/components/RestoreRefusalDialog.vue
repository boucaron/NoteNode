<template>
  <!-- THE RESTORE REFUSAL, AS A DIALOG (ask 27, given 2026-10-28: your words "I want a dialog with the message, I don't want
       that under the history", and your answers 27a "one for both", 27b "Yes both", 27c option A, 27d "A"). The whole
       account of why this dialog exists, why it is mounted where it is mounted, and what stays true after it closes is
       the block comment in this file's own `script` block - written there rather than here because a comment inside a
       template block is counted as markup by the test that pins this component's shape (gotcha G50).

       THE SENTENCE BELOW IS THE BACKEND'S, verbatim, out of `detail`: no prefix, no explanation added to it, no local
       wording standing in for it. THE DIALOG CARRIES THAT SENTENCE AND NOTHING ELSE - your word of 2026-10-28 on the
       first shape of this file, which had a plain-English paragraph under the sentence and you rejected it. It stays out:
       do not add a paragraph back here. -->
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
 * THE REFUSED RESTORE'S DIALOG (ask 27, given 2026-10-28, docs/P5-PLAN.md sec 0 item 27). Your words were "if you take a
 * deleted note inside a deleted node, if you click on 'restore' in the note menu, I want a dialog with the message, I
 * don't want that under the history", and the four rulings you gave with it: ONE dialog for both surfaces (27a), the
 * two caption lines under the two panels GONE and the two store names kept as what feeds this dialog (27b), THIS
 * shape (27c, option A - the shipped message dialog's), and the folder refusal following the same ruling (27d).
 *
 * THE SHAPE IS `NetworkErrorDialog.vue`'s, and that file is still not used for this. Same card size, same
 * headline / body / single-Close structure, the message handed in as a prop and never rewritten. WHY THIS FILE STILL
 * EXISTS BESIDE IT: since 2026-10-31 `NetworkErrorDialog` draws `Refused` for an answer that carried a sentence and
 * the shipped network wording for one that did not - the kind is decided by `revisionAdoption` and recorded by the one
 * response interceptor, never by a call site - so the frame is no longer the reason. What is left is the ARRIVAL: this
 * dialog opens when the trash store receives a restore sentence, and a toast is not a dialog.
 *
 * THE DIALOG CARRIES THE REFUSED REQUEST'S SENTENCE AND NOTHING ELSE. The first shape of this file added a
 * plain-English paragraph under it - what did not happen, which panel to use, which tick to raise - and you rejected it
 * on 2026-10-28. That is the ruling this file now keeps: the explanation a refusal needs is the backend's own sentence,
 * and a paragraph of this application's advice under it is noise. Nothing here re-adds one.
 *
 * ONE DIALOG, MOUNTED ONCE PER REFUSAL NAME - measured, not chosen for neatness. This app renders BOTH layout halves
 * at all times: `BrowseView.vue` mounts `DesktopLayout` (root class `gt-sm`) and `MobileLayout` (root class `lt-md`),
 * which Quasar hides from each other with CSS only, and each of them mounts its own notes panel and its own tree
 * panel. So a dialog written inside a panel is mounted TWICE, and a Quasar dialog does not stay under its parent -
 * `quasar/src/composables/private.use-portal/use-portal.js:129,197` puts the dialog's own nodes in a node created
 * beside `body` through a Vue `Teleport`, which a hidden ancestor cannot hide. Per-panel mounting would answer one
 * refusal with two dialogs on top of one another. So the mount lives in `src/components/BrowseOtherDialogs.vue`, which
 * `BrowseView.vue` renders exactly once (counted by `BrowseDialogs.test.ts`) and which is this app's home for the
 * dialogs that are neither a note one nor a node one. Ask 27's own question - does the panel's own `Restore` button
 * get the dialog the menu entry gets - has no separate answer because there is no separate path: the `Note` group's
 * entry in `src/features/ui/menuGroups.ts` and the button that used to sit under the notes table both landed on
 * `src/features/trash/useTrashPanel.ts`'s `handleNoteRestore` (the folder pair on `handleNodeRestore`), through
 * `src/features/browse/useBrowseComposition.ts`. One writer, one reader, no flag about which one was clicked - and
 * ASK 30 (2026-10-28) took that second landing place out, leaving the menu entry as the only route to an opener that
 * is unchanged in every other respect.
 *
 * HOW IT OPENS, and why it owns no store. `useTrashPanel.ts` is the only writer of the two sentences
 * (`setNoteRestoreRefusal` / `setFolderRestoreRefusal` in `src/stores/trashStore.ts`) and it clears its own name BEFORE
 * the request goes out. Every attempt therefore ends either with nothing written or with that name going from empty to
 * a sentence, and this component opens on exactly that transition: a watcher on the prop, no opener, no flag, no
 * `v-model` anyone has to raise. The host hands over a name it reads out of the store that owns it - the reach
 * `NotesPanel.vue` and `TreePanel.vue` already use on that very store, and `src/features/history/FolderHistoryPane.vue`
 * uses on `src/stores/treeStore.ts`. This file calls no store, no composable and no request library: the sentence
 * arrives as a prop the way `NetworkErrorDialog`'s `message` and `NotAuthorizedDialog`'s `detail` do, because a dialog
 * that wrote its own sentence would be a second copy of a sentence the backend owns (the 2026-10-25 error ruling, kept
 * in `NotAuthorizedDialog.vue`'s own header).
 *
 * WHAT STAYS TRUE AFTER THE DIALOG CLOSES, said rather than left to be discovered. Closing it does not empty the store
 * name: the one writer is the attempt, and a second way to wipe the same name would be a second owner of it (decision
 * D26 rule 2, and the reason `clearRefusals` went with the trash dialog on 2026-10-27). The value is "the last answer
 * that attempt got" and nothing prints it until the next refusal re-arms this watcher. There is no immediate read for
 * the same reason: a component mounted on to a stale sentence would show a past refusal as a fresh one. And the dialog
 * is dismissible rather than the 403 dialog's persistent shape - the Close button, the Escape key and a click outside
 * all end it, since a refusal that has been read needs no second way out.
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
