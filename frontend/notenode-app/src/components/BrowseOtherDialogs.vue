<!--
  P4.collapse-2f (docs/P4-PLAN.md sec E.1, D25 shape B + D26 option 1 + the D-17 ruling): the last four dialogs
  leave `BrowseView.vue`'s template - measured 58-118 on the committed 731-line tree (About 58, NetworkError 60,
  History 107, Attachments 110-118, 14 binding sites) - into this file, markup / attributes / order / comments moved
  with them. `2d` / `2e` / `2f` together are the whole of the view's `DIALOGS COME NEXT (PART 2)` block.

  This is the one group of the three that reaches across FOUR owners. Here the subset is FIFTEEN of them - the About
  pair (`user`, `aboutDialogVisible`) and the network-error pair, the History four and the Attachments seven.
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

  NO setup body, no ref, no computed, no composable call, no Quasar tag: the moved markup renders four dialog
  components and nothing else. `NetworkErrorDialog` stays silent here exactly as it was in the view - nothing in this
  file raises it, only the owners' `catch` blocks do, and since 2026-10-26 that includes the trash panel's restore and
  re-read failures, which land on this pair exactly as `../node/useNodeDialogs.ts` and `../note/useNoteDialogs.ts`
  land on it.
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

  <!-- ATTACHMENTS -->
  <AttachmentDialog
    v-model="model.attachmentDialogVisible"
    :attachments="model.attachments"
    :attachments-columns="model.attachmentsColumns"
    v-model:selectedAttachment="model.selectedAttachment"
    @row-click="model.onRowAttachmentClick"
    @insert="model.insertDialogAttachment"
    @close="model.closeDialogAttachment"
  />
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';

import type { ReactiveBrowseOtherDialogModel } from '../features/browse/browseDialogModels';
import AttachmentDialog from '../features/attachments/AttachmentDialog.vue';
import HistoryDialog from '../features/history/HistoryDialog.vue';
import AboutDialog from './AboutDialog.vue';
import NetworkErrorDialog from './NetworkErrorDialog.vue';

export default defineComponent({
  name: 'BrowseOtherDialogs',
  components: { AboutDialog, NetworkErrorDialog, HistoryDialog, AttachmentDialog },
  props: {
    /** D25/D26: ONE prop, typed to THIS surface (D-17) - 15 members for 15 reads, four owners behind them, none of
     *  them this file. */
    model: {
      type: Object as PropType<ReactiveBrowseOtherDialogModel>,
      required: true,
    },
  },
  // No `setup` body: the About pair and the network-error pair are `useBrowseModel.ts`'s, the History half is
  // `useHistory.ts` + `notesStore` + `uiStore`'s, the Attachments half is `useAttachments.ts`'s.
});
</script>
