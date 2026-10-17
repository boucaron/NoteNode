<template>
  <div class="column full-height">
    <!-- Top bar -->
    <div class="q-pa-sm">
      <!-- Toolbar: Sidebar toggle + App title + menus -->
      <div class="row items-center q-gutter-sm">
        <!-- Mobile drawer toggle -->
        <q-btn
          flat
          dense
          round
          icon="navigation"
          size="sm"
          class="lt-md q-ml-xs"
          @click="mobileMenuOpen = !mobileMenuOpen"
        />
        <!-- Sidebar toggle -->
        <q-btn size="sm" flat dense round icon="menu" @click="toggleSidebar" aria-label="Toggle sidebar" />
        <!-- App title -->
        <q-toolbar-title class="text-subtitle2"
          >NoteNode
          <q-chip dense size="sm" class="q-ml-sm" color="grey-3" text-color="dark">
            {{ modeLabel }}
          </q-chip>
        </q-toolbar-title>

        <!-- Desktop - Top menus (P3.3: one MenuList for both surfaces, variant="bar") -->
        <MenuList variant="bar" :menus="modelItems" class="gt-sm" />

        <!-- AI toggle -->
        <q-btn class="gt-sm" size="sm" flat dense round icon="lightbulb" @click="toggleAssistant" title="Toggle AI" />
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
        <MenuList variant="drawer" :menus="modelItems" />
      </q-drawer>

      <!-- Full-width search bar -->
      <SearchBar
        v-model="searchQuery"
        :filtered-suggestions="filteredSuggestions"
        :get-icon="getIcon"
        @search="onAutocompleteSearch"
        @select="onAutocompleteSelect"
      />
    </div>

    <!-- DESKTOP: Main Layout -->
    <!-- P3.3: no :mobile-mode binding here. DesktopLayout never declared the prop (and still
           does not): it renders the desktop split, mobileMode is the mobile drawer's business.
           Until now the binding survived as a stray attribute on the component's root div.
           MobileLayout below declares mobileMode: String, required - that binding stays. -->
    <DesktopLayout
      :show-sidebar="showSidebar"
      :show-assistant="showAssistant"
      :tree-data="treeData"
      :selected-keys="selectedKeys"
      :notes-data="notesData"
      :note-columns="noteColumns"
      :selected-note="selectedNote"
      :current-note="currentNote"
      @update:selectedKeys="selectedKeys = $event"
      @update:selectedNote="selectedNote = $event"
      @node-select="onNodeSelect"
      @row-click="onRowClick"
      @history="handleHistory"
    />

    <!-- MOBILE  Main Layout -->
    <MobileLayout
      :mobile-mode="mobileMode"
      :show-sidebar="showSidebar"
      :show-assistant="showAssistant"
      :tree-data="treeData"
      :selected-keys="selectedKeys"
      :notes-data="notesData"
      :note-columns="noteColumns"
      :selected-note="selectedNote"
      :current-note="currentNote"
      @update:selectedKeys="selectedKeys = $event"
      @update:selectedNote="selectedNote = $event"
      @node-select="onNodeSelect"
      @row-click="onRowClick"
      @history="handleHistory"
    />
  </div>

  <!-- 🛑 DIALOGS COME NEXT (PART 2) -->
  <!-- ABOUT -->
  <AboutDialog v-model="aboutDialogVisible" :user="user" />
  <!-- NETWORK ERROR -->
  <NetworkErrorDialog v-model="networkErrorDialogVisible" :message="networkErrorDialogMessage" />

  <!-- RENAME NOTE -->
  <RenameNoteDialog
    v-model="renameNoteDialogVisible"
    :title="renameInput"
    @confirm="confirmNoteRename"
    @cancel="cancelNoteRename"
  />

  <!-- NEW NOTE -->
  <NewNoteDialog v-model="newNoteDialogVisible" @confirm="confirmNewNote" />

  <!-- DELETE NOTE -->
  <DeleteNoteDialog v-model="deleteNoteDialogVisible" @confirm="confirmDeleteNote" @cancel="cancelDeleteNote" />

  <!-- MOVE NOTE-->
  <MoveNoteDialog
    v-model="moveNoteDialogVisible"
    :moveNoteTreeData="moveNoteTreeData"
    v-model:moveNoteSelectedKeys="moveNoteSelectedKeys"
    @selected="onMoveNoteSelect"
    @confirm="confirmMoveNote"
    @cancel="cancelMoveNote"
  />

  <!-- NEW NODE -->
  <NewNodeDialog
    v-model="newNodeDialogVisible"
    :title="newNodeInput"
    @confirm="confirmNewNode"
    @cancel="cancelNewNode"
  />

  <!-- DELETE NODE -->
  <DeleteNodeDialog v-model="deleteNodeDialogVisible" @confirm="confirmDeleteNode" @cancel="cancelDeleteNode" />

  <!-- RENAME NODE -->
  <RenameNodeDialog
    v-model="renameNodeDialogVisible"
    :title="renameNodeInput"
    @confirm="confirmNodeRename"
    @cancel="cancelNodeRename"
  />

  <!-- HISTORY -->
  <HistoryDialog v-model="historyDialogVisible" :selectedNote="selectedNote" :isDark="isDark" />

  <!-- ATTACHMENTS -->
  <AttachmentDialog
    v-model="attachmentDialogVisible"
    :attachments="attachments"
    :attachments-columns="attachmentsColumns"
    v-model:selectedAttachment="selectedAttachment"
    @row-click="onRowAttachmentClick"
    @insert="insertDialogAttachment"
    @close="closeDialogAttachment"
  />
</template>

<script lang="ts">
import { defineComponent, ref, onMounted, onUnmounted, computed, watch } from 'vue';

/* 📌 Quasar Component Imports (auto-import works too if enabled) */
// Only the Quasar components this file's own template actually renders are imported
// explicitly (q-btn, q-drawer, q-toolbar-title). The rest were a PrimeVue-era habit:
// the @quasar/vite-plugin auto-import injects whatever a template uses (verified on the
// dev server), and 28 of these registrations were never referenced at all - eslint
// vue/no-unused-components flagged exactly those, and a grep of the template confirms it.
// q-chip, used in the template, was never imported here and still works: proof the
// auto-import path is the live one.
import { QBtn, QDrawer, QToolbarTitle, Dark, QTreeNode, useQuasar } from 'quasar';

// Quasar's column descriptor type (types/api/qtable.d.ts) - used to type the table
// column arrays so `align: 'left'` stays a literal instead of widening to string.
import type { QTableColumn } from 'quasar';

/* 📌 Router (P3.2) - the Help menu item finally has somewhere to go */
import { useRouter } from 'vue-router';

/* 📌 User + Stores */
import { useUserStore } from '../stores/userStore';

/* 📌 Models */
import { NoteNode } from '../models/NoteNode';
import { Note } from '../models/Note';
import { SuggestionItem } from '../models/SuggestionItem';
import { NoteAttachment } from '../models/NoteAttachment';
// P3.3: the menu model Browse builds and MenuList renders now share one type
import type { MenuGroup } from '../models/MenuModel';

/* 📌 Markdown Editor (Vditor still works standalone) */
import Vditor from 'vditor';
import 'vditor/dist/index.css';

/* 📌 Networking */
import axios from 'axios';
import { Notify } from 'quasar';

