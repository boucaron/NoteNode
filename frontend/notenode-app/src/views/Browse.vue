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
      :selected-key="selectedKey"
      :expanded-keys="expandedKeys"
      :notes-data="notesData"
      :note-columns="noteColumns"
      :selected-note="selectedNote"
      :current-note="currentNote"
      @update:selectedKey="selectedKey = $event"
      @update:expandedKeys="expandedKeys = $event"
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
      :selected-key="selectedKey"
      :expanded-keys="expandedKeys"
      :notes-data="notesData"
      :note-columns="noteColumns"
      :selected-note="selectedNote"
      :current-note="currentNote"
      @update:selectedKey="selectedKey = $event"
      @update:expandedKeys="expandedKeys = $event"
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

  <!-- MOVE NOTE (P4.4, closes D-1): `:tree-data` is the very array the two layouts render - one model,
       two views - and the picked node is one key on the tree store, not a second collection. -->
  <MoveNoteDialog
    v-model="moveNoteDialogVisible"
    :tree-data="treeData"
    :move-target-key="moveTargetKey"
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
import { defineComponent, ref, onMounted, onUnmounted, watch } from 'vue';

/* 📌 Quasar Component Imports (auto-import works too if enabled) */
// Only the Quasar components this file's own template actually renders are imported
// explicitly (q-btn, q-drawer, q-toolbar-title). The rest were a PrimeVue-era habit:
// the @quasar/vite-plugin auto-import injects whatever a template uses (verified on the
// dev server), and 28 of these registrations were never referenced at all - eslint
// vue/no-unused-components flagged exactly those, and a grep of the template confirms it.
// q-chip, used in the template, was never imported here and still works: proof the
// auto-import path is the live one.
import { QBtn, QDrawer, QToolbarTitle, useQuasar } from 'quasar';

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
import { NoteAttachment } from '../models/NoteAttachment';
// P4.1: the menu MODEL moved to src/features/ui/useMenu.ts - Browse no longer types the array itself.
// (MenuGroup stays in src/models/MenuModel.ts: it is the contract between useMenu and MenuList.vue.)
import { useMenu } from '../features/ui/useMenu';
/* 📌 P4.2: the layout chrome - sidebar visibility and its drag resize, the AI panel toggle, the mobile
   drawer and mode cycle, the mode chip label, the font scale, day/night - moved to
   src/features/navigation/useLayoutPanels.ts, and `isDark`'s single source is src/stores/uiStore.ts.
   Quasar's `Dark` plugin moved with the handlers it was called from (see the import above). */
import { useLayoutPanels } from '../features/navigation/useLayoutPanels';
/* 📌 P4.4: the tree and the notes list - `treeData` / `nodeMap` / `nodeSelected` / `selectedKey` /
   `notesData` / `selectedNote`, the move-note copy of the tree, and the tree surgery the handlers used to
   do by hand - moved to src/stores/treeStore.ts + src/stores/notesStore.ts, with the pure tree operations
   in src/features/tree/treeOps.ts and the node model in src/models/TreeNode.ts. `storeToRefs` hands the
   state back as refs so every binding in the template above is unchanged; the handlers below now call
   actions instead of mutating two maps. */
import { storeToRefs } from 'pinia';
import { useTreeStore } from '../stores/treeStore';
import { useNotesStore } from '../stores/notesStore';
/* 📌 P4.3: search - the box's model value, the local tree/title filter, the backend FTS request, the
   suggestion list, its glyphs and the pick handler - moved to src/features/search/useSearch.ts.
   `SearchBar.vue` stays the renderer, and the five bindings the template passes it did not move. */
