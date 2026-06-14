<template>
  <div class="column full-height">    

    <!-- Top bar -->
    <div class="q-pa-sm">

      <!-- Toolbar: Sidebar toggle + App title + menus -->
      <div class="row items-center q-gutter-sm">
       
         <!-- Mobile drawer toggle -->
        <q-btn
          flat dense round
          icon="navigation"
          size="sm"
          class="lt-md q-ml-xs"
          @click="mobileMenuOpen = !mobileMenuOpen"
        />
        <!-- Sidebar toggle -->
        <q-btn  size="sm" flat dense round icon="menu" @click="toggleSidebar" aria-label="Toggle sidebar" />
        <!-- App title -->
        <q-toolbar-title class="text-subtitle2">NoteNode
          <q-chip
            dense
            size="sm"
            class="q-ml-sm"
            color="grey-3"
            text-color="dark"
          >
            {{ modeLabel }}
          </q-chip>
        </q-toolbar-title>

        <!-- Desktop - Top menus -->
        <div class="row q-gutter-sm items-center gt-sm">
          <q-btn-dropdown
            v-for="menu in modelItems"
            :key="menu.label"
            flat dense
            round
            :icon="menu.icon"
            :label="menu.label"
            auto-close
            size="sm"
          >
            <q-list padding class="q-pa-none text-caption">
              <q-item dense
                v-for="item in menu.items"
                :key="item.label"
                clickable
                @click="item.command && item.command()"
                class="q-pa-xs"
              >
                <q-item-section avatar>
                  <q-icon :name="item.icon" size="16px" />
                </q-item-section>
                <q-item-section class="text-caption">{{ item.label }}</q-item-section>
              </q-item>
            </q-list>
          </q-btn-dropdown>
        </div>

        <!-- AI toggle -->
        <q-btn class="gt-sm"  size="sm" flat dense round icon="lightbulb" @click="toggleAssistant" title="Toggle AI" />
      </div>

      <!-- Mobile - Drawer -->
         <q-drawer
          v-model="mobileMenuOpen"
          side="left"
          overlay
          behavior="mobile"
          bordered
          :width="260"
          swipe-open
          swipe-close
        >
          <q-list padding>

            <template
              v-for="menu in modelItems"
              :key="menu.label"
            >

              <q-expansion-item
                :icon="menu.icon"
                :label="menu.label"
                expand-separator
              >

                <q-list dense>

                  <q-item
                    v-for="item in menu.items"
                    :key="item.label"
                    clickable
                    v-ripple
                   @click="item.command && item.command()"
                  >
                    <q-item-section avatar>
                      <q-icon :name="item.icon" />
                    </q-item-section>

                    <q-item-section>
                      {{ item.label }}
                    </q-item-section>

                  </q-item>

                </q-list>

              </q-expansion-item>

            </template>

          </q-list>
        </q-drawer>

      <!-- Full-width search bar -->
      <div class="row q-mt-sm">
        <q-input
          filled
          debounce="300"
          dense
          v-model="searchQuery"
          placeholder="Search notes..."
          @update:model-value="onAutocompleteSearch"
          class="col"
        >
          <template v-slot:prepend>
            <q-icon size="xs"  name="search" />
          </template>

          <q-menu v-if="filteredSuggestions.length > 0">
            <q-list padding>
              <q-item
                v-for="o in filteredSuggestions"
                :key="o.label"
                clickable
                @click="onAutocompleteSelect(o)"
              >
                <q-item-section avatar>
                  <q-icon :name="getIcon(o)" :color="o.loaded ? 'positive' : ''" />
                </q-item-section>
                <q-item-section>{{ o.label }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-input>
      </div>

    </div>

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
              v-model:selected="selectedKeys"
              @update:selected="onNodeSelect" 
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
              v-model:selected="selectedNote"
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

        <!-- AI Assistant Panel -->
        <div
          v-if="showAssistant"
          :class="[
            showSidebar ? 'col-3' : 'col-5'
          ]"
          class="relative bg-grey-2 q-pa-sm"
        >
          <p>I am your assistant!</p>
        </div>
      </div>

      <!-- MOBILE  Main Layout -->
      <div class="row q-pa-none q-ma-none lt-md">
        <div v-show="mobileMode === 'tree'">
          <!-- Sidebar -->
          <div
            v-show="showSidebar"
            class="q-pa-sm scroll"
             style="height: calc(-128px + 100vh); overflow-y: auto;"
          >
            <q-expansion-item dense dense-toggle  class="q-pa-sm text-caption"       
              expand-separator default-opened icon="folder" label="Tree Nodes" size="xs">
              <q-tree ref="treeRef"
                :nodes="treeData"
                node-key="key"
                v-model:selected="selectedKeys"
                @update:selected="onNodeSelect" 
                dense            
              />
            </q-expansion-item>

            <q-expansion-item dense dense-toggle class="q-pa-sm text-caption" 
              expand-separator default-opened icon="description" label="Notes">
              <!-- Notes Table -->
              <q-table
                :rows="notesData"
                :columns="noteColumns"
                row-key="id"
                dense
                selection="single"
                v-model:selected="selectedNote"
                @row-click="onRowClick"
                @selection="onNoteSelection"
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
        </div>

        <!-- Editor -->
        <div v-show="mobileMode === 'editor'">
        <div
         class="q-pa-sm relative"
           style="height: calc(100vh - 128px); overflow-y: auto;"
        >
          <div class="q-pa-sm">
            <q-expansion-item dense dense-toggle
                default-opened icon="edit" :label="currentNote?.title">
              <div id="vditorMobile"></div>                       
            </q-expansion-item>
          </div>
        </div>
        </div>

        <!-- AI Assistant Panel -->
        <div v-show="mobileMode === 'assistant'">
        <div
          v-if="showAssistant"         
          class="relative bg-grey-2 q-pa-sm"
        >
          <p>I am your assistant!</p>
        </div>
        </div>

      </div>
    
  </div>


   



    <!-- 🛑 DIALOGS COME NEXT (PART 2) -->
    <!-- ABOUT -->
      <AboutDialog
          v-model="aboutDialogVisible"
          :user="user"
        />
    <!-- NETWORK ERROR -->
    <NetworkErrorDialog
      v-model="networkErrorDialogVisible"
      :message="networkErrorDialogMessage"
    />
    


    <!-- RENAME NOTE -->
    <q-dialog v-model="renameNoteDialogVisible">
      <q-card style="width: 400px; max-width: 90vw">
        <q-card-section class="text-h6">Rename Note</q-card-section>

        <q-card-section>
          <q-input v-model="renameInput" label="New Title" filled />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn dense size="md" flat label="Cancel" @click="cancelNoteRename" />
          <q-btn dense size="md" flat label="Confirm" color="primary" @click="confirmNoteRename" />
        </q-card-actions>
      </q-card>
    </q-dialog>


    <!-- NEW NOTE -->
    <q-dialog v-model="newNoteDialogVisible">
      <q-card style="width: 400px; max-width: 90vw">
        <q-card-section class="text-h6">New Note</q-card-section>

        <q-card-section>
          <q-input v-model="newNoteInput" label="Title" filled />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn dense size="md" flat label="Cancel" @click="cancelNewNote" />
          <q-btn dense size="md" flat label="Confirm" color="primary" @click="confirmNewNote" />
        </q-card-actions>
      </q-card>
    </q-dialog>


    <!-- DELETE NOTE -->
    <q-dialog v-model="deleteNoteDialogVisible">
      <q-card style="width: 400px; max-width: 90vw">
        <q-card-section class="text-h6">Delete Note</q-card-section>       

        <q-card-section class="row items-center">
          <q-icon name="warning" size="42px" color="warning" class="q-mr-md" />
          <p>Are you sure you want to delete this note?<br>You can undo this later.</p>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn dense size="md" flat label="Cancel" @click="cancelDeleteNote" />
          <q-btn dense size="md" flat label="Confirm" color="primary" @click="confirmDeleteNote" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- MOVE NOTE-->
      <q-dialog v-model="moveNoteDialogVisible">
      <q-card style="width: 400px; max-width: 90vw">
        <q-card-section class="text-h6">Move Note</q-card-section>

        <q-card-section class="row items-center">
          <q-icon name="warning" size="42px" color="warning" class="q-mr-md" />
          <p>Please select the Node where you want to move this note.</p>
        </q-card-section>

        <q-card-section class="row items-center scroll">
          <q-tree ref="moveNoteTreeRef"
              :nodes="moveNoteTreeData"
              node-key="key"
              v-model:selected="moveNoteSelectedKeys"
              @update:selected="onMoveNoteSelect" 
              dense            
            />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn dense size="md" flat label="Cancel" @click="cancelMoveNote" />
          <q-btn dense size="md" flat label="Confirm" color="primary" @click="confirmMoveNote" />
        </q-card-actions>
      </q-card>
    </q-dialog>



    <!-- NEW NODE -->
    <q-dialog v-model="newNodeDialogVisible">
      <q-card style="width: 400px; max-width: 90vw">
        <q-card-section class="text-h6">New Node</q-card-section>

        <q-card-section>
          <q-input v-model="newNodeInput" label="Title" filled />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn dense size="md" flat label="Cancel" @click="cancelNewNode" />
          <q-btn dense size="md" flat label="Confirm" color="primary" @click="confirmNewNode" />
        </q-card-actions>
      </q-card>
    </q-dialog>


    <!-- DELETE NODE -->
    <q-dialog v-model="deleteNodeDialogVisible">
      <q-card style="width: 400px; max-width: 90vw">
        <q-card-section class="text-h6">Delete Node</q-card-section>

        <q-card-section class="row items-center">
          <q-icon name="warning" size="42px" color="warning" class="q-mr-md" />
          <p>Are you sure you want to delete this node?<br>You can undo this later.</p>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn dense size="md" flat label="Cancel" @click="cancelDeleteNode" />
          <q-btn dense size="md" flat label="Confirm" color="primary" @click="confirmDeleteNode" />
        </q-card-actions>
      </q-card>
    </q-dialog>


    <!-- RENAME NODE -->
    <q-dialog v-model="renameNodeDialogVisible">
      <q-card style="width: 400px; max-width: 90vw">
        <q-card-section class="text-h6">Rename Node</q-card-section>

        <q-card-section>
          <q-input v-model="renameNodeInput" label="New Name" filled />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn dense size="md" flat label="Cancel" @click="cancelNodeRename" />
          <q-btn dense size="md" flat label="Confirm" color="primary" @click="confirmNodeRename" />
        </q-card-actions>
      </q-card>
    </q-dialog>


    <!-- HISTORY -->
    <HistoryDialog
        v-model="historyDialogVisible"
        :selectedNote="selectedNote"
        :isDark="isDark"
     />
    

    <!-- ATTACHMENTS -->
    <q-dialog v-model="attachmentDialogVisible">
      <q-card style="width: 90vw; max-width: 95vw;">
        <q-card-section class="text-h6">Attachments and Uploads</q-card-section>

        <q-table
          :rows="attachments"
          :columns="attachmentsColumns"
          row-key="sha256Signature"
          :rows-per-page-options="[10]"
          selection="single"
          v-model:selected="selectedAttachment"
          @row-click="onRowAttachmentClick"
        >
          <template v-slot:body-cell-isDeleted="props">
            <q-chip
              :color="props.row.isDeleted ? 'negative' : 'positive'"
              text-color="white"
              dense
            >
              {{ props.row.isDeleted ? 'Yes' : 'No' }}
            </q-chip>
          </template>
        </q-table>

        <q-card-actions align="right">
          <q-btn dense size="md" flat label="Close" @click="closeDialogAttachment" />
          <q-btn dense size="md" flat label="Insert" color="primary" @click="insertDialogAttachment" />
        </q-card-actions>
      </q-card>
    </q-dialog>
