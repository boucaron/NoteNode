<template>
  <!-- DESKTOP: Main Layout -->
  <!-- THE LAYOUT FIX, 2026-11-09 (docs/P8-PLAN.md section 51): Quasar gives every `.column` `flex-wrap: wrap`
       (`quasar.css:9763-9765`, and `:9775` `.column { flex-direction: column }`), so a column whose children do not
       fit its own height wraps SIDEWAYS, into a new column BESIDE the first: the chrome stood 152 tall over a 1147
       row against a 1275 container and the tree, the notes table and the editor jumped to the right of the menu row.
       THE SURPLUS WAS THIS FILE's MAGIC NUMBER: the two panels spelled `height: calc(100vh - 128px)` under a
       152-tall chrome -- a 24 px overflow. Both hardcoded heights are gone: the panels are sized by the row that
       holds them and this row takes the space left by `flex: 1 1 auto; min-height: 0`, while `BrowseView.vue`'s root
       carries `no-wrap` so a surplus can never again land beside the menu. No number in this file is tied to the
       chrome's height any more. The mobile half (`MobileLayout.vue`) keeps its own two hardcoded heights: hidden at
       this width, the owner's ruling.

       THE 2026-11-14 CORRECTION, MEASURED: the row is bounded by its `flex: 1 1 auto; min-height: 0` BUT its two
       children are not -- both carry `flex: 0 0 auto` and computed `min-height: auto`, which for a flex item IS its
       content size, so each panel grew to 2903 inside the row's 1131 and its `overflow-y: auto` scrolled nothing
       (`scrollHeight == clientHeight`): no scroller anywhere on the page, the surplus spilling through the visible
       overflow chain until `html`/`body` (`overflow: hidden`) cut it off below the fold. Both panels are now GIVEN
       the row's height outright, `height: 100%` AND `min-height: 0` together -- `height` alone is clamped straight
       back to the content by that flex floor. 0 viewport number is written here: `100%` is a share of the row, not
       of the viewport. The assistant panel (a placeholder then) carried 0 height rule; `MobileLayout.vue` stays the
       owner's ruling. -->
  <div class="row q-pa-none q-ma-none gt-sm" style="flex: 1 1 auto; min-height: 0">
    <!-- Sidebar -->
    <!-- THE SIDEBAR WIDTH, 2026-12-18 (Option A: user-resizable desktop panels): every static attribute of this div
         stands as the blocks above record, plus ONE binding -- an inline width in px. It moves the panel because
         Quasar gives a `col-N` its share as a `width` rule (`quasar.css:10074-10077`, `.row > .col-3 { ... width: 25% }`)
         on a flex basis of `auto` (`:10032-10033`), and a basis of `auto` resolves to that width. The max lives in
         `../features/navigation/useLayoutPanels.ts`, mandatory because that row wraps instead of overflowing
         (`:9763-9765`). The pinned default (SIDEBAR_DEFAULT_WIDTH, 300) opens the sidebar 17.5 px narrower than its
         25% share at a 1280 viewport (317.5); a resize moves it from there, and that one constant is what to move if
         the old share is wanted back. -->
    <div
      v-show="showSidebar"
      class="col-3 q-pa-sm scroll"
      style="height: 100%; min-height: 0; overflow-y: auto"
      :style="{ width: sidebarWidth + 'px' }"
    >
      <!-- THE TREE PANEL (`TreePanel.vue`, 2026-10-26): this panel and the mobile one were two copies that differed in
           one attribute, so they are one file now; that file's header carries the move. A tree selection still emits
           TWO events onward here: `update:selectedKey` and `node-select`. -->
      <TreePanel
        :tree-data="treeData"
        :selected-key="selectedKey"
        :expanded-keys="expandedKeys"
        class="q-pa-sm text-caption scroll"
        @update:selected="onTreeSelected"
        @update:expanded="onTreeExpanded"
        @node-history="handleNodeHistory"
      />

      <!-- THE NOTES PANEL (`NotesPanel.vue`, 2026-10-26): the same merge as `TreePanel.vue` -- the table, its two
           custom cells and the selection/row bindings (D-5's layout half) were written twice, once per layout, and
           moved into that file. This surface decides the class and relays the panel's THREE emits; the fourth name,
           `note-restore`, was removed 2026-10-28 because the two menu `Restore` entries are enough, and the
           show-deleted tick is the panel's own markup. -->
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

    <!-- THE SIDEBAR HANDLE (2026-12-18, Option A): the drag source of the width above. A row child like the panels it
         sits between, NO column class (its width is spelled in the style block at the bottom of this file and budgeted
         as `RESIZE_HANDLE_WIDTH` by every max in `../features/navigation/useLayoutPanels.ts`), hiding with the panel
         it resizes. Its pointer event is handed UP: this layout emits, `src/views/BrowseView.vue` wires it, and the
         owner of the width is the one that listens -- the same route the two history relays of this file already take.
         2026-12-20 (the owner's ordered iPad fix, option 1): the binding is pointerdown, not mouse -- on a touch
         device the vendor chain never begins with a mouse event (a six-step touch drag answered 0 px at every width
         where the mouse drag answered 38 / 180 / 180). `pointerdown` is the one event both a mouse and a finger fire,
         and `MouseEvent` is a subtype of `PointerEvent`, so the swap costs 0 mouse behaviour. The assistant handle
         below carries the same swap. -->
    <div v-show="showSidebar" class="resize-handle" @pointerdown="onSidebarHandleDown"></div>

    <!-- Editor -->
    <!-- THE EDITOR ABSORBS WHAT IS LEFT (2026-12-18, Option A): one flex binding -- `flex: 1 1 0` where Quasar answers
         `flex: 0 0 auto` -- so a basis of 0 grows into whatever the two side panels leave, and the two handles become
         a RESIZE and not a squeeze. The `col-5 / col-9 / col-7 / col-12` arithmetic came out the same day (review row
         7): with the binding standing the tokens decided 0 pixel (measured live: 962 / 706 / 534 whichever token
         stood, where the Quasar shares would have answered 952.5 / 760.5 / 529.16). What stays of this div:
         `class="relative"`, its height pair and the binding -- the height pair is what gives Vditor its scroller.
         THE OTHER HALF OF THE TOKENS, MEASURED BEFORE IT WAS LEFT OUT: `quasar.css:10019-10023` also gave every
         `.row > .col-N` a `min-width: 0`, which the binding does not answer -- the computed `min-width` of this div
         reads `auto` now. Measured at 1280 and 1024 with a hard-to-shrink note (90-character lines, a three-column
         table): byte-identical widths with the floor re-added by hand, 0 sideways clip, so the missing floor answers
         0 pixel today. FINDING: if a later note's own minimum is wider than `MIN_EDITOR_WIDTH` (250,
         `../features/navigation/useLayoutPanels.ts`), the missing `min-width: 0` is where the wrap would start, and
         spelling that floor on this div is then a one-declaration act. UNTOUCHED: the sidebar's `col-3` and the
         assistant panel's `'col-4' / 'col-5'` pair carry 0 flex binding, so Quasar's `flex: 0 0 auto` is what their
         inline px widths replace; `MobileLayout.vue` keeps its own live `col-12` wrappers (that file spells 0 flex
         binding). The pins that counted the four tokens out of THIS div are re-pointed in `DesktopLayout.test.ts` and
         `MobileLayout.test.ts`. -->
    <div class="relative" style="height: 100%; min-height: 0; overflow-y: auto" :style="{ flex: '1 1 0' }">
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

    <!-- Assistant panel: the ScopedChat2 port (`../features/assistant/AssistantChat.vue`), mounted 2026-12-18
         (Implementation B, the owner: "Then do Implementation B") by both layouts. Before that it was an honest
         placeholder -- no AI behind it, the lightbulb button in Browse.vue only toggles this div, and building the
         assistant is P8 of docs/MASTER_PLAN.md. The panel takes the night face of the host that draws it and writes
         0 own dark toggle of its own in this markup; the 8 px `q-pa-sm` frame stays because the title row sits in
         it, and the panel's width gap is answered inside that module's own stylesheet.
         THE 2026-12-18 HEIGHT PAIR: this div spells `height: 100%` AND `min-height: 0`, the pair its two siblings
         spell -- the share alone is clamped straight back to the content by the flex floor (measured in a scratch
         mock of this chain: panel 4457 tall inside a row of 748, 0 bar anywhere, the composer past the fold; with
         the pair standing the gap under the panel is gone). NOT copied from the siblings: their `overflow-y: auto`
         -- this panel's module owns its list scroller (`.native-list` in
         `src/features/assistant/styles/assistant.css`) and a bar on the panel too would be two scrollers over one
         content.
         2026-12-18 (the owner: the assistant panel had "a col-3 instead of a col-4"): with both panels open the row
         summed 3 + 5 + 3 = 11 -- one whole column of gap; the assistant half grows to 4 and the row closes at
         3 + 5 + 4 = 12. 0 other column moved. -->
    <!-- THE ASSISTANT HANDLE (2026-12-18, Option A): the mirror of the sidebar's handle, on this panel's LEFT side --
         the one thing that runs the other way, a pointer moved right NARROWS this panel and WIDENS the editor, which
         is why its owner reads `startX - clientX`. It carries the same width, the same class and the same handing-up,
         and it answers 0 width while this panel is closed. 2026-12-20 (the same act as the sidebar handle):
         pointerdown, for the same measured reason. -->
    <div v-show="showAssistant" class="resize-handle" @pointerdown="onAssistantHandleDown"></div>

    <div
      v-if="showAssistant"
      :class="[showSidebar ? 'col-4' : 'col-5']"
      class="assistant-panel relative q-pa-sm"
      style="height: 100%; min-height: 0"
      :style="{ width: assistantWidth + 'px' }"
    >
      <!-- The two words this panel printed (P8 ROW `R8.3`, group A) were rows of `src/i18n/messages.ts`; the heading
           `<p>` that asked the title row is OUT (2026-12-18, the owner: "Remove 'Assistant' label on the top of the
           assistant panel, we don't need it") -- the panel's only top word is now the brand the mounted module paints
           in its own Header (`src/features/assistant/components/Header.vue`). The dictionary rows stand in
           `src/i18n/messages/` asked by 0 markup, and the `msg` import left with the heading: 0 asks remain in this
           file. -->
      <AssistantChat />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import type { QTableColumn } from 'quasar';

import type { Note } from '../models/Note';
// P4.4: the tree arrives as the app's own model (`src/models/TreeNode.ts`), the same object list the Move-note
// dialog renders. `QTreeNode` is still what `<q-tree>` reads - `AppTreeNode` is assignable to it.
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

    /* THE TWO PANEL WIDTHS, PASSED THROUGH AND DECIDED NOWHERE HERE (2026-12-18, Option A): the numbers belong to
       `../features/navigation/useLayoutPanels.ts`, which owns the refs, the clamps and the storage; this file only
       draws them. `required` on purpose: a width nobody hands is a bug to be told about, not papered over with a
       second default of its own. */
    sidebarWidth: { type: Number, required: true },
    assistantWidth: { type: Number, required: true },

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
    /* D-10 (P4.4b): the open node keys, and the emit that gives them back. QTree delegates when `expanded` is
       defined - `localSetExpanded` (QTree.js:1046-1086) emits `update:expanded` INSTEAD of keeping its own state -
       so a one-way `:expanded` would render the stored list but freeze the arrows. Both halves are bound here on
       purpose. Never null: QTree seeds `innerExpanded` from this prop and builds a Set of it (QTree.js:253-255). */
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

    // P3.3: the old `editorClass: String` / `assistantClass: String` props are gone - nothing passed or read them;
    // the layout styling is decided inside this component.
  },

  /* THE TWO DRAG STARTS join the list below (2026-12-18, Option A): the layout draws the handle and says "a hand
     went down on it", and the owner of the width is the one that attaches the mouse. The comment stands ABOVE the
     list and not inside it on purpose -- `notesStore.test.ts` reads this list with a regex that runs to the first
     `]`, and a sentence inside would be read as part of the contract. */
  emits: [
    'update:selectedKey',
    'update:expandedKeys',
    'update:selectedNote',
    'node-select',
    'row-click',
    'history',
    'node-history',
    'pagination',
    'start-resize',
    'start-resize-assistant',
  ],

  setup(_, { emit }) {
    /* The key is passed through unwrapped. `no-selection-unset` on the q-tree keeps this behaviour-preserving:
       without it, a second click on the already-selected node makes QTree emit null (QTree.js:1694), which would
       empty the notes table. With the prop, re-clicking the selected node changes nothing (QTree.js:1695-1697 emits
       nothing at all). */
    const onTreeSelected = (key: string | null) => {
      emit('update:selectedKey', key ?? null);
      emit('node-select', key ?? null);
    };

    const onNoteSelected = (selection: readonly Note[]) => {
      // P4.5a (D-5): the pass-through Browse.vue's `onTableSelection` needs. The payload is QTable's own
      // (table-row-selection.js:54-62) and `NotesPanel.vue` already handed up a fresh array of the shared row
      // objects, so this relay changes nothing about the selection - which is what keeps `notesStore` its only
      // owner. `readonly Note[]` because that is how QTable types the emit
      // (`quasar/dist/types/index.d.ts:14280`).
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

    /* 2026-12-18 (Option A): the two handles' pointer events, relayed the way the two history relays above are
       relayed -- this file reads none of the payload. 2026-12-20 (option 1, the pointer swap): the type is WIDER,
       NOT DIFFERENT -- `PointerEvent extends MouseEvent` (lib.dom.d.ts), so every read
       `../features/navigation/useLayoutPanels.ts` makes of this payload (`event.clientX`) is the same read on the
       same object, and `BrowseView.vue`'s `@start-resize` wiring is untouched by the swap. */
    const onSidebarHandleDown = (event: PointerEvent) => {
      emit('start-resize', event);
    };

    const onAssistantHandleDown = (event: PointerEvent) => {
      emit('start-resize-assistant', event);
    };

    return {
      // 2026-12-18: the `msg` binding left this return with its last ask -- the heading `<p>` above is gone and
      // 0 asks remain here.
      onTreeSelected,
      onTreeExpanded,
      onNoteSelected,
      onRowClick,
      handleHistory,
      handleNodeHistory,
      onNotesPagination,
      onSidebarHandleDown,
      onAssistantHandleDown,
    };
  },
});
</script>

