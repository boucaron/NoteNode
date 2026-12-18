<template>
  <!-- DESKTOP: Main Layout -->
  <!-- THE LAYOUT FIX, 2026-11-09, on the owner's word "Fix it" (docs/P8-PLAN.md section 51). MEASURED in the owner's
       Firefox (BiDi door, this hand's own tab, geometry only) at innerWidth 1280: `BrowseView.vue`'s root is
       `column full-height`, and Quasar gives EVERY `.column` `flex-wrap: wrap` -- `quasar.css:9763-9765` spells
       `.row, .column, .flex { display: flex; flex-wrap: wrap }` and `:9775` spells `.column { flex-direction: column }`
       -- so a column whose children do not fit its own height wraps SIDEWAYS, into a new column BESIDE the first. The
       chrome stands 152 tall and this row stood 1147: 152 + 1147 = 1299 against a container measured at 1275, so the
       tree, the notes table AND the editor jumped to the right of the menu row (chrome squeezed to 751 wide, the notes
       table to 232, the page 1806 wide against a 1270 viewport). THE SURPLUS WAS THIS FILE's MAGIC NUMBER: the two
       panels below spelled `height: calc(100vh - 128px)` while the chrome they sit under measures 152 -- 152 - 128 = 24,
       which is exactly the overflow that triggered the sideways jump. WHAT CHANGED: both hardcoded heights are GONE, the
       two panels are sized by the row that holds them (a flex row stretches its children) and this row is handed the
       space that is left by `flex: 1 1 auto; min-height: 0`, while `BrowseView.vue`'s root carries `no-wrap` so a surplus
       can never again land the tree and the editor beside the menu. NO number in this file is tied to the chrome's height
       any more -- that is the point: the tag picker row joined this chrome on 2026-11-09 and outgrew 128 exactly the way
       the next row added here will. The mobile half (`MobileLayout.vue`) keeps its own two hardcoded heights untouched
       at this stop, named as a decision and not missed: it is hidden at this width and its ruling is the owner's. -->

  <!-- THE 2026-11-14 CORRECTION TO THE SENTENCE ABOVE, MEASURED AND NOT REASONED OUT. The sentence "the two panels
       are sized by the row that holds them (a flex row stretches its children)" is REFUSED by measure, and that refusal
       IS the defect the owner reported ("when opening a relatively long note, veditor scroller is not shown"). Read in
       the owner's Firefox through the BiDi door (`--remote-debugging-port=9224`), this hand's own tab, geometry only, at
       innerHeight 1275 / innerWidth 1346 on `http://localhost:8086/browse`: THE ROW IS BOUNDED (1131 tall, and its own
       inline `flex: 1 1 auto; min-height: 0` is what bounds it) BUT ITS TWO CHILDREN ARE NOT (2902.68 tall each). The
       flex floor is the reason: both children carry `flex: 0 0 auto` and computed `min-height: auto`, and for a flex
       item `min-height: auto` IS its content size, so the flex line takes its cross size from the tallest member's own
       content -- 2903 against the row's 1131. Nothing was ever handed the 1131, so each panel's `overflow-y: auto`
       measured `scrollHeight == clientHeight` (clip 0) and grew 0 bar, and a sweep of the whole page answered 0 element
       with `overflow-y: auto|scroll` AND a clip > 0: there was no scroller anywhere to show. The row is the only bounded
       box in the chain and it spells 0 overflow rule (`overflow: visible`, scrollH 2903 against clientH 1131), so the
       surplus spilled through it, through `.q-page-container` and `.q-layout` (both overflow visible, clip 1772), until
       `html` and `body` (both `overflow: hidden`) cut 1777 px off it; `#vditor` stood from top 189 to bottom 3044 --
       1769 px of note below the fold and unreachable -- and Vditor's own `pre.vditor-reset` (overflow auto) sat idle at
       clip 0 for the same reason. WHAT CHANGES: both panels are now GIVEN the row's height outright, `height: 100%` AND
       `min-height: 0` together -- `height` alone is clamped straight back to the content by that `min-height: auto` floor,
       which is measured and not assumed -- so each column stands 1131 tall with 2903 of content inside it and its own
       `overflow-y: auto` finally has something to scroll under Vditor's sticky toolbar. 0 viewport number is written
       here: the rule above against a magic height stands exactly as it is spelled, and `100%` is a share of the row, not
       of the viewport. TWO HALVES LEFT AS FOUND, named rather than discovered: the assistant panel (two placeholder
       paragraphs that never outgrew the row) carries 0 height rule, and the mobile half (`MobileLayout.vue`) stays the
       owner's ruling, exactly as the block above already says. -->
  <div class="row q-pa-none q-ma-none gt-sm" style="flex: 1 1 auto; min-height: 0">
    <!-- Sidebar -->
    <div v-show="showSidebar" class="col-3 q-pa-sm scroll" style="height: 100%; min-height: 0; overflow-y: auto">
      <!-- THE TREE PANEL (`TreePanel.vue`, 2026-10-26): this panel and the mobile one were two copies that differed in
           one attribute, so they are one file now - that file's header carries the move, the class each surface passes
           it and why. A tree selection still emits TWO events onward here: `update:selectedKey` and `node-select`. -->
      <TreePanel
        :tree-data="treeData"
        :selected-key="selectedKey"
        :expanded-keys="expandedKeys"
        class="q-pa-sm text-caption scroll"
        @update:selected="onTreeSelected"
        @update:expanded="onTreeExpanded"
        @node-history="handleNodeHistory"
      />

      <!-- THE NOTES PANEL (`NotesPanel.vue`, 2026-10-26): the same move `TreePanel.vue` was, for the same defect -
           this table and its two custom cells were written twice, once here and once in `MobileLayout.vue`. The table,
           its attributes, both cells, the four selection/row bindings (D-5's layout half), the History button and the
           comments that named them moved with it; this surface decides the class and relays the panel's THREE emits -
           the fourth name, `note-restore`, was the panel's own `Restore` BUTTON's relay, added 2026-10-27 (item 22) and
           removed 2026-10-28 on ask 30, because the two menu `Restore` entries are enough - and the show-deleted tick is
           the panel's own markup, decided nowhere here. -->
      <NotesPanel
        :notes-data="notesData"
        :note-columns="noteColumns"
        :selected-note="selectedNote"
        :notes-total="notesTotal"
        :notes-page="notesPage"
        class="q-pa-sm text-caption scroll"
        @update:selectedNote="onNoteSelected"
        @row-click="onRowClick"
        @history="handleHistory"
        @pagination="onNotesPagination"
      />
    </div>

    <!-- Editor -->
    <div
      :class="[
        showSidebar && showAssistant
          ? 'col-5'
          : showSidebar && !showAssistant
            ? 'col-9'
            : !showSidebar && showAssistant
              ? 'col-7'
              : 'col-12',
      ]"
      class="relative"
      style="height: 100%; min-height: 0; overflow-y: auto"
    >
      <div class="q-pa-sm">
        <q-expansion-item dense dense-toggle default-opened icon="edit" :label="currentNote?.title">
          <div id="vditor"></div>

          <!--
              <div class="q-mt-sm">
                <q-btn
                  flat
                  icon="save"
                  label="Save"
                  @click="handleSaveNote"
                  size="md"
                  dense
                >
                  <q-tooltip>Save item (Alt+W/Cmd+W)</q-tooltip>
                </q-btn>               
              </div>
               -->
        </q-expansion-item>
      </div>
    </div>

    <!-- Assistant panel: an honest placeholder. There is no AI behind it - the lightbulb
             button in Browse.vue only toggles this div. Building the assistant is P8 of
             docs/MASTER_PLAN.md; claiming "I am your assistant!" was the opposite of P3's point. -->

    <!-- THE 2026-12-18 HEIGHT PAIR, on the owner's ordered word, verbatim: "there is no vertical scroller in the
         assistant panel, and the assistant panel is not taking the full width, there is a gap, fix that". THE DEFECT IS
         THE ONE THE 14 Nov BLOCK ABOVE NAMED AND LEFT HERE: that block wrote that this panel "carries 0 height rule", and
         at this stop it still did. MEASURED in the 18 Dec scratch mock of this exact chain (1280x900) that the HOST
         FITMENT block of `src/features/assistant/styles/assistant.css` names: with 0 height rule here, this div is a flex
         item answering the row on its OWN CONTENT FLOOR -- panel 4457 tall inside a row measured 748, clip 0, 0 bar
         anywhere; the module's shell stood a viewport tall inside it, so the composer sat 152 px past the fold while the
         list's own overflow clipped 3542 inside a region the row had already clipped. WHAT CHANGES HERE: this div now
         spells the pair its two siblings spell at :45 and at :92 -- `height: 100%` AND `min-height: 0` -- and the block
         above is the reason BOTH are written: the share alone is clamped straight back to the content by the flex floor.
         WHAT IS NOT COPIED, named rather than missed: the `overflow-y: auto` those two siblings spell beside their pair.
         This panel's own module owns its list scroller (`.native-list` in `src/features/assistant/styles/assistant.css`:
         flex 1, min-height 0, overflow auto) and a bar on the panel too would be two scrollers over one content. THE
         SAME MOCK WITH THE PAIR: shell 732 against this row's 748 -- the gap under the panel is gone -- and its list 496
         against 4206 of content under a working bar, composer bottom == shell bottom. THE WIDTH HALF OF HIS SENTENCE, the
         8 px `q-pa-sm` frame this panel still carries, is answered inside that module's own stylesheet on the same day and
         not here: the padding stays because the title row sits in it. THE MOBILE HALF is handled the same day, named in
         `MobileLayout.vue`. -->
    <!-- 2026-12-18 (owner's word verbatim "basically the assistant panel is having a col-3
         instead of a col-4, fix it"): with both panels open the row summed 3 (sidebar) + 5
         (editor) + 3 (assistant) = 11 -- one whole column of gap, which is the gap this panel
         was named for. The assistant half grows to 4 and the row closes at 3 + 5 + 4 = 12.
         0 other column moved: the sidebar's col-3 and the editor's 5/9/7/12 stand. -->
    <div
      v-if="showAssistant"
      :class="[showSidebar ? 'col-4' : 'col-5']"
      class="assistant-panel relative q-pa-sm"
      style="height: 100%; min-height: 0"
    >
      <!-- P8 ROW `R8.3` GROUP A (2026-11-07, the owner's letter "B" naming the whole group): the two words this panel prints
           are rows of `src/i18n/messages.ts` now, asked at the moment the panel is drawn -- and they are the SAME two rows
           `MobileLayout.vue` asks, because both layouts print the same heading and the same honest sentence. 'Assistant' is
           spelled the same way in French as in English, which is a decision named in the dictionary and not an oversight. -->
      <!-- THE 2026-12-18 MOUNT, on the owner's ordered word, verbatim: "Then do Implementation B". The honest
           placeholder paragraph is OUT of this panel and what stands under the heading now is the ScopedChat2 port
           (`../features/assistant/AssistantChat.vue`); the heading row is still asked here and the sentence is asked
           nowhere, while both rows stay in the dictionary untouched. WHAT THIS PANEL DOES NOT CARRY, named rather than
           left to be discovered: it takes the night face of the host that draws it and writes 0 own dark toggle of its
           own in this markup. -->
      <!-- 2026-12-18 (the owner's ordered word, verbatim: "Remove 'Assistant' label on the top of the assistant
           panel, we don't need it"): the heading `<p>` is OUT of this panel. The panel's only top word is now the
           brand the mounted module paints in its own Header (`ScopedChat2` + logo,
           `src/features/assistant/components/Header.vue`). THE DICTIONARY IS UNTOUCHED: the row
           `layout.assistant.title.label` stands in `src/i18n/messages/` asked by 0 markup now -- the exact ruling the
           placeholder row of this same panel got the same day ("a row no markup asks is the dictionary's own
           business"). The `msg` import left with the heading: 0 asks remained in this file. The blocks above this one
           describe the panel as it stood when they were written; this block is the state as of this stop. -->
      <AssistantChat />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import type { QTableColumn } from 'quasar';

import type { Note } from '../models/Note';
// P4.4: the tree arrives as the app's own model (`src/models/TreeNode.ts`), which is the same object list
// the Move-note dialog renders. `QTreeNode` is still what `<q-tree>` reads - `AppTreeNode` is assignable
// to it - but it is no longer the name the app stores things under.
import type { AppTreeNode } from '../models/TreeNode';
import TreePanel from './TreePanel.vue';
import NotesPanel from './NotesPanel.vue';
// THE ASSISTANT, 2026-12-18 (`Implementation B`): the ScopedChat2 port, mounted by both layouts.
import AssistantChat from '../features/assistant/AssistantChat.vue';

export default defineComponent({
  name: 'DesktopLayout',
  components: { TreePanel, NotesPanel, AssistantChat },

  props: {
    showSidebar: Boolean,
    showAssistant: Boolean,

    treeData: { type: Array as PropType<AppTreeNode[]>, required: true },
    notesData: { type: Array as PropType<Note[]>, required: true },
    noteColumns: { type: Array as PropType<QTableColumn[]>, required: true },

    /* D-9 (P4.fix-4): a single QTree node key, the shape QTree's `v-model:selected` expects.
       It used to be `Array as PropType<string[] | null>` - the layout handler then wrapped the key back
       into `[key]`, which is why the sidebar selection was never rendered. See the comment on
       `selectedKey` in Browse.vue. */
    selectedKey: {
      type: String as PropType<string | null>,
      default: null,
    },
    /* D-10 (P4.4b): the open node keys, and the emit that gives them back. QTree delegates when `expanded`
       is defined - `localSetExpanded` (QTree.js:1046-1086) copies the set, applies the toggle and
       `emit('update:expanded', target)` INSTEAD of keeping its own state - so a one-way `:expanded` would
       render the stored list but freeze the arrows: every click would emit into a parent that ignores it.
       Both halves are bound here on purpose. Never null: QTree seeds `innerExpanded` from this prop and
       builds a Set of it (QTree.js:253-255). */
    expandedKeys: {
      type: Array as PropType<string[]>,
      default: () => [],
    },
    selectedNote: Array as PropType<Note[]>,

    /* P5.10 (server-driven pager): the two names the notes panel needs to draw its pager, passed through and decided
       nowhere here - the count and the page are `src/stores/notesStore.ts`'s and the request that follows a page click
       is `../features/browse/useBrowseTreeWiring.ts`'s. */
    notesTotal: { type: Number, required: true },
    notesPage: { type: Number, required: true },

    /* P4.5: was a loose `Object` (Quasar's `Record<string, any>`), which accepted anything. `Browse` now
       types its `currentNote` ref as `Note | null`, and a plain `Object` prop cannot express `null` -
       typecheck refused the binding. Same retype in MobileLayout.vue. */
    currentNote: {
      type: Object as PropType<Note | null>,
      default: null,
    },

    // P3.3: the old `editorClass: String` / `assistantClass: String` props are gone. Nothing
    // passed them and nothing read them - the layout styling is decided inside this component
    // (the col-* classes below), so they were two names for a hook that did not exist.
  },

  emits: [
    'update:selectedKey',
    'update:expandedKeys',
    'update:selectedNote',
    'node-select',
    'row-click',
    'history',
    'node-history',
    'pagination',
  ],

  setup(_, { emit }) {
    /* The key is passed through unwrapped. `no-selection-unset` on the q-tree is what keeps this
       behaviour-preserving: without it, a second click on the already-selected node makes QTree emit
       null (QTree.js:1694), which would reach `onNodeSelect(null)` and empty the notes table - today the
       array shape makes that unset unreachable. With the prop, re-clicking the selected node changes
       nothing (QTree.js:1695-1697 emits nothing at all). */
    const onTreeSelected = (key: string | null) => {
      emit('update:selectedKey', key ?? null);
      emit('node-select', key ?? null);
    };

    const onNoteSelected = (selection: readonly Note[]) => {
      // P4.5a (D-5): the pass-through Browse.vue's `onTableSelection` needs. It is bound on the notes panel above;
      // the payload is QTable's own (table-row-selection.js:54-62) and `NotesPanel.vue` already handed up a fresh
      // array of the shared row objects, so this relay changes nothing about the selection - which is what keeps
      // `notesStore` its only owner. `readonly Note[]` because that is how QTable types the emit
      // (`quasar/dist/types/index.d.ts:14280, (newSelected: readonly any[]) => void`).
      emit('update:selectedNote', selection);
    };

    /* QTree has already computed the new list (the toggle, the dedup, the accordion collapse if `accordion`
       were ever set); the parent's whole job is to remember it. Passing it straight through - no merge here -
       is what keeps the store the single owner of what is open. `readonly` because that is how QTree types the
       event payload (dist/types/api/qtree.d.ts); the value it builds is a fresh array (`[...target]`,
       QTree.js:1049), so the store can own it as its own state. */
    const onTreeExpanded = (expanded: readonly string[]) => {
      emit('update:expandedKeys', [...expanded]);
    };

    /* QTable's `@row-click` hands over (event, row, index); the row is typed now that the notes list has
       one owner (P4.4's `notesStore`), so the pass-through no longer needs `any[]`. `Browse.vue`'s
       `onRowClick` already had exactly this signature. */
    const onRowClick = (event: Event, row: Note, index: number) => {
      emit('row-click', event, row, index);
    };

    const handleHistory = () => {
      emit('history');
    };

    /* 2026-10-26: the tree panel's folder-history entry, passed on - the guard is `useHistory.ts`'s own. */
    const handleNodeHistory = () => {
      emit('node-history');
    };

    /* P5.10: QTable's own pagination payload, handed up untouched - which page is wanted is decided by
       `useBrowseTreeWiring.ts`, the file that already owns the notes request. */
    const onNotesPagination = (pagination: { page?: number }) => {
      emit('pagination', pagination);
    };

    return {
      // 2026-12-18 (the same act as the heading `<p>` above, the owner's word verbatim: "Remove 'Assistant' label on
      // the top of the assistant panel, we don't need it"): the `msg` binding left this return with its last ask --
      // the shorthand property is how the old `R8.3` comment exposed it to the template, and 0 asks remain here.
      onTreeSelected,
      onTreeExpanded,
      onNoteSelected,
      onRowClick,
      handleHistory,
      handleNodeHistory,
      onNotesPagination,
    };
  },
});
</script>
