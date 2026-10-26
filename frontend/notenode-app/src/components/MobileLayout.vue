<template>
  <div class="row q-pa-none q-ma-none lt-md">
    <div v-show="mobileMode === 'tree'">
      <!-- Sidebar -->
      <div v-show="showSidebar" class="q-pa-sm scroll" style="height: calc(-128px + 100vh); overflow-y: auto">
        <!-- THE TREE PANEL (`TreePanel.vue`, 2026-10-26): the same one `DesktopLayout.vue` renders. This surface's own
             decision is the class - the mobile panel does not scroll the way the desktop one does - and the handlers
             below are still this layout's, because a tree selection here emits TWO events onward. -->
        <TreePanel
          :tree-data="treeData"
          :selected-key="selectedKey"
          :expanded-keys="expandedKeys"
          class="q-pa-sm text-caption"
          @update:selected="onTreeSelected"
          @update:expanded="onTreeExpanded"
          @node-history="handleNodeHistory"
        />

        <!-- Notes panel: no `expand-separator` here either (your word, 2026-10-26) - TreePanel.vue names why. -->
        <q-expansion-item
          dense
          dense-toggle
          class="q-pa-sm text-caption"
          default-opened
          icon="description"
          label="Notes"
        >
          <!-- Notes Table -->
          <!-- P4.5a (D-5): the same unbound emit as on the desktop table - see the comment in
               DesktopLayout.vue. Both layouts declare the tick column (selection="single"), both were silent
               about what ticking it emits, and MobileLayout is the one the 768 px walk uses. -->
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
    </div>

    <!-- Editor -->
    <div v-show="mobileMode === 'editor'">
      <div class="q-pa-sm relative" style="height: calc(100vh - 128px); overflow-y: auto">
        <div class="q-pa-sm">
          <q-expansion-item dense dense-toggle default-opened icon="edit" :label="currentNote?.title">
            <div id="vditorMobile"></div>
          </q-expansion-item>
        </div>
      </div>
    </div>

    <!-- Assistant panel: an honest placeholder (see the same change in DesktopLayout.vue).
             There is no AI behind it; the assistant is a P8 item. -->
    <div v-show="mobileMode === 'assistant'">
      <div v-if="showAssistant" class="assistant-panel relative q-pa-sm">
        <p class="q-mb-sm text-weight-medium">Assistant</p>
        <p class="q-mb-none text-caption">
          Not implemented yet. This panel is an empty placeholder - nothing here talks to a model, and no note content
          is sent anywhere.
        </p>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import type { QTableColumn } from 'quasar';
import type { Note } from '../models/Note';
// P4.4: see the same change in DesktopLayout.vue - the app's own tree model, assignable to `QTreeNode`.
import type { AppTreeNode } from '../models/TreeNode';
import TreePanel from './TreePanel.vue';
import { formatShortDate } from '../utils/dateUtils';

export default defineComponent({
  name: 'MobileLayout',

  components: { TreePanel },

  props: {
    mobileMode: {
      type: String,
      required: true,
    },

    showSidebar: Boolean,
    showAssistant: Boolean,

    treeData: { type: Array as PropType<AppTreeNode[]>, required: true },
    notesData: { type: Array as PropType<Note[]>, required: true },
    noteColumns: { type: Array as PropType<QTableColumn[]>, required: true },

    /* D-9 (P4.fix-4): same shape change as in DesktopLayout.vue - one QTree node key, not an array.
       `selected-color="primary"` is added above as well: the desktop tree had it and this one did not, so
       even a correctly-selected mobile node fell back to Quasar's own selected colour for the label
       (`.q-tree__node--selected .q-tree__node-header-content { color:#9e9e9e }`, measured in the built
       CSS) - grey on a grey/dark panel, i.e. no visible selection either. */
    selectedKey: {
      type: String as PropType<string | null>,
      default: null,
    },
    /* D-10 (P4.4b): the same two-way binding as in DesktopLayout.vue - QTree delegates expansion to the
       parent when `expanded` is defined (QTree.js:1046-1086), so the prop and the emit are a pair and a
       layout that had only one of them would freeze the arrows. */
    expandedKeys: {
      type: Array as PropType<string[]>,
      default: () => [],
    },
    selectedNote: Array as PropType<Note[]>,

    /* P4.5: `Object` -> `Object as PropType<Note | null>` (the same retype as in DesktopLayout.vue): a
       loose Object prop widens to `Record<string, any> | undefined`, which `Note | null` is not
       assignable to. */
    currentNote: {
      type: Object as PropType<Note | null>,
      default: null,
    },

    // P3.3: `editorClass` / `assistantClass` are gone - nothing ever passed them and nothing
    // read them (same change as in DesktopLayout.vue).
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
    /* See the same comment in DesktopLayout.vue: `no-selection-unset` is what keeps a second click on the
       selected node from unselecting it and emptying the notes table. */
    const onTreeSelected = (key: string | null) => {
      emit('update:selectedKey', key ?? null);
      emit('node-select', key ?? null);
    };

    const onNoteSelected = (selection: readonly Note[]) => {
      // P4.5a (D-5): bound on the q-table above now (it was dead code here too). QTable's own payload
      // (table-row-selection.js:54-62), typed `readonly` exactly like QTree's expanded payload, copied into
      // the mutable array `notesStore` owns - same row objects, new array.
      emit('update:selectedNote', [...selection]);
    };

    /* See the same comment in DesktopLayout.vue: QTree has already computed the new list, this layout only
       hands it over - as a copy, because the event payload is typed readonly and the store owns its own array.
       The `treeRef` that used to sit on this layout's own `q-tree` now sits on `TreePanel.vue`, still unused by
       any component: it is the handle a later step would use for expandAll() / collapseAll(), which is not what
       D-10 needed. */
    const onTreeExpanded = (expanded: readonly string[]) => {
      emit('update:expandedKeys', [...expanded]);
    };

    /* See the same change in DesktopLayout.vue: QTable's `@row-click` payload is typed, so the
       pass-through does not need `any[]` any more. */
    const onRowClick = (event: Event, row: Note, index: number) => {
      emit('row-click', event, row, index);
    };

    const handleHistory = () => {
      emit('history');
    };

    /* 2026-10-26: the tree panel's folder-history entry, passed on and decided nowhere here - the guard and the
       dialog belong to `src/features/history/useHistory.ts`, one folder picked or nothing opens. */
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