import { useSearch } from '../features/search/useSearch';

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
import { AttachmentService } from '../api/endpoints/attachmentService.ts';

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

    /* 📌 P4.4 (docs/P4-PLAN.md §E.1): the tree and the notes list live in stores now —
       src/stores/treeStore.ts and src/stores/notesStore.ts, with the pure tree surgery in
       src/features/tree/treeOps.ts and the node model in src/models/TreeNode.ts.

       `storeToRefs` hands the state back as refs, so every name the template above binds is the name it
       already had, and the two `Map<string, any>` declarations this block used to hold — `nodeMap` for the
       sidebar and `moveNoteNodeMap` for the Move-note dialog, two copies of the same tree, which is
       defect **D-1** — are gone. `nodeSelected` is a getter over the index rather than a hand-maintained
       ref, so it can no longer be a stale object after a `Node → Refresh`.

       `selectedKey` is still ONE node key (D-9, `P4.fix-4`): QTree builds its selected set as
       `[props.selected]` (quasar/src/components/tree/QTree.js:434), so a collection marks nothing. The
       `no-selection-unset` both layouts pass is what keeps a second click on the selected node from
       reaching `onNodeSelect(null)` and emptying the notes table. */
    const treeStore = useTreeStore();
    const notesStore = useNotesStore();

    const {
      roots: treeData,
      selectedKey,
      selectedNode: nodeSelected,
      expandedKeys,
      moveTargetKey,
      moveTargetNode: moveNoteNodeSelected,
    } = storeToRefs(treeStore);

    const { rows: notesData, selected: selectedNote } = storeToRefs(notesStore);

    /* The note the editor is showing (P4.6's to move with the editor itself). */
    const currentNote = ref();

    const user = ref('');

    /* P4.2: everything this block used to declare is in src/features/navigation/useLayoutPanels.ts
       unchanged - sidebar visibility and width, the drag-resize handlers, the AI panel toggle, the
       mobile drawer open flag, the mobile mode cycle, the mode chip label, the font scale and the
       day/night handlers. `isDark` is read from its single source (src/stores/uiStore.ts) through the
       same composable, and the only writer is that composable's dayMode / nightMode.
       The names destructured below are the names this file used to declare, so not one binding in the
       template above moved. `setEditorTheme` is the single hook the composable needs from here: day and
       night mode re-theme whichever Vditor instance is live, and the editor is P4.6's to own. */
    const {
      showSidebar,
      showAssistant,
      sidebarWidth,
      startResize,
      onResize,
      stopResize,
      toggleSidebar,
      toggleAssistant,
      mobileMenuOpen,
      mobileMode,
      isMobileLayout,
      modeLabel,
      isDark,
      handleFontIncrease,
      handleFontDecrease,
      handleFontDefaults,
      dayMode,
      nightMode,
    } = useLayoutPanels({
      setEditorTheme: (theme) => vditorInstance.value?.setTheme(theme),
    });

    /* P4.1: the menu model - the 19 entries, their icons and their tooltips - moved unchanged to
       src/features/ui/useMenu.ts. Browse supplies only the handlers it already had, and supplies them as
       thunks: the menu is built here while the handlers are declared further down this setup, so the
       indirection defers the lookup exactly as the inline array did. The shortcut handlers stay global
       here too - useShortcuts.ts is P4.8. */
    const { modelItems } = useMenu({
      newNode: () => handleNewNode(),
      renameNode: () => handleRenameNode(),
      deleteNode: () => handleDeleteNode(),
      refreshTree: () => handleRefresh(),
      newNote: () => handleNewNote(),
      renameNote: () => handleRenameNote(),
      moveNote: () => handleMoveNote(),
      saveNote: () => handleSaveNote(),
      deleteNote: () => handleDeleteNote(),
      cutNote: () => handleCut(),
      copyNote: () => handleCopy(),
      pasteNote: () => handlePaste(),
      fontIncrease: () => handleFontIncrease(),
      fontDecrease: () => handleFontDecrease(),
      fontDefaults: () => handleFontDefaults(),
      dayMode: () => dayMode(),
      nightMode: () => nightMode(),
      openHelp: () => router.push({ path: '/help', query: { redirect: '/browse' } }),
      showAbout: () => showAboutDialog(),
    });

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

    // nodeSelected / moveNoteNodeSelected / notesData / selectedNote (P4.4): declared once, above, from
    // storeToRefs(treeStore) and storeToRefs(notesStore). They used to be three hand-kept declarations here
    // plus two Map copies - the coupling the plan wrote as risk R5.

    // isDark (P4.2): declared once, in src/stores/uiStore.ts, and read through useLayoutPanels above.
    // It used to be a `ref(false)` here while HistoryDialog re-declared the same flag as a prop.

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

    // Font scale and day/night mode (P4.2): moved unchanged to useLayoutPanels - the three font handlers
    // with their floor and their guard, the day/night handlers with the Quasar theme call (that is the
    // import that left this file) and the two document classes that call adds.
    // Measured here and deliberately NOT changed by P4.2: this file's own scoped style block below still
    // carries rules for those two class names, and a scoped rule cannot match the document element the
    // handlers put them on. Whether they have ever done anything is a styling question for after the
    // split, not a question a move can answer.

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

      buildEditor({ isMobile: isMobileLayout.value, initialValue: '# Loading', resetContentBaseline: true });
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
    /* P4.2: "which layout is active" is owned by useLayoutPanels (`isMobileLayout`) - the same flag
       `toggleSidebar`'s mobile branch and the mode chip read. The watcher below stays here, keyed on
       it, until P4.6 moves it together with the editor itself. */
    watch(isMobileLayout, (nowMobile, wasMobile) => {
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
        // P4.4: one request, one build. `fetchNodeTrees()` (src/api/endpoints/nodeTreeService.ts, now
        // deleted) built TWO trees out of this one response - `mainTree`/`mainMap` for the sidebar and a
        // never-patched copy for the Move-note dialog, which is defect D-1. `NodeService.listActiveNodes`
        // is the request; `treeStore.loadTree` -> `treeOps.buildTree` is the shaping, and both the sidebar
        // and the dialog read the array the store ends up with.
        const records = await NodeService.listActiveNodes();

        treeStore.loadTree(records);

        console.log('Tree loaded:', treeData.value);
      } catch (error) {
        // Not a request: this literal is the text of the "tree could not load" dialog, and `src/api/client.test.ts`
        // counts it as the one non-request URL in this file. The request itself is `/notenodes/active` on
        // the shared client (P4.0e, decision D16) - the proxy prefix is the client's, not this file's (G44).
        const url = '/api/notenodes/active';

        console.error('Error loading tree:', error);

        networkErrorDialogMessage.value = `URL = ${url}, error = ${String(error)}`;

        networkErrorDialogVisible.value = true;

        Notify.create({
          type: 'negative',
          message: 'Error loading tree',
        });
      }
    };

    /**
     * The wiring `R5` in the plan is about, kept as ONE function: pick a node key, mark it selected on the
     * tree store, load its notes into the notes store. `key` is the node id (`toTreeNode` copies `id` into
     * `key`), which is why the request needs no second lookup — and why a key of `null` is the only way
     * this can be asked to clear the table (defect **D-7**, the search feature's `item.id`, is fixed in the
     * next commit of this step).
     *
     * Its tail is `notesStore.applyLoadedNotes`: replace the rows AND clear the selection. That clearing is
     * what `useSearch` had to await in `P4.3b` (D-8), and `findAndSelectNode` below already relied on it.
     */
    const onNodeSelect = async (key: string | null) => {
      console.log('onNodeSelect key:', key);

      if (!key) {
        treeStore.selectNodeKey(null);
        notesStore.applyLoadedNotes([]);
        return;
      }

      treeStore.selectNodeKey(key);

      if (!treeStore.selectedNode) {
        console.warn('Node not found for key:', key);
        treeStore.selectNodeKey(null);
        return;
      }

      // D-10 (P4.4b): open the ancestors of what was just selected. Without this a node reached from the
      // search dropdown, from a history/attachment jump (findAndSelectNode below) or from a refresh is
      // selected INVISIBLY - QTree renders a node's body only while an ancestor is expanded, measured with
      // the docs/P4-PLAN.md §F.6 render probe (selected='child-1' with nothing expanded: the node is not in
      // the DOM at all; expanded=['root-1'] renders it, marked selected). No scroll-into-view exists for a
      // non-virtual-scroll tree (QTree.js:1579), so expansion is the only thing that makes it visible.
      treeStore.revealNode(key);

      try {
        console.log('Fetching notes for node:', key);

        const notes = await NoteService.getNotesByParent(key);

        notesStore.applyLoadedNotes(notes);
      } catch (error) {
        console.error(error);

        networkErrorDialogMessage.value = `Failed to load notes for node ${key}`;

        showNetworkErrorDialog();
      }
    };

    /**
     * The Move-note dialog's pick. `moveNoteNodeMap` — the copy of the tree the dialog used to own — is
     * gone, so the key lands on the same index the sidebar uses: a node the dialog can offer is a node the
     * tree has (D-1).
     */
    const onMoveNoteSelect = (key: string | null) => {
      console.log('onMoveNoteSelect key:', key);

      if (!key) {
        treeStore.selectMoveTarget(null);
        return;
      }

      treeStore.selectMoveTarget(key);

      if (!treeStore.moveTargetNode) {
        console.warn('Node not found for key:', key);
        treeStore.selectMoveTarget(null);
      }
    };

    const hasContentChanged = (): boolean => {
      if (vditorContent.value !== vditorInstance.value?.getValue()) {
        return true;
      }
      return false;
    };

    /* P4.3: `onRowClickFromSearch` - the same unsaved-changes guard, raised for a note picked from a
       suggestion row - moved with the search feature to src/features/search/useSearch.ts. Its only two
       call sites were the two note branches of `onAutocompleteSelect`, which moved with it. */
    const onRowClick = (_evt: Event, row: Note, index: number) => {
      console.log('onRowClick row =', row, 'index =', index);

      const applySelection = () => {
        loadRowContent(row);
        notesStore.selectRow(row);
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
              // P4.4: `patchRow` is the `Object.assign` this call site used to do by hand on the row it
              // found in its own array - the rows belong to the notes store now, and it is the very objects
              // QTable is rendering, so the patch reaches the table the same way it did.
              if (!notesStore.patchRow(currentNote.value.id, note)) {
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

              if (!notesStore.patchRow(currentNote.value.id, note)) {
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

      // P4.4: the picked node lives on the tree store now, so it is cleared here — one place — instead of
      // relying on a dialog-local collection that kept whatever the last move had picked. The dialog opens
      // with nothing selected, which is what the user saw before too (the array-shaped key marked nothing).
      treeStore.selectMoveTarget(null);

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
        // `moveNoteNodeSelected` is `treeStore.moveTargetNode`: a node read out of the one tree index, so
        // the node this moves the note onto is a node the tree still has (D-1). The alert is unchanged.
        const newParentId = moveNoteNodeSelected.value?.data.id;

        if (!newParentId) {
          alert('Please select a node on which to move !');
          return;
        }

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
              const note = notesStore.findRow(currentNote.value.id);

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

            // Add the created note to the notes list and select it (P4.4: two notesStore actions instead of
            // rebuilding the array here)
            notesStore.prependRow(createdNote);
            notesStore.selectRow(createdNote);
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

        // remove from list (P4.4: notesStore.removeRow — the same "not found in local list" warning)
        if (!notesStore.removeRow(noteId)) {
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

    /* Dead code `P4.4` deletes while it owns this area (the grep is the evidence, gotcha G38's rule):
       - `rebuildNodeMap` was already a commented-out helper referencing `nodeMap`;
       - `computeBreadcrumb()` / `breadcrumbItems` had no consumer: `grep -n "breadcrumb" src/views/Browse.vue`
         found the definition and the `return { … }` entry only, never the template — it is a PrimeVue-era
         `Breadcrumb` model Quasar never rendered, and it was the last reader of `nodeMap`'s `parentId` walk.
       Deleting them is also what makes the `any` on their labels disappear. */

    const handleNewNode = () => {
      console.log('NewNode ');
      newNodeDialogVisible.value = true;
    };

    const cancelNewNode = () => {
      console.log('NewNode canceled');
      newNodeDialogVisible.value = false;
    };

    /**
     * `updateNewNodeAppendChild` moved to `treeOps.insertNodeIntoTree` (via `treeStore.insertNode`): the
     * index write, the "Tree corruption: parent not found" guard and the **unshift** into the parent's
     * children (or the root list) are the same three steps, in the same order, in one atomic operation the
     * index and the tree can never drift apart from.
     */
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

        treeStore.insertNode(node, parent);
      } catch (error) {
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
        /* D-12 (found by P4.4's typed tree model, closed here). The dialog is supposed to open prefilled
           with the node's name and it never once has: a tree node carries `label` plus `data.name` and has
           never carried a top-level `name`, so the only thing this could read was a literal empty string.
           `QTreeNode`'s index signature (`Record<string, any>`, quasar/dist/types/api/qtree.d.ts) is the
           whole reason a `.name` on it compiled for its entire life. The prefill mechanism inside
           `RenameNodeDialog` (watch `modelValue` → `props.title`) always worked; it was this line that fed
           it nothing.

           `label` is the name: `toTreeNode()` copies `NoteNode.name` into it, and
           `treeStore.renameNodeLabel` writes BOTH `label` and `data.name` on the object the index and the
           tree share — so a rename is reflected the next time the dialog opens. `treeStore.test.ts` pins the
           model facts (a node has a `label`, has no top-level `name`, and a rename reaches both halves). */
        renameNodeInput.value = nodeSelected.value.label;
        renameNodeDialogVisible.value = true;
      }
    };

    const cancelNodeRename = () => {
      console.log('RenameNode canceled');
      renameNodeDialogVisible.value = false;
    };

    /**
     * `updateTreeNodeField` moved to `treeOps.renameNodeInTree` (via `treeStore.renameNodeLabel`): the two
     * writes are the same (`label` for the rendered tree, `data.name` for the model behind it) and they run
     * on the object the tree is holding, because the index and the tree share node identity.
     */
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

        // update the one tree — the sidebar and the Move-note dialog read the same object
        treeStore.renameNodeLabel(nodeId, newTitle);
      } catch (error) {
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

      // The `typeof node === 'string'` branch this line used to have was dead code: `nodeSelected` is
      // `treeStore.selectedNode`, a getter over the index, and the only writer of `selectedKey` puts a key
      // in it. Nothing ever put a bare string in here.
      const key = node.key;

      if (!key) return;

      if (!treeStore.selectedNode) {
        console.error('Node not found in the tree index:', key);
        return;
      }

      try {
        await NodeService.deleteNode(key);

        console.log('Node deleted successfully');

        // P4.4: one call replaces `TreeService.removeNode({ key, parentId, treeData, nodeMap })` plus
        // `nodeMap.delete(key)` plus `nodeSelected.value = null`. treeOps splices the node out of its
        // parent's children (or out of the root list) and out of the index; treeStore clears the selection
        // when the node that disappears IS the selected one — and the move target too, which is the D-1
        // bug the Move-note dialog used to be able to keep.
        treeStore.removeNode(key);
      } catch (error) {
        console.error('Delete error:', error);

        networkErrorDialogMessage.value = `Error deleting node: ${String(error)}`;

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

    /* 📌 P4.3: the search feature moved out of this file to src/features/search/useSearch.ts - the box's
       model value (`searchQuery` is declared there now), the local tree/title filter, the backend FTS
       request, the merged suggestion list, its glyphs, `findNodeById` and the pick handler. The FTS request
       is the axios call site P4.3 was allowed to remove: it goes through NoteService.searchNotes on the
       shared src/api/client.ts (P4.0e), which is why no proxy prefix is spelled out in this file any more
       for that request - src/api/client.test.ts composes the URI and proves it is still the search endpoint.

       What stayed here then and what is here now: `treeData` / `notesData` / `selectedNote` / `selectedKey`
       are P4.4's store refs (`storeToRefs`), the `onNodeSelect` wiring below is the one place the tree and
       the notes list are joined, `hasContentChanged` and `loadRowContent` are still the editor's (P4.6), and
       the unsaved-changes dialog they raise becomes useUnsavedChangesGuard() in P4.5. Unlike the menu in
       P4.1, this call sits *below* every handler it passes, so the references are direct - no thunks needed.
       `useSearch.test.ts` drives the same wiring with fakes, including the "load the parent node, then open
       the note" flow. */

    const { searchQuery, filteredSuggestions, onAutocompleteSearch, onAutocompleteSelect, getIcon } = useSearch({
      treeData,
      notesData,
      selectedNote,
      $q,
      onNodeSelect,
      // P4.4: `selectNodeByKey` (which wrote the local `selectedKey` ref) is gone - the tree store's action
      // is the only writer of that one key, which is what keeps it the single key QTree reads (D-9).
      selectNodeKey: (nodeKey) => treeStore.selectNodeKey(nodeKey),
      hasContentChanged,
      loadRowContent,
    });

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

    const findAndSelectNode = async (nodeKey: string, noteKey: string) => {
      console.log('findAndSelectNode node:', nodeKey, 'note:', noteKey);
      // 1. load node + notes (WAIT for it)
      await onNodeSelect(nodeKey);
      treeStore.selectNodeKey(nodeKey);
      // 2. now data is guaranteed ready
      const row = notesStore.findRow(noteKey);
      if (!row) {
        console.warn('Note not found after node load:', noteKey);
        return;
      }
      console.log('findAndSelectNode key found = loading');
      // 3. directly call row click (no fake event)
      onRowClick({} as Event, row, notesStore.rows.indexOf(row));
    };

    return {
      searchQuery,
      treeData,
      noteColumns,
      selectedKey,
      expandedKeys,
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
      notesData,
      currentNote,
      selectedNote,
      onRowClick,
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
      // P4.4: `moveNoteTreeData` / `moveNoteSelectedKeys` / `moveNoteNodeMap` / `moveNoteTreeRef` /
      // `moveNoteNodeSelected` are gone with the second copy of the tree (D-1). The dialog reads `treeData`
      // and this one key.
      moveTargetKey,
      onMoveNoteSelect,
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
