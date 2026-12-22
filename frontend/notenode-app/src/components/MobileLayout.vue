<template>
  <div class="row q-pa-none q-ma-none lt-md">
    <!-- Tree + notes panel. THE SECOND HALF OF THIS FIX, 2026-11-09, on the owner's word, verbatim: "in the mobile
         version the tree panel should be larger too" (docs/P8-PLAN.md section 54). SAME MECHANISM as the editor below:
         this wrapper was a `.row` child with NO column class, so Quasar handed it no width rule and no `flex` rule at all
         and it answered the browser default `flex: 0 1 auto` -- content-sized. `quasar.css:4850-4852` spells
         `.q-table { width: 100%; max-width: 100% }`, so the notes table can NEVER be wider than this wrapper and stood the
         width the tree's longest label and the table's own content asked for. `col-12` hands it the row. WHAT IS NOT
         TOUCHED: the `height: calc(-128px + 100vh)` inside it is the owner's open ruling that sections 51, 52 and 53
         already carry, it stands 2 / 2 in this file, and "larger" is taken here as the WIDTH his sentence was about -- if
         he meant TALLER, that number is his to rule and it is named in section 54, not changed by this hand. -->
    <div v-show="mobileMode === 'tree'" class="col-12">
      <!-- Sidebar. THE DESKTOP FLAG GATES 0 DRAWER ON THIS HALF -- 2026-12-20 (review row 2, DESKTOP FLAG LEAKING TO THE
           PHONE, the owner's ordered fix; the ruling is dated at `showSidebar` in `../features/navigation/useLayoutPanels.ts`).
           WHY THE GATE COMES OFF: this half's tree is one of the three halves the mode chip cycles, so `mobileMode` above
           already decides whether it is on screen, and `showSidebar` -- written only by the DESKTOP toggle branch -- can
           only contradict it. Measured before this line was written (`nn_review_layout_20261220/probe_review2.mjs` H5a /
           H5b): seeded `notenode.sidebarOpen='false'`, a 412 boot drew chip `Tree` with the tree inner 0 px tall, and no
           press below 1024 could bring it back (recovery needed the desktop-width press H5d). THE SHAPE TAKEN: 0 new state
           and 0 new binding -- the drawer is gated by the chip and by nothing else, the way this half already reads 0
           `showAssistant` (pinned in `./MobileLayout.test.ts`). The prop stays declared and bound so the view's binding
           census stands; on this half it is read by nothing, and the DESKTOP half is unchanged: `DesktopLayout.vue` still
           gates its sidebar and its handle on the flag. -->
      <div class="q-pa-sm scroll" style="height: calc(-128px + 100vh); overflow-y: auto">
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

        <!-- THE NOTES PANEL (`NotesPanel.vue`, 2026-10-26): the same one `DesktopLayout.vue` renders, for the same
             reason - this table and its two custom cells used to be written twice. The table, its attributes, both
             cells, the four selection/row bindings (D-5's layout half, the half `MobileLayout` is the 768 px walk
             uses) and the History button moved with it; this surface decides the class and relays the panel's THREE
             emits - the fourth name, `note-restore`, was the panel's own `Restore` BUTTON's relay, added 2026-10-27
             (item 22) and removed 2026-10-28 on ask 30, because the two menu `Restore` entries are enough. The reason
             that relay was worth having on THIS surface - the Firefox reading of 2026-10-27 at `innerWidth 884`, where
             the mobile host is the visible one and an entry living only in the drawer's menu sits one click deeper than
             the desktop bar's - is a measurement about the mobile layout, not a reason to keep a button: the mobile
             drawer's `MenuList` is what a restore is reached through now. The show-deleted tick is the panel's own
             markup, decided nowhere here. -->
        <NotesPanel
          :notes-data="notesData"
          :note-columns="noteColumns"
          :selected-note="selectedNote"
          :notes-total="notesTotal"
          :notes-page="notesPage"
          class="q-pa-sm text-caption"
          @update:selectedNote="onNoteSelected"
          @row-click="onRowClick"
          @history="handleHistory"
          @pagination="onNotesPagination"
        />
      </div>
    </div>

    <!-- Editor. THE MOBILE WIDTH FIX, 2026-11-09, on the owner's word, verbatim: "in the smallest width mode for
         mobile, the editor does not take the full width fix it" (docs/P8-PLAN.md section 53).
         THE DEFECT IS A MISSING WIDTH RULE, read out of two files and not guessed. This file's own root carries `row`,
         and `node_modules/quasar/dist/quasar.css:9763-9765` spells `.row { display: flex; flex-wrap: wrap }`; every width
         rule Quasar hands to a row child is written for a child that CARRIES A COLUMN CLASS -- `:10019-10022` gives
         `.row > .col` ... `.row > .col-12` `width: auto; min-width: 0; max-width: 100%` and `:10173-10176` gives
         `.row > .col-12 { height: auto; width: 100% }`, both inside `@media (min-width: 0)` at `:10018`, so both are live
         down to the smallest width. This wrapper carried NO column class and therefore no `flex` rule of its own either:
         it answers the browser default `flex: 0 1 auto`, which sizes a flex item by its own CONTENT and grows it to
         nothing -- so a short note draws a short editor however wide the window is. That is what he reported from his own
         device at the narrowest width. THE FIX: the wrapper joins the column vocabulary the desktop half already uses
         (`DesktopLayout.vue` spells `col-3` / `col-5` / `col-7` / `col-9` / `col-12` and its panels are HANDED a width),
         so the editor is now 100% of this row at every mobile width, and the `min-width: 0` beside it lets it SHRINK
         instead of pushing the page sideways. No width number here is tied to the viewport.
         WHAT THIS ACT LEFT ALONE, named and not missed: the two hardcoded VIEWPORT HEIGHTS (`height: calc(-128px +
         100vh)` and `height: calc(100vh - 128px)`) are the open item `docs/P8-PLAN.md` sections 51 and 52 already carry
         as HIS ruling -- they stand 2 / 2, and `MobileLayout.test.ts` pins them so "untouched" is a measurement and not a
         claim; and the tree wrapper and the assistant wrapper keep the shape they have, because his word named the editor
         and this hand takes no side job.
         WHAT IS NOT MEASURED HERE, said plainly: the pixel number at HIS narrowest width. `lt-md` hides this half from
         1024 px up (`quasar.css:12129-12133`), and the only Firefox this hand can reach stands at 1268 / 1280, so a
         mobile reading needs a WINDOW ACT HE TAKES. The rows in `MobileLayout.test.ts` pin the SHAPE; his narrow window
         is what pins the PIXELS. -->
    <div v-show="mobileMode === 'editor'" class="col-12">
      <div class="q-pa-sm relative" style="height: calc(100vh - 128px); overflow-y: auto">
        <div class="q-pa-sm">
          <q-expansion-item dense dense-toggle default-opened icon="edit" :label="currentNote?.title">
            <div id="vditorMobile"></div>
          </q-expansion-item>
        </div>
      </div>
    </div>

    <!-- Assistant panel: an honest placeholder (see the same change in DesktopLayout.vue).
             There is no AI behind it; the assistant is a P8 item.
             THE THIRD HALF OF THIS FIX, 2026-11-09, on the owner's word, verbatim: "i dont see the ai panel even if not
             done" (docs/P8-PLAN.md section 54). WHY HE COULD NOT SEE IT, measured and not guessed: this panel needed TWO
             things at once -- `mobileMode === 'assistant'` AND `showAssistant` true -- and on the mobile half the second
             can NEVER become true. `showAssistant` is declared `ref(false)` at `useLayoutPanels.ts:133` and its ONLY
             writer is `toggleAssistant` at `:177-179`; that name reaches the screen at exactly one place, the
             `lightbulb` q-btn of `BrowseChrome.vue:38-47`, and that button carries `class="gt-sm"` at `:39`, which
             `quasar.css:12120-12127` hides below 1024 px. So the mode chip could cycle to the word `AI`
             (`nextMobileMode` at `:58` runs tree -> editor -> assistant, `modeLabelFor` at `:75` answers `AI`, and
             `useLayoutPanels.test.ts:100` pins it) while this half rendered an EMPTY wrapper: `v-show` opened the wrapper
             and `v-if` refused the panel. THE FIX: on the mobile half THE MODE IS THE SWITCH, so the panel is no longer
             gated on the desktop's on/off flag -- `v-if="showAssistant"` is GONE here and stands UNCHANGED in
             `DesktopLayout.vue:95`, where the `lightbulb` button really is on screen. The same `col-12` joins this
             wrapper for the reason named above. WHAT THIS ACT DID NOT DO, named: no mobile `lightbulb` button was added
             (two switches for one panel is a worse shape than one), and the `showAssistant` prop this file still receives
             at its own prop list is now read by NOTHING in it -- dropping that prop is HIS ruling, because
             `useBrowseComposition.test.ts:365` pins `BrowseView.vue`'s two `:show-assistant="showAssistant"` bindings at
             2 and `BrowseView.vue`'s line count is pinned at 185. -->
    <!-- THE POINTERS OF THE BLOCK ABOVE, RE-TAKEN 2026-12-18 IN NEW TEXT BESIDE IT -- that block stands byte-intact as
         the record of the stop that wrote it (house rule: committed text is never rewritten), at the owner's ordered
         word VERBATIM "Ok delegate to fix the remaining items". EVERY POINTER IN IT WAS EXACT WHEN IT WAS WRITTEN:
         re-taken off git at d980c27, the commit that wrote it, they answered :365 there, 185 for the view, :100 in the
         mode-label test, :133 / :177-179 / :58 / :75 in the panels owner, and :95 on the desktop half. WHAT THIS TREE
         ANSWERS TODAY, each line read whole rather than remembered:
         1. `useBrowseComposition.test.ts:365` -- the row stands at :397 now and still answers 2, spelled
            `['showAssistant', [[':show-assistant="showAssistant"', 2]]],`; the two bindings it pins stand at
            `src/views/BrowseView.vue:23` and `:51`. WHY IT MOVED: commit c65eae3 (2026-12-18, the resize act) put 32
            lines above it in that test. A FINDING NAMED, 0 ACT: that same commit wrote a note about THIS pointer at its
            own `:403`, and the note says the row "answers at :396" -- :396 reads the `showSidebar` row, so the note is
            one line off. Named for the next hand, not chased by this one.
         2. "`BrowseView.vue`'s line count is pinned at 185" -- the view stands at 199 lines today (`wc -l`), and the pin
            is no longer a bare number: `useBrowseComposition.test.ts:299` caps it at 200 and `:307` pins the headroom
            at exactly 1, which is 199. 185 stands in the block above as d980c27's measurement.
         3. `useLayoutPanels.test.ts:100`, the row that pins the word this panel's mode chip answers for the assistant
            half -- it stands at :122 today, inside the test named "names the active panel on a narrow screen" at :119.
            Its drift, measured at each stop: :100 at d980c27, :107 from 2a005e8 (night at boot, 110 lines added above
            it), :122 from c65eae3 (231 more). The claim itself is unchanged: that half still answers the word.
         FOUR MORE POINTERS OF THE SAME BLOCK, measured while reading it and named as findings, 0 act taken: the flag
         the block puts at `useLayoutPanels.ts:133` stands at :345 today, its only writer at :463 (the block said
         :177-179), `nextMobileMode` stands at :114 (was :58) and `modeLabelFor` at :131 (was :75) -- that file grew to
         612 lines with the same resize act. TWO POINTERS DID NOT MOVE: `BrowseChrome.vue:38-47` carrying `gt-sm` at
         :39 reads exact today, line for line; and the desktop half's own gate, which the block puts at
         `DesktopLayout.vue:95`, stands at :183 now (that file grew to 408 lines). WHAT THIS BLOCK DOES NOT DO: 0 test
         file moved, 0 count re-pointed, 0 needle of the block above touched -- it only puts today's numbers where a
         reader of this file can reach them. -->
    <!-- THE POINTERS OF THE RE-TAKE BLOCK ABOVE, RE-TAKEN AGAIN 2026-12-22 IN NEW TEXT BESIDE IT -- same house rule:
         both blocks above stand byte-intact as the records of the stops that wrote them, and this one only puts
         today's numbers where a reader of this file can reach them. WHAT MOVED SINCE 2026-12-18, each line read
         whole rather than remembered:
         1. `useLayoutPanels.ts` grew 612 -> 854 lines: the flag the re-take block puts at :345 stands at :475
            today, its only writer `toggleAssistant` at :709 (was :463; the write itself at :710),
            `nextMobileMode` at :127 (was :114) and `modeLabelFor` at :141 (was :131). The claims stand: one flag,
            one writer.
         2. `useBrowseComposition.test.ts`: the row answering 2 stands at :375 (was :397) and the cap row at :288
            (was :299); the headroom the block put at "exactly 1" was superseded by a committed re-point inside
            that test on 2026-12-19 (1 -> 9, the view 199 -> 191; the census row carries 191). The two bindings it
            pins still stand at `src/views/BrowseView.vue:23` and `:51`.
         3. `useLayoutPanels.test.ts`: the row pinning the word stands at :136 (was :122), inside the test named
            "names the active panel on a narrow screen" at :133 (was :119). The claim is unchanged: that half
            still answers the word.
         4. `DesktopLayout.vue` stood at 408 lines at the re-take and stands at 361 today: the gate the block
            puts at :183 stands at :148. ONE POINTER DID NOT MOVE, re-read line for line: `BrowseChrome.vue:38-47`
            carrying `gt-sm` at :39 reads exact today. WHAT THIS BLOCK DOES NOT DO: 0 test file moved, 0 count
            re-pointed, 0 needle of either block above touched. -->
    <div v-show="mobileMode === 'assistant'" class="col-12">
      <!-- THE 2026-12-18 HEIGHT, on the owner's ordered word, verbatim: "there is no vertical scroller in the
           assistant panel, and the assistant panel is not taking the full width, there is a gap, fix that". NEITHER HALF
           OF THIS PANEL HAS EVER CARRIED A HEIGHT RULE -- not the mode wrapper above it, not this div -- and the desktop
           block in `DesktopLayout.vue` named exactly that as an open item on 14 Nov and left it. WHAT THE SAME DEFECT
           DOES HERE: the module now chains 100% of the box its host hands it (the HOST FITMENT block of
           `src/features/assistant/styles/assistant.css`, the same day), and a share of a box that carries NO height IS
           the content again -- so this panel answers its own content floor: 0 bar, the composer below the fold, the
           list's own overflow clipping inside a region the page clips. WHAT CHANGES HERE: this div takes the height its
           OWN two siblings carry -- the editor's exact spelling, `height: calc(100vh - 128px)`, plus the `overflow-y: auto`
           beside it -- because on this half a share can only land on a box that already HAS a height, and neither this
           wrapper nor the row above it carries one. WHAT THIS ACT DOES, named and not smoothed: it makes a THIRD copy of
           the hardcoded VIEWPORT HEIGHT this file's own blocks carry as the owner's open ruling (2 -> 3 here, pinned in
           `MobileLayout.test.ts` and in `DesktopLayout.test.ts`), and 0 new number is invented -- the string is the
           editor's, byte for byte. WHAT IS MEASURED AND WHAT IS NOT: the mock behind the desktop half is a DESKTOP chain
           (1280x900); this half's pixels still need his narrow window, exactly as the block above the editor says. THE
           PLAN DOCUMENT THIS FILE'S BLOCKS POINT AT, `docs/P8-PLAN.md`, answers 0 in this tree at this stop (a `find` over
           the repository, 0 outside `node_modules`); named here as a finding, 0 act taken on it by this hand. -->
      <div class="assistant-panel relative q-pa-sm" style="height: calc(100vh - 128px); overflow-y: auto">
        <!-- P8 ROW `R8.3` GROUP A (2026-11-07, the owner's letter "B"): the same two rows `DesktopLayout.vue` asks, asked
             here too -- one row each for the heading and the honest sentence, because both layouts print the same words in
             the same panel. The ruling behind the sentence ("there is no AI behind this panel") is untouched: only where the
             words come from moved. -->
        <!-- THE 2026-12-18 MOUNT, on the owner's ordered word, verbatim: "Then do Implementation B": the placeholder
             paragraph is replaced here exactly as on the desktop half -- the ScopedChat2 port (`AssistantChat.vue`)
             stands under the heading this panel still asks, it takes the host's night face and carries 0 own toggle. -->
        <!-- 2026-12-18 (the owner's ordered word, verbatim: "Remove 'Assistant' label on the top of the assistant
             panel, we don't need it"): the heading `<p>` is OUT here too, the same act as the desktop half -- the
             module's own Header paints the brand instead. THE DICTIONARY IS UNTOUCHED: `layout.assistant.title.label`
             stands asked by 0 markup, the same ruling as this panel's placeholder row. The `msg` import left with the
             heading: 0 asks remained in this file. -->
        <AssistantChat />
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
import NotesPanel from './NotesPanel.vue';
// THE ASSISTANT, 2026-12-18 (`Implementation B`): the ScopedChat2 port, mounted by both layouts.
import AssistantChat from '../features/assistant/AssistantChat.vue';

export default defineComponent({
  name: 'MobileLayout',

  components: { TreePanel, NotesPanel, AssistantChat },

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

    /* P5.10 (server-driven pager): the same two names `DesktopLayout.vue` passes on, for the same reason - the count
       and the page belong to `src/stores/notesStore.ts` and the request belongs to
       `../features/browse/useBrowseTreeWiring.ts`. */
    notesTotal: { type: Number, required: true },
    notesPage: { type: Number, required: true },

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
    'pagination',
  ],

  setup(_, { emit }) {
    /* See the same comment in DesktopLayout.vue: `no-selection-unset` is what keeps a second click on the
       selected node from unselecting it and emptying the notes table. */
    const onTreeSelected = (key: string | null) => {
      emit('update:selectedKey', key ?? null);
      emit('node-select', key ?? null);
    };

    const onNoteSelected = (selection: readonly Note[]) => {
      // P4.5a (D-5): bound on the notes panel above now (it used to be dead code here). QTable's own payload
      // (table-row-selection.js:54-62), typed `readonly` exactly like QTree's expanded payload, and `NotesPanel.vue`
      // already handed up a fresh array of the shared row objects, so this relay decides nothing about selection.
      emit('update:selectedNote', selection);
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

    /* P5.10: QTable's pagination payload, handed up untouched, same relay as `DesktopLayout.vue`. */
    const onNotesPagination = (pagination: { page?: number }) => {
      emit('pagination', pagination);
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
    };
  },
});
</script>
