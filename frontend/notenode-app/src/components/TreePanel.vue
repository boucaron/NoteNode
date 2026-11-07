<template>
  <!-- THE TREE PANEL, in one file since 2026-10-26. Until then this markup was written TWICE - `DesktopLayout.vue`
       lines 7-31 and `MobileLayout.vue` lines 9-34 - and the two copies differed in one attribute, the panel class.
       That is the same defect `P3.3` removed for the menu (decision D15: one `MenuList`, two variants) and the same
       one `App.vue`'s unselected-tree rules were moved out of the layouts for: two copies of one panel are two rules
       that drift. A MOVE, not a rewrite - the expansion item, its attributes, the `q-tree` and every one of its
       attributes and both of its emits are the ones both layouts shipped (the ONE attribute dropped since is named
       below, in its own paragraph), and the panel class is the ONE thing each surface still decides for itself, because the desktop panel
       scrolls and the mobile one does not: it is passed on the component tag, where Vue lands it on this component's
       root element.

       THE SIDEBAR RULE IS GONE, on your word of 2026-10-26: this item lost `expand-separator` and so did the Notes
       item in `DesktopLayout.vue` and `MobileLayout.vue`. Quasar draws those two separators only while an item is
       expanded (`QExpansionItem.sass` 31-34), hides the bottom one of the last item and the top one of a first item
       (66-69), and hides the TOP one of an expanded item that follows an expanded one (71-73) - so the line between
       the panels was drawn by THIS panel's bottom border, and dropping it from one item only would have moved the
       same line onto the Notes panel whenever the tree is collapsed. Both dropped, so the sidebar has no rule at all. -->
  <q-expansion-item dense dense-toggle default-opened icon="folder" size="xs" :label="msg('tree.panel.title.label')">
    <q-tree
      ref="treeRef"
      :nodes="treeData"
      node-key="key"
      :selected="selectedKey"
      @update:selected="onTreeSelected"
      :expanded="expandedKeys"
      @update:expanded="onTreeExpanded"
      no-selection-unset
      selected-color="primary"
      dense
    >
      <!-- THE DELETED FOLDER MARKING, through QTree's own `default-header` slot. It is the ONE way to mark a tree row:
           QTree has no row-class hook of its own (`table-row-class-fn` is QTable's), and the slot REPLACES the whole
           header content - `headerSlot ? headerSlot(slotScope) : [getNodeMedia(node), h('div', node[props.labelKey])]`
           at quasar `src/components/tree/QTree.js:1350-1355` - so the label this panel now prints is this line's, not
           Quasar's. `AppTreeNode` carries no `icon`, `img` or `avatar` (`src/mappers/nodeMapper.ts`), which is why
           dropping `getNodeMedia` costs nothing: `QTree.js:142-157` answers nothing for such a node today. The scope's
           `node` is the very `AppTreeNode` the layouts render (`quasar/dist/types/index.d.ts` `QTreeSlots`), so
           `scope.node.data` is the backend row and its `active` flag is the whole of what tells the two apart. -->
      <template v-slot:default-header="scope">
        <div :class="folderLabel(scope.node.data) ? 'text-strike' : ''">
          {{ scope.node.label }}

          <q-badge v-if="folderLabel(scope.node.data)" color="grey-7" class="q-ml-xs vertical-middle">
            {{ folderLabel(scope.node.data) }}
          </q-badge>

          <!-- THE WHO-AND-WHEN OF A FOLDER ROW, on the hover text - your word of 2026-10-30 for the folder half of item
               28: "On the folder list I want the detailed info on tooltip and properties entry in the menu". A QTree row
               has no columns and no cell slots (`QTree` has no row-class hook of its own; the `default-header` slot above
               REPLACES the whole header content), so a hover text is the only place a tree row can carry a detail, and
               `q-tooltip` works in this app where it is not inside the History dialog - the two rejected tooltip cases are
               recorded in `./HistoryDialog.vue` and in `docs/P4-LOG.md`, and both are about that dialog's layout, not the
               tree.

               The words are `../features/changeAttribution/changeLabels.ts`'s: `nobody` when no name is carried, `never`
               when no moment is - which is every folder row this database holds today, because `setup/sql/
               p5_20_everyWriteNamesItsCaller.SQL` added the two columns nullable with no backfill on purpose, so a folder
               this application has never written really does answer "nobody, never". The row this reads is the backend row
               itself (`scope.node.data` is the `NoteNode` the tree and the index share), and it is the SAME object the
               `Properties` dialog opens on, so the hover text and the dialog cannot disagree. -->
          <q-tooltip>{{ folderChangedLine(scope.node.data) }}</q-tooltip>
        </div>
      </template>
    </q-tree>

    <!-- THE SENTENCE A REFUSED FOLDER RESTORE ANSWERED IS NOT PRINTED HERE ANY MORE (ask 27, 2026-10-28, your answer
         to 27d: "A", the folder twin follows the note side). The restore is still the two `Restore` MENU entries' - your word of
         2026-10-27, selecting a soft deleted folder selects it and writes nothing - and a folder whose folder above it
         is still marked still comes back 409 with the backend's own words, read out of `detail` verbatim by
         `src/features/trash/useTrashPanel.ts` and landed in `src/stores/trashStore.ts`. What changed is where you read
         it: not a caption-sized line under this panel but the dialog `src/components/RestoreRefusalDialog.vue`, mounted
         once in `src/components/BrowseOtherDialogs.vue` and fed this panel's own store name - the same ruling as the
         note side, and the same reason it is not mounted here (this panel is mounted twice, by `DesktopLayout` and by
         `MobileLayout`, and a Quasar dialog leaves its parent for a node beside `body`). Still not a network failure
         and still not the 403 pair, so neither of those two dialogs is mounted here. -->

    <!-- THE FOLDER-HISTORY ENTRY, 2026-10-26 (docs/P5-PLAN.md sec 6, Piece B), LABELED ON YOUR WORD OF 2026-10-26:
         the same entry the Notes panel has under its table, on the panel that owns the folder, now reading the same
         way that one does - icon AND the label "History", at the size this caption-sized panel is read at. `round`
         went with the label: it is Quasar's circle shape for an icon-only button, and the Notes panel's own button
         (`NotesPanel.vue`, in one file since 2026-10-26) has never carried it. The tooltip stays, because `MenuList.vue`
         requires one of every menu entry (walk step 22). It opens NOTHING on its own and declares no guard of its own: the click is emitted, the two
         layouts pass it on, and the owner - `src/features/history/useHistory.ts`'s `showFolderHistory` - opens nothing
         when the tree has no selection, exactly as the `Node` group's `History` entry in
         `src/features/ui/menuGroups.ts` has done since 2026-10-25. One folder per dialog, because QTree holds exactly
         one selected key (decision D-9). -->
    <!-- THE ROW UNDER THE TREE: the show-deleted TICK and the ONE entry (`History`). `History` is 2026-10-26's
         (`docs/P5-PLAN.md` sec 6, Piece B), kept in the
         shipped order. `Restore` was 2026-10-27's (docs/P5-PLAN.md item 22) - the delete ruling left the marked folder
         SELECTED and visible in this very panel, so the way back from a mistake you could see was one click here where
         the menu's `Node` group takes two - and it came OUT on 2026-10-28 (ask 30, your word: "it does not bring
         anything, the menu entries are enough"; ruling 30a (A) kept the row it shared with `History`, so the row stays
         and holds one button). Like `History` it declared NO guard and opened NOTHING itself: the click was emitted,
         the two layouts passed it on, `src/views/BrowseView.vue` bound it, and the owner -
         `src/features/trash/useTrashPanel.ts`'s `handleNodeRestore` - answered nothing when the tree had nothing picked
         or the picked folder was not a marked one (measured in Firefox the same day: `Node -> Restore` on a LIVE
         selection sent 0 requests and printed no refusal line). That opener is still what the `Node` group's menu entry
         calls, drawn with the `restore` glyph because `@quasar/extras/exports/material-icons/icons.json` lists
         `matRestore`, a ligature read drawing 16x16 in the desktop bar's `q-menu` and 18x18 in the mobile drawer's
         `MenuList`.

         THE SHOW-DELETED TICK MOVED INTO THIS ROW on 2026-10-28 (ask 31, your word: "I don't like the placement of the
         Show deleted checkboxes, put thoses next to the 'history' button, do it for both of those"). It used to open
         this panel, in its own `q-mb-xs` row above the tree; ONLY its place in the markup changed (2026-10-26, your
         word: "I want to add a checkbox for both the node panel and the note panel to show deleted item"). It still
         writes `src/stores/trashStore.ts` through that store's own action and holds no private copy;
         `src/features/browse/useBrowseTreeWiring.ts` still watches the flag and re-loads the tree out of BOTH walks
         (`GET /notenodes/active` plus `GET /notenodes/inactive`, ruling (c)1). `treeOps.buildTree` needs no change for
         that: a marked folder whose folder above it is marked too arrives with both records, so it nests under its own
         parent instead of floating to the top. THE MOVE-NOTE DIALOG MARKS IT TOO since 2026-10-27 (docs/P5-PLAN.md item
         22, the bullet that read "measured and not fixed"): the dialog renders the SAME array (D-1), so while this tick
         is on it offers a soft deleted folder as a move target - and it now strikes and badges it exactly as this panel
         does (`src/features/note/MoveNoteDialog.vue`) - your word of 2026-10-27 (ask 2, answer (a)): the marking is
         enough, a marked folder stays offered and pickable. `q-ml-xs` travelled from the removed `Restore` button to
         `History`, so the gap inside this row is the gap that was already there. -->
    <!-- WHY THIS TREE HOLDS NO FOLDER, said out loud (P5.2 row 1 pin 3, 2026-11-02, docs/P5.2-PLAN.md section 10 item 2
         carried by item 3's pin, and the folder half of what `ad3959f` wrote for the notes table). The defect was read in
         the owner's tab on 2026-10-31 (`docs/P5-ITEM26-STOP-20261031-1640.md` finding 3): a marked folder came back
         ALREADY selected after a tick-off / tick-on, so a menu could act on a selection that is not on screen. The CLEAR is
         `src/stores/treeStore.ts`'s `loadTree` / `removeNode`; the REASON it names is read here and the WORDS are
         `../features/trash/clearedSelection.ts`'s, exactly as `NotesPanel.vue` does it for the table above - one line, in
         the caption voice this panel's other quiet line (the removed `Restore` notice's) used, drawn under the tree and
         above the row that holds the tick and `History`. THE WORDING IS UNRULED: `docs/P5.2-PLAN.md` section 9 still holds
         the two Move `alert()` sentences as a ruling the owner has not given, and no ruling has been given for this line
         either - so nothing here spells a sentence, and this panel prints what the one file that owns the words hands it.
         It is silent while the tree holds a pick, because the line answers "why is nothing picked". -->
    <div v-if="selectionClearedSentence" class="q-mt-xs text-caption text-grey-8">{{ selectionClearedSentence }}</div>

    <div class="q-mt-xs">
      <!-- P8 ROW `R8.3` GROUP B (2026-11-07, the owner's report "The buttons/checkboxes in the Tree node and list of notes
           are not done", his word "Do the whole thing"): the four words below are asked from `src/i18n/messages.ts` now, and
           `History` reuses `common.history.label` -- the row the six dialogs already ask -- because a column header, a panel
           button and the button in that column cannot drift into two spellings of one word (`R3`'s ruling). ONE measured
           limit worth naming: `q-checkbox` and `q-btn` read their `label` prop at RENDER, which is why these bindings can move
           on a language press at all, while a column array built once cannot -- see the `ref` -> `computed` of
           `noteColumns` in `../features/browse/useBrowseModel.ts`, in the same commit. -->
      <q-checkbox
        :model-value="showDeletedFolders"
        dense
        size="xs"
        :label="msg('common.tick.showDeleted.label')"
        @update:model-value="onShowDeletedFolders"
      >
        <q-tooltip>{{ msg('tree.panel.showDeleted.tip') }}</q-tooltip>
      </q-checkbox>
      <q-btn
        flat
        dense
        size="xs"
        icon="history"
        :label="msg('common.history.label')"
        class="q-ml-xs"
        @click="handleNodeHistory"
      >
        <q-tooltip>{{ msg('menu.node.history.tip') }}</q-tooltip>
      </q-btn>
    </div>
  </q-expansion-item>
</template>

<script lang="ts">
import { defineComponent, computed, PropType } from 'vue';
import { storeToRefs } from 'pinia';

import { msg } from '../i18n/messages';
import type { AppTreeNode } from '../models/TreeNode';
import { useTrashStore } from '../stores/trashStore';
import { useTreeStore } from '../stores/treeStore';
import { folderSelectionClearedSentence } from '../features/trash/clearedSelection';
import { folderStateLabel } from '../features/trash/trashLabels';
import { changedLine } from '../features/changeAttribution/changeLabels';

export default defineComponent({
  name: 'TreePanel',

  props: {
    /** The one tree (`P4.4`): `src/stores/treeStore.ts`'s `roots`, arrived through `storeToRefs`. */
    treeData: { type: Array as PropType<AppTreeNode[]>, required: true },
    /* D-9 (P4.fix-4): a single QTree node key, the shape QTree's `:selected` expects - the same prop the layouts
       were given, passed straight through. */
    selectedKey: { type: String as PropType<string | null>, default: null },
    /* D-10 (P4.4b): the open node keys. QTree delegates when `expanded` is defined - `localSetExpanded`
       (QTree.js:1046-1086) copies the set, applies the toggle and `emit('update:expanded', target)` INSTEAD of
       keeping its own state - so a one-way `:expanded` would render the stored list but freeze the arrows. Both
       halves are bound here, and neither is ever null: QTree seeds `innerExpanded` from this prop and builds a Set
       of it (QTree.js:253-255). */
    expandedKeys: { type: Array as PropType<string[]>, default: () => [] },
  },

  /* The first two are QTree's own emits, spelled as the layouts spelled them so the handlers each layout already
     owns (`onTreeSelected` / `onTreeExpanded`) are unchanged. The third is this panel's own entry. */
  emits: ['update:selected', 'update:expanded', 'node-history'],

  setup(props, { emit }) {
    const trashStore = useTrashStore();

    /* THE SECOND STORE THIS PANEL READS, for ONE name and nothing else (P5.2 row 1 pin 3, 2026-11-02). The reason is the
       one ask 27 already accepted for the first store it reads: this panel is mounted twice, by `DesktopLayout.vue` and by
       `MobileLayout.vue`, and the name is written by the store that owns the tree and both of its picks - threading it
       through two layouts instead would put a store fact in two layout files that decide markup. What this panel still
       decides about nothing: not the pick, not the tree, not the wording. */
    const treeStore = useTreeStore();
    const { selectionClearedReason } = storeToRefs(treeStore);

    /** THE LINE, or its absence. `selectedKey` is the ONE key the layouts already hand this panel (D-9), so the check for
     *  "a pick exists" reads the prop rather than a copy of the store. */
    const selectionClearedSentence = computed(() => {
      return props.selectedKey !== null ? '' : folderSelectionClearedSentence(selectionClearedReason.value);
    });

    /* Read from the owner, never copied (D26 rule 2) - the reach `src/features/history/FolderHistoryPane.vue` uses on
       `src/stores/treeStore.ts`, for the same measured reason: the names both panels need are more than two 249-line
       files can hand each other. Ask 27 (2026-10-28) left ONE name here: the sentence a refused restore answered is no
       longer read by a panel at all, because it is printed by the dialog
       `src/components/BrowseOtherDialogs.vue` mounts, and that mount reads the same store. */
    const { showDeletedFolders } = storeToRefs(trashStore);

    /** THE TREE'S WORD FOR ONE FOLDER, read off the backend row the tree node carries. `./trashLabels.ts` answers
     *  `null` for a folder of the active walk, which is why an unmarked row prints no badge at all. */
    const folderLabel = (node: AppTreeNode['data']) => folderStateLabel(node);

    /** Item 28 (2026-10-30): a folder row's hover text - who last wrote this folder through this app and when, or the two
     *  words that say nobody ever did. One call to `changedLine`, which is the same call the note list's cell, the
     *  `Properties` dialog and the History window's line make. */
    const folderChangedLine = (node: AppTreeNode['data']) => changedLine(node);

    const onShowDeletedFolders = (value: boolean) => {
      // The ONE write path of this tick: `:model-value` plus the store's own action, so the flag has one owner.
      trashStore.setShowDeletedFolders(value);
    };

    /* `readonly string[]` because that is how QTree types the event payload (dist/types/api/qtree.d.ts); the value it
       builds is a fresh array (`[...target]`, QTree.js:1049), so the store can own it as its own state and the layout
       above it keeps deciding what to emit onward. */
    const onTreeExpanded = (expanded: readonly string[]) => {
      emit('update:expanded', [...expanded]);
    };

    const onTreeSelected = (key: string | null) => {
      emit('update:selected', key ?? null);
    };

    const handleNodeHistory = () => {
      emit('node-history');
    };

    return {
      msg, // P8 `R8.3` GROUP B: the four asks above live in the template, and an Options-API template can only reach what `setup` returns (`HistoryDialog.vue` and `AttachmentDialog.vue` hand `msg` up the same way)
      onTreeSelected,
      onTreeExpanded,
      handleNodeHistory,
      showDeletedFolders,
      selectionClearedSentence,
      folderLabel,
      folderChangedLine,
      onShowDeletedFolders,
    };
  },
});
</script>
