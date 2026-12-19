<template>
  <div class="column full-height no-wrap">
    <!-- Top bar. `P4.collapse-2c` (docs/P4-PLAN.md sec E.1, decisions D25 shape B + D26 option 1): this block -
         chrome `2-57` on the 822-line tree, 51 non-empty lines - left the template VERBATIM into
         src/components/BrowseChrome.vue (same markup, same attributes, same order, the three explicitly registered
         Quasar tags, and the `button{}` style rule that could match it: G41). It is fed by ONE `reactive` model prop,
         not ten explicit props: the chrome reads `model.x` and its three writes land on the refs `useLayoutPanels`
         and `useSearch` declared. Nothing else here moved - the two layouts and the eleven dialogs are next, in `2d`
         / `2e` / `2f`. -->
    <BrowseChrome :model="model" />

    <!-- DESKTOP: Main Layout -->
    <!-- P3.3: no :mobile-mode binding here. DesktopLayout never declared the prop (and still
           does not): it renders the desktop split, mobileMode is the mobile drawer's business.
           Until now the binding survived as a stray attribute on the component's root div.
           MobileLayout below declares mobileMode: String, required - that binding stays. -->
    <!-- THE TWO PANEL WIDTHS AND THE TWO DRAG STARTS (2026-12-18, Option A: user-resizable desktop panels, the owner's
         ordered word VERBATIM: 'Go for recommendation delegate the work, delegate after the review/tests'). Bound on the
         DESKTOP HALF ONLY -- the mobile half stays the stacked column its own 2026-11-09 ruling made it -- and the owner
         of all four names is `../features/navigation/useLayoutPanels.ts`: this view hands them across, decides nothing. -->
    <DesktopLayout
      :show-sidebar="showSidebar"
      :show-assistant="showAssistant"
      :sidebar-width="sidebarWidth"
      :assistant-width="assistantWidth"
      @start-resize="startResize"
      @start-resize-assistant="startResizeAssistant"
      :tree-data="treeData"
      :selected-key="selectedKey"
      :expanded-keys="expandedKeys"
      :notes-data="notesData"
      :note-columns="noteColumns"
      :selected-note="selectedNote"
      :current-note="currentNote"
      :notes-total="notesTotal"
      :notes-page="notesPage"
      @update:selectedKey="selectedKey = $event"
      @update:expandedKeys="expandedKeys = $event"
      @update:selectedNote="onTableSelection($event)"
      @node-select="onNodeSelect"
      @row-click="onRowClick"
      @history="handleHistory"
      @node-history="handleNodeHistory"
      @pagination="onNotesPagination"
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
      :notes-total="notesTotal"
      :notes-page="notesPage"
      @update:selectedKey="selectedKey = $event"
      @update:expandedKeys="expandedKeys = $event"
      @update:selectedNote="onTableSelection($event)"
      @node-select="onNodeSelect"
      @row-click="onRowClick"
      @history="handleHistory"
      @node-history="handleNodeHistory"
      @pagination="onNotesPagination"
    />
  </div>

  <!-- P4.collapse-2d + 2e + 2f (docs/P4-PLAN.md sec E.1, the PART 2 half of the collapse): the eleven dialogs that
       filled this block - measured 56-118 on the 731 tree, 40 binding sites - left into three components. Four NOTE
       ones (15 sites, lines 63-85) -> src/components/BrowseNoteDialogs.vue, three NODE ones (11, 88-104) ->
       src/components/BrowseNodeDialogs.vue, About / NetworkError / History / Attachments (14, 58, 60, 107, 110-118)
       -> src/components/BrowseOtherDialogs.vue. Markup, attributes, order and the comments attached to them moved;
       the ONE re-spelling is a bare name -> `model.name` on every binding the moved markup read - the deviation `2c`
       recorded for the chrome, G41 - because each component is fed ONE `reactive` model prop (D25 shape B + D26
       option 1) narrowed to the members its own interface lists (decision D-17, ruled in this batch: 15 / 11 / 14,
       the same counts as the sites that moved). The three views are built in
       src/features/browse/useBrowseDialogViews.ts from the composables and stores that already own every name
       (D26 rule 2: no view of them is declared in a view file any more - `P4.collapse-2h` moved the setup that
       builds them), and no dialog is imported here any more - the eleven imports that sat at 215-230 left with the
       markup they typed. -->
  <BrowseNoteDialogs :model="noteDialogModel" />
  <BrowseNodeDialogs :model="nodeDialogModel" />
  <BrowseOtherDialogs :model="otherDialogModel" />
</template>

