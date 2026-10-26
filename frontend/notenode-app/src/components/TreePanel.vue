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
  <q-expansion-item dense dense-toggle default-opened icon="folder" label="Tree Nodes" size="xs">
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
    />

    <!-- THE FOLDER-HISTORY ENTRY, 2026-10-26 (docs/P5-PLAN.md sec 6, Piece B), LABELED ON YOUR WORD OF 2026-10-26:
         the same entry the Notes panel has under its table, on the panel that owns the folder, now reading the same
         way that one does - icon AND the label "History", at the size this caption-sized panel is read at. `round`
         went with the label: it is Quasar's circle shape for an icon-only button, and the Notes panel's own button
         (`DesktopLayout.vue` / `MobileLayout.vue`) has never carried it. The tooltip stays, because `MenuList.vue`
         requires one of every menu entry (walk step 22). It opens NOTHING on its own and declares no guard of its own: the click is emitted, the two
         layouts pass it on, and the owner - `src/features/history/useHistory.ts`'s `showFolderHistory` - opens nothing
         when the tree has no selection, exactly as the `Node` group's `History` entry in
         `src/features/ui/menuGroups.ts` has done since 2026-10-25. One folder per dialog, because QTree holds exactly
         one selected key (decision D-9). -->
    <div class="q-mt-xs">
      <q-btn flat dense size="xs" icon="history" label="History" @click="handleNodeHistory">
        <q-tooltip>Read the saved versions of a folder</q-tooltip>
      </q-btn>
    </div>
  </q-expansion-item>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';

import type { AppTreeNode } from '../models/TreeNode';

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

  setup(_, { emit }) {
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

    return { onTreeSelected, onTreeExpanded, handleNodeHistory };
  },
});
</script>
