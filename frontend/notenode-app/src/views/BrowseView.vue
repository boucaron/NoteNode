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
      @update:selectedNote="onTableSelection($event)"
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
      @update:selectedNote="onTableSelection($event)"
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
import { defineComponent } from 'vue';
// P4.8: `onUnmounted` left this file with the `keydown` listener it removed -
// src/features/navigation/useShortcuts.ts now owns both hooks. `P4.collapse-2a` took the last one out: the mount
// hook that started the tree load is registered in src/features/browse/useBrowseTreeWiring.ts now, which this
// setup calls after `useMarkdownEditor` and before `useShortcuts`, so the mounted-hook order (editor mount, tree
// load, keyboard mount) is the shipped one.
// `P4.collapse-2b` took the last VALUE import out: this file declares no state of its own any more - every name
// it hands its template comes from a store (`storeToRefs`), a feature composable, or the model facade
// src/features/browse/useBrowseModel.ts.

/* 📌 Quasar Component Imports (auto-import works too if enabled) */
// Only the Quasar components this file's own template actually renders are imported
// explicitly (q-btn, q-drawer, q-toolbar-title). The rest were a PrimeVue-era habit:
// the @quasar/vite-plugin auto-import injects whatever a template uses (verified on the
// dev server), and 28 of these registrations were never referenced at all - eslint
// vue/no-unused-components flagged exactly those, and a grep of the template confirms it.
// q-chip, used in the template, was never imported here and still works: proof the
// auto-import path is the live one.
import { QBtn, QDrawer, QToolbarTitle, useQuasar } from 'quasar';

/* 📌 Router (P3.2) - the Help menu item finally has somewhere to go */
import { useRouter } from 'vue-router';

/* 📌 Models */
// P4.5 took `NoteNode` to the node dialogs (`src/features/node/useNewNodeDialog.ts` is what builds one - D23) and
// `P4.7` took `NoteAttachment` to src/features/attachments/useAttachments.ts. `P4.collapse-2b` took the last model
// import this file had - the one whose only use was `noteColumns`' `field` lambdas - to
// src/features/browse/useBrowseModel.ts, with the array it typed.
// MenuGroup stays in src/models/MenuModel.ts: it is the contract between useMenu and MenuList.vue.
import { useMenu } from '../features/ui/useMenu';
/* 📌 P4.2: the layout chrome - sidebar visibility and its drag resize, the AI panel toggle, the mobile
   drawer and mode cycle, the mode chip label, the font scale, day/night - moved to
   src/features/navigation/useLayoutPanels.ts, and `isDark`'s single source is src/stores/uiStore.ts.
   Quasar's `Dark` plugin moved with the handlers it was called from (see the import above). */
import { useLayoutPanels } from '../features/navigation/useLayoutPanels';
/* 📌 P4.8 (docs/P4-PLAN.md §E.1): the keyboard shortcuts - the Alt-only clipboard rule (G37), the AltGr guard,
   the app-hotkey switch (`Alt+N / D / R / X / C / V / W`), the `F2` rename and the single `keydown` listener -
   moved to src/features/navigation/useShortcuts.ts. The CALL is not here: it sits at the bottom of this setup,
   after the tree-load mount hook is registered (see src/features/browse/useBrowseTreeWiring.ts), so the
   mount order the two inline statements had is unchanged. */
import { useShortcuts } from '../features/navigation/useShortcuts';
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
/* 📌 P4.5: the four NOTE dialogs and the three NODE dialogs - their visibility refs, their text inputs and
   their handle/confirm/cancel handlers - moved to src/features/note/ + src/features/node/, and the three
   hand-written copies of the "Unsaved Changes / Discard" dialog became one composable
   (src/features/note/useUnsavedChangesGuard.ts). What the moved handlers still need from the editor is
   declared by the consumer side (src/features/note/noteEditorPort.ts) and answered below by `P4.6`'s
   composable — this file no longer owns `vditorInstance` / `vditorContent` / `currentNote` at all. */