</template>

  
  <script lang="ts">
    import { defineComponent, ref, onMounted, onUnmounted, computed } from 'vue'

    /* 📌 Quasar Component Imports (auto-import works too if enabled) */
    import {
      QLayout,
      QHeader,
      QFooter,
      QDrawer,
      QPageContainer,
      QPage,
      QToolbar,
      QToolbarTitle,
      QList,
      QItem,
      QItemSection,
      QItemLabel,
      QBtn,
      QIcon,
      QInput,
      QDialog,
      QCard,
      QCardSection,
      QCardActions,
      QSeparator,
      QMenu,
      QAvatar,
      QBreadcrumbs,
      QBreadcrumbsEl,
      QTooltip,
      QTable,
      QTh,
      QTr,
      QTd,
      QTree,
      QSpace,
      Dark,
      QTreeNode,
      useQuasar,
      is
    } from 'quasar'

    /* 📌 User + Stores */
    import { useUserStore } from '../stores/userStore'
    
    /* 📌 Models */
    import { NoteNode } from '../models/NoteNode'
    import { Note } from '../models/Note'
    import { SuggestionItem } from '../models/SuggestionItem'
    import { NoteAttachment } from '../models/NoteAttachment'

    /* 📌 Markdown Editor (Vditor still works standalone) */
    import Vditor from 'vditor'
    import 'vditor/dist/index.css'

    /* 📌 Networking */
    import axios from 'axios'
    import { Notify } from 'quasar'




  import AboutDialog from "../components/AboutDialog.vue";
  import NetworkErrorDialog from '../components/NetworkErrorDialog.vue';
  import HistoryDialog from '../components/HistoryDialog.vue'

  export default defineComponent({
    
    name: 'Browse',
    components: {
      QLayout,
      QHeader,
      QFooter,
      QDrawer,
      QPageContainer,
      QPage,
      QToolbar,
      QToolbarTitle,
      QList,
      QItem,
      QItemSection,
      QItemLabel,
      QBtn,
      QIcon,
      QInput,
      QDialog,
      QCard,
      QCardSection,
      QCardActions,
      QSeparator,
      QMenu,
      QAvatar,
      QBreadcrumbs,
      QBreadcrumbsEl,
      QTooltip,
      QTable,
      QTh,
      QTr,
      QTd,
      QTree,
      QSpace,
      AboutDialog,
      NetworkErrorDialog,
      HistoryDialog
    },
    setup() {
       
        const $q = useQuasar();

        const vditorContent = ref('');        
        const vditorInstance = ref<Vditor | null>(null); // Ref to store Vditor instance       

        const searchQuery = ref('');
        const treeRef = ref();
        const treeData = ref<QTreeNode[]>([]);
        const nodeMap = ref(new Map<string, any>());
        const currentNote = ref();
        const selectedKeys = ref([]); // Object to store selected node keys
        const selectedNote =ref<Note[]>([]); // Object to store selected note key

        const moveNoteTreeRef = ref();
        const moveNoteTreeData = ref<QTreeNode[]>([]);
        const moveNoteNodeMap = ref(new Map<string, any>());        
        const moveNoteSelectedKeys = ref([]); // Object to store selected node keys
      

        const user = ref('');

        const mobileMenuOpen = ref(false);
        const mobileMode = ref('tree');

        /** BEGIN SIDE BAR STUFF */      
        const showSidebar = ref(true)
        const showAssistant = ref(false);
        const sidebarWidth = ref(300) // Initial width in px

        const toggleSidebar = () => {     
          const isMobile = $q.screen.lt.md;     
          if ( !isMobile ) {
            showSidebar.value = !showSidebar.value;
            return;
          }

        // MOBILE MODE SWITCH
          if (mobileMode.value === 'tree') mobileMode.value = 'editor'
          else if (mobileMode.value === 'editor') mobileMode.value = 'assistant'
          else mobileMode.value = 'tree'
        }

        // Resizing logic
        let startX = 0
        let startWidth = 0

        const startResize = (event: MouseEvent) => {
          startX = event.clientX
          startWidth = sidebarWidth.value
          document.addEventListener('mousemove', onResize)
          document.addEventListener('mouseup', stopResize)
        }

        const onResize = (event: MouseEvent) => {
          const delta = event.clientX - startX
          sidebarWidth.value = Math.max(150, startWidth + delta) // min 150px
        }

        const stopResize = () => {
          document.removeEventListener('mousemove', onResize)
          document.removeEventListener('mouseup', stopResize)
        }

        const toggleAssistant = () => {
            showAssistant.value = !showAssistant.value;
        }
        /** END SIDE BAR STUFF */
      
        const modelItems = ref([
          {
            label: "Node",
            icon: 'folder',
            items: [
              {
                label: "New",
                icon: "add",
                command: () => handleNewNode(),
                tooltip: "Create a new node"
              },
              {
                label: "Rename",
                icon: "edit",
                command: () => handleRenameNode()
              },
              {
                label: "Delete",
                icon: "delete",
                command: () => handleDeleteNode()
              },
              {
                label: "Refresh",
                icon: "refresh",
                command: () => handleRefresh(),
                tooltip: "Refresh the Tree Node"
              }
            ]
          },
          {
            label: "Note",
            icon: "description",
            items: [
              {
                label: "New",
                icon: "add",
                command: () => handleNewNote(),
                tooltip: "Create a new note (Alt+N/Cmd+N)"
              },
              {
                label: "Rename",
                icon: "edit",
                command: () => handleRenameNote(),
                tooltip: "Rename a note (Alt+R/Cmd+R, F2)"
              },
              {
                label: "Move",
                icon: "move",
                command: () => handleMoveNote(),
                tooltip: "Move a note"
              },
              {
                label: "Save",
                icon: "save",
                command: () => handleSaveNote(),
                tooltip: "Save a note (Alt+W/Cmd+W)"
              },
              {
                label: "Delete",
                icon: "delete",
                command: () => handleDeleteNote(),
                tooltip: "Delete a note (Alt+D/Cmd+D)"
              }
            ]
          },
          {
            label: "Edit",
            icon: "edit",
            items: [
              {
                label: "Cut Note",
                icon: "content_cut",
                command: () => handleCut(),
                tooltip: "Cut a note (Alt+X/Cmd+X)"
              },
              {
                label: "Copy Note",
                icon: "content_copy",
                command: () => handleCopy(),
                tooltip: "Copy a note (Alt+C/Cmd+C)"
              },
              {
                label: "Paste Note",
                icon: "content_paste",
                command: () => handlePaste(),
                tooltip: "Paste a note (Alt+V/Cmd+V)"
              }
            ]
          },
          {
            label: "View",
            icon: "visibility",
            items: [
              {
                label: "Font Increase",
                icon: "add",
                command: () => handleFontIncrease(),
                tooltip: "Increase the font size"
              },
              {
                label: "Font Decrease",
                icon: "remove",
                command: () => handleFontDecrease(),
                tooltip: "Decrease the font size"
              },
              {
                label: "Font Defaults",
                icon: "tune",
                command: () => handleFontDefaults(),
                tooltip: "Reset the font size"
              },
              {
                label: "Day Mode",
                icon: "light_mode",
                command: () => dayMode(),
                tooltip: "Day Mode Display"
              },
              {
                label: "Night Mode",
                icon: "dark_mode",
                command: () => nightMode(),
                tooltip: "Night Mode Display"
              }
            ]
          },
          {
            label: "Help",
            icon: "help",
            items: [
              {
                label: "Documentation",
                icon: "menu_book",
                tooltip: "Open Documentation"
              },
              {
                label: "About",
                icon: "info",
                command: () => showAboutDialog(),
                tooltip: "About the application"
              }
            ]
          }
        ]);


     

      const aboutDialogVisible = ref(false)
      const networkErrorDialogVisible = ref(false)
      const networkErrorDialogMessage = ref('')

      const renameNoteDialogVisible = ref(false)
      const renameNoteInput = ref('')

      const newNoteDialogVisible = ref(false)
      const newNoteInput = ref('')

      const deleteNoteDialogVisible = ref(false)
      const moveNoteDialogVisible = ref(false);

      const newNodeDialogVisible = ref(false)
      const newNodeInput = ref('')

      const deleteNodeDialogVisible = ref(false)

      const renameNodeDialogVisible = ref(false)
      const renameNodeInput = ref('')

      const nodeSelected = ref<QTreeNode | null>(null);
      const moveNoteNodeSelected = ref<QTreeNode | null>(null);
      const notesData = ref<Note[]>([])

      const isDark = ref(false)

      
      const attachments = ref<NoteAttachment[]>([])
      const selectedAttachment = ref<NoteAttachment[]>([]);



      // Define Quasar table columns
      const noteColumns = ref([
          {
            name: 'title',
            label: 'Title',
            field: (row: Note) => row.title,
            align: 'left',
            sortable: true
          },
        /*  {
            name: 'createDate',
            label: 'Created At',
            field: (row: Note) => row.createDate,
            align: 'left',
            sortable: true
          } */
        ]);



      // Attachments table
      const attachmentsColumns = ref([
        /* {
            name: 'sha256Signature',
            label: 'SHA256',
            field: (row: NoteAttachment) => row.sha256Signature,
            align: 'left',
            sortable: true
          }, */
        {
            name: 'filename',
            label: 'Filename',
            field: (row: NoteAttachment) => row.filename,
            align: 'left',
            sortable: true
          },
           {
            name: 'mimeType',
            label: 'Type',
            field: (row: NoteAttachment) => row.mimeType,
            align: 'left',
            sortable: true
          },
        {
            name: 'createDate',
            label: 'Created At',
            field: (row: NoteAttachment) => row.createdAt,
            align: 'left',
            sortable: true
          }
      ]);
            

      // ABOUT
      const showAboutDialog = () => {
        console.log('showAboutDialog')

        const userStore = useUserStore()
        user.value = `${userStore.firstname} ${userStore.lastname} (${userStore.login})`

        aboutDialogVisible.value = true
      }

      // NETWORK ERROR
      const showNetworkErrorDialog = (msg?: string) => {
        if (msg) networkErrorDialogMessage.value = msg
        networkErrorDialogVisible.value = true
      }

      // QUASAR NOTIFY EXAMPLE to replace toast
      const notifySuccess = (msg: string) => {
        Notify.create({ type: 'positive', message: msg })
      }

      const notifyError = (msg: string) => {
        Notify.create({ type: 'negative', message: msg })
      }

    const getVDitorContent = () => {
        console.log('getVDitorContent called + ' + vditorInstance.value?.getValue());
        vditorContent.value = vditorInstance.value?.getValue() ?? 'No value';
    }

    const setVDitorContent = () => {
        console.log('setVDitorContent called + ');
        vditorInstance.value?.setValue('# Whatever works');
    }
    
    
    const handleCopy = () => console.log('Copy action triggered!');
    const handlePaste = () => console.log('Paste action triggered!');
    const handleCut = () => console.log('Cut action triggered!');
    

    // Dynamic font size control (affects whole app)
    const fontSize = ref(1) // 1rem baseline

    const applyFontSize = () => {
      document.documentElement.style.setProperty('--app-font-size', `${fontSize.value}rem`)
    }

    const handleFontIncrease = () => {
      fontSize.value = +(fontSize.value + 0.1).toFixed(2)
      applyFontSize()
    }

    const handleFontDecrease = () => {
      if (fontSize.value > 0.5) {
        fontSize.value = +(fontSize.value - 0.1).toFixed(2)
        applyFontSize()
      }
    }

    const handleFontDefaults = () => {
      fontSize.value = 1
      applyFontSize()
    }

    
    const dayMode = () => {
      console.log('dayMode')
      isDark.value = false

      // Quasar light mode
      Dark.set(false)

      // Optional: remove any leftover custom dark classes
      document.documentElement.classList.remove('my-app-dark')
      document.documentElement.classList.add('my-app-day')

      // Vditor theme
      vditorInstance.value?.setTheme('classic')
    }

    const nightMode = () => {
      console.log('nightMode')
      isDark.value = true

      // Quasar dark mode
      Dark.set(true)

      // Optional compatibility class
      document.documentElement.classList.remove('my-app-day')
      document.documentElement.classList.add('my-app-dark')

      // Vditor theme
      vditorInstance.value?.setTheme('dark')
    }

   

    const handleRefresh = () => { 
      console.log('RefreshNodeNotes'); 
      loadNodeNodes();
    }
    
    const handleHistory = () => {
      console.log('History');
      showHistory();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey) {
        switch (event.key.toLowerCase()) {
          case 'n': // Alt+N
            handleNewNote();
            event.preventDefault();
            break;
          case 'c': // Alt+C
            handleCopy();
            event.preventDefault();
            break;
          case 'v': // Alt+V
            handlePaste();
            event.preventDefault();
            break;
          case 'd': // Alt+D
            handleDeleteNote();
            event.preventDefault();
            break;
          case 'x': // Alt+X
            handleCut();
            event.preventDefault();
            break;
          case 'r': // Alt+R
            handleRenameNote();
            event.preventDefault();
            break;
          case 'w': // Alt+W
            handleSaveNote();
            event.preventDefault();
            break;          
        }
      } else {
        if (event.key === 'F2') { // F2 for Renaming
            handleRenameNote();
            event.preventDefault();
        } 
      }
    };

    onUnmounted(() => {
      window.removeEventListener('keydown', handleKeyDown);
    });

    onMounted(() => {

      handleRefresh();


      window.addEventListener('keydown', handleKeyDown);
      
     

      const desktopToolbar = [
          {
            hotkey: '',
            name: 'save',
            tipPosition: 's',
            tip: 'Save',
            className: 'right',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none"  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l5 5v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/>    <rect x="7" y="3" width="8" height="5" rx="1" ry="1"/>  <path d="M7 15h10v5H7z"/> </svg>',
            click () { handleSaveNote()}, 
          },
          "upload",
            {
              hotkey: '',
              name: 'sponsor',
              tipPosition: 's',
              tip: 'List Attachments',
              className: 'right',
              icon: '<svg t="1589994565028" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2808" width="32" height="32"><path d="M506.6 423.6m-29.8 0a29.8 29.8 0 1 0 59.6 0 29.8 29.8 0 1 0-59.6 0Z" fill="#0F0F0F" p-id="2809"></path><path d="M717.8 114.5c-83.5 0-158.4 65.4-211.2 122-52.7-56.6-127.7-122-211.2-122-159.5 0-273.9 129.3-273.9 288.9C21.5 562.9 429.3 913 506.6 913s485.1-350.1 485.1-509.7c0.1-159.5-114.4-288.8-273.9-288.8z" fill="#FAFCFB" p-id="2810"></path><path d="M506.6 926c-22 0-61-20.1-116-59.6-51.5-37-109.9-86.4-164.6-139-65.4-63-217.5-220.6-217.5-324 0-81.4 28.6-157.1 80.6-213.1 53.2-57.2 126.4-88.8 206.3-88.8 40 0 81.8 14.1 124.2 41.9 28.1 18.4 56.6 42.8 86.9 74.2 30.3-31.5 58.9-55.8 86.9-74.2 42.5-27.8 84.3-41.9 124.2-41.9 79.9 0 153.2 31.5 206.3 88.8 52 56 80.6 131.7 80.6 213.1 0 103.4-152.1 261-217.5 324-54.6 52.6-113.1 102-164.6 139-54.8 39.5-93.8 59.6-115.8 59.6zM295.4 127.5c-72.6 0-139.1 28.6-187.3 80.4-47.5 51.2-73.7 120.6-73.7 195.4 0 64.8 78.3 178.9 209.6 305.3 53.8 51.8 111.2 100.3 161.7 136.6 56.1 40.4 88.9 54.8 100.9 54.8s44.7-14.4 100.9-54.8c50.5-36.3 108-84.9 161.7-136.6 131.2-126.4 209.6-240.5 209.6-305.3 0-74.9-26.2-144.2-73.7-195.4-48.2-51.9-114.7-80.4-187.3-80.4-61.8 0-127.8 38.5-201.7 117.9-2.5 2.6-5.9 4.1-9.5 4.1s-7.1-1.5-9.5-4.1C423.2 166 357.2 127.5 295.4 127.5z" fill="#141414" p-id="2811"></path><path d="M353.9 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2812"></path><path d="M659.3 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2813"></path><path d="M411.6 538.5c0 52.3 42.8 95 95 95 52.3 0 95-42.8 95-95v-31.7h-190v31.7z" fill="#5B5143" p-id="2814"></path><path d="M506.6 646.5c-59.6 0-108-48.5-108-108v-31.7c0-7.2 5.8-13 13-13h190.1c7.2 0 13 5.8 13 13v31.7c0 59.5-48.5 108-108.1 108z m-82-126.7v18.7c0 45.2 36.8 82 82 82s82-36.8 82-82v-18.7h-164z" fill="#141414" p-id="2815"></path><path d="M450.4 578.9a54.7 27.5 0 1 0 109.4 0 54.7 27.5 0 1 0-109.4 0Z" fill="#EA64F9" p-id="2816"></path><path d="M256 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2817"></path><path d="M703.3 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2818"></path></svg>',
              click () { showAttachmentDialog() },
            },
           "|",
            "emoji",
            "headings",
            "bold",
            "italic",
            "strike",
            "link",
            "|",
            "list",
            "ordered-list",
            "check",
            "outdent",
            "indent",
            "|",
            "quote",
            "line",
            "code",
            "inline-code",
            "insert-before",
            "insert-after",
            "|",            
            "record",
            "table",
            "|",
            "undo",
            "redo",
            "|",
            "fullscreen",
            "edit-mode",
            {
                name: "more",
                toolbar: [
                    "both",
                    "code-theme",
                    "content-theme",
                    "export",
                    "outline",
                    "preview",
                    "devtools",
                    "info",
                    "help",
                ],
            },
        ];


        const mobileToolbar = [
          {
            hotkey: '',
            name: 'save',
            tipPosition: 's',
            tip: 'Save',
            className: 'right',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none"  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l5 5v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/>    <rect x="7" y="3" width="8" height="5" rx="1" ry="1"/>  <path d="M7 15h10v5H7z"/> </svg>',
            click () { handleSaveNote()}, 
          },
          "upload",
            {
              hotkey: '',
              name: 'sponsor',
              tipPosition: 's',
              tip: 'List Attachments',
              className: 'right',
              icon: '<svg t="1589994565028" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2808" width="32" height="32"><path d="M506.6 423.6m-29.8 0a29.8 29.8 0 1 0 59.6 0 29.8 29.8 0 1 0-59.6 0Z" fill="#0F0F0F" p-id="2809"></path><path d="M717.8 114.5c-83.5 0-158.4 65.4-211.2 122-52.7-56.6-127.7-122-211.2-122-159.5 0-273.9 129.3-273.9 288.9C21.5 562.9 429.3 913 506.6 913s485.1-350.1 485.1-509.7c0.1-159.5-114.4-288.8-273.9-288.8z" fill="#FAFCFB" p-id="2810"></path><path d="M506.6 926c-22 0-61-20.1-116-59.6-51.5-37-109.9-86.4-164.6-139-65.4-63-217.5-220.6-217.5-324 0-81.4 28.6-157.1 80.6-213.1 53.2-57.2 126.4-88.8 206.3-88.8 40 0 81.8 14.1 124.2 41.9 28.1 18.4 56.6 42.8 86.9 74.2 30.3-31.5 58.9-55.8 86.9-74.2 42.5-27.8 84.3-41.9 124.2-41.9 79.9 0 153.2 31.5 206.3 88.8 52 56 80.6 131.7 80.6 213.1 0 103.4-152.1 261-217.5 324-54.6 52.6-113.1 102-164.6 139-54.8 39.5-93.8 59.6-115.8 59.6zM295.4 127.5c-72.6 0-139.1 28.6-187.3 80.4-47.5 51.2-73.7 120.6-73.7 195.4 0 64.8 78.3 178.9 209.6 305.3 53.8 51.8 111.2 100.3 161.7 136.6 56.1 40.4 88.9 54.8 100.9 54.8s44.7-14.4 100.9-54.8c50.5-36.3 108-84.9 161.7-136.6 131.2-126.4 209.6-240.5 209.6-305.3 0-74.9-26.2-144.2-73.7-195.4-48.2-51.9-114.7-80.4-187.3-80.4-61.8 0-127.8 38.5-201.7 117.9-2.5 2.6-5.9 4.1-9.5 4.1s-7.1-1.5-9.5-4.1C423.2 166 357.2 127.5 295.4 127.5z" fill="#141414" p-id="2811"></path><path d="M353.9 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2812"></path><path d="M659.3 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2813"></path><path d="M411.6 538.5c0 52.3 42.8 95 95 95 52.3 0 95-42.8 95-95v-31.7h-190v31.7z" fill="#5B5143" p-id="2814"></path><path d="M506.6 646.5c-59.6 0-108-48.5-108-108v-31.7c0-7.2 5.8-13 13-13h190.1c7.2 0 13 5.8 13 13v31.7c0 59.5-48.5 108-108.1 108z m-82-126.7v18.7c0 45.2 36.8 82 82 82s82-36.8 82-82v-18.7h-164z" fill="#141414" p-id="2815"></path><path d="M450.4 578.9a54.7 27.5 0 1 0 109.4 0 54.7 27.5 0 1 0-109.4 0Z" fill="#EA64F9" p-id="2816"></path><path d="M256 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2817"></path><path d="M703.3 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2818"></path></svg>',
              click () { showAttachmentDialog() },
            },
            {
                name: "more",
                icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="32" height="32" fill="none"><circle cx="512" cy="512" r="430" fill="#FAFCFB" stroke="#141414" stroke-width="36"/><path d="M690 300 C640 240 560 220 480 220 C360 220 280 290 280 390 C280 470 340 520 450 545 L560 570 C640 588 680 620 680 685 C680 770 605 825 490 825 C390 825 310 790 250 730" stroke="#141414" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M610 360 C560 320 500 315 450 330" stroke="#EA64F9" stroke-width="36" stroke-linecap="round" opacity="0.9"/><circle cx="720" cy="270" r="36" fill="#EFAFF9"/></svg>',
                toolbar: [                    
                    "emoji",
                    "headings",
                    "bold",
                    "italic",
                    "strike",
                    "link",                    
                    "list",
                    "ordered-list",
                    "check",                                                 
                ],
            },
            {
              name: "more",
              icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="32" height="32" fill="none"><rect x="170" y="120" width="684" height="784" rx="120" fill="#FAFCFB" stroke="#141414" stroke-width="36"/><path d="M360 260 H560 C640 260 690 310 690 390 C690 450 650 500 590 515 C670 530 720 590 720 660 C720 760 650 840 530 840 H360 Z" stroke="#141414" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M380 320 H560 C610 320 640 350 640 390 C640 440 600 470 540 470 H380 Z" fill="#EFAFF9"/><path d="M380 560 H580 C640 560 680 600 680 660 C680 720 630 770 540 770 H380 Z" fill="#EA64F9"/></svg>',
              toolbar: [
                    "outdent",
                    "indent",                    
                    "quote",
                    "line",
                    "code",
                    "inline-code",
                    "insert-before",
                    "insert-after",                           
                    "record",
                    "table",                    
                    "undo",
                    "redo",          
              ],
            },
            {
              name: "more",
              toolbar: [
                    "fullscreen",
                    "edit-mode",
                    "both",
                    "code-theme",
                    "content-theme",
                    "export",
                    "outline",
                    "preview",
                    "devtools",
                    "info",
                    "help",
              ],
            },
        ];


      const isMobile = $q.screen.lt.md;
      const toolbar = isMobile ? mobileToolbar: desktopToolbar;
      const vditorInstanceName = isMobile ? 'vditorMobile': 'vditor';


      // Initialize Vditor and assign it to vditorInstance
      vditorInstance.value = new Vditor(vditorInstanceName, {
        value: '# Loading', // Initial value
        height: 'auto',
        lang: 'en_US',
        theme: 'classic',
        // toolbar: ['emoji', 'headings', 'bold', 'italic', 'list'],
        toolbarConfig: {
          hide: false,
          pin: true,
        },
        toolbar: toolbar,
        upload: {
          url: '/api/attachments/upload',
          fieldName: 'file',
          multiple: false,
          max: 1000 * 1024 * 1024, // 1 GB limit for testing
          accept: 'image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,audio/*,video/*', // Optional: restrict to file types
          success: (vditor, responseText) => {
            try {
              console.log('response text = ' + responseText);
              const response = typeof responseText === "string"
                ? JSON.parse(responseText)
                : responseText; // fallback if already an object

              console.log("Parsed upload response:", response);

              const isImage = response.mimeType && response.mimeType.startsWith("image/");

              if (response?.isDuplicated) {
                console.log('The uploaded file already exists, skipping and retrieving the existing file')
                Notify.create({
                  type: 'positive',
                  message: 'File already exists, using existing entry'
                })
              } else {
                Notify.create({
                  type: 'positive',
                  message: 'Upload saved successfully!'
                })
              }
              
              

              if (isImage) {
                console.log('isImage true');
                vditorInstance.value?.insertValue(`![${response.filename}](/api/attachments/download/${response.sha256Signature})`);
              } else {
                console.log('isImage false');
                vditorInstance.value?.insertValue(`[${response.filename}](/api/attachments/download/${response.sha256Signature})`);
              }
            } catch (err) {
              console.error("Invalid response from upload API:", responseText);
            }
          },
          error: (msg) => {
            console.error("Upload failed:", msg);
          },
        },


        
        after() {
          // Update vditorContent after editor initialization
          vditorContent.value = vditorInstance.value?.getValue() ?? '';          
        },
      });



     
      
    });


    
      const loadNodeNodes = async () => {
        console.log('loadNodeNodes called');

        const url = '/api/notenodes/active';

        try {
          const response = await axios.get(url);
          const data: NoteNode[] = response?.data ?? [];

          treeData.value = [];          
          nodeMap.value.clear();
          moveNoteTreeData.value = [];
          moveNoteNodeMap.value.clear();

          const tempMap = new Map<string, QTreeNode>();
          const moveNoteTempMap = new Map<string, QTreeNode>();

          // 1️⃣ Build QTreeNodes
          data.forEach((node) => {
            const treeNode: QTreeNode = {
              key: node.id,
              label: node.name,
              data: node,
              parentId: node.parentId ?? null,   // 🔒 normalize to null
              children: []
            };

            tempMap.set(treeNode.key, treeNode);

            const treeNode2: QTreeNode = {
              key: node.id,
              label: node.name,
              data: node,
              parentId: node.parentId ?? null,
              children: []
            };

            moveNoteTempMap.set(treeNode2.key, treeNode2);

          });

          // 2️⃣ Wire parents/children
          tempMap.forEach((treeNode) => {
            if (treeNode.parentId === null) {
              // Root node
              treeData.value.push(treeNode);
            } else {
              const parent = tempMap.get(treeNode.parentId);

              if (parent) {
                if (!parent.children) {
                  parent.children = [];
                }
                parent.children.push(treeNode);
              } else {
                console.warn(
                  `Parent node ${treeNode.parentId} not found for ${treeNode.key}`
                );
                // Fallback: treat as root (data corruption case)
                treeData.value.push(treeNode);
              }
            }
           
            // 3️⃣ Keep nodeMap in sync
            nodeMap.value.set(treeNode.key, treeNode);          
          });

          console.log('Tree loaded:', treeData.value);


          // 2️⃣ Wire parents/children
          moveNoteTempMap.forEach((treeNode) => {
            if (treeNode.parentId === null) {
              // Root node
              moveNoteTreeData.value.push(treeNode);
            } else {
              const parent = moveNoteTempMap.get(treeNode.parentId);

              if (parent) {
                if (!parent.children) {
                  parent.children = [];
                }
                parent.children.push(treeNode);
              } else {
                console.warn(
                  `Parent node ${treeNode.parentId} not found for ${treeNode.key}`
                );
                // Fallback: treat as root (data corruption case)
                moveNoteTreeData.value.push(treeNode);
              }
            }
           
            // 3️⃣ Keep nodeMap in sync
            moveNoteNodeMap.value.set(treeNode.key, treeNode);          
          });

        } catch (error: any) {
          console.error('Error loading tree:', error);
          networkErrorDialogMessage.value = `URL = ${url}, error = ${error}`;
          networkErrorDialogVisible.value = true;

          Notify.create({
            type: 'negative',
            message: 'Error loading tree'
          });
        }
      };


    const onNodeSelect = (event: any) => {
      console.log('onNodeSelect event:', event);

      if (!event) {
        // Only clear tree selection (root context)
        nodeSelected.value = null;
        return;
      }

      const key: string = event;

      const node = treeRef.value.getNodeByKey(key);
      if (!node) {
        console.warn('Node not found for key:', key);
        nodeSelected.value = null;
        return;
      }

      // Tree node only
      nodeSelected.value = node;

      console.log('Fetching details for notenode ID:', node.data.id);

      // Notes logic unchanged
      notesData.value = [];
      selectedNote.value = [];

      const url = '/api/notes/parent/' + node.data.id;
      axios.get(url)
        .then((response) => {
          if (response?.data) {
            notesData.value = response.data;
          }
        })
        .catch((error) => {
          console.error(error);
          networkErrorDialogMessage.value =
            'URL was = ' + url + ' error = ' + error;
          showNetworkErrorDialog();
        });
    };

    const onNodeUnselect = (event: any) => {
      console.log('event ' + JSON.stringify(event));
      nodeSelected.value = null;
    };

    const onMoveNoteSelect = (event: any) => {
      console.log('onMoveNoteSelect event:', event);

      if (!event) {
        // Only clear tree selection (root context)
        moveNoteNodeSelected.value = null;
        return;
      }

      const key: string = event;

      const node = moveNoteTreeRef.value.getNodeByKey(key);
      if (!node) {
        console.warn('Node not found for key:', key);
        moveNoteNodeSelected.value = null;
        return;
      }

      // Tree node only
      moveNoteNodeSelected.value = node;

      console.log('Fetching details for notenode ID:', node.data.id);

    };
    

    const hasContentChanged = () : boolean => {
      if (vditorContent.value !== vditorInstance.value?.getValue()) {
          return true;
      }
      return false;
    }



    const onRowClickFromSearch = (row: Note) => { 
       // Check for unsaved changes
      if (hasContentChanged()) {
        $q.dialog({
          title: 'Unsaved Changes',
          message: 'You have unsaved changes. Do you want to discard them?',
          icon: 'warning',       // optional
          persistent: true,      // prevents closing by ESC or click-out
          ok: { label: 'Discard' },
          cancel: { label: 'Cancel' }
        })
        .onOk(() => {
          loadRowContent(row);
        })
        .onCancel(() => {
          console.log('User rejected action due to unsaved changes.');
        });
      } else {        
        loadRowContent(row);
      }
    }

    const onRowClick = (evt: Event, row: Note, index: number) => {
      console.log('onRowClick row =', row, 'index =', index);

      const applySelection = () => {
        loadRowContent(row);
        
        selectedNote.value = [row];
      };

      if (hasContentChanged()) {
        $q.dialog({
          title: 'Unsaved Changes',
          message: 'You have unsaved changes. Do you want to discard them?',
          persistent: true,
          ok: { label: 'Discard' },
          cancel: { label: 'Cancel' }
        })
        .onOk(() => {
          applySelection();
        })
        .onCancel(() => {
          console.log('User rejected action due to unsaved changes.');
        });
      } else {
        applySelection();
      }
    };


    const onNoteSelection = (details: {
      rows: Note[]
      added: boolean
      evt: Event | null
    }) => {
      const row = details.rows[0];

      console.log('onNoteSelection row =', row);

      if (!row) {
        // Deselection — do nothing
        return;
      }

      // 🔎 Resolve correct index from current rows
      const index = notesData.value.findIndex(n => n.id === row.id);

      if (index === -1) {
        console.warn('Selected note not found in notesData:', row);
        return;
      }

      // 🔁 Delegate to the SAME logic as row click
      onRowClick(row, index);
    };



    const loadRowContent = (rowData: any) => {
      if (!rowData) {
        console.warn('loadRowContent called with null or undefined rowData');
        return;
      }

      // Set the editor content
      const content = rowData.content || ''; // default to empty string if content missing
      vditorInstance.value?.setValue(content);

      // Update reactive content value
      vditorContent.value = vditorInstance.value?.getValue() || '';

      // Store current note
      currentNote.value = rowData;
    };


    const handleSaveNote = () => { 
      console.log('Save action triggered!'); 
      if ( vditorInstance.value !== undefined && vditorInstance.value !== null &&
           currentNote.value !== null && currentNote !== undefined ) {

            // Prevent to save the same content
            if (  vditorContent.value === vditorInstance.value?.getValue() ) {
              console.warn('handleSave() - still the same content - skipping');
              return;
            }
            
            vditorContent.value = vditorInstance.value?.getValue();

            const note : Note = {
              id: currentNote.value.id,
              title: currentNote.value.title,
              content: vditorContent.value,
              createDate: currentNote.value.createDate,
              parentNotenodeId: currentNote.value.parentNotenodeId,
              active: currentNote.value.active
            };

          const url = '/api/notes';
          axios.post(url, note) 
          .then(function (response) {
            // handle success
            console.log(response);
            console.log('Success');

            Notify.create({
                  type: 'positive',
                  message: 'Note saved successfully!',
                  timeout: 3000
                });

            if ( response !== null && response !== undefined ) {
              const noteToUpdate = notesData.value.find((t: Note) => t.id === currentNote.value.id);
              if (noteToUpdate) {
                Object.assign(noteToUpdate, note);
              } else {
                console.error('After save - cannot find the row in the list to update...');
              }
            }                
          })
          .catch(function (error) {
            // handle error
            console.error('Error ' + error);
            networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
             
            Notify.create({
                type: 'negative',
                message: error?.message || 'An error occurred while saving.',
                timeout: 5000
              });

            showNetworkErrorDialog();
          })
          .finally(function () {
            // always executed
          });


      }
    }


    const handleRenameNote = () => {
      console.log('Rename action triggered!');
      if (vditorInstance.value !== undefined && vditorInstance.value !== null &&
          currentNote.value !== null && currentNote.value !== undefined) {
        // Set the rename input to the current title and show the rename dialog
        renameNoteInput.value = currentNote.value.title;
        renameNoteDialogVisible.value = true;
      }
    };

    const confirmNoteRename = () => { 
      console.log('Rename confirmed:', renameNoteInput.value);

      if (!renameNoteInput.value.trim()) {
        alert('The title cannot be empty!');
        renameNoteDialogVisible.value = false;
        return;
      }

      if ( vditorInstance.value !== undefined && vditorInstance.value !== null &&
           currentNote.value !== null && currentNote !== undefined ) {

          const url = '/api/notes/' + currentNote.value.id + '/rename'; // /notes/{noteId}/rename
          axios.patch(url, {
            newTitle: renameNoteInput.value
          }) 
          .then(function (response) {
            // handle success
            console.log(response);
            console.log('Success');
            renameNoteDialogVisible.value = false;
            if ( response !== null && response !== undefined ) {
              const note : Note = {
                id: currentNote.value.id,
                title: renameNoteInput.value,
                content: vditorContent.value, // we can rename before saving
                createDate: currentNote.value.createDate,
                parentNotenodeId: currentNote.value.parentNotenodeId,
                active: currentNote.value.active
              };

              const noteToUpdate = notesData.value.find((t: Note) => t.id === currentNote.value.id);
              if (noteToUpdate) {
                Object.assign(noteToUpdate, note);
              } else {               
                console.error('After save - cannot find the row in the list to update...');
              }
            }                
          })
          .catch(function (error) {
            renameNoteDialogVisible.value = false;
            // handle error
            console.error('Error ' + error);            
            networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
            showNetworkErrorDialog();
          })
          .finally(function () {
            // always executed
          });



      }
    }
    


    const cancelNoteRename = () => {
      console.log('Rename canceled');
      renameNoteDialogVisible.value = false;
    };


     
    
    const handleMoveNote = () => {
      console.log('Move action triggered!');

      if ( hasContentChanged() ) {
        $q.dialog({
          title: 'Unsaved Changes',
          message: 'You have unsaved changes. Do you want to discard them?',
          icon: 'warning',       // optional
          persistent: true,      // prevents closing by ESC or click-out
          ok: { label: 'Discard' },
          cancel: { label: 'Cancel' }
        })
        .onOk(() => {
           if (vditorInstance.value !== undefined && vditorInstance.value !== null &&
            currentNote.value !== null && currentNote.value !== undefined) {        
            moveNoteDialogVisible.value = true;
          }
        })
        .onCancel(() => {
          console.log('User rejected action due to unsaved changes.');
        });
      }
      else {
          if (vditorInstance.value !== undefined && vditorInstance.value !== null &&
            currentNote.value !== null && currentNote.value !== undefined) {        
            moveNoteDialogVisible.value = true;
        }
      }
     };

    const confirmMoveNote = () => {
      console.log('ConfirmMoveNote triggered !');

      if (currentNote.value !== null && currentNote.value !== undefined) {

        if (moveNoteNodeSelected.value === null || moveNoteNodeSelected.value === undefined) {
          alert("Please select a node on which to move !");
          return;
        }

        const newParentId = moveNoteNodeSelected.value.data.id;

        console.log('Moving currentNote id = ' + currentNote.value.id +
                    ' parent Id = ' + currentNote.value.parentNotenodeId);
        console.log(' --> to moveNoteNodeSelected = ' + newParentId);

        const url = '/api/notes/' + currentNote.value.id + '/move/' + newParentId;

        axios.patch(url)
          .then(function (response) {
            console.log('Move success:', response);

            moveNoteDialogVisible.value = false;

            if (response !== null && response !== undefined) {

              // update local state
              const note = notesData.value.find(
                (t: Note) => t.id === currentNote.value.id
              );

              if (note) {
                note.parentNotenodeId = newParentId;

                // Select the parentNode in the UI and the moved note
                findAndSelectNode(newParentId, note.id);


              } else {
                console.error('After move - cannot find note in list to update...');
              }
            }
          })
          .catch(function (error) {
            moveNoteDialogVisible.value = false;

            console.error('Move error:', error);

            networkErrorDialogMessage.value =
              'URL was = ' + url + ' error = ' + error;

            showNetworkErrorDialog();
          })
          .finally(function () {
            // optional cleanup
          });
    }

    moveNoteDialogVisible.value = false;
  };

    const cancelMoveNote= () => {
      console.log('MoveNote canceled');
      moveNoteDialogVisible.value = false;
    };







    const handleNewNote = () => {
      console.log('NewNote action triggered!');   
        newNoteDialogVisible.value = true;      
    };

    const confirmNewNote = () => { 
      console.log('NewNote confirmed:', renameNoteInput.value);

      if (!newNoteInput.value.trim()) {
        alert('The title cannot be empty!');
        newNoteDialogVisible.value = false;
        return;
      }
      if ( !nodeSelected || !nodeSelected.value || 
            !nodeSelected.value.data || !nodeSelected.value.data.id) {
        alert('Please select a node before');
        return;
      }

      const note : Note = {
              id: null,
              title: newNoteInput.value,
              content: '',
              createDate: new Date().toISOString(),
              parentNotenodeId: nodeSelected.value.data.id, //selected parent
              active: true
            };

      const url = '/api/notes';
      axios.post(url, note) 
      .then(function (response) {
        // handle success
        console.log(response);
        console.log('Success');
        if ( response !== null && response !== undefined ) {
         // Map the response data into the correct Note structure
        const createdNote: Note = {
          id: response.data.id,
          title: response.data.title,
          content: response.data.content,
          createDate: response.data.createDate,
          parentNotenodeId: response.data.parentNotenodeId,
          active: response.data.active
        };

        // Add the created note to the notesData array
        notesData.value = [...notesData.value, createdNote]; // Update the array reference

        // Select the last note created
        vditorInstance.value?.setValue(createdNote.content);
        vditorContent.value = vditorInstance.value?.getValue()?vditorInstance.value?.getValue():'';      
        currentNote.value = createdNote;
  
        }  
        newNoteDialogVisible.value = false;              
      })
      .catch(function (error) {
        newNoteDialogVisible.value = false;
        // handle error
        console.error('Error ' + error);
        networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
        showNetworkErrorDialog();
      })
      .finally(function () {
        // always executed
      });

    };


    const cancelNewNote= () => {
      console.log('NewNote canceled');
      newNoteDialogVisible.value = false;
    };


    const handleDeleteNote = () => { 
      console.log('Delete action triggered!');    
      if (vditorInstance.value !== undefined && vditorInstance.value !== null &&
          currentNote.value !== null && currentNote.value !== undefined) {        
          deleteNoteDialogVisible.value = true;
      }
    }; 
    
    const confirmDeleteNote = () => {
      console.log('ConfirmDeleteNote triggered !');
      if ( currentNote.value !== null && currentNote.value !== undefined ) {

        const noteId = currentNote.value.id;
        const url = `/api/notes/${noteId}`;

      axios.delete(url)
      .then(function (response) {
        // handle success
        console.log(response);
        console.log('Note deleted successfully!');
        
        // Remove the note from the local notesData array
        const noteIndex = notesData.value.findIndex(note => note.id === noteId);
        if (noteIndex !== -1) {
          notesData.value.splice(noteIndex, 1);          
        } else {
          console.warn('Note was not found in the local list.');
        }
        vditorInstance.value?.setValue('');
        vditorContent.value = vditorInstance.value?.getValue()?vditorInstance.value?.getValue():'';    
        currentNote.value = null;
       
      })
      .catch(function (error) {
        // handle error
        console.error('Error deleting note:', error);
        networkErrorDialogMessage.value = `Error deleting note. URL: ${url}. Error: ${error.message}`;
        networkErrorDialogVisible.value = true;
        newNoteDialogVisible.value = false;
      })
      .finally(function () {        
        deleteNoteDialogVisible.value = false;
      });

      
      }
      deleteNoteDialogVisible.value = false;
    };

    const cancelDeleteNote= () => {
      console.log('DeleteNote canceled');
      deleteNoteDialogVisible.value = false;
    };


    // Build Map once from the entire tree
    /* function rebuildNodeMap(nodes: any[]) {
      nodeMap.value.clear()

      const walk = (list: any[]) => {
        list.forEach(n => {
          nodeMap.value.set(n.key, n) // n.key is QTreeNode.id
          if (n.children?.length) walk(n.children)
        })
      }

      walk(nodes)
    } */

    // Compute breadcrumb path using Map + parentId (Quasar friendly)
      function computeBreadcrumb(selectedNode, notesData) {
        if (!selectedNode || !currentNote.value) {
          return []
        }

        // Safety: node selected must match note parent
        if (selectedNode.key !== currentNote.value.parentNotenodeId) {
          return undefined
        }

        const breadcrumb = []
        let current = selectedNode

        // Build ancestor path
        while (current) {
          breadcrumb.unshift({ label: current.label })
          current = current.parentId ? nodeMap.value.get(current.parentId) : undefined
        }

        // Add the note title
        breadcrumb.push({ label: currentNote.value.title })

        return breadcrumb
      }


    // Computed property for the breadcrumb model (PrimeVue expects an array of objects with 'label' and 'url')
    const breadcrumbItems = computed(() => {
        const nextValue = computeBreadcrumb(nodeSelected.value, notesData.value)
        return nextValue !== undefined ? nextValue : []
      });

    const handleNewNode= () => {
      console.log('NewNode ');
      newNodeDialogVisible.value = true;
    };

    const cancelNewNode= () => {
      console.log('NewNode canceled');
      newNodeDialogVisible.value = false;
    };



     // Function to add a child in the treeData by key
    // Used for newNode
    const updateNewNodeAppendChild = (
      parentKey: string,
      newChild: QTreeNode
    ) => {
      const parentNode = nodeMap.value.get(parentKey);

      if (!parentNode) {
        // This should NEVER happen now
        console.error(
          `Parent node with key '${parentKey}' not found in nodeMap.`,
          { parentKey, newChild }
        );
        throw new Error('Tree corruption: parent not found in nodeMap');
      }

      if (!Array.isArray(parentNode.children)) {
        parentNode.children = [];
      }

      parentNode.children.unshift(newChild);

      console.log('Value found = ' + parentKey + ' update done via nodeMap');
    };

    const confirmNewNode = () => {
      if (!newNodeInput.value.trim()) {
        alert('The name cannot be empty!');
        return;
      }

      let parent: string | null = null;

      if (nodeSelected.value) {
        parent =
          typeof nodeSelected.value === 'string'
            ? nodeSelected.value
            : nodeSelected.value.key;
      }

      const url = '/api/notenodes';

      const node: NoteNode = {
        id: null,
        name: newNodeInput.value,
        parentId: parent,
        createDate: new Date().toISOString(),
        active: true,
      };

      axios.post(url, node)
        .then((response) => {
          console.log(response);
          console.log('Success');

          if (response && response.data?.id) {
            node.id = response.data.id;

            const newNode: QTreeNode = {
              key: response.data.id,
              label: node.name,
              data: node,
              parentId: parent,
              children: []
            };

            nodeMap.value.set(newNode.key, newNode);

            if (parent === null) {
              treeData.value.unshift(newNode);
            } else {
              updateNewNodeAppendChild(parent, newNode);
            }

            // ✅ Close dialog ONLY on success
            newNodeDialogVisible.value = false;
          }
        })
        .catch((error) => {
          console.error('Error ' + error);
          networkErrorDialogMessage.value = 'URL was = ' + url + ' error = ' + error;
          showNetworkErrorDialog();
        });
    };



    const handleRenameNode= () => {
      console.log('RenameNode');
      if ( nodeSelected.value !== null && nodeSelected.value !== undefined  ) {
        renameNodeInput.value = nodeSelected.value.name;
        renameNodeDialogVisible.value = true;
      }
    };
    


       

    const cancelNodeRename= () => {
      console.log('RenameNode canceled');
      renameNodeDialogVisible.value = false;
    };


    // Function to update a field in the treeData by key
    // Used for rename
    const updateTreeNodeField = (key: string, newValue: string) => {
      const node = nodeMap.value.get(key);

      if (!node) {
        console.warn(`Node with key '${key}' not found in nodeMap.`);
        return;
      }

      console.log('Value found = ' + key + ' update done via nodeMap');

      // Update fields
      node.label = newValue;
      if (node.data) {
        node.data.name = newValue;
      }
    };



    const confirmNodeRename= () => {
      
      console.log('Rename confirmed:', renameNodeInput.value);

        if (!renameNodeInput.value.trim()) {
          alert('The title cannot be empty!');
          renameNodeDialogVisible.value = false;
          return;
        }

        if ( nodeSelected.value !== null && nodeSelected.value !== undefined ) {

            const url = '/api/notenodes/' + nodeSelected.value.id + '/rename'; 
            axios.patch(url, {
              newTitle: renameNodeInput.value
            }) 
            .then(function (response) {
              // handle success
              console.log(response);
              console.log('Success');
              renameNoteDialogVisible.value = false;
              if ( response !== null && response !== undefined ) {
                //Update tree UI
                updateTreeNodeField(nodeSelected.value.id, renameNodeInput.value);
              }                
            })
            .catch(function (error) {
              renameNodeDialogVisible.value = false;
              // handle error
              console.error('Error ' + error);            
              networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
              showNetworkErrorDialog();
            })
            .finally(function () {
              // always executed
            });



        }


      renameNodeDialogVisible.value = false;
    };

    const handleDeleteNode= () => {
      deleteNodeDialogVisible.value = true;
    };

    const cancelDeleteNode= () => {
      console.log('DeleteNode canceled');
      deleteNodeDialogVisible.value = false;
    };

   const confirmDeleteNode = () => {
      console.log('ConfirmDeleteNode triggered !');
      console.log('nodeSelected =', nodeSelected.value);

      if (!nodeSelected.value) {
        return;
      }

      // 🔒 Always resolve a real key
      const selectedKey =
        typeof nodeSelected.value === 'string'
          ? nodeSelected.value
          : nodeSelected.value.key;

      if (!selectedKey) {
        console.error('Selected node has no key!', nodeSelected.value);
        return;
      }

      const selectedNode = nodeMap.value.get(selectedKey);

      if (!selectedNode) {
        console.error('Selected node not found in nodeMap:', selectedKey);
        return;
      }

      const url = `/api/notenodes/${selectedKey}`;

      axios.delete(url)
        .then((response) => {
          console.log(response);
          console.log('Node deleted successfully!');

          const parentId: string | null = selectedNode.parentId ?? null;

          if (parentId === null) {
            // 🔹 Remove from root
            const idx = treeData.value.findIndex(
              n => n.key === selectedKey
            );

            if (idx !== -1) {
              treeData.value.splice(idx, 1);
            } else {
              console.warn('Root node not found in treeData for delete:', selectedKey);
            }
          } else {
            // 🔹 Remove from parent's children
            const parentNode = nodeMap.value.get(parentId);

            if (!parentNode) {
              console.error('Parent node not found for delete:', parentId);
              throw new Error('Tree corruption: parent not found during delete');
            }

            if (!parentNode.children) {
              console.warn('Parent has no children array during delete:', parentNode);
            } else {
              const idx = parentNode.children.findIndex(
                child => child.key === selectedKey
              );

              if (idx !== -1) {
                parentNode.children.splice(idx, 1);
              } else {
                console.warn(
                  'Child not found in parent.children during delete:',
                  selectedKey,
                  parentNode
                );
              }
            }
          }

          // 🔹 Remove from nodeMap
          nodeMap.value.delete(selectedKey);

          // 🔹 Clear selection
          nodeSelected.value = null;
          deleteNodeDialogVisible.value = false;
        })
        .catch((error) => {
          console.error('Error deleting node:', error);
          networkErrorDialogMessage.value =
            `Error deleting node. URL: ${url}. Error: ${error.message}`;
          networkErrorDialogVisible.value = true;
        });
    };


    const formatShortDate = (createDate: Date) => {      
      const d = new Date(createDate);
      const dShort = d.toISOString().split('T')[0];
      return dShort;  
    };


    const historyDialogVisible = ref(false);
    const showHistory = () => {
      if ( selectedNote.value === undefined || selectedNote.value === null ||
          selectedNote.value.length === 0 || selectedNote.value.length > 1 ) {
        return;
      }
      // Show dialog box
      historyDialogVisible.value = true;
      console.log('selectedNote = ' + JSON.stringify(selectedNote.value[0]));
    }

    const closeDialogHistory = () => {
      historyDialogVisible.value = false;
    }

  
    const filteredNotesSearch = ref<Note[]>([]); 
    const fetchSearchResults = async (query: string) => {
      try {
        const searchUrl = '/api/notes/search';
        const response = await axios.get(searchUrl, { params: { query: query } });

        if (response.data) {
          filteredNotesSearch.value = response.data;
        }
      } catch (error) {
       console.error('Error fetching search results:', error);
      }
    };


    // Search function that will filter both tree and content data
    const searchItems = async () => {
      const query = searchQuery.value.toLowerCase();

    
    // Function to find matching nodes (including children)
    const findMatchingNodes = (nodes) => {
      return nodes
        .flatMap((node) => {
          const matches = node.label.toLowerCase().includes(searchQuery.value.toLowerCase());

          // If the node itself matches, return it
          if (matches) {
           // console.log('Matching node = ' + JSON.stringify(node));
            return [node];
          }

          // If the node has children, check them recursively
          if (node.children) {
            return findMatchingNodes(node.children);
          }

          // Return an empty array if there are no matches
          return [];
        });
    };
    // Filter tree data based on the query
    const filteredTree = findMatchingNodes(treeData.value);

      // Filter search all current notes title
      const filteredNote = notesData.value.filter( (note) => 
        note.title.toLowerCase().includes(query)
      );
     // console.log('filteredNote = ' + JSON.stringify(filteredNote) );
      
      // Filter search all current notes content      
      await fetchSearchResults(query);


      // Merge tree and content suggestions
      let suggestions : SuggestionItem[] = [
        ...filteredTree.map((item) => ({ label: item.label, type: 'tree', item: item, loaded: true })),
        ...filteredNote.map((item) => ({ label: item.title, type: 'note', item: item, loaded: true })),
        ...filteredNotesSearch.value.map((item) => ({ label: item.title, type: 'note', item: item, loaded: false }))
      ];
     
      // console.log('suggestions = ' + JSON.stringify(suggestions));

      return suggestions;
    };

    // Filtered suggestions for autocomplete
    const filteredSuggestions = ref([]);
    const onAutocompleteSearch = async () => {
      filteredSuggestions.value = await searchItems();
    };

    // Icon for Autocomplete search
    const getIcon = (option: SuggestionItem) => {
      const iconMap = {
        tree: "pi pi-folder",        
        note: "pi pi-file",       
        // Add more mappings as needed
      };
      
      return iconMap[option.type] || "pi pi-question"; // Default icon if type is unknown
    };


  function findNodeById(nodes: TreeNode[], targetId: string ): TreeNode | null {
    for (const node of nodes) {
      // Check if the current node matches the target id
      if (node.key === targetId) {
        return node;
      }
      // If children exist, search recursively
      if (node.children && node.children.length > 0) {
        const found = findNodeById(node.children, targetId);
        if (found) {
          return found;
        }
      }
    }
    // Return null if not found in any node or its children
    return null;
  }

    // Programmatically select a node with custom metadata
    const selectNodeByKey = (nodeKey) => {
      // selectedKeys.value = { [nodeKey]: true }; // Set the node as selected
      selectedKeys.value = [];
      selectedKeys.value.push(nodeKey);
    };
    const onAutocompleteSelect = (value: any) => {
      if (!value) {
        return;
      }

      // console.log('onAutocompleteSelect value => ' + JSON.stringify(value));

      const type = value.type;
      const item = value.item;

      if (type === 'tree') {
        if (item) {
          onNodeSelect(item.id);
          selectNodeByKey(item.id || item.key);
        }
      } 
      else if (type === 'note') {
        if (item) {
          if (value.loaded) {
            onRowClickFromSearch(item);
            selectedNote.value = [];
            selectedNote.value.push(item);
          } 
          else {
            console.log('Load the node, then load the note:', item);
            console.log('nodes = ' + JSON.stringify(treeData.value));
            console.log(' parent = ' + item.parentNotenodeId);
            const node = findNodeById(treeData.value, item.parentNotenodeId);

            if (!node) {
              console.error('Node not found for', item);
            } 
            else {
              selectNodeByKey(item.parentNotenodeId);
              onNodeSelect(item.parentNotenodeId);
            }

            onRowClickFromSearch(item);
            selectedNote.value = [];
            selectedNote.value.push(item);
          }
        }
      } 
      else {
        console.warn('onAutocompleteSelect unknown type =', type);
      }
    };


  const attachmentDialogVisible = ref(false);
  const showAttachmentDialog = () => {
      console.log('showAttachmentDialog ');  

      const url = '/api/attachments/list';
      axios.get(url)
        .then( function (response) {
          console.log(response);
          console.log('Success');
          attachments.value = [];
          selectedAttachment.value = [];
          if ( response !== null && response !== undefined ) {
            
            const data: NoteAttachment[] = response.data;
            attachments.value = data;

             attachmentDialogVisible.value = true;
          }
        })
        .catch( function(error) {
          // handle error
          console.error('Error ' + error);
          networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
          showNetworkErrorDialog();
        })
        .finally(function () {
        // always executed
      });
      

     
  };
  const closeDialogAttachment = () => {
      attachmentDialogVisible.value = false;
  }
  const onRowAttachmentClick =  (evt: MouseEvent, row: NoteAttachment, index: number)  => {     
      console.log('onRowAttachmentClick = ' + JSON.stringify(row));
  }
  const insertDialogAttachment = () => {
      console.log('insertDialogAttachment');
      if ( selectedAttachment.value !== null && selectedAttachment.value !== undefined ) {


        for(let i = 0 ; i < selectedAttachment.value.length ; i++ ) {
          console.log(' attachment = ' + JSON.stringify(selectedAttachment.value[i]));
          const response : NoteAttachment = selectedAttachment.value[i];
          const isImage = response.mimeType && response.mimeType.startsWith("image/");
          
          

          if (isImage) {
            console.log('isImage true');
            vditorInstance.value?.insertValue(`![${response.filename}](/api/attachments/download/${response.sha256Signature})`,true);         
          } else {
              console.log('isImage false');
              vditorInstance.value?.insertValue(`[${response.filename}](/api/attachments/download/${response.sha256Signature})`, false);            
          }                
        }
        
         
      }
  }


  
  const modeLabel = computed(() => {
    const isMobile = $q.screen.lt.md;     
    if (!isMobile) return 'Desktop'

    switch (mobileMode.value) {
      case 'tree': return 'Tree'
      case 'editor': return 'Editor'
      case 'assistant': return 'AI'
      default: return ''
    }
  })
    

  
  const findAndSelectNode  = (nodeKey, noteKey) => {
      selectNodeByKey(nodeKey);
      // Load 
      console.log('Loading node : ' + nodeKey + ' note : ' + noteKey);
      onNodeSelect(nodeKey);
      for(let i = 0 ; i < notesData.value.length; i++ ) {
        const row = notesData.value[i];
        if ( row.id === noteKey) {
          const mrows: Note[] = [];
          mrows.push(row);
          const details = {
            rows: mrows,
            added: false,
            evt: null          
          };
          onNoteSelection(details);
          break;
        }
      }
      
  }


    return {
      searchQuery,
      treeData,   
      treeRef,   
      noteColumns,
      selectedKeys,
      vditorInstance, // Expose the Vditor instance
      getVDitorContent,
      setVDitorContent,
      vditorContent, // Expose the content  of the Vditor      
      handleCopy,
      handlePaste,
      handleDeleteNote,
      handleCut,
      handleRenameNote,
      handleMoveNote,
      handleSaveNote,      
      handleRefresh,
      modelItems,
      aboutDialogVisible,
      loadNodeNodes,
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      onNodeSelect,
      onNodeUnselect,
      nodeSelected,
      notesData,            
      currentNote,
      selectedNote,
      onRowClick,
      onRowClickFromSearch,
      renameNoteDialogVisible,
      cancelNoteRename,
      confirmNoteRename,
      renameInput: renameNoteInput,
      newNoteDialogVisible,
      cancelNewNote,
      confirmNewNote,
      newNoteInput,
      deleteNoteDialogVisible,
      cancelDeleteNote,
      confirmDeleteNote,
      moveNoteDialogVisible,
      cancelMoveNote,
      confirmMoveNote,
      breadcrumbItems,
      handleNewNode,
      handleRenameNode,
      handleDeleteNode,
      newNodeDialogVisible,
      deleteNodeDialogVisible,
      renameNodeDialogVisible,
      newNodeInput,
      renameNodeInput,
      cancelNewNode,
      confirmNewNode,
      cancelDeleteNode,
      confirmDeleteNode,
      cancelNodeRename,
      confirmNodeRename,
      user,
      formatShortDate,
      handleHistory,
      historyDialogVisible,
      closeDialogHistory,            
      filteredSuggestions,
      onAutocompleteSearch,
      getIcon,
      onAutocompleteSelect,
      attachmentDialogVisible,
      closeDialogAttachment,
      attachments,
      attachmentsColumns,
      selectedAttachment,
      onRowAttachmentClick,
      insertDialogAttachment,      
      showSidebar,
      toggleSidebar,
      sidebarWidth,
      startResize,
      onResize,
      stopResize,
      toggleAssistant,
      showAssistant,
      isDark,
      onNoteSelection,
      mobileMenuOpen,      
      mobileMode,
      modeLabel,
      moveNoteTreeData,
      moveNoteSelectedKeys,
      onMoveNoteSelect,
      moveNoteNodeSelected,
      moveNoteNodeMap,
      moveNoteTreeRef
    };
    },
  });
  </script>
  
  <style scoped>
  /* Scoped CSS for Home Page */
 
 
  p {
    font-size: 1.1rem;
  }
  
  button {
    font-size: 1.2rem;
  }

  /* Add styles to control the image size */