import AboutDialog from '../components/AboutDialog.vue';
import NetworkErrorDialog from '../components/NetworkErrorDialog.vue';
import RenameNoteDialog from '../components/RenameNoteDialog.vue';
import NewNoteDialog from '../components/NewNoteDialog.vue';
import DeleteNoteDialog from '../components/DeleteNoteDialog.vue';
import MoveNoteDialog from '../components/MoveNoteDialog.vue';
import NewNodeDialog from '../components/NewNodeDialog.vue';
import DeleteNodeDialog from '../components/DeleteNodeDialog.vue';
import RenameNodeDialog from '../components/RenameNodeDialog.vue';
import AttachmentDialog from '../components/AttachmentDialog.vue';
import HistoryDialog from '../components/HistoryDialog.vue';
import DesktopLayout from '../components/DesktopLayout.vue';
import MobileLayout from '../components/MobileLayout.vue';
import SearchBar from '../components/SearchBar.vue';
// P3.3 (decision D15): AppMenuBar.vue (desktop bar) and MenuRenderer.vue (mobile drawer) are
// replaced by one MenuList.vue with variant="bar" | "drawer". They duplicated each other,
// MenuRenderer's desktop branch was dead code (no call site ever passed mode="desktop"), and
// neither rendered item.tooltip.
import MenuList from '../components/MenuList.vue';

import { NoteService } from '../api/endpoints/noteService.ts';
import { NodeService } from '../api/endpoints/nodeService.ts';
import { toTreeNode } from '../mappers/nodeMapper.ts';
import { TreeService } from '../api/endpoints/treeService.ts';
import { AttachmentService } from '../api/endpoints/attachmentService.ts';
import { fetchNodeTrees } from '../api/endpoints/nodeTreeService.ts';

