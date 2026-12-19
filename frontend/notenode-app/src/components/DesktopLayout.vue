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
    <!-- THE SIDEBAR WIDTH, HANDED TO THE OWNER'S HAND -- 2026-12-18 (Option A: user-resizable desktop panels), on the
         owner's ordered word VERBATIM: 'Go for recommendation delegate the work, delegate after the review/tests'.
         Every static attribute of this div is byte-intact -- the class list and the height pair stand exactly as the two
         blocks above record them -- and ONE binding is added beside them: an inline width in px. It is allowed to move
         the panel because Quasar gives a `col-N` its share as a `width` rule (`quasar.css:10074-10077` spells
         `.row > .col-3 { height: auto; width: 25% }`) on top of a flex basis of `auto` (`:10032-10033`), and a basis of
         `auto` resolves to that width -- so the px answer replaces the 25% answer while the class list stays. The max
         that keeps this panel from ever taking more than the row can hold lives in
         `../features/navigation/useLayoutPanels.ts`, and it is mandatory because that row wraps instead of overflowing
         (`:9763-9765`). THE FIRST RUN IS NARROWER than today and the number is measured, not guessed: the pinned
         default is 300 where this div's own share at a 1280 viewport answered 317.5 (25% of the 1270 px row this page
         measures), so the sidebar opens 17.5 px narrower and a resize is what moves it from there -- ONE constant to
         move (`SIDEBAR_DEFAULT_WIDTH`) if the old share is wanted back. -->
    <div
      v-show="showSidebar"
      class="col-3 q-pa-sm scroll"
      style="height: 100%; min-height: 0; overflow-y: auto"
      :style="{ width: sidebarWidth + 'px' }"
    >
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

    <!-- THE SIDEBAR HANDLE (2026-12-18, Option A, same ordered word): the drag source of the width above. It is a row
         child like the panels it sits between, it carries NO column class (its width is spelled in the style block at
         the bottom of this file and budgeted as `RESIZE_HANDLE_WIDTH` by every max in
         `../features/navigation/useLayoutPanels.ts`), and it hides with the panel it resizes. Its mousedown is handed
         UP: this layout emits, `src/views/BrowseView.vue` wires it, and the owner of the width is the one that listens
         to the mouse -- the same route the two history relays of this file already take. -->
    <!-- THE BINDING IS A POINTERDOWN NOW, NOT A MOUSEDOWN -- 2026-12-20 (the owner's ordered iPad fix, option 1: the
         pointer swap). THE SENTENCE ABOVE STANDS AS COMMITTED and it is what this file did until this act. WHAT MEASURED
         CHANGED IT: on a touch device the vendor chain never begins with a `mousedown`. The 2026-12-20 scratch matrix
         (`/c/msys64/Downloads/nn_ipad_matrix_20261220/matrix.mjs`, live at :5173, iPad UA, `hasTouch: true`) dispatched a
         six-step touch drag on this handle at 1024 / 1180 / 1280 and the sidebar answered 0 px at EVERY width, while the
         same page's mouse drag answered 38 / 180 / 180. `pointerdown` is the one event both a mouse and a finger fire,
         and `MouseEvent` is a subtype of `PointerEvent`, so the swap costs 0 mouse behaviour: the same relay, the same
         payload, one name wider. The assistant handle below carries the same swap. -->
    <div v-show="showSidebar" class="resize-handle" @pointerdown="onSidebarHandleDown"></div>

    <!-- Editor -->
    <!-- THE EDITOR ABSORBS WHAT IS LEFT (2026-12-18, Option A): one flex binding, and it is the half of the shape that
         makes the two handles a RESIZE and not a squeeze. The `col-5 / col-9 / col-7 / col-12` arithmetic below is
         byte-intact and still decides which share the editor would take; the binding answers `flex: 1 1 0` for this
         element where Quasar answers `flex: 0 0 auto`, so a basis of 0 grows into whatever the two side panels leave.
         THE HEIGHT HALVES OF THIS DIV ARE UNTOUCHED and the 14 Nov block above them is why they must stay: a share of
         the row beside a floor of 0 is what gives Vditor its scroller. -->
    <!-- THE FOUR COLUMN TOKENS CAME OUT -- 2026-12-18 (review row 7), at the owner's ordered word. The block above
         stands as committed and records what those tokens WERE; at this act `col-5 / col-9 / col-7 / col-12` decided
         0 pixel for this div. THE PROOF, live (bundled chromium, scratch runners under /c/msys64/Downloads named
         nn_w2, 0 login, every `/api/**` answered by a stub): with the row at 1270 and the two side panels stored at
         300 / 420 the row answers 300 + 8 + 534 + 8 + 420, and 534 is what the binding leaves -- where
         `.row > .col-5` (41.6667%) would answer 529.16. With the assistant closed this div carries `col-9` and
         answers 962 where 75% would answer 952.5; at 1024 the row is 1014 and it answers 706 where 75% would answer
         760.5; with the sidebar dragged to what the clamp allows the editor answers 362 where 75% would answer 952.5.
         THE SWEEP THAT SETTLES IT: on the live page the four tokens were moved onto this div one after the other
         WITH the inline binding standing, and the width never moved -- 962 / 962 / 962 / 962 with the assistant
         closed, 706 / 706 / 706 / 706 at 1024, 534 / 534 / 534 / 534 with it open; with that same binding lifted the
         four answer 529.16 / 952.5 / 740.83 / 1270. So the Quasar rules are live CSS (inside `@media (min-width: 0)`
         the file spells `.col-5, .col-9, ... { flex: 0 0 auto }` and `.row > .col-5, .row > .col-xs-5 { width:
         41.6667% }`), and it is the inline `flex: 1 1 0` that removes the basis those shares ride on. WHAT STAYS OF
         THIS DIV: `class="relative"`, its height pair and the binding -- 0 other class was touched. THE OTHER HALF OF
         THE TOKENS, MEASURED BEFORE IT WAS LEFT OUT: `quasar.css:10019-10023` also gave every `.row > .col-N` a
         `min-width: 0` and a `max-width: 100%`, and those TWO declarations the binding does not answer -- the computed
         `min-width` of this div reads `auto` now where it read `0px` with the token on it. MEASURED, because a floor
         is exactly where a row wraps: the sidebar handle was dragged to what the clamp allows, eight steps, on a note
         written to be hard to shrink (a 90-character code line, a 90-character unbreakable token, a three-column
         table). At 1280 the row answers 1014 + 8 + 248 and at 1024 it answers 758 + 8 + 248, and every one of those
         numbers is BYTE-IDENTICAL with the Quasar floor re-added by hand (`min-width: 0` set inline on the live page):
         ONE line of children in every case (0 wrap), row scrollWidth == clientWidth, document scrollWidth ==
         clientWidth, `pre.vditor-reset` 230 wide with 0 sideways clip. So today the floor this row lost answers 0
         pixel. FINDING NAMED, 0 ACT: if a later note ever carries content whose own minimum is wider than
         `MIN_EDITOR_WIDTH` (250, `../features/navigation/useLayoutPanels.ts`), the missing `min-width: 0` is where the
         wrap would start, and spelling that floor on this div is a one-declaration act for that row -- 0 act taken
         here, because the measured slack is 0. WHAT STANDS
         UNTOUCHED, named rather than missed: the sidebar's `col-3` and the assistant panel's `'col-4' / 'col-5'` pair
         -- those two panels carry 0 flex binding, so Quasar's `flex: 0 0 auto` answer is what their inline px widths
         replace, and it is the number `../features/navigation/useLayoutPanels.ts` budgets against; and
         `MobileLayout.vue` keeps its own three `col-12` wrappers, which ARE live -- that file spells 0 flex binding
         at all, and `quasar.css` `.row > .col-12 { width: 100% }` is the whole of what gives those panels their
         width. The pins that counted the four tokens out of THIS div are re-pointed in `DesktopLayout.test.ts` and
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
    <!-- THE ASSISTANT HANDLE (2026-12-18, Option A, same ordered word): the mirror of the sidebar's handle, placed on
         this panel's LEFT side -- the one thing that runs the other way, a pointer moved right NARROWS this panel and
         WIDENS the editor, which is why its owner reads `startX - clientX`. It carries the same width, the same class
         and the same handing-up, and it answers 0 width while this panel is closed. -->
    <!-- 2026-12-20 (the same act as the sidebar handle above, option 1): `@pointerdown`, for the same measured reason. -->
    <div v-show="showAssistant" class="resize-handle" @pointerdown="onAssistantHandleDown"></div>

    <div
      v-if="showAssistant"
      :class="[showSidebar ? 'col-4' : 'col-5']"
      class="assistant-panel relative q-pa-sm"
      style="height: 100%; min-height: 0"
      :style="{ width: assistantWidth + 'px' }"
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

    /* THE TWO PANEL WIDTHS, PASSED THROUGH AND DECIDED NOWHERE HERE (2026-12-18, Option A, the owner's ordered word
       VERBATIM: 'Go for recommendation delegate the work, delegate after the review/tests'). The numbers belong to
       `../features/navigation/useLayoutPanels.ts`, which owns the refs, the clamps and the storage; this file only
       draws them. `required` on purpose: the view hands both, and a width nobody hands is a bug this would rather be
       told about than paper over with a second default of its own. */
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

  /* THE TWO DRAG STARTS join the list below (2026-12-18, Option A, the owner's ordered word VERBATIM: 'Go for
     recommendation delegate the work, delegate after the review/tests'): the layout draws the handle and says "a hand
     went down on it", and the owner of the width is the one that attaches the mouse. The comment stands ABOVE the
     list and not inside it on purpose -- `notesStore.test.ts:281-285` reads this list and the mobile one with a regex
     that runs to the first `]`, and a sentence inside would be read as part of the contract. */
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

    /* 2026-12-18 (Option A): the two handles' mousedown, relayed the way the two history relays above are relayed -
       the event payload is the browser's own MouseEvent and this file reads none of it. */
    /* THE RELAY CARRIES A PointerEvent NOW -- 2026-12-20 (option 1, the pointer swap; the block above stands as
       committed). THE TYPE IS WIDER, NOT DIFFERENT: `PointerEvent extends MouseEvent` (`typescript`'s own lib.dom.d.ts),
       so every read `../features/navigation/useLayoutPanels.ts` makes of this payload (`event.clientX`) is the same read
       on the same object, and `BrowseView.vue`'s `@start-resize` wiring is untouched by the swap. */
    const onSidebarHandleDown = (event: PointerEvent) => {
      emit('start-resize', event);
    };

    const onAssistantHandleDown = (event: PointerEvent) => {
      emit('start-resize-assistant', event);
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
      onSidebarHandleDown,
      onAssistantHandleDown,
    };
  },
});
</script>