.header-image {
  width: 5vw; /* Minimum width 10% of the viewport */
  max-width: 10vw; /* Maximum width 15% of the viewport */
  object-fit: contain; /* To maintain aspect ratio of the image */
}

/* Ensure input takes full width inside its container */
.full-width-input {
  width: 100%; /* Force the width to 100% */
  box-sizing: border-box; /* Ensure padding/border are included in width */
}




/* Optional: Fine-tune dark mode if Aura's default isn't perfect */
.my-app-dark {
  /* These can be removed if Aura handles dark mode fully */
  --surface-ground: #1e1e1e;
  --text-color: #ffffff;
   color: #cccccc; /* Your perfect text color for dark mode */
  /* Add transition for smooth switch */
  transition: background-color 0.3s, color 0.3s;
}
.my-app-day {
  --surface-ground: #ffffff;
  --text-color: #000000;
  color: #333333;

  /* Add transition for smooth switch */
  transition: background-color 0.3s, color 0.3s;
}


/* Dark mode customization for Vditor with your new trick */
.vditor--dark {
  /* --panel-background-color: #d1d1d1; */ /* Light gray background for better contrast */
  --panel-background-color: #2F363D; /* Very dark gray background - same color as editing */
}

/* Quasar customization for q-item-section for the icons */
:deep(.q-item__section--side > .q-icon) {
  font-size: 18px;
}

  </style>