<style scoped>
/* THE TWO RESIZE HANDLES (2026-12-18, Option A: user-resizable desktop panels). Six declarations, each with its
   reason: `flex: 0 0 auto` keeps a handle out of the row's growing (the editor is the panel that absorbs, not this
   sliver); the width is the number the clamp arithmetic budgets -- `RESIZE_HANDLE_WIDTH` in
   `../features/navigation/useLayoutPanels.ts` subtracts TWO of them from every max, so a handle widened here would
   eat room the row has already promised elsewhere; `align-self: stretch` makes a handle as tall as the row WITHOUT
   a rule of its own; the cursor says "drag me", spelled `ew-resize`; `user-select: none` stops a drag from
   highlighting the tree behind it; and the two backgrounds are the day and the night face of one sliver, read from
   the host that draws this panel.

   THE SEVENTH DECLARATION, JOINED 2026-12-20 (the owner's ordered iPad fix, option 1): `touch-action: none`. WHY
   THIS ONE IS MANDATORY AND NOT POLISH: with the default `touch-action: auto` the browser keeps the finger for its
   own gestures -- a horizontal drag on a handle that sits in a scrolling row is handed to the pan, the pointer
   sequence is cut with a `pointercancel`, and the drag lands nothing (measured: the sidebar moved 0 px; with this
   rule standing, the same drag moves the column). `touch-action` is spelled on the handle only: 0 other element of
   this page has its pan behaviour touched, and the mobile half (`MobileLayout.vue`) carries 0 resize handle at all. */
.resize-handle {
  flex: 0 0 auto;
  width: 8px;
  align-self: stretch;
  cursor: ew-resize;
  user-select: none;
  touch-action: none;
  background: rgba(0, 0, 0, 0.14);
}

/* The night face, reached the way this app reaches every other night rule: the host body Quasar repaints, read here
   and never toggled by this panel (`useLayoutPanels.ts`'s day / night handlers are the one writer). */
body.body--dark .resize-handle {
  background: rgba(255, 255, 255, 0.16);
}
</style>