export default defineComponent({
  name: 'Browse',
  components: {
    QBtn,
    QDrawer,
    QToolbarTitle,
    AboutDialog,
    NetworkErrorDialog,
    HistoryDialog,
    RenameNoteDialog,
    NewNoteDialog,
    DeleteNoteDialog,
    MoveNoteDialog,
    NewNodeDialog,
    DeleteNodeDialog,
    RenameNodeDialog,
    AttachmentDialog,
    DesktopLayout,
    MobileLayout,
    SearchBar,
    MenuList,
  },
  setup() {
    const $q = useQuasar();
    // P3.2: only used to reach the new /help page from the Help menu
    const router = useRouter();

    const vditorContent = ref('');
    const vditorInstance = ref<Vditor | null>(null); // Ref to store Vditor instance

    const searchQuery = ref('');
    const treeRef = ref();
    const treeData = ref<QTreeNode[]>([]);
    const nodeMap = ref(new Map<string, any>());
    const currentNote = ref();
    const selectedKeys = ref<string[] | null>(null); // Object to store selected node keys
    const selectedNote = ref<Note[]>([]); // Object to store selected note key

    const moveNoteTreeRef = ref();
    const moveNoteTreeData = ref<QTreeNode[]>([]);
    const moveNoteNodeMap = ref(new Map<string, any>());
    const moveNoteSelectedKeys = ref([]); // Object to store selected node keys

    const user = ref('');

    const mobileMenuOpen = ref(false);
    const mobileMode = ref('tree');

    /** BEGIN SIDE BAR STUFF */
    const showSidebar = ref(true);
    const showAssistant = ref(false);
    const sidebarWidth = ref(300); // Initial width in px

    const toggleSidebar = () => {
      const isMobile = $q.screen.lt.md;
      if (!isMobile) {
        showSidebar.value = !showSidebar.value;
        return;
      }

      // MOBILE MODE SWITCH
      if (mobileMode.value === 'tree') mobileMode.value = 'editor';
      else if (mobileMode.value === 'editor') mobileMode.value = 'assistant';
      else mobileMode.value = 'tree';
    };

    // Resizing logic
    let startX = 0;
    let startWidth = 0;

    const startResize = (event: MouseEvent) => {
      startX = event.clientX;
      startWidth = sidebarWidth.value;
      document.addEventListener('mousemove', onResize);
      document.addEventListener('mouseup', stopResize);
    };

    const onResize = (event: MouseEvent) => {
      const delta = event.clientX - startX;
      sidebarWidth.value = Math.max(150, startWidth + delta); // min 150px
    };

    const stopResize = () => {
      document.removeEventListener('mousemove', onResize);
      document.removeEventListener('mouseup', stopResize);
    };

    const toggleAssistant = () => {
      showAssistant.value = !showAssistant.value;
    };
    /** END SIDE BAR STUFF */

    const modelItems = ref<MenuGroup[]>([
      {
        label: 'Node',
        icon: 'folder',
        items: [
          {
            label: 'New',
            icon: 'add',
            command: () => handleNewNode(),
            tooltip: 'Create a new node',
          },
          {
            label: 'Rename',
            icon: 'edit',
            command: () => handleRenameNode(),
            // No shortcut on purpose: Alt+R belongs to notes (see handleKeyDown, which wires
            // only note actions). Same style as "Create a new node" / "Refresh the Tree Node".
            tooltip: 'Rename a node',
          },
          {
            label: 'Delete',
            icon: 'delete',
            command: () => handleDeleteNode(),
            // Alt+D belongs to notes as well - deleting a node has no hotkey.
            tooltip: 'Delete a node',
          },
          {
            label: 'Refresh',
            icon: 'refresh',
            command: () => handleRefresh(),
            tooltip: 'Refresh the Tree Node',
          },
        ],
      },
      {
        label: 'Note',
        icon: 'description',
        items: [
          {
            label: 'New',
            icon: 'add',
            command: () => handleNewNote(),
            tooltip: 'Create a new note (Alt+N/Cmd+N)',
          },
          {
            label: 'Rename',
            icon: 'edit',
            command: () => handleRenameNote(),
            tooltip: 'Rename a note (Alt+R/Cmd+R, F2)',
          },
          {
            label: 'Move',
            icon: 'move',
            command: () => handleMoveNote(),
            tooltip: 'Move a note',
          },
          {
            label: 'Save',
            icon: 'save',
            command: () => handleSaveNote(),
            tooltip: 'Save a note (Alt+W/Cmd+W)',
          },
          {
            label: 'Delete',
            icon: 'delete',
            command: () => handleDeleteNote(),
            tooltip: 'Delete a note (Alt+D/Cmd+D)',
          },
        ],
      },
      {
        label: 'Edit',
        icon: 'edit',
        items: [
          {
            label: 'Cut Note',
            icon: 'content_cut',
            command: () => handleCut(),
            // Alt-only on purpose (P3.3): Cmd+X / Ctrl+X belong to the editor. The stub
            // status is unchanged - these entries still only log to the console.
            tooltip: 'Cut a note (Alt+X) - not implemented yet',
          },
          {
            label: 'Copy Note',
            icon: 'content_copy',
            command: () => handleCopy(),
            tooltip: 'Copy a note (Alt+C) - not implemented yet',
          },
          {
            label: 'Paste Note',
            icon: 'content_paste',
            command: () => handlePaste(),
            tooltip: 'Paste a note (Alt+V) - not implemented yet',
          },
        ],
      },
      {
        label: 'View',
        icon: 'visibility',
        items: [
          {
            label: 'Font Increase',
            icon: 'add',
            command: () => handleFontIncrease(),
            tooltip: 'Increase the font size',
          },
          {
            label: 'Font Decrease',
            icon: 'remove',
            command: () => handleFontDecrease(),
            tooltip: 'Decrease the font size',
          },
          {
            label: 'Font Defaults',
            icon: 'tune',
            command: () => handleFontDefaults(),
            tooltip: 'Reset the font size',
          },
          {
            label: 'Day Mode',
            icon: 'light_mode',
            command: () => dayMode(),
            tooltip: 'Day Mode Display',
          },
          {
            label: 'Night Mode',
            icon: 'dark_mode',
            command: () => nightMode(),
            tooltip: 'Night Mode Display',
          },
        ],
      },
      {
        label: 'Help',
        icon: 'help',
        items: [
          {
            label: 'Documentation',
            icon: 'menu_book',
            // P3.2: this item used to have a label, an icon and a tooltip and no command at
            // all - clicking it did nothing. /help is a real page now (src/views/HelpPage.vue)
            // and ?redirect is what its "Back" button uses to return here.
            command: () => router.push({ path: '/help', query: { redirect: '/browse' } }),
            tooltip: 'Open Documentation',
          },
          {
            label: 'About',
            icon: 'info',
            command: () => showAboutDialog(),
            tooltip: 'About the application',
          },
        ],
      },
    ]);

    const aboutDialogVisible = ref(false);
    const networkErrorDialogVisible = ref(false);
    const networkErrorDialogMessage = ref('');

    const renameNoteDialogVisible = ref(false);
    const renameNoteInput = ref('');

    const newNoteDialogVisible = ref(false);
    const newNoteInput = ref('');

    const deleteNoteDialogVisible = ref(false);
    const moveNoteDialogVisible = ref(false);

    const newNodeDialogVisible = ref(false);
    const newNodeInput = ref('');

    const deleteNodeDialogVisible = ref(false);

    const renameNodeDialogVisible = ref(false);
    const renameNodeInput = ref('');

    const nodeSelected = ref<QTreeNode | null>(null);
    const moveNoteNodeSelected = ref<QTreeNode | null>(null);
    const notesData = ref<Note[]>([]);

    const isDark = ref(false);

    const attachments = ref<NoteAttachment[]>([]);
    const selectedAttachment = ref<NoteAttachment[]>([]);

    // Define Quasar table columns
    const noteColumns = ref<QTableColumn[]>([
      {
        name: 'title',
        label: 'Title',
        field: (row: Note) => row.title,
        align: 'left',
        sortable: true,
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
    const attachmentsColumns = ref<QTableColumn[]>([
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
        sortable: true,
      },
      {
        name: 'mimeType',
        label: 'Type',
        field: (row: NoteAttachment) => row.mimeType,
        align: 'left',
        sortable: true,
      },
      {
        name: 'createDate',
        label: 'Created At',
        field: (row: NoteAttachment) => row.createdAt,
        align: 'left',
        sortable: true,
      },
    ]);

    // ABOUT
    const showAboutDialog = () => {
      console.log('showAboutDialog');

      const userStore = useUserStore();
      user.value = `${userStore.firstname} ${userStore.lastname} (${userStore.login})`;

      aboutDialogVisible.value = true;
    };

    // NETWORK ERROR
    const showNetworkErrorDialog = (msg?: string) => {
      if (msg) networkErrorDialogMessage.value = msg;
      networkErrorDialogVisible.value = true;
    };

    // (the old notifySuccess/notifyError examples are gone - every real call site uses
    //  Notify.create directly, see lines ~986/~1060/~1243/~1263)

    const getVDitorContent = () => {
      console.log('getVDitorContent called + ' + vditorInstance.value?.getValue());
      vditorContent.value = vditorInstance.value?.getValue() ?? 'No value';
    };

    const setVDitorContent = () => {
      console.log('setVDitorContent called + ');
      vditorInstance.value?.setValue('# Whatever works');
    };

    const handleCopy = () => console.log('Copy action triggered!');
    const handlePaste = () => console.log('Paste action triggered!');
    const handleCut = () => console.log('Cut action triggered!');
    // P3.3: these three stay exactly as they were - console stubs - but their keyboard binding
    // became Alt-only, so macOS Cmd+X / Cmd+C / Cmd+V reach the editor instead of being swallowed
    // here (see handleKeyDown). Implementing the real note clipboard is P5/P8 work.

    // Dynamic font size control (affects whole app)
    const fontSize = ref(1); // 1rem baseline

    const applyFontSize = () => {
      document.documentElement.style.setProperty('--app-font-size', `${fontSize.value}rem`);
    };

    const handleFontIncrease = () => {
      fontSize.value = +(fontSize.value + 0.1).toFixed(2);
      applyFontSize();
    };

    const handleFontDecrease = () => {
      if (fontSize.value > 0.5) {
        fontSize.value = +(fontSize.value - 0.1).toFixed(2);
        applyFontSize();
      }
    };

    const handleFontDefaults = () => {
      fontSize.value = 1;
      applyFontSize();
    };

    const dayMode = () => {
      console.log('dayMode');
      isDark.value = false;

      // Quasar light mode
      Dark.set(false);

      // Optional: remove any leftover custom dark classes
      document.documentElement.classList.remove('my-app-dark');
      document.documentElement.classList.add('my-app-day');

      // Vditor theme
      vditorInstance.value?.setTheme('classic');
    };

    const nightMode = () => {
      console.log('nightMode');
      isDark.value = true;

      // Quasar dark mode
      Dark.set(true);

      // Optional compatibility class
      document.documentElement.classList.remove('my-app-day');
      document.documentElement.classList.add('my-app-dark');

      // Vditor theme
      vditorInstance.value?.setTheme('dark');
    };

    const handleRefresh = () => {
      console.log('RefreshNodeNotes');
      loadNodeNodes();
    };

    const handleHistory = () => {
      console.log('History');
      showHistory();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      // P3.3 macOS fix: the clipboard keys are not captured here any more. The test used to be
      // "event.altKey || event.metaKey" for every case, so on macOS Cmd+X / Cmd+C / Cmd+V landed
      // in this switch, called preventDefault() and ran the app's Cut/Copy/Paste - which are
      // console stubs. A Mac user therefore could not cut, copy or paste text inside the Vditor
      // editor at all: the keys were eaten on the way to the editor. Cmd/Ctrl + X/C/V now pass
      // through untouched (the editor and the browser get them), while the app's own note-clipboard
      // hotkeys stay Alt-only: Alt+X / Alt+C / Alt+V.
      const clipboardKey = key === 'x' || key === 'c' || key === 'v';
      if (clipboardKey && !event.altKey) {
        return; // Cmd+C / Cmd+V / Cmd+X, Ctrl+C / Ctrl+V / Ctrl+X: editor + browser business
      }

      // ctrlKey is excluded so an AltGr compose key (which reports ctrlKey AND altKey) cannot
      // fire an app hotkey by accident; alt+meta combos keep working exactly as before.
      const appHotkey = (event.altKey || event.metaKey) && !event.ctrlKey;

      if (appHotkey) {
        switch (key) {
          case 'n': // Alt+N
            handleNewNote();
            event.preventDefault();
            break;
          case 'c': // Alt+C only - Cmd+C / Ctrl+C are left to the editor above
            handleCopy();
            event.preventDefault();
            break;
          case 'v': // Alt+V only - Cmd+V / Ctrl+V are left to the editor above
            handlePaste();
            event.preventDefault();
            break;
          case 'd': // Alt+D
            handleDeleteNote();
            event.preventDefault();
            break;
          case 'x': // Alt+X only - Cmd+X / Ctrl+X are left to the editor above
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
        if (event.key === 'F2') {
          // F2 for Renaming
          handleRenameNote();
          event.preventDefault();
        }
      }
    };

    onUnmounted(() => {
      window.removeEventListener('keydown', handleKeyDown);
    });

    /* D-3 fix (P4.fix-2) holder: the editor builder is defined inside onMounted (that is where
       both toolbar arrays already live, so it closes over them) and it is stored here so the
       layout watcher below can call it again for the other container. P4.6 replaces this block
       with features/editor/useMarkdownEditor.ts + vditorConfig.ts. */
    let buildEditor:
      ((init: { isMobile: boolean; initialValue: string; resetContentBaseline: boolean }) => void) | null = null;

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
          click() {
            handleSaveNote();
          },
        },
        'upload',
        {
          hotkey: '',
          name: 'sponsor',
          tipPosition: 's',
          tip: 'List Attachments',
          className: 'right',
          icon: '<svg t="1589994565028" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2808" width="32" height="32"><path d="M506.6 423.6m-29.8 0a29.8 29.8 0 1 0 59.6 0 29.8 29.8 0 1 0-59.6 0Z" fill="#0F0F0F" p-id="2809"></path><path d="M717.8 114.5c-83.5 0-158.4 65.4-211.2 122-52.7-56.6-127.7-122-211.2-122-159.5 0-273.9 129.3-273.9 288.9C21.5 562.9 429.3 913 506.6 913s485.1-350.1 485.1-509.7c0.1-159.5-114.4-288.8-273.9-288.8z" fill="#FAFCFB" p-id="2810"></path><path d="M506.6 926c-22 0-61-20.1-116-59.6-51.5-37-109.9-86.4-164.6-139-65.4-63-217.5-220.6-217.5-324 0-81.4 28.6-157.1 80.6-213.1 53.2-57.2 126.4-88.8 206.3-88.8 40 0 81.8 14.1 124.2 41.9 28.1 18.4 56.6 42.8 86.9 74.2 30.3-31.5 58.9-55.8 86.9-74.2 42.5-27.8 84.3-41.9 124.2-41.9 79.9 0 153.2 31.5 206.3 88.8 52 56 80.6 131.7 80.6 213.1 0 103.4-152.1 261-217.5 324-54.6 52.6-113.1 102-164.6 139-54.8 39.5-93.8 59.6-115.8 59.6zM295.4 127.5c-72.6 0-139.1 28.6-187.3 80.4-47.5 51.2-73.7 120.6-73.7 195.4 0 64.8 78.3 178.9 209.6 305.3 53.8 51.8 111.2 100.3 161.7 136.6 56.1 40.4 88.9 54.8 100.9 54.8s44.7-14.4 100.9-54.8c50.5-36.3 108-84.9 161.7-136.6 131.2-126.4 209.6-240.5 209.6-305.3 0-74.9-26.2-144.2-73.7-195.4-48.2-51.9-114.7-80.4-187.3-80.4-61.8 0-127.8 38.5-201.7 117.9-2.5 2.6-5.9 4.1-9.5 4.1s-7.1-1.5-9.5-4.1C423.2 166 357.2 127.5 295.4 127.5z" fill="#141414" p-id="2811"></path><path d="M353.9 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2812"></path><path d="M659.3 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2813"></path><path d="M411.6 538.5c0 52.3 42.8 95 95 95 52.3 0 95-42.8 95-95v-31.7h-190v31.7z" fill="#5B5143" p-id="2814"></path><path d="M506.6 646.5c-59.6 0-108-48.5-108-108v-31.7c0-7.2 5.8-13 13-13h190.1c7.2 0 13 5.8 13 13v31.7c0 59.5-48.5 108-108.1 108z m-82-126.7v18.7c0 45.2 36.8 82 82 82s82-36.8 82-82v-18.7h-164z" fill="#141414" p-id="2815"></path><path d="M450.4 578.9a54.7 27.5 0 1 0 109.4 0 54.7 27.5 0 1 0-109.4 0Z" fill="#EA64F9" p-id="2816"></path><path d="M256 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2817"></path><path d="M703.3 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2818"></path></svg>',
          click() {
            showAttachmentDialog();
          },
        },
        '|',
        'emoji',
        'headings',
        'bold',
        'italic',
        'strike',
        'link',
        '|',
        'list',
        'ordered-list',
        'check',
        'outdent',
        'indent',
        '|',
        'quote',
        'line',
        'code',
        'inline-code',
        'insert-before',
        'insert-after',
        '|',
        'record',
        'table',
        '|',
        'undo',
        'redo',
        '|',
        'fullscreen',
        'edit-mode',
        {
          name: 'more',
          toolbar: ['both', 'code-theme', 'content-theme', 'export', 'outline', 'preview', 'devtools', 'info', 'help'],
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
          click() {
            handleSaveNote();
          },
        },
        'upload',
        {
          hotkey: '',
          name: 'sponsor',
          tipPosition: 's',
          tip: 'List Attachments',
          className: 'right',
          icon: '<svg t="1589994565028" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2808" width="32" height="32"><path d="M506.6 423.6m-29.8 0a29.8 29.8 0 1 0 59.6 0 29.8 29.8 0 1 0-59.6 0Z" fill="#0F0F0F" p-id="2809"></path><path d="M717.8 114.5c-83.5 0-158.4 65.4-211.2 122-52.7-56.6-127.7-122-211.2-122-159.5 0-273.9 129.3-273.9 288.9C21.5 562.9 429.3 913 506.6 913s485.1-350.1 485.1-509.7c0.1-159.5-114.4-288.8-273.9-288.8z" fill="#FAFCFB" p-id="2810"></path><path d="M506.6 926c-22 0-61-20.1-116-59.6-51.5-37-109.9-86.4-164.6-139-65.4-63-217.5-220.6-217.5-324 0-81.4 28.6-157.1 80.6-213.1 53.2-57.2 126.4-88.8 206.3-88.8 40 0 81.8 14.1 124.2 41.9 28.1 18.4 56.6 42.8 86.9 74.2 30.3-31.5 58.9-55.8 86.9-74.2 42.5-27.8 84.3-41.9 124.2-41.9 79.9 0 153.2 31.5 206.3 88.8 52 56 80.6 131.7 80.6 213.1 0 103.4-152.1 261-217.5 324-54.6 52.6-113.1 102-164.6 139-54.8 39.5-93.8 59.6-115.8 59.6zM295.4 127.5c-72.6 0-139.1 28.6-187.3 80.4-47.5 51.2-73.7 120.6-73.7 195.4 0 64.8 78.3 178.9 209.6 305.3 53.8 51.8 111.2 100.3 161.7 136.6 56.1 40.4 88.9 54.8 100.9 54.8s44.7-14.4 100.9-54.8c50.5-36.3 108-84.9 161.7-136.6 131.2-126.4 209.6-240.5 209.6-305.3 0-74.9-26.2-144.2-73.7-195.4-48.2-51.9-114.7-80.4-187.3-80.4-61.8 0-127.8 38.5-201.7 117.9-2.5 2.6-5.9 4.1-9.5 4.1s-7.1-1.5-9.5-4.1C423.2 166 357.2 127.5 295.4 127.5z" fill="#141414" p-id="2811"></path><path d="M353.9 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2812"></path><path d="M659.3 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2813"></path><path d="M411.6 538.5c0 52.3 42.8 95 95 95 52.3 0 95-42.8 95-95v-31.7h-190v31.7z" fill="#5B5143" p-id="2814"></path><path d="M506.6 646.5c-59.6 0-108-48.5-108-108v-31.7c0-7.2 5.8-13 13-13h190.1c7.2 0 13 5.8 13 13v31.7c0 59.5-48.5 108-108.1 108z m-82-126.7v18.7c0 45.2 36.8 82 82 82s82-36.8 82-82v-18.7h-164z" fill="#141414" p-id="2815"></path><path d="M450.4 578.9a54.7 27.5 0 1 0 109.4 0 54.7 27.5 0 1 0-109.4 0Z" fill="#EA64F9" p-id="2816"></path><path d="M256 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2817"></path><path d="M703.3 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2818"></path></svg>',
          click() {
            showAttachmentDialog();
          },
        },
        {
          name: 'more',
          icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="32" height="32" fill="none"><circle cx="512" cy="512" r="430" fill="#FAFCFB" stroke="#141414" stroke-width="36"/><path d="M690 300 C640 240 560 220 480 220 C360 220 280 290 280 390 C280 470 340 520 450 545 L560 570 C640 588 680 620 680 685 C680 770 605 825 490 825 C390 825 310 790 250 730" stroke="#141414" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M610 360 C560 320 500 315 450 330" stroke="#EA64F9" stroke-width="36" stroke-linecap="round" opacity="0.9"/><circle cx="720" cy="270" r="36" fill="#EFAFF9"/></svg>',
          toolbar: ['emoji', 'headings', 'bold', 'italic', 'strike', 'link', 'list', 'ordered-list', 'check'],
        },
        {
          name: 'more',
          icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="32" height="32" fill="none"><rect x="170" y="120" width="684" height="784" rx="120" fill="#FAFCFB" stroke="#141414" stroke-width="36"/><path d="M360 260 H560 C640 260 690 310 690 390 C690 450 650 500 590 515 C670 530 720 590 720 660 C720 760 650 840 530 840 H360 Z" stroke="#141414" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M380 320 H560 C610 320 640 350 640 390 C640 440 600 470 540 470 H380 Z" fill="#EFAFF9"/><path d="M380 560 H580 C640 560 680 600 680 660 C680 720 630 770 540 770 H380 Z" fill="#EA64F9"/></svg>',
          toolbar: [
            'outdent',
            'indent',
            'quote',
            'line',
            'code',
            'inline-code',
            'insert-before',
            'insert-after',
            'record',
            'table',
            'undo',
            'redo',
          ],
        },
        {
          name: 'more',
          toolbar: [
            'fullscreen',
            'edit-mode',
            'both',
            'code-theme',
            'content-theme',
            'export',
            'outline',
            'preview',
            'devtools',
            'info',
            'help',
          ],
        },
      ];

      /* D-3 fix (P4.fix-2): the one-shot mount init became a builder so the watcher below can
         run the identical setup again for the other container - same options, same upload
         handler, only the container id and the toolbar array differ. */
      buildEditor = ({ isMobile, initialValue, resetContentBaseline }) => {
        const toolbar = isMobile ? mobileToolbar : desktopToolbar;
        const vditorInstanceName = isMobile ? 'vditorMobile' : 'vditor';

        // Initialize Vditor and assign it to vditorInstance
        vditorInstance.value = new Vditor(vditorInstanceName, {
          value: initialValue, // '# Loading' at mount, the live editor text on a re-init
          height: 'auto',
          lang: 'en_US',
          // was always 'classic': isDark can only be true after a re-init, never at mount
          theme: isDark.value ? 'dark' : 'classic',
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
            accept:
              'image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,audio/*,video/*', // Optional: restrict to file types
            success: (_vditor, responseText) => {
              try {
                console.log('response text = ' + responseText);
                const response = typeof responseText === 'string' ? JSON.parse(responseText) : responseText; // fallback if already an object

                console.log('Parsed upload response:', response);

                const isImage = response.mimeType && response.mimeType.startsWith('image/');

                if (response?.isDuplicated) {
                  console.log('The uploaded file already exists, skipping and retrieving the existing file');
                  Notify.create({
                    type: 'positive',
                    message: 'File already exists, using existing entry',
                  });
                } else {
                  Notify.create({
                    type: 'positive',
                    message: 'Upload saved successfully!',
                  });
                }

                if (isImage) {
                  console.log('isImage true');
                  vditorInstance.value?.insertValue(
                    `![${response.filename}](/api/attachments/download/${response.sha256Signature})`,
                  );
                } else {
                  console.log('isImage false');
                  vditorInstance.value?.insertValue(
                    `[${response.filename}](/api/attachments/download/${response.sha256Signature})`,
                  );
                }
              } catch (err) {
                console.error('Invalid response from upload API:', responseText, err);
              }
            },
            error: (msg) => {
              console.error('Upload failed:', msg);
            },
          },

          after() {
            // Update vditorContent after editor initialization - but ONLY on the first build.
            // A re-init must not re-baseline vditorContent: that would make an unsaved edit look
            // saved and switch off the 'Unsaved Changes / Discard' guard (walk step 12) after a
            // resize.
            if (resetContentBaseline) {
              vditorContent.value = vditorInstance.value?.getValue() ?? '';
            }
          },
        });
      };

      buildEditor({ isMobile: $q.screen.lt.md, initialValue: '# Loading', resetContentBaseline: true });
    });

    /* D-3 fix (P4.fix-2): the editor now follows the active layout.
       Both layouts are always mounted (DesktopLayout's #vditor and MobileLayout's #vditorMobile - only
       CSS hides one), but Vditor used to be built once from the mount-time $q.screen snapshot, so
       crossing the 768 px boundary left the visible container EMPTY with a frozen toolbar until a full
       page reload (walk step 20, defect D-3). Crossing it now rebuilds the instance into the container
       that just became visible, with the toolbar that belongs to that layout:
       - the live editor text is carried over, so an unsaved edit is not lost by resizing;
       - vditorContent is deliberately NOT re-baselined (see after() above), so the unsaved-changes
         guard keeps firing afterwards exactly as it did before;
       - the rebuilt instance starts from Vditor's defaults plus the current dark/day theme - the same
         state a page reload produced, which is the workaround this replaces;
       - Vditor's destroy() also drops the shared #vditorIconScript element and the new instance loads
         it again synchronously from the CDN (G24: this box has internet).
       Interim shape agreed in D18: P4.2 owns "which layout is active", P4.6 moves this into
       useMarkdownEditor.ts / vditorConfig.ts. */
    const editorIsMobile = computed(() => $q.screen.lt.md);

    watch(editorIsMobile, (nowMobile, wasMobile) => {
      console.log(
        `layout crossed 768px: ${wasMobile ? 'mobile' : 'desktop'} -> ${nowMobile ? 'mobile' : 'desktop'}, re-init Vditor`,
      );

      const carried = vditorInstance.value?.getValue() ?? vditorContent.value ?? '';

      vditorInstance.value?.destroy();
      vditorInstance.value = null;

      buildEditor?.({ isMobile: nowMobile, initialValue: carried, resetContentBaseline: false });
    });

    const loadNodeNodes = async () => {
      console.log('loadNodeNodes called');

      try {
        const { mainTree, mainMap, moveTree, moveMap } = await fetchNodeTrees();

        treeData.value = mainTree;
        nodeMap.value = mainMap;

        moveNoteTreeData.value = moveTree;
        moveNoteNodeMap.value = moveMap;

        console.log('Tree loaded:', treeData.value);
      } catch (error: any) {
        const url = '/api/notenodes/active';

        console.error('Error loading tree:', error);

        networkErrorDialogMessage.value = `URL = ${url}, error = ${error}`;

        networkErrorDialogVisible.value = true;

        Notify.create({
          type: 'negative',
          message: 'Error loading tree',
        });
      }
    };

    const onNodeSelect = async (key: string | null) => {
      console.log('onNodeSelect key:', key);

      if (!key) {
        nodeSelected.value = null;
        notesData.value = [];
        selectedNote.value = [];
        return;
      }

      const node = nodeMap.value.get(key);

      if (!node) {
        console.warn('Node not found for key:', key);
        nodeSelected.value = null;
        return;
      }

      nodeSelected.value = node;

      try {
        console.log('Fetching notes for node:', node.data.id);

        const notes = await NoteService.getNotesByParent(node.data.id);

        notesData.value = notes;
        selectedNote.value = [];
      } catch (error) {
        console.error(error);

        networkErrorDialogMessage.value = `Failed to load notes for node ${node.data.id}`;

        showNetworkErrorDialog();
      }
    };

    const onNodeUnselect = (event: any) => {
      console.log('event ' + JSON.stringify(event));
      nodeSelected.value = null;
    };

    const onMoveNoteSelect = (key: string) => {
      console.log('onMoveNoteSelect key:', key);

      if (!key) {
        moveNoteNodeSelected.value = null;
        return;
      }

      const node = moveNoteNodeMap.value.get(key);

      if (!node) {
        console.warn('Node not found for key:', key);
        moveNoteNodeSelected.value = null;
        return;
      }

      moveNoteNodeSelected.value = node;

      console.log('Fetching details for notenode ID:', node.data.id);
    };

    const hasContentChanged = (): boolean => {
      if (vditorContent.value !== vditorInstance.value?.getValue()) {
        return true;
      }
      return false;
    };

    const onRowClickFromSearch = (row: Note) => {
      // Check for unsaved changes
      if (hasContentChanged()) {
        $q.dialog({
          title: 'Unsaved Changes',
          message: 'You have unsaved changes. Do you want to discard them?',
          persistent: true, // prevents closing by ESC or click-out
          ok: { label: 'Discard' },
          cancel: { label: 'Cancel' },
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
    };

    const onRowClick = (_evt: Event, row: Note, index: number) => {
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
          cancel: { label: 'Cancel' },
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
      if (
        vditorInstance.value !== undefined &&
        vditorInstance.value !== null &&
        currentNote.value !== null &&
        currentNote.value !== undefined
      ) {
        // Prevent to save the same content
        if (vditorContent.value === vditorInstance.value?.getValue()) {
          console.warn('handleSave() - still the same content - skipping');
          return;
        }

        vditorContent.value = vditorInstance.value?.getValue();

        const note: Note = {
          id: currentNote.value.id,
          title: currentNote.value.title,
          content: vditorContent.value,
          createDate: currentNote.value.createDate,
          parentNotenodeId: currentNote.value.parentNotenodeId,
          active: currentNote.value.active,
        };

        const url = '/api/notes';
        axios
          .post(url, note)
          .then(function (response) {
            // handle success
            console.log(response);
            console.log('Success');

            Notify.create({
              type: 'positive',
              message: 'Note saved successfully!',
              timeout: 3000,
            });

            if (response !== null && response !== undefined) {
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
            networkErrorDialogMessage.value = 'URL was = ' + url + ' error = ' + error;

            Notify.create({
              type: 'negative',
              message: error?.message || 'An error occurred while saving.',
              timeout: 5000,
            });

            showNetworkErrorDialog();
          })
          .finally(function () {
            // always executed
          });
      }
    };

    const handleRenameNote = () => {
      console.log('Rename action triggered!');
      if (
        vditorInstance.value !== undefined &&
        vditorInstance.value !== null &&
        currentNote.value !== null &&
        currentNote.value !== undefined
      ) {
        // Set the rename input to the current title and show the rename dialog
        renameNoteInput.value = currentNote.value.title;
        renameNoteDialogVisible.value = true;
      }
    };

    const confirmNoteRename = (newTitle: string) => {
      renameNoteInput.value = newTitle;
      console.log('Rename confirmed:', renameNoteInput.value);

      if (!renameNoteInput.value.trim()) {
        alert('The title cannot be empty!');
        renameNoteDialogVisible.value = false;
        return;
      }

      if (
        vditorInstance.value !== undefined &&
        vditorInstance.value !== null &&
        currentNote.value !== null &&
        currentNote.value !== undefined
      ) {
        const url = '/api/notes/' + currentNote.value.id + '/rename'; // /notes/{noteId}/rename
        axios
          .patch(url, {
            newTitle: renameNoteInput.value,
          })
          .then(function (response) {
            // handle success
            console.log(response);
            console.log('Success');
            renameNoteDialogVisible.value = false;
            if (response !== null && response !== undefined) {
              const note: Note = {
                id: currentNote.value.id,
                title: renameNoteInput.value,
                content: vditorContent.value, // we can rename before saving
                createDate: currentNote.value.createDate,
                parentNotenodeId: currentNote.value.parentNotenodeId,
                active: currentNote.value.active,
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
            networkErrorDialogMessage.value = 'URL was = ' + url + ' error = ' + error;
            showNetworkErrorDialog();
          })
          .finally(function () {
            // always executed
          });
      }
    };

    const cancelNoteRename = () => {
      console.log('Rename canceled');
      renameNoteDialogVisible.value = false;
    };

    const handleMoveNote = () => {
      console.log('Move action triggered!');

      if (hasContentChanged()) {
        $q.dialog({
          title: 'Unsaved Changes',
          message: 'You have unsaved changes. Do you want to discard them?',
          persistent: true, // prevents closing by ESC or click-out
          ok: { label: 'Discard' },
          cancel: { label: 'Cancel' },
        })
          .onOk(() => {
            if (
              vditorInstance.value !== undefined &&
              vditorInstance.value !== null &&
              currentNote.value !== null &&
              currentNote.value !== undefined
            ) {
              moveNoteDialogVisible.value = true;
            }
          })
          .onCancel(() => {
            console.log('User rejected action due to unsaved changes.');
          });
      } else {
        if (
          vditorInstance.value !== undefined &&
          vditorInstance.value !== null &&
          currentNote.value !== null &&
          currentNote.value !== undefined
        ) {
          moveNoteDialogVisible.value = true;
        }
      }
    };

    const confirmMoveNote = () => {
      console.log('ConfirmMoveNote triggered !');

      if (currentNote.value !== null && currentNote.value !== undefined) {
        if (moveNoteNodeSelected.value === null || moveNoteNodeSelected.value === undefined) {
          alert('Please select a node on which to move !');
          return;
        }

        const newParentId = moveNoteNodeSelected.value.data.id;

        console.log(
          'Moving currentNote id = ' + currentNote.value.id + ' parent Id = ' + currentNote.value.parentNotenodeId,
        );
        console.log(' --> to moveNoteNodeSelected = ' + newParentId);

        const url = '/api/notes/' + currentNote.value.id + '/move/' + newParentId;

        axios
          .patch(url)
          .then(function (response) {
            console.log('Move success:', response);

            moveNoteDialogVisible.value = false;

            if (response !== null && response !== undefined) {
              // update local state
              const note = notesData.value.find((t: Note) => t.id === currentNote.value.id);

              if (note) {
                note.parentNotenodeId = newParentId;

                if (note.id !== null) {
                  // Select the parentNode in the UI and the moved note
                  findAndSelectNode(newParentId, note.id);
                } else {
                  console.error('note.id is null');
                }
              } else {
                console.error('After move - cannot find note in list to update...');
              }
            }
          })
          .catch(function (error) {
            moveNoteDialogVisible.value = false;

            console.error('Move error:', error);

            networkErrorDialogMessage.value = 'URL was = ' + url + ' error = ' + error;

            showNetworkErrorDialog();
          })
          .finally(function () {
            // optional cleanup
          });
      }

      moveNoteDialogVisible.value = false;
    };

    const cancelMoveNote = () => {
      console.log('MoveNote canceled');
      moveNoteDialogVisible.value = false;
    };

    const handleNewNote = () => {
      console.log('NewNote action triggered!');
      newNoteDialogVisible.value = true;
    };

    const confirmNewNote = (title: string) => {
      newNoteInput.value = title;
      console.log('NewNote confirmed:', newNoteInput.value);

      if (!newNoteInput.value.trim()) {
        alert('The title cannot be empty!');
        newNoteDialogVisible.value = false;
        return;
      }
      if (!nodeSelected.value || !nodeSelected.value.data || !nodeSelected.value.data.id) {
        alert('Please select a node before');
        return;
      }

      const note: Note = {
        id: null,
        title: newNoteInput.value,
        content: '',
        createDate: new Date().toISOString(),
        parentNotenodeId: nodeSelected.value.data.id, //selected parent
        active: true,
      };

      const url = '/api/notes';
      axios
        .post(url, note)
        .then(function (response) {
          // handle success
          console.log(response);
          console.log('Success');
          if (response !== null && response !== undefined) {
            // Map the response data into the correct Note structure
            const createdNote: Note = {
              id: response.data.id,
              title: response.data.title,
              content: response.data.content,
              createDate: response.data.createDate,
              parentNotenodeId: response.data.parentNotenodeId,
              active: response.data.active,
            };

            // Add the created note to the notesData array
            notesData.value = [createdNote, ...notesData.value];
            selectedNote.value = [createdNote];
            currentNote.value = createdNote;

            // Select the last note created
            vditorInstance.value?.setValue(createdNote.content);
            vditorContent.value = vditorInstance.value?.getValue() ? vditorInstance.value?.getValue() : '';
            currentNote.value = createdNote;
          }
          newNoteDialogVisible.value = false;
        })
        .catch(function (error) {
          newNoteDialogVisible.value = false;
          // handle error
          console.error('Error ' + error);
          networkErrorDialogMessage.value = 'URL was = ' + url + ' error = ' + error;
          showNetworkErrorDialog();
        })
        .finally(function () {
          // always executed
        });
    };

    const cancelNewNote = () => {
      console.log('NewNote canceled');
      newNoteDialogVisible.value = false;
    };

    const handleDeleteNote = () => {
      console.log('Delete action triggered!');
      if (
        vditorInstance.value !== undefined &&
        vditorInstance.value !== null &&
        currentNote.value !== null &&
        currentNote.value !== undefined
      ) {
        deleteNoteDialogVisible.value = true;
      }
    };

    const confirmDeleteNote = async () => {
      console.log('ConfirmDeleteNote triggered !');

      if (!currentNote.value) return;

      const noteId = currentNote.value.id;

      try {
        await NoteService.deleteNote(noteId);

        console.log('Note deleted successfully!');

        // remove from list
        const index = notesData.value.findIndex((n) => n.id === noteId);

        if (index !== -1) {
          notesData.value.splice(index, 1);
        } else {
          console.warn('Note not found in local list');
        }

        // reset editor state
        vditorInstance.value?.setValue('');
        vditorContent.value = '';

        currentNote.value = null;
      } catch (error: any) {
        console.error('Error deleting note:', error);

        networkErrorDialogMessage.value = `Error deleting note (id=${noteId})`;

        networkErrorDialogVisible.value = true;
      } finally {
        deleteNoteDialogVisible.value = false;
      }
    };

    const cancelDeleteNote = () => {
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
    function computeBreadcrumb(selectedNode: QTreeNode | null): { label: any }[] | undefined {
      if (!selectedNode || !currentNote.value) {
        return [];
      }

      // Safety: node selected must match note parent
      if (selectedNode.key !== currentNote.value.parentNotenodeId) {
        return undefined;
      }

      const breadcrumb: { label: any }[] = [];
      let current: QTreeNode | undefined = selectedNode;

      // Build ancestor path
      while (current) {
        breadcrumb.unshift({ label: current.label });
        current = current.parentId ? nodeMap.value.get(current.parentId) : undefined;
      }

      // Add the note title
      breadcrumb.push({ label: currentNote.value.title });

      return breadcrumb;
    }

    // Computed property for the breadcrumb model (PrimeVue expects an array of objects with 'label' and 'url')
    const breadcrumbItems = computed(() => {
      const nextValue = computeBreadcrumb(nodeSelected.value);
      return nextValue !== undefined ? nextValue : [];
    });

    const handleNewNode = () => {
      console.log('NewNode ');
      newNodeDialogVisible.value = true;
    };

    const cancelNewNode = () => {
      console.log('NewNode canceled');
      newNodeDialogVisible.value = false;
    };

    // Function to add a child in the treeData by key
    // Used for newNode
    const updateNewNodeAppendChild = (parentKey: string, newChild: QTreeNode) => {
      const parentNode = nodeMap.value.get(parentKey);

      if (!parentNode) {
        // This should NEVER happen now
        console.error(`Parent node with key '${parentKey}' not found in nodeMap.`, { parentKey, newChild });
        throw new Error('Tree corruption: parent not found in nodeMap');
      }

      if (!Array.isArray(parentNode.children)) {
        parentNode.children = [];
      }

      parentNode.children.unshift(newChild);

      console.log('Value found = ' + parentKey + ' update done via nodeMap');
    };

    const confirmNewNode = async (title: string) => {
      const name = title?.trim();

      if (!name) {
        alert('The name cannot be empty!');
        return;
      }

      const parent = nodeSelected.value ? nodeSelected.value.key : null;

      const node: NoteNode = {
        id: null,
        name,
        parentId: parent,
        createDate: new Date().toISOString(),
        active: true,
      };

      try {
        const created = await NodeService.createNode(node);

        if (!created?.id) return;

        node.id = created.id;

        const newTreeNode = toTreeNode(node, parent);

        nodeMap.value.set(newTreeNode.key, newTreeNode);

        if (!parent) {
          treeData.value.unshift(newTreeNode);
        } else {
          updateNewNodeAppendChild(parent, newTreeNode);
        }
      } catch (error: any) {
        console.error('Error creating node:', error);

        networkErrorDialogMessage.value = `Failed to create node`;

        showNetworkErrorDialog();
      } finally {
        newNodeDialogVisible.value = false;
      }
    };

    const handleRenameNode = () => {
      console.log('RenameNode');
      if (nodeSelected.value !== null && nodeSelected.value !== undefined) {
        renameNodeInput.value = nodeSelected.value.name;
        renameNodeDialogVisible.value = true;
      }
    };

    const cancelNodeRename = () => {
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

    const confirmNodeRename = async (title: string) => {
      const newTitle = title?.trim();

      if (!newTitle) {
        alert('The title cannot be empty!');
        return;
      }

      const node = nodeSelected.value;

      if (!node?.data?.id) {
        console.warn('No node selected or invalid node');
        return;
      }

      const nodeId = node.data.id;

      console.log('Rename confirmed:', newTitle);

      try {
        await NodeService.renameNode(nodeId, newTitle);

        console.log('Rename success');

        // update UI tree
        updateTreeNodeField(nodeId, newTitle);
      } catch (error: any) {
        console.error('Rename error:', error);

        networkErrorDialogMessage.value = `Failed to rename node (id=${nodeId})`;

        showNetworkErrorDialog();
      } finally {
        renameNodeDialogVisible.value = false;
      }
    };

    const handleDeleteNode = () => {
      deleteNodeDialogVisible.value = true;
    };

    const cancelDeleteNode = () => {
      console.log('DeleteNode canceled');
      deleteNodeDialogVisible.value = false;
    };

    const confirmDeleteNode = async () => {
      console.log('ConfirmDeleteNode triggered');

      const node = nodeSelected.value;

      if (!node) return;

      const key = typeof node === 'string' ? node : node.key;

      if (!key) return;

      const selectedNode = nodeMap.value.get(key);

      if (!selectedNode) {
        console.error('Node not found in map:', key);
        return;
      }

      try {
        await NodeService.deleteNode(key);

        console.log('Node deleted successfully');

        TreeService.removeNode({
          key,
          parentId: selectedNode.parentId ?? null,
          treeData,
          nodeMap: nodeMap.value,
        });

        nodeMap.value.delete(key);
        nodeSelected.value = null;
      } catch (error: any) {
        console.error('Delete error:', error);

        networkErrorDialogMessage.value = `Error deleting node: ${error.message}`;

        networkErrorDialogVisible.value = true;
      } finally {
        deleteNodeDialogVisible.value = false;
      }
    };

    const formatShortDate = (createDate: Date) => {
      const d = new Date(createDate);
      const dShort = d.toISOString().split('T')[0];
      return dShort;
    };

    const historyDialogVisible = ref(false);
    const showHistory = () => {
      if (
        selectedNote.value === undefined ||
        selectedNote.value === null ||
        selectedNote.value.length === 0 ||
        selectedNote.value.length > 1
      ) {
        return;
      }
      // Show dialog box
      historyDialogVisible.value = true;
      console.log('selectedNote = ' + JSON.stringify(selectedNote.value[0]));
    };

    const closeDialogHistory = () => {
      historyDialogVisible.value = false;
    };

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
      const findMatchingNodes = (nodes: QTreeNode[]): QTreeNode[] => {
        return nodes.flatMap((node): QTreeNode[] => {
          const matches = (node.label ?? '').toLowerCase().includes(searchQuery.value.toLowerCase());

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
          return [] as QTreeNode[];
        });
      };
      // Filter tree data based on the query
      const filteredTree = findMatchingNodes(treeData.value);

      // Filter search all current notes title
      const filteredNote = notesData.value.filter((note) => note.title.toLowerCase().includes(query));
      // console.log('filteredNote = ' + JSON.stringify(filteredNote) );

      // Filter search all current notes content
      await fetchSearchResults(query);

      // Merge tree and content suggestions
      const suggestions: SuggestionItem[] = [
        ...filteredTree.map((item) => ({ label: item.label ?? '', type: 'tree', item: item, loaded: true })),
        ...filteredNote.map((item) => ({ label: item.title, type: 'note', item: item, loaded: true })),
        ...filteredNotesSearch.value.map((item) => ({ label: item.title, type: 'note', item: item, loaded: false })),
      ];

      // console.log('suggestions = ' + JSON.stringify(suggestions));

      return suggestions;
    };

    // Filtered suggestions for autocomplete
    const filteredSuggestions = ref<SuggestionItem[]>([]);
    const onAutocompleteSearch = async () => {
      filteredSuggestions.value = await searchItems();
    };

    // Icon for Autocomplete search
    const getIcon = (option: SuggestionItem) => {
      // P3.1: these were PrimeVue PrimeIcons ligature names - the last PrimeVue remnant in src.
      // They are now the same Quasar / Material-Icons ligature names the menu model already
      // uses (see modelItems above: "folder" for the node menu, "description" for the note
      // menu). The icon set is loaded in src/main.ts: quasar/icon-set/material-icons +
      // @quasar/extras/material-icons/material-icons.css.
      // No colour is encoded here on purpose: Quasar 2.35 QIcon has no colour-in-name syntax
      // (its parseIcon() understands only img:/svguse:/ion-/sym_/font-library prefixes), and
      // SearchBar.vue already colours every suggestion by state (:color="o.loaded ? 'positive'").
      // typed as Record<string, string> so the lookup by option.type is sound (TS7053).
      const iconMap: Record<string, string> = {
        tree: 'folder',
        note: 'description',
        // Add more mappings as needed
      };

      return iconMap[option.type] || 'help_outline'; // Default icon if type is unknown
    };

    function findNodeById(nodes: QTreeNode[], targetId: string): QTreeNode | null {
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
    const selectNodeByKey = (nodeKey: string) => {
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
      } else if (type === 'note') {
        if (item) {
          if (value.loaded) {
            onRowClickFromSearch(item);
            selectedNote.value = [];
            selectedNote.value.push(item);
          } else {
            console.log('Load the node, then load the note:', item);
            console.log('nodes = ' + JSON.stringify(treeData.value));
            console.log(' parent = ' + item.parentNotenodeId);
            const node = findNodeById(treeData.value, item.parentNotenodeId);

            if (!node) {
              console.error('Node not found for', item);
            } else {
              selectNodeByKey(item.parentNotenodeId);
              onNodeSelect(item.parentNotenodeId);
            }

            onRowClickFromSearch(item);
            selectedNote.value = [];
            selectedNote.value.push(item);
          }
        }
      } else {
        console.warn('onAutocompleteSelect unknown type =', type);
      }
    };

    const attachmentDialogVisible = ref(false);
    const showAttachmentDialog = async () => {
      console.log('showAttachmentDialog');

      try {
        const data = await AttachmentService.listAttachments();

        attachments.value = data;
        selectedAttachment.value = [];

        attachmentDialogVisible.value = true;
      } catch (error: any) {
        console.error('Error loading attachments:', error);

        networkErrorDialogMessage.value = `Failed to load attachments`;

        showNetworkErrorDialog();
      }
    };

    const closeDialogAttachment = () => {
      attachmentDialogVisible.value = false;
    };
    const onRowAttachmentClick = (_evt: Event, row: NoteAttachment, _index: number) => {
      console.log('onRowAttachmentClick = ' + JSON.stringify(row));
    };
    const insertDialogAttachment = (attachments: NoteAttachment[]) => {
      console.log('insertDialogAttachment');
      console.log('attachments = ' + JSON.stringify(attachments));

      if (selectedAttachment.value !== null && selectedAttachment.value !== undefined) {
        for (let i = 0; i < selectedAttachment.value.length; i++) {
          console.log(' attachment = ' + JSON.stringify(selectedAttachment.value[i]));
          const response: NoteAttachment = selectedAttachment.value[i];
          const isImage = response.mimeType && response.mimeType.startsWith('image/');

          if (isImage) {
            console.log('isImage true');
            vditorInstance.value?.insertValue(
              `![${response.filename}](/api/attachments/download/${response.sha256Signature})`,
              true,
            );
          } else {
            console.log('isImage false');
            vditorInstance.value?.insertValue(
              `[${response.filename}](/api/attachments/download/${response.sha256Signature})`,
              false,
            );
          }
        }
      }
    };

    const modeLabel = computed(() => {
      const isMobile = $q.screen.lt.md;
      if (!isMobile) return 'Desktop';

      switch (mobileMode.value) {
        case 'tree':
          return 'Tree';
        case 'editor':
          return 'Editor';
        case 'assistant':
          return 'AI';
        default:
          return '';
      }
    });

    const findAndSelectNode = async (nodeKey: string, noteKey: string) => {
      console.log('findAndSelectNode node:', nodeKey, 'note:', noteKey);
      // 1. load node + notes (WAIT for it)
      await onNodeSelect(nodeKey);
      selectNodeByKey(nodeKey);
      // 2. now data is guaranteed ready
      const row = notesData.value.find((n) => n.id === noteKey);
      if (!row) {
        console.warn('Note not found after node load:', noteKey);
        return;
      }
      console.log('findAndSelectNode key found = loading');
      // 3. directly call row click (no fake event)
      onRowClick({} as Event, row, notesData.value.indexOf(row));
    };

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
      mobileMenuOpen,
      mobileMode,
      modeLabel,
      moveNoteTreeData,
      moveNoteSelectedKeys,
      onMoveNoteSelect,
      moveNoteNodeSelected,
      moveNoteNodeMap,
      moveNoteTreeRef,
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
  transition:
    background-color 0.3s,
    color 0.3s;
}
.my-app-day {
  --surface-ground: #ffffff;
  --text-color: #000000;
  color: #333333;

  /* Add transition for smooth switch */
  transition:
    background-color 0.3s,
    color 0.3s;
}

/* Dark mode customization for Vditor with your new trick */
.vditor--dark {
  /* --panel-background-color: #d1d1d1; */ /* Light gray background for better contrast */
  --panel-background-color: #2f363d; /* Very dark gray background - same color as editing */
}

/* Quasar customization for q-item-section for the icons */
:deep(.q-item__section--side > .q-icon) {
  font-size: 18px;
}
</style>
