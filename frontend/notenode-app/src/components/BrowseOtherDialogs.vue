<!--
  P4.collapse-2f (docs/P4-PLAN.md sec E.1, D25 shape B + D26 option 1 + the D-17 ruling): the last four dialogs
  leave `BrowseView.vue`'s template - measured 58-118 on the committed 731-line tree (About 58, NetworkError 60,
  History 107, Attachments 110-118, 14 binding sites) - into this file, markup / attributes / order / comments moved
  with them. `2d` / `2e` / `2f` together are the whole of the view's `DIALOGS COME NEXT (PART 2)` block.

  This is the one group of the three that reaches across FIVE owners (it was four until 2026-10-26), which is exactly
  the shape D-17 was asked about: `BrowseModel`'s 17 members were handed whole to a child that needed a subset. Here the
  subset is SEVENTEEN of them - the About pair (`user`, `aboutDialogVisible`) and the network-error pair, the History
  four, the Attachments seven and, since 2026-10-26, the trash two (`trashDialogVisible`, `trashTarget`, from
  `src/features/trash/useTrash.ts`). `useBrowseModel.ts` is not grown to carry them: a facade cannot hand out names its
  owner already owns (D26 rule 2), so `BrowseModel` stays 17 members and this component is fed a different view, sized
  one member per binding this file's markup writes.

  Two names the view keeps and this component must NOT see, on purpose: `showAboutDialog` (a menu thunk's body) and
  `showNetworkErrorDialog` / `showAttachmentDialog` (deps handed to other composables - `useMarkdownEditor`,
  `useAttachments`, `useNodeDialogs`, `useNoteDialogs`). Openers are wiring, not markup; a renderer that could open
  a dialog would be a second way to change one name.

  NO setup body, no ref, no computed, no composable call, no Quasar tag: the moved markup renders five dialog
  components and nothing else. `NetworkErrorDialog` stays silent here exactly as it was in the view - nothing in this
  file raises it, only the owners' `catch` blocks do, and since 2026-10-26 that includes `src/features/trash/`
  `useTrashPanel.ts`, which keeps its own network pair for a trash request that got no answer, exactly as
  `src/features/history/useFolderHistoryPanel.ts` keeps one for the folder-history table.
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

  <!-- TRASH (2026-10-26, docs/P5-PLAN.md item 21, rulings (b)4 and (f): one dialog, two menu entries). TWO bindings and
       nothing else - the visibility flag and which kind this opening was asked for - for the measured reason
       `src/features/browse/browseDialogModels.ts` writes down: every other name a trash is lives inside
       `src/features/trash/TrashDialog.vue`, which calls its own panel the way `HistoryDialog.vue`'s folder body does.
       No opener is bound here, as none ever is: opening this dialog is the menu's doing, through
       `src/features/browse/useBrowseComposition.ts`. -->
  <TrashDialog v-model="model.trashDialogVisible" :trash-target="model.trashTarget" />
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';

import type { ReactiveBrowseOtherDialogModel } from '../features/browse/browseDialogModels';
import AttachmentDialog from '../features/attachments/AttachmentDialog.vue';
import HistoryDialog from '../features/history/HistoryDialog.vue';
import TrashDialog from '../features/trash/TrashDialog.vue';
import AboutDialog from './AboutDialog.vue';
import NetworkErrorDialog from './NetworkErrorDialog.vue';

export default defineComponent({
  name: 'BrowseOtherDialogs',
  components: { AboutDialog, NetworkErrorDialog, HistoryDialog, AttachmentDialog, TrashDialog },
  props: {
    /** D25/D26: ONE prop, typed to THIS surface (D-17) - 14 members for 14 reads, four owners behind them, none of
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