<script setup lang="ts">
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse): the setup BODY left this file.
   Every composable call it held, its deps, and the three narrowed dialog model views (D-17: 15 / 11 / 14) are
   src/features/browse/useBrowseComposition.ts and src/features/browse/useBrowseDialogViews.ts now - called in the
   order the shipped page called them, so the mounted-hook order (Vditor build, tree load, keydown listener) is the
   same one, and src/features/navigation/useShortcuts.test.ts pins that order from the composition's source text.
   What stays here is the markup and the names the markup binds: the composition's return destructured ONCE, and the
   refs stay refs - `selectedKey = $event` still writes through to the ref src/stores/treeStore.ts owns. This file
   declares no state (no ref, no reactive), defines no handler, calls no composable but one, imports no request
   module and no Quasar plugin, and reads no `model.` name of its own. `2g` deleted the object setup() returned;
   `2h` deletes the body it returned from. Nothing was renamed, nothing was fixed, dead code left (D18), and the
   pre-move file - with every P4 narration comment it carried - is kept verbatim in the git-ignored
   logs/p4_2h_snap/BrowseView.pre2h-20261021.vue. */
import BrowseChrome from '../components/BrowseChrome.vue';
import BrowseNodeDialogs from '../components/BrowseNodeDialogs.vue';
import BrowseNoteDialogs from '../components/BrowseNoteDialogs.vue';
import BrowseOtherDialogs from '../components/BrowseOtherDialogs.vue';
import DesktopLayout from '../components/DesktopLayout.vue';
import MobileLayout from '../components/MobileLayout.vue';
import { useBrowseComposition } from '../features/browse/useBrowseComposition';

/* 2026-12-18 (Option A, the owner's ordered word VERBATIM: 'Go for recommendation delegate the work, delegate after
   the review/tests'): the four resize names travel in the SAME destructure as the two flags; this view declares 0 of them. */
const {
  model,
  showSidebar,
  showAssistant,
  sidebarWidth,
  assistantWidth,
  startResize,
  startResizeAssistant,
  mobileMode,
  treeData,
  selectedKey,
  expandedKeys,
  notesData,
  noteColumns,
  selectedNote,
  notesTotal,
  notesPage,
  currentNote,
  onNodeSelect,
  onNotesPagination,
  onRowClick,
  onTableSelection,
  handleHistory,
  handleNodeHistory,
  noteDialogModel,
  nodeDialogModel,
  otherDialogModel,
} = useBrowseComposition();
</script>

<style scoped>
/* Scoped CSS for Home Page */

p {
  font-size: 1.1rem;
}

/* P4.collapse-2c (G41): the `button` rule moved to src/components/BrowseChrome.vue with the three q-btns it
   could match. Scoped CSS reaches this file's own elements plus a child component's ROOT, and those buttons are
   the chrome's own elements now - so the rule left with the markup, it did not stay here as a second copy. */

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

/* 2026-12-19 (REMAINS row 3 item 3 -- the row is item 3's console; THIS removal is REMAINS row 3 item 4, the
   owner's ordered FIX): the scaffold pair `.my-app-dark` / `.my-app-day` and their hardcoded colors are OUT.
   DEAD, measured not assumed: this file's <style> is `scoped` (:143 at this act), so each rule here can only
   match an element carrying this file's scope id, and the two classes are written ONLY onto
   `document.documentElement` (`../features/navigation/useLayoutPanels.ts` -- the one writer, `:607-623` at this
   stop), which carries no scope id: a grep at this stop answers 0 element in 0 template of `src` giving either
   class, 0 CSS rule outside this file naming either class (the only outside mentions are comments:
   `BrowseChrome.vue`'s dead-list and `assistant.css`'s copied-transition note), and both custom properties they
   set (`--surface-ground`, `--text-color`) are read by 0 rule anywhere. `useLayoutPanels.ts` KEEPS writing the
   two classes on <html> (0 behavior moved there -- a ruling to stop writing them is the owner's, not this act's)
   and `e2e/uiRead.spec.ts` keeps asserting them on the document; what this act removed is only the scoped CSS
   that never reached them. D18's "dead ones are left alone, not cleaned" stands in `BrowseChrome.vue` as the
   ruling this ordered act supersedes for these two, and `BrowseChrome.test.ts` carries the re-pointed pin. */

/* 2026-12-18 (review row 5, the owner's ordered fix): the night-panel block this file carried at :189-193 is OUT.
   `HistoryDialog.vue` spelled the identical block and both are gone; the one copy now stands in `src/style.css`
   (its dated block records the live before/after readings, the reason a scoped copy here reached 0 element -- the
   editor container this rule was written for lives in `DesktopLayout.vue` -- and the pin re-pointed in
   `BrowseChrome.test.ts`). */

/* Quasar customization for q-item-section for the icons */
:deep(.q-item__section--side > .q-icon) {
  font-size: 18px;
}
</style>