import { useUnsavedChangesGuard } from '../features/note/useUnsavedChangesGuard';
import { useNoteDialogs } from '../features/note/useNoteDialogs';
import { useNoteRowSelection } from '../features/note/useNoteRowSelection';
import { useNodeDialogs } from '../features/node/useNodeDialogs';
/* 📌 P4.6 (docs/P4-PLAN.md §E.1): the editor itself - `new Vditor(…)`, the mount, `P4.fix-2`'s 768 px rebuild,
   the two inline toolbar arrays, the upload hooks, the save path (THIS file's last raw call site),
   `hasContentChanged`, `loadRowContent`, `setEditorTheme` and the `noteEditorPort.ts` implementation - moved to
   src/features/editor/useMarkdownEditor.ts + vditorConfig.ts, with the two plain values (`currentNote` and the
   content baseline) in src/stores/editorStore.ts. The vditor stylesheet is not re-imported here: src/main.ts
   imports it once for the whole app, so exactly the same CSS reaches the page (docs/P4-PLAN.md §A, G32). */
import { useMarkdownEditor } from '../features/editor/useMarkdownEditor';
/* 📌 P4.7 (docs/P4-PLAN.md §E.1): the History and the Attachments panel. Their state, their handlers, the
   history request (the app's LAST raw-`axios` site, now `NoteService.notesHistory` on the shared client) and the
   two dialogs themselves moved to src/features/history/ and src/features/attachments/. What this file keeps is
   the wiring its template binds - `handleHistory` for the two layouts' `@history`, the two dialog visibility
   refs, the attachment selection and the Insert handler - destructured from the composables below. */
import { useHistory } from '../features/history/useHistory';
import { useAttachments } from '../features/attachments/useAttachments';

import AboutDialog from '../components/AboutDialog.vue';
import NetworkErrorDialog from '../components/NetworkErrorDialog.vue';
// P4.5 (§E.1, "New home: `features/*/…Dialog.vue`"): the seven note/node dialogs follow the state and the
// handlers they render into their feature folder. Browse.vue was their only importer, so these ten lines are
// the whole import-side effect of the git mv; AboutDialog / NetworkErrorDialog stay in components/, and `P4.7`
// took the last two out of it: HistoryDialog -> src/features/history/, AttachmentDialog ->
// src/features/attachments/, each one sitting next to the composable that owns the state it renders.
import RenameNoteDialog from '../features/note/RenameNoteDialog.vue';
import NewNoteDialog from '../features/note/NewNoteDialog.vue';
import DeleteNoteDialog from '../features/note/DeleteNoteDialog.vue';
import MoveNoteDialog from '../features/note/MoveNoteDialog.vue';
import NewNodeDialog from '../features/node/NewNodeDialog.vue';
import DeleteNodeDialog from '../features/node/DeleteNodeDialog.vue';
import RenameNodeDialog from '../features/node/RenameNodeDialog.vue';
import AttachmentDialog from '../features/attachments/AttachmentDialog.vue';
import HistoryDialog from '../features/history/HistoryDialog.vue';
import DesktopLayout from '../components/DesktopLayout.vue';
import MobileLayout from '../components/MobileLayout.vue';
import SearchBar from '../components/SearchBar.vue';
// P3.3 (decision D15): AppMenuBar.vue (desktop bar) and MenuRenderer.vue (mobile drawer) are
// replaced by one MenuList.vue with variant="bar" | "drawer". They duplicated each other,
// MenuRenderer's desktop branch was dead code (no call site ever passed mode="desktop"), and
// neither rendered item.tooltip.
import MenuList from '../components/MenuList.vue';

// P4.7: `AttachmentService.listAttachments()` is called by src/features/attachments/useAttachments.ts - the
// feature owns the list, this file only asks for the dialog to open.
// P4.collapse-2a: `NoteService.getNotesByParent` and `NodeService.listActiveNodes` left with the handlers that
// called them, and `Notify` left with the one `catch` that raised it.
import { useBrowseTreeWiring } from '../features/browse/useBrowseTreeWiring';
// P4.collapse-2b: the MODEL facade (decision D26) - this file's last five refs and its last two local handlers.
import { useBrowseModel } from '../features/browse/useBrowseModel';

export default defineComponent({
  name: 'BrowseView',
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

    /* 📌 P4.4 (docs/P4-PLAN.md §E.1): the tree and the notes list live in stores now —
       src/stores/treeStore.ts and src/stores/notesStore.ts, with the pure tree surgery in
       src/features/tree/treeOps.ts and the node model in src/models/TreeNode.ts.

       `storeToRefs` hands the state back as refs, so every name the template above binds is the name it
       already had, and the two `Map<string, any>` declarations this block used to hold — `nodeMap` for the
       sidebar and `moveNoteNodeMap` for the Move-note dialog, two copies of the same tree, which is
       defect **D-1** — are gone. `selectedNode` is a getter over the index rather than a hand-maintained
       ref, so it can no longer be a stale object after a `Node → Refresh`.

       `selectedKey` is still ONE node key (D-9, `P4.fix-4`): QTree builds its selected set as
       `[props.selected]` (quasar/src/components/tree/QTree.js:434), so a collection marks nothing. The
       `no-selection-unset` both layouts pass is what keeps a second click on the selected node from
       reaching `onNodeSelect(null)` and emptying the notes table. */
    const treeStore = useTreeStore();
    const notesStore = useNotesStore();

    /* P4.5: `selectedNode` and `moveTargetNode` are not destructured here any more — nothing in this file
       reads them once the dialogs moved: the node dialogs ask `treeStore.selectedNode` and the Move dialog's
       confirm asks `treeStore.moveTargetNode`. `moveTargetKey` stays because the dialog's tree binds it. */
    const { roots: treeData, selectedKey, expandedKeys, moveTargetKey } = storeToRefs(treeStore);

    const { rows: notesData, selected: selectedNote } = storeToRefs(notesStore);

    /* P4.collapse-2b (docs/P4-PLAN.md sec E.1 "final, parts 2b+", decisions D25 + D26): the MODEL facade. One named
       type (`BrowseModel`) built by one composable <= 250 lines, and a FACADE, not a state layer: what it owns is
       this file's own last state moved verbatim - the About pair (`user` + `aboutDialogVisible` + `showAboutDialog`,
       moved AS-IS, empty user and candidate D-16 included: a move, not a fix, D18), the network-error trio (the two
       refs the tree wiring's two `catch` blocks write, plus the opener the editor, the attachments half and both
       dialog composers take as their `showNetworkError` dep) and `noteColumns`, the ONE column array both layouts
       render. Everything else the model will carry arrives from the composable that already owns it, so nothing is
       re-declared and there is no second source of truth (D26 rule 2). Called HERE, above every consumer; the menu
       and the editor thunks stay thunks (the P4.1 idiom), they only look up a name declared earlier now. */
    const {
      user,
      aboutDialogVisible,
      showAboutDialog,
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      showNetworkErrorDialog,
      noteColumns,
    } = useBrowseModel();

    /* P4.2: everything this block used to declare is in src/features/navigation/useLayoutPanels.ts
       unchanged - sidebar visibility and width, the drag-resize handlers, the AI panel toggle, the
       mobile drawer open flag, the mobile mode cycle, the mode chip label, the font scale and the
       day/night handlers. `isDark` is read from its single source (src/stores/uiStore.ts) through the
       same composable, and the only writer is that composable's dayMode / nightMode.
       The names destructured below are the names this file used to declare, so not one binding in the
       template above moved. `setEditorTheme` is the single hook the composable needs from here: day and
       night mode re-theme whichever editor instance is live - since `P4.6` that is the composable's own,
       handed over as a thunk because `useMarkdownEditor` is called below (a closure over a later const). */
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
      setEditorTheme: (theme) => setEditorTheme(theme),
    });

    /* 📌 P4.6 (docs/P4-PLAN.md §E.1): the editor. `currentNote` and the content baseline come from
       src/stores/editorStore.ts, the live Vditor instance and everything that touches it come from
       src/features/editor/useMarkdownEditor.ts, and `editor` is what answers the port `P4.5` declared
       (src/features/note/noteEditorPort.ts) - no note handler body changed. `handleSaveNote`,
       `hasContentChanged` and `loadRowContent` are the same names the menu entry, the guard and `useSearch`
       already used. Thunks again (the P4.1 menu idiom): `showAttachmentDialog` is declared further down this
       setup and `showNetworkErrorDialog` comes from the model facade above - either way both are only looked up
       when the save fails or a toolbar button is clicked. */
    const { currentNote, editor, handleSaveNote, hasContentChanged, loadRowContent, insertValue, setEditorTheme } =
      useMarkdownEditor({
        isMobileLayout,
        isDark,
        notesStore,
        showNetworkError: (msg) => showNetworkErrorDialog(msg),
        showAttachments: () => showAttachmentDialog(),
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

    // P4.5: the eleven dialog refs that used to sit here (renameNote/newNote/deleteNote/moveNote for the four
    // note dialogs, newNode/deleteNode/renameNode for the three node ones) travel with the handlers that write
    // them - src/features/note/useNoteDialogs.ts and src/features/node/useNodeDialogs.ts are the two composers,
    // and they merge four halves: src/features/note/useNoteRenameAndMoveDialogs.ts,
    // src/features/note/useNoteNewAndDeleteDialogs.ts, src/features/node/useNewNodeDialog.ts and
    // src/features/node/useNodeRenameAndDeleteDialogs.ts. No dialog's state is owned here any more: History and
    // Attachments came across in `P4.7`, and the last two - About and the network-error dialog - moved to
    // src/features/browse/useBrowseModel.ts in `P4.collapse-2b` (the call is above).

    // notesData / selectedNote (P4.4): declared once, above, from storeToRefs(notesStore). They used to be two
    // hand-kept declarations here plus two Map copies - the coupling the plan wrote as risk R5.

    // isDark (P4.2): declared once, in src/stores/uiStore.ts, and read through useLayoutPanels above.
    // It used to be a `ref(false)` here while HistoryDialog re-declared the same flag as a prop.

    // P4.7: `attachments` / `selectedAttachment` are `src/features/attachments/useAttachments.ts`'s now
    // (destructured below) - they used to be these two lines.

    // P4.7: the attachments table's columns travelled with the feature (the same three columns, the same
    // commented-out `sha256Signature` one that has never been rendered) -
    // src/features/attachments/useAttachments.ts owns them now. `noteColumns` travelled the same way in
    // `P4.collapse-2b`, its commented-out `createDate` column with it (dead code moved, not cleaned: D18 + G41):
    // src/features/browse/useBrowseModel.ts owns the array now and this file only hands it to the two layouts as
    // `:note-columns` - one array, both tables. Quasar's column-descriptor type import left with it.

    // The two handlers this file used to declare between here and the shortcuts (`showAboutDialog`,
    // `showNetworkErrorDialog`) are the model's now - see the call above. The notifySuccess/notifyError examples
    // that used to sit under them are gone (`P4.5`): every real call site uses `Notify.create` directly, and since
    // `P4.collapse-2a` the only file in this feature that calls it is src/features/browse/useBrowseTreeWiring.ts.

    // P4.8: the three clipboard stubs and the whole `handleKeyDown` switch that used to sit between here and the
    // lifecycle hooks below left with the keyboard - src/features/navigation/useShortcuts.ts. The three names are
    // destructured from it at the bottom of this setup and are still what the menu's `cutNote` / `copyNote` /
    // `pasteNote` thunks call (the P4.1 idiom: the menu is built near the top, a handler is looked up only when
    // an item is clicked), and they are still listed in the `return {…}` block - no name is dropped anywhere, which
    // is how G39's `TS18004` stays avoided. They are still `console.log` stubs, still not a clipboard (P5/P8).

    // Font scale and day/night mode (P4.2): moved unchanged to useLayoutPanels - the three font handlers
    // with their floor and their guard, the day/night handlers with the Quasar theme call (that is the
    // import that left this file) and the two document classes that call adds.
    // Measured here and deliberately NOT changed by P4.2: this file's own scoped style block below still
    // carries rules for those two class names, and a scoped rule cannot match the document element the
    // handlers put them on. Whether they have ever done anything is a styling question for after the
    // split, not a question a move can answer.

    // P4.7: `handleHistory` moved to src/features/history/useHistory.ts (same name, same body) and is
    // destructured further down - both layouts emit `@history` and this file still answers it.

    // P4.8: `handleKeyDown` (the `clipboardKey` test, the Alt-only return, the `appHotkey` test with its
    // `ctrlKey` exclusion, the seven cases and the `F2` tail) is `src/features/navigation/useShortcuts.ts`'s, byte
    // for byte. What this file supplies is the four note handlers its switch used to reach by closure - passed as
    // deps at the bottom of this setup - and the fact that the composable is mounted exactly once here.

    // P4.collapse-2a (docs/P4-PLAN.md §E.1 "final, parts 2+"): `loadNodeNodes`, `onNodeSelect` and
    // `onMoveNoteSelect` left with the `onMounted` that started them - the tree/notes join lives in
    // src/features/browse/useBrowseTreeWiring.ts now, byte for byte, mount hook included. The order the two
    // statements had is unchanged: that composable is CALLED further down this setup, after `useMarkdownEditor`
    // (whose own `onMounted` builds Vditor first) and before `useShortcuts` (whose `onMounted` attaches the
    // `keydown` listener after the tree load), and Vue runs mounted hooks in registration order - the call
    // order is pinned from this file's source text in src/features/navigation/useShortcuts.test.ts.

    /* P4.5: the guard. Three call sites wrote this dialog out by hand (`onRowClick` here, `handleMoveNote`
       here, `onRowClickFromSearch` in `useSearch.ts`); all three now call this one function, and `P4.5a`
       adds the fourth path that never had one — the notes table's selection checkbox (defect **D-5**).
       `hasContentChanged` now comes from `useMarkdownEditor` (`P4.6`), the editor is no longer owned here;
       `useSearch` receives the same `guard` this file does. */
    const { guard } = useUnsavedChangesGuard({ $q, hasContentChanged });

    /* P4.5 moved the row path (`@row-click`, bound in both layouts and passed up from them unchanged) here.
       P4.5a (D-5) adds the second half, fed by the `@update:selected` bindings both layouts now have: the
       checkbox path, answered by `onTableSelection` below and by the two template bindings at the top of this
       file - which used to write the selection straight onto the store ref, the unfed half of D-5. */
    const { onRowClick, onTableSelection } = useNoteRowSelection({
      notesStore,
      guard,
      editor,
    });

    /* P4.collapse-2a: the tree/notes join - `handleRefresh`, `loadNodeNodes`, `onNodeSelect`,
       `onMoveNoteSelect`, `findAndSelectNode` and the mount hook that started them - moved VERBATIM to
       src/features/browse/useBrowseTreeWiring.ts. Called HERE because its deps include the row
       path `useNoteRowSelection` owns (`findAndSelectNode` calls it directly with a synthetic event); its own
       `onMounted` therefore registers after `useMarkdownEditor`'s and before `useShortcuts`'s, which is the
       shipped mounted-hook order. Every name the `return {…}` block at the bottom lists is a name this line
       destructures - dropping one is gotcha G39's TS18004. */
    const { handleRefresh, loadNodeNodes, onNodeSelect, onMoveNoteSelect, findAndSelectNode } = useBrowseTreeWiring({
      treeStore,
      treeData,
      notesStore,
      networkErrorDialogMessage,
      networkErrorDialogVisible,
      showNetworkErrorDialog,
      onRowClick,
    });

    /* P4.5 (docs/P4-PLAN.md §E.1): everything this region used to hold - the four note dialogs' handlers
       (`handleRenameNote` / `confirmNoteRename` / `cancelNoteRename`, `handleMoveNote` / `confirmMoveNote` /
       `cancelMoveNote`, `handleNewNote` / `confirmNewNote` / `cancelNewNote`, `handleDeleteNote` /
       `confirmDeleteNote` / `cancelDeleteNote`), the three node dialogs' handlers (`handleNewNode` /
       `confirmNewNode` / `cancelNewNode`, `handleRenameNode` / `confirmNodeRename` / `cancelNodeRename`,
       `handleDeleteNode` / `confirmDeleteNode` / `cancelDeleteNode`), the eleven dialog refs they write and the
       historical note about the dead code `P4.4` deleted - moved verbatim out of this file. P4.5b (decision
       D23) then cut each folder into a composer plus two halves: src/features/note/useNoteDialogs.ts merges
       src/features/note/useNoteRenameAndMoveDialogs.ts with src/features/note/useNoteNewAndDeleteDialogs.ts,
       and src/features/node/useNodeDialogs.ts merges src/features/node/useNewNodeDialog.ts with
       src/features/node/useNodeRenameAndDeleteDialogs.ts - bodies, `alert()` copy, `console` lines and order of
       store writes unchanged. The two deviations `P4.5` recorded (the note writes go onto `NoteService`, and a
       handler reads the note once through the editor port) are named in each composer's header and live in the
       half that owns the handler. The composers are called below, at the end of this setup, because their deps
       include `findAndSelectNode`. `handleSaveNote` is no longer "above" either: `P4.6` moved the editor save
       path to src/features/editor/useMarkdownEditor.ts, which is why this file no longer imports axios. */
    const formatShortDate = (createDate: Date) => {
      const d = new Date(createDate);
      const dShort = d.toISOString().split('T')[0];
      return dShort;
    };

    /* P4.7 (docs/P4-PLAN.md §E.1): the History half. `historyDialogVisible`, the four-condition rule about when
       a history dialog may open at all (nothing selected, or more than one row, and nothing happens - the path
       `P4.5a` made reachable once an un-tick became possible) and `handleHistory` all live in
       src/features/history/useHistory.ts, under the same names and with the same bodies; the dialog reads its own
       state through useHistoryPanel + useHistoryPreview. `formatShortDate` above deliberately stays: this file
       still declares it and still returns it even though nothing in its own template reads it - the two layouts
       render the notes table and import their own copy from src/utils/dateUtils.ts. Dropping a name the return
       block lists is exactly gotcha G39's TS18004, so it goes when the return block goes (the collapse). */
    const { historyDialogVisible, closeDialogHistory, handleHistory } = useHistory({ selectedNote });

    /* 📌 P4.3: the search feature moved out of this file to src/features/search/useSearch.ts - the box's
       model value (`searchQuery` is declared there now), the local tree/title filter, the backend FTS
       request, the merged suggestion list, its glyphs, `findNodeById` and the pick handler. The FTS request
       is the axios call site P4.3 was allowed to remove: it goes through NoteService.searchNotes on the
       shared src/api/client.ts (P4.0e), which is why no proxy prefix is spelled out in this file any more
       for that request - src/api/client.test.ts composes the URI and proves it is still the search endpoint.

       What stayed here then and what is here now: `treeData` / `notesData` / `selectedNote` / `selectedKey`
       are P4.4's store refs (`storeToRefs`), the `onNodeSelect` wiring below is the one place the tree and
       the notes list are joined, `hasContentChanged` / `loadRowContent` / the editor refs became
       `P4.6`'s composable (`src/features/editor/useMarkdownEditor.ts`), and the unsaved-changes dialog they
       raise became `useUnsavedChangesGuard()` in `P4.5`:
       `useSearch` now receives the very `guard` this file hands to the row path, so one dialog copy serves
       both features. Unlike the menu in P4.1, this call sits *below* every handler it passes, so the
       references are direct - no thunks needed. `useSearch.test.ts` drives the same wiring with fakes, and
       since P4.5 those fakes feed a REAL guard (`useUnsavedChangesGuard` over the test's fake `$q`), which is
       the rung that proves the merge kept the copy: its dialog-text pins were not touched. */

    const { searchQuery, filteredSuggestions, onAutocompleteSearch, onAutocompleteSelect, getIcon } = useSearch({
      treeData,
      notesData,
      selectedNote,
      onNodeSelect,
      // P4.4: `selectNodeByKey` (which wrote the local `selectedKey` ref) is gone - the tree store's action
      // is the only writer of that one key, which is what keeps it the single key QTree reads (D-9).
      selectNodeKey: (nodeKey) => treeStore.selectNodeKey(nodeKey),
      // P4.5: the shared guard replaced the `$q` + `hasContentChanged` pair `useSearch` used to write the
      // dialog with.
      guard,
      loadRowContent,
    });

    /* P4.7: the Attachments half. The list (`AttachmentService.listAttachments` on the shared client), the
       pick, the three columns, the dialog's visibility and the Insert handler moved to
       src/features/attachments/useAttachments.ts verbatim - including the `catch (error: any)` that was the
       app's LAST explicit `any` (`Browse.vue:784` on the P4.6 tree): the handler never reads a member off the
       error, so the annotation is simply dropped and TS's own `useUnknownInCatchVariables` (strict is on) makes
       it `unknown`. Same runtime, and it is what lets `@typescript-eslint/no-explicit-any` become `error` in
       this commit (decision D9). `insertValue` is `P4.6`'s hook - this feature reaches the editor the way the
       note dialogs reach it through `noteEditorPort.ts`, never by holding a Vditor instance. */
    const {
      attachments,
      selectedAttachment,
      attachmentsColumns,
      attachmentDialogVisible,
      showAttachmentDialog,
      closeDialogAttachment,
      onRowAttachmentClick,
      insertDialogAttachment,
    } = useAttachments({
      showNetworkError: (msg) => showNetworkErrorDialog(msg),
      insertValue,
    });

    /* P4.5: the two dialog composables, called at the END of this setup because their deps include
       `findAndSelectNode` above (the move path re-opens the moved note through the row path) and, for the note
       half, the editor port and the guard. The 19 menu entries at the top of this setup stay thunks exactly as
       they were in P4.1 — the menu is built while these handlers are still below it, and nothing is looked up
       until a click. Every name the `return { … }` block hands the template is the name it already had (the
       `TS18004` trap of gotcha G39 is what happens when one is dropped). */
    const {
      renameNoteDialogVisible,
      renameNoteInput,
      handleRenameNote,
      confirmNoteRename,
      cancelNoteRename,
      newNoteDialogVisible,
      newNoteInput,
      handleNewNote,
      confirmNewNote,
      cancelNewNote,
      deleteNoteDialogVisible,
      handleDeleteNote,
      confirmDeleteNote,
      cancelDeleteNote,
      moveNoteDialogVisible,
      handleMoveNote,
      confirmMoveNote,
      cancelMoveNote,
    } = useNoteDialogs({
      guard,
      treeStore,
      notesStore,
      editor,
      findAndSelectNode,
      showNetworkError: showNetworkErrorDialog,
    });

    const {
      newNodeDialogVisible,
      newNodeInput,
      handleNewNode,
      confirmNewNode,
      cancelNewNode,
      renameNodeDialogVisible,
      renameNodeInput,
      handleRenameNode,
      confirmNodeRename,
      cancelNodeRename,
      deleteNodeDialogVisible,
      handleDeleteNode,
      confirmDeleteNode,
      cancelDeleteNode,
    } = useNodeDialogs({
      treeStore,
      showNetworkError: showNetworkErrorDialog,
    });

    /* 📌 P4.8 (docs/P4-PLAN.md §E.1): the keyboard, mounted ONCE. Called HERE - after the tree wiring's mount hook
       has been registered and after every handler it reaches exists - so the `keydown` listener is attached
       where it used to be attached (mounted hooks run in registration order) and the four deps are initialised
       values, not thunks. The switch itself is unchanged: `Alt+N / D / R / X / C / V / W`, `F2`, the Alt-only
       clipboard rule (G37) and the AltGr guard all live in that file. `handleCut` / `handleCopy` / `handlePaste`
       come back out under their own names, because the menu thunks above and the `return {…}` block below both
       still name them. */
    const { handleCut, handleCopy, handlePaste } = useShortcuts({
      newNote: handleNewNote,
      deleteNote: handleDeleteNote,
      renameNote: handleRenameNote,
      saveNote: handleSaveNote,
    });

    return {
      searchQuery,
      treeData,
      noteColumns,
      selectedKey,
      expandedKeys,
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
      onTableSelection,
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