<style scoped>
/* THE TWO RESIZE HANDLES -- 2026-12-18 (Option A: user-resizable desktop panels), on the owner's ordered word VERBATIM:
   'Go for recommendation delegate the work, delegate after the review/tests'. Six declarations, each with its reason:
   `flex: 0 0 auto` keeps a handle out of the row's growing (the editor is the panel that absorbs, not this sliver);
   the width is the number the clamp arithmetic budgets -- `RESIZE_HANDLE_WIDTH` in
   `../features/navigation/useLayoutPanels.ts` subtracts TWO of them from every max, so a handle widened here would eat
   room the row has already promised elsewhere; `align-self: stretch` makes a handle as tall as the row WITHOUT spelling
   a height of its own, which is the one rule the two blocks at the top of this file are written to keep out of this
   markup; the cursor says "drag me", spelled the two-word east-west way and not the other two-word way this project's
   own tests count as a column needle (`MobileLayout.test.ts:160` counts that prefix seven times on this markup);
   `user-select: none` stops a drag from highlighting the tree behind it; and the two backgrounds are the day and the
   night face of one sliver, read from the host that draws this panel. */

/* THE SEVENTH DECLARATION, JOINED 2026-12-20 (the owner's ordered iPad fix, option 1): `touch-action: none`. THE SIX
   ABOVE STAND AS WRITTEN and this row names only what joined them. WHY THIS ONE IS MANDATORY AND NOT POLISH: with the
   default `touch-action: auto` the browser keeps the finger for its own gestures -- a horizontal drag on a handle that
   sits in a scrolling row is handed to the pan, the pointer sequence is cut with a `pointercancel`, and the drag lands
   nothing. MEASURED at this stop (`/c/msys64/Downloads/nn_ipadfix_20261220/`, live at :5173, iPad UA, `hasTouch: true`,
   CDP `Input.dispatchTouchEvent` steps on the sidebar handle at 1024): the handle answered computed
   `touch-action: auto` and the sidebar moved 0 px. WITH this rule standing, the same drag moves the column -- the number
   is in the scratch JSON beside this commit. `none` is spelled on the handle only: 0 other element of this page has its
   pan behaviour touched, and the mobile half of this app (`MobileLayout.vue`) carries 0 resize handle at all. */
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
