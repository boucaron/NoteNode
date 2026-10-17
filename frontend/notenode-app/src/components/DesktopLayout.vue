<template>
  <!-- DESKTOP: Main Layout -->
      <div class="row q-pa-none q-ma-none gt-sm">

        <!-- Sidebar -->
        <div
          v-show="showSidebar"
          class="col-3 q-pa-sm scroll"
          style="height: calc(-128px + 100vh); overflow-y: auto;"
        >
          <q-expansion-item dense dense-toggle  class="q-pa-sm text-caption scroll"       
            expand-separator default-opened icon="folder" label="Tree Nodes" size="xs">
            <q-tree ref="treeRef"
              :nodes="treeData"
              node-key="key"
              :selected="selectedKeys"
              @update:selected="onTreeSelected" 
              selection="single"
              selected-color="primary"
              dense            
            />
          </q-expansion-item>

          <q-expansion-item dense dense-toggle class="q-pa-sm text-caption scroll" 
            expand-separator default-opened icon="description" label="Notes">
            <!-- Notes Table -->
            <q-table
              :rows="notesData"
              :columns="noteColumns"
              row-key="id"
              dense
              selection="single"
              :selected="selectedNote"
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
                      {{ props.row.active}}
                    </q-tooltip>
                  </span>
                </q-td>
              </template>

            </q-table>

            <div class="q-mt-sm">
              <q-btn
                flat
                icon="history"
                label="History"
                @click="handleHistory"
                dense
                size="sm"
              >
                <q-tooltip>History of the note</q-tooltip>
              </q-btn>
            </div>
          </q-expansion-item>
        </div>

        <!-- Editor -->
        <div
          :class="[
            showSidebar && showAssistant ? 'col-5' :
            showSidebar && !showAssistant ? 'col-9' :
            !showSidebar && showAssistant ? 'col-7' :
            'col-12'
          ]"
          class="relative"
          style="height: calc(100vh - 128px); overflow-y: auto;"
        >
          <div class="q-pa-sm">
            <q-expansion-item dense dense-toggle
                default-opened icon="edit" :label="currentNote?.title">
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
        <div
          v-if="showAssistant"
          :class="[
            showSidebar ? 'col-3' : 'col-5'
          ]"
          class="relative bg-grey-2 q-pa-sm"
        >
          <p class="q-mb-sm text-weight-medium">Assistant</p>
          <p class="q-mb-none text-caption">
            Not implemented yet. This panel is an empty placeholder - nothing here talks to a
            model, and no note content is sent anywhere.
          </p>
        </div>
      </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import type { QTreeNode, QTableColumn } from 'quasar';
import type { Note } from '../models/Note';
import { formatShortDate } from '../utils/dateUtils';

export default defineComponent({
  name: 'DesktopLayout',

  props: {
    showSidebar: Boolean,
    showAssistant: Boolean,

    treeData: { type: Array as PropType<QTreeNode[]>, required: true },
    notesData: { type: Array as PropType<Note[]>, required: true },
    noteColumns: { type: Array as PropType<QTableColumn[]>, required: true },

   selectedKeys: {
    type: Array as PropType<string[] | null>,
    default: null
    },
    selectedNote: Array as PropType<Note[]>,

    currentNote: Object

    // P3.3: the old `editorClass: String` / `assistantClass: String` props are gone. Nothing
    // passed them and nothing read them - the layout styling is decided inside this component
    // (the col-* classes below), so they were two names for a hook that did not exist.
  },

  emits: [
    'update:selectedKeys',
    'update:selectedNote',
    'node-select',
    'row-click',
    'history'
  ],

    setup(_, { emit }) {

        const onTreeSelected = (key: string | null) => {
            emit('update:selectedKeys',  key ? [key] : null)
            emit('node-select', key)
        }

        const onNoteSelected = (selection: any[]) => {
            emit('update:selectedNote', selection)
        }

        const onRowClick = (...args: any[]) => {
            emit('row-click', ...args)
        }

        const handleHistory = () => {
            emit('history')
        }

        return {
            formatShortDate,
            onTreeSelected,
            onNoteSelected,
            onRowClick,
            handleHistory
        }
        }
})
</script>