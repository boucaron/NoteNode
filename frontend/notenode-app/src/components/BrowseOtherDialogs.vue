<!--
  P4.collapse-2f (docs/P4-PLAN.md sec E.1, D25 shape B + D26 option 1 + the D-17 ruling): the last four dialogs
  leave `BrowseView.vue`'s template - measured 58-118 on the committed 731-line tree (About 58, NetworkError 60,
  History 107, Attachments 110-118, 14 binding sites) - into this file, markup / attributes / order / comments moved
  with them. `2d` / `2e` / `2f` together are the whole of the view's `DIALOGS COME NEXT (PART 2)` block.

  This is the one group of the three that reaches across FOUR owners through its `model` prop. The subset is FIFTEEN
  of them - the About pair (`user`, `aboutDialogVisible`) and the network-error pair, the History four and the
  Attachments seven - and those FIFTEEN are still exactly what the boundary lists, unchanged by ask 27: the two
  sentences a refused restore answered are deliberately NOT members of it, because they are not names this view hands
  out.
  `useBrowseModel.ts` is not grown to carry them: a facade cannot hand out names its owner already owns (D26 rule 2),
  so `BrowseModel` stays 17 members and this component is fed a different view, sized one member per binding this
  file's markup writes.

  **2026-10-26, the trash stopped being a dialog (docs/P5-PLAN.md item 22, your word "you remove me the dialog for the
  trash, I don't like that at all"): this file went back from five dialogs and seventeen reads to four and fifteen.**
  `trashDialogVisible` and `trashTarget` left `otherDialogModel`, `<TrashDialog ...>` left the markup, and the fifth
  owner `src/features/trash/useTrash.ts` went with them. The trash is two ticked panels now
  (`src/components/TreePanel.vue`, `src/components/NotesPanel.vue`), and a trash request that fails goes to THIS page's
  own network-error pair - `src/features/trash/useTrashPanel.ts` no longer keeps a private one, which is the half of
  the paragraph below that changed.

  Two names the view keeps and this component must NOT see, on purpose: `showAboutDialog` (a menu thunk's body) and
  `showNetworkErrorDialog` / `showAttachmentDialog` (deps handed to other composables - `useMarkdownEditor`,
  `useAttachments`, `useNodeDialogs`, `useNoteDialogs`). Openers are wiring, not markup; a renderer that could open
  a dialog would be a second way to change one name.

  **2026-10-28, ask 27 (docs/P5-PLAN.md sec 0 item 27, your words "I want a dialog with the message, I don't want that
  under the history"): this file renders SIX dialogs, not four, and it reaches FIVE owners - four through `model` and
  one directly.** The two that joined are both `RestoreRefusalDialog`, one fed by `trashStore`'s `noteRestoreRefusal`
  and one by its `folderRestoreRefusal`. They are mounted here and not inside the two panels for a measured reason,
  written out in `./RestoreRefusalDialog.vue`: the notes table and the tree are each mounted TWICE (`DesktopLayout`
  and `MobileLayout` are both in the DOM, hidden from each other by CSS alone), and a Quasar dialog is teleported out
  of its parent to a node beside `body`, so a dialog written in a panel would answer one refusal with two dialogs.
  This component is rendered exactly once (`BrowseView.vue`, counted by `BrowseDialogs.test.ts`), so one refusal
  answers one dialog.

  WHAT THIS FILE NOW IS, stated instead of left stale. It still creates NO state of its own - no ref, no computed, no
  reactive wrapper, no watcher, no request, no Quasar tag, no opener - but since ask 27 it has ONE setup body and it
  does read one store, `src/stores/trashStore.ts`, through `storeToRefs`. That is the reach
  `src/components/NotesPanel.vue` and `src/components/TreePanel.vue` already use on that very store and
  `src/features/history/FolderHistoryPane.vue` uses on `src/stores/treeStore.ts`, and it is the alternative to growing
  `BrowseOtherDialogModel` from fifteen members to seventeen for two names no other component reads. It reads the two
  sentences and writes nothing: the one writer stays `src/features/trash/useTrashPanel.ts`, and the dialog opens when a
  sentence ARRIVES, which no line of this file causes.

  **2026-10-30, item 28 (your word "1 both"): this file renders SEVEN dialogs, not six, and it reaches six owners -
  four through `model`, one through `trashStore` and one through `propertiesStore`. The seventh tag is
  `PropertiesDialog`, mounted here for the very reason the two refusal tags are mounted here (the paragraph inside the
  template below names it), and it is the only one of the seven that takes NEITHER a prop NOR a `v-model`: its subject
  is written by the two `Properties` menu thunks into `src/stores/propertiesStore.ts` and read there by the dialog
  itself. The 15 `model.` reads below are unchanged by it, and so is every `const url = ...` sweep this file is in.

  `NetworkErrorDialog` stays silent here exactly as it was in the view - nothing in this
  file raises it, only the owners' `catch` blocks do, and since 2026-10-26 that includes the trash panel's restore and
  re-read failures, which land on this pair exactly as `../node/useNodeDialogs.ts` and `../note/useNoteDialogs.ts`
  land on it. A restore REFUSAL is not one of those: a 409 answered, and ask 27 gave it its own dialog.

  **2026-11-10, `P8` STAGE C (docs/P8-PLAN.md section 63, the owner's word, verbatim: "Restore yes, using the revision
  scheme too, uniform technique"): this file renders EIGHT dialogs, not seven, and the third of them is a
  `RestoreRefusalDialog` fed by the third refusal name of this application, `src/stores/tagsStore.ts`'s
  `tagRestoreRefusal`. THE REASON IS THE SAME MEASURED REASON as the two of 2026-10-28, unchanged by four months: the tag
  Restore button lives in `TagManageDialog.vue`, which is mounted by `TagPickerBar.vue`, which `BrowseChrome.vue` mounts --
  and a Quasar dialog is teleported beside `body` where a hidden ancestor cannot hide it, so a refusal dialog written inside
  a panel would answer one refusal with the two layout halves. THIS file is rendered exactly once, counted by
  `BrowseDialogs.test.ts`. WHAT JOINED is one tag, one store read (`useTagsStore`, the second store this file reads and the
  third this file reaches) and no new name on the one `model` prop: the 20 `model.` reads stand at 20, because a refusal
  sentence is read out of the store that owns it and is not a name the view hands out -- the same ruling ask 27 made for the
  two trash sentences. WHAT WRITES IT stays one file: `src/features/tags/useTagPanel.ts` and nothing else, exactly as
  `useTrashPanel.ts` is the only writer of the two trash sentences. It rules nothing about the typed-name bring-back: the
  owner's word of 2026-11-10, verbatim "Keep it open for now", keeps that route open beside this one.**
-->
<template>
  <!-- ABOUT -->
  <AboutDialog v-model="model.aboutDialogVisible" :user="model.user" />

  <!-- NETWORK ERROR -->
  <NetworkErrorDialog v-model="model.networkErrorDialogVisible" :message="model.networkErrorDialogMessage" />

  <!-- HISTORY -->
  <!-- HISTORY - the one dialog, for a note's saved versions and for a folder's (Piece B, 2026-10-25). The tag grew
       one attribute and prettier rewrapped it at its own 120-column width, which is why the binding count this file
       answers is 15 and not 14: `:historyTarget` is the only name the folder side needs that was not already here,
       and the folder body reads the tree's own selection from the store that owns it. Everything else in this tag is
       the shipped four. -->
  <HistoryDialog
    v-model="model.historyDialogVisible"
    :selectedNote="model.selectedNote"
    :isDark="model.isDark"
    :historyTarget="model.historyTarget"
  />

  <!-- RESTORE REFUSAL, THE TWO OF THEM (ask 27, 2026-10-28, your answers: 27a "one for both", 27b "Yes both" - the two
       caption lines under the panels are gone - 27c option A, the shape below, and 27d "A", the folder twin follows).
       Each tag carries ONE of the two names `src/stores/trashStore.ts` owns, read out of that store in the setup below,
       and each dialog opens on its own arrival: a note refusal re-arms the note one, a folder refusal re-arms the
       folder one, so no refusal is ever printed under the other's heading. No v-model here and no read of the one prop
       here either - this file opens nothing, exactly as it never opened the network-error pair. -->
  <RestoreRefusalDialog :detail="noteRestoreRefusal" />
  <RestoreRefusalDialog :detail="folderRestoreRefusal" />

  <!-- THE THIRD REFUSAL DIALOG, 2026-11-10 (`P8` STAGE C, `P8` line 899, the tags). ONE tag, carrying ONE of the three names
       of its shape this application has, and the tag half follows ask 27's ruling rather than inventing a third voice for the
       same fact: a refused restore is a DIALOG with the backend's sentence in it. `:detail` is `src/stores/tagsStore.ts`'s
       `tagRestoreRefusal`, read out of that store in the setup below and written there by `src/features/tags/useTagPanel.ts`
       alone. No `v-model` and no read of the one prop this file is handed, no opener: this file opens nothing, and the dialog
       opens on the ARRIVAL of a
       sentence a refused `PATCH /tags/{id}/restore` wrote. -->
  <RestoreRefusalDialog :detail="tagRestoreRefusal" />

  <!-- THE `Properties` DIALOG OF BOTH MENU GROUPS (2026-10-30, docs/P5-PLAN.md section 2 item 28, your word "1 both":
       the folder list carries the who-and-when in its hover text AND in a `Properties` menu entry, and the `Note` group
       gets the entry too). ONE tag, for the same measured reason the two refusal tags above have: this page renders BOTH
       layout halves (`DesktopLayout.vue` `gt-sm` and `MobileLayout.vue` `lt-md`, both in the DOM, hidden from each other
       by CSS only) and each half mounts its own tree panel and its own notes panel, while a Quasar dialog is teleported
       out to a node beside `body` - so a dialog written inside a panel answers one menu click with two dialogs. This
       component is rendered exactly once, counted by `BrowseDialogs.test.ts`.

       NO prop and no `v-model` on this tag, which is the half that differs from the two refusal tags: the two menu
       thunks in `src/features/browse/useBrowseComposition.ts` write the subject into
       `src/stores/propertiesStore.ts`, and `src/components/PropertiesDialog.vue` reads it there - so this file neither
       opens it nor carries a name for it, exactly as it opens nothing else. -->
  <PropertiesDialog />

  <!-- ATTACHMENTS -->
  <AttachmentDialog
    v-model="model.attachmentDialogVisible"
    :attachments="model.attachments"
    :attachments-columns="model.attachmentsColumns"
    :attachments-total="model.attachmentsTotal"
    :attachments-pagination="model.attachmentsPagination"
    v-model:selectedAttachment="model.selectedAttachment"
    @row-click="model.onRowAttachmentClick"
    @insert="model.insertDialogAttachment"
    @close="model.closeDialogAttachment"
    @pagination="model.onAttachmentPagination"
    :attachments-scope="model.attachmentsScope"
    @scope-toggle="model.onAttachmentScopeToggle"
  />
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import { storeToRefs } from 'pinia';

import type { ReactiveBrowseOtherDialogModel } from '../features/browse/browseDialogModels';
import { useTagsStore } from '../stores/tagsStore';
import { useTrashStore } from '../stores/trashStore';
import AttachmentDialog from '../features/attachments/AttachmentDialog.vue';
import HistoryDialog from '../features/history/HistoryDialog.vue';
import AboutDialog from './AboutDialog.vue';
import NetworkErrorDialog from './NetworkErrorDialog.vue';
import RestoreRefusalDialog from './RestoreRefusalDialog.vue';
import PropertiesDialog from './PropertiesDialog.vue';

export default defineComponent({
  name: 'BrowseOtherDialogs',
  components: {
    AboutDialog,
    NetworkErrorDialog,
    HistoryDialog,
    AttachmentDialog,
    RestoreRefusalDialog,
    PropertiesDialog,
  },
  props: {
    /** D25/D26: ONE prop, typed to THIS surface (D-17) - 15 members for 15 reads, four owners behind them, none of
     *  them this file. */
    model: {
      type: Object as PropType<ReactiveBrowseOtherDialogModel>,
      required: true,
    },
  },
  /* ASK 27, 2026-10-28: the ONE setup body this file has, and it holds no state - it hands over two refs that belong
     to the store which owns them, for the two refusal dialogs above, the same reach `NotesPanel.vue` and
     `TreePanel.vue` use on that store. Everything else stays as `2f` left it: the About pair and the network-error
     pair are `useBrowseModel.ts`'s, the History half is `useHistory.ts` + `notesStore` + `uiStore`'s and the
     Attachments half is `useAttachments.ts`'s, all of them arriving through the one `model` prop.

     RE-WORKED IN ITS BODY AND NOT IN ITS COUNT OF BODIES, 2026-11-10 (`P8` STAGE C): this is still ONE setup body and it
     still creates NOTHING - no ref, no computed, no reactive wrapper, no watcher, no request, no opener. What joined is a
     SECOND `storeToRefs`, on `src/stores/tagsStore.ts`, handing over the third refusal name of this shape for the third
     refusal dialog above. WHY A SECOND STORE AND NOT A NAME ON THE `model` PROP, which is ask 27's answer re-given for a
     third time: `BrowseOtherDialogModel` is the chrome view, sized one member per binding this file's markup writes off
     the prop, and a facade cannot hand out a name its owner already owns (D26 rule 2). WHAT THIS FILE DOES WITH THE NAME
     IT READS is one thing and one thing only: it renders it. */
  setup() {
    const { noteRestoreRefusal, folderRestoreRefusal } = storeToRefs(useTrashStore());
    const { tagRestoreRefusal } = storeToRefs(useTagsStore());

    return { noteRestoreRefusal, folderRestoreRefusal, tagRestoreRefusal };
  },
});
</script>
