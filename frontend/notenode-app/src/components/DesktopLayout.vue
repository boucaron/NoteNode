<template>
  <!-- DESKTOP: Main Layout -->
  <div class="row q-pa-none q-ma-none gt-sm">
    <!-- Sidebar -->
    <div v-show="showSidebar" class="col-3 q-pa-sm scroll" style="height: calc(-128px + 100vh); overflow-y: auto">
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

      <!-- Notes panel: no `expand-separator` here either (your word, 2026-10-26) - TreePanel.vue names why. -->
      <q-expansion-item
        dense
        dense-toggle
        class="q-pa-sm text-caption scroll"
        default-opened
        icon="description"
        label="Notes"
      >
        <!-- Notes Table -->
        <!-- P4.5a (D-5): the tick column this table draws exists only because `selection` is set (render probe
             case F), and ticking it makes QTable emit its own proposed selection. Until now that emit went
             nowhere: `onNoteSelected` below was declared, returned from setup and never bound - dead code
             since a265e6e - so a checkbox tick changed nothing on screen, raised no unsaved-changes guard and
             loaded nothing. Binding the emit is the half of D-5 the layouts own; the decision itself is
             Browse.vue's `onTableSelection` (src/features/note/useNoteRowSelection.ts). -->
        <q-table
          :rows="notesData"
          :columns="noteColumns"
          row-key="id"
          dense
          selection="single"
          :selected="selectedNote"
          @update:selected="onNoteSelected"
          @row-click="onRowClick"
        >
          <!-- Custom cell for createDate -->
          <template v-slot:body-cell-createDate="props">
            <q-td>
              <span :title="props.row.createDate">
                {{ formatShortDate(props.row.createDate) }}
              </span>
            </q-td>
          </template>

          <!-- Custom cell for name -->
          <template v-slot:body-cell-title="props">
            <q-td>
              <span>
                {{ props.row.title }}

                <q-tooltip>
                  {{ formatShortDate(props.row.createDate) }}
                  {{ props.row.active }}
                </q-tooltip>
              </span>
            </q-td>
          </template>
        </q-table>

        <div class="q-mt-sm">
          <q-btn flat icon="history" label="History" @click="handleHistory" dense size="sm">
            <q-tooltip>History of the note</q-tooltip>
          </q-btn>
        </div>
      </q-expansion-item>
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
      style="height: calc(100vh - 128px); overflow-y: auto"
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
    <div v-if="showAssistant" :class="[showSidebar ? 'col-3' : 'col-5']" class="assistant-panel relative q-pa-sm">
      <p class="q-mb-sm text-weight-medium">Assistant</p>
      <p class="q-mb-none text-caption">
        Not implemented yet. This panel is an empty placeholder - nothing here talks to a model, and no note content is
        sent anywhere.
      </p>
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
import { formatShortDate } from '../utils/dateUtils';

export default defineComponent({
  name: 'DesktopLayout',
  components: { TreePanel },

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
      // P4.5a (D-5): the pass-through Browse.vue's `onTableSelection` needs. It is now bound on the
      // q-table above; the payload is QTable's own (table-row-selection.js:54-62) and is handed up untouched -
      // this layout decides nothing about selection, which is what keeps notesStore its only owner.
      // `readonly Note[]` because that is how QTable types the emit (`quasar/dist/types/index.d.ts:14280,
      // (newSelected: readonly any[]) => void` - the same shape as the `readonly string[]` QTree hands `onTreeExpanded` below); the copy is what `notesStore` owns as
      // its own state - the row OBJECTS are shared, only the array is new.
      emit('update:selectedNote', [...selection]);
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

    return {
      formatShortDate,
      onTreeSelected,
      onTreeExpanded,
      onNoteSelected,
      onRowClick,
      handleHistory,
      handleNodeHistory,
    };
  },
});
</script>
