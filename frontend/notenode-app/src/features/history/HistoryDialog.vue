<template>
  <!-- HISTORY -->
  <q-dialog v-model="historyDialogVisible">
    <q-card style="width: 90vw; max-width: 95vw">
      <q-card-section class="text-h6">{{ msg('common.history.label') }}</q-card-section>

      <!-- THE FOLDER BODY: one dialog for both saved-version lists, only the body changes. The folder table and
           its plain-text pane are in ./FolderHistoryPane.vue; which body mounts is read off `historyTarget`
           below, and nothing selected means nothing ever opens. -->
      <FolderHistoryPane v-if="isFolderHistory" :visible="historyDialogVisible" />

      <div class="row" v-else>
        <!-- THE RESTORE-RECORD LINE (2026-10-30, docs/P5-PLAN.md sec 2 item 28, ruling "4b"): one line at the top
             naming the last text brought back from an old version, with its name and its moment. It is a SECOND
             read, from `GET /notesVersionRestores/{noteId}` (./useRestoreRecord.ts beside this file), and it has
             to be one: the table rows below are written by six postgres triggers that never see an HTTP caller,
             so no saved-version row of this application has ever carried an author. The words are
             ../features/changeAttribution/changeLabels.ts's - `nobody` for a name that is not there, `never` for
             a moment that is not there - the same two words the note list and the `Properties` dialog print, so
             this page cannot drift into a third spelling. PRINTED IN THE OPEN, NOT IN A TOOLTIP, as a
             measurement: this dialog's tooltips were rejected twice by the owner's browser pass of 2026-10-22,
             and the plain `title` attribute was rejected by the same pass (D-18, docs/P4-LOG.md sec 4); what
             that pass committed is a moment printed in the cell to the second, and this line follows it. The
             count beside the line is the answer's own `totalElements`, shown only when more than one event
             exists. -->
        <div class="col-12 text-caption q-mb-sm">
          {{ msg('history.restore.recordedStart.copy') }}{{ restoreRecordLine }}
          <span v-if="restoreTotal > 1">({{ restoreTotal }} {{ msg('history.restore.count.copy') }})</span>
        </div>
        <!-- THE WHICH-MOMENT LINE (2026-11-02, P5.2 row 1 pin 1, ASK 1's ruling in docs/P5.2-PLAN.md sec 9, the
             split ruled (a) in sec 10): WHICH MOMENT the `Active` word below speaks about, named in the open
             for the row this dialog is actually showing. The panel computes it (the computed ./useHistoryPanel.ts
             returns, read off the ticked row and off the newest when nothing is ticked) and the words come from
             ./historyActiveWords.ts, so this markup decides nothing and holds no copy of either. Printed in the
             open and not in a tooltip for the measured reason the line above names: the browser pass of
             2026-10-22 rejected this dialog's popup family twice and the plain hover attribute once (D-18,
             docs/P4-LOG.md sec 4). -->
        <div class="col-12 text-caption q-mb-sm">
          {{ msg('history.rowOnShow.copy') }}{{ selectedHistoryActiveLine }}
        </div>
        <!-- P8 ROW R8.1 SHAPE FIX (2026-11-06, owner's word "Do 1", measured read-only through
             ws://127.0.0.1:9224/session): THIS HALF WAS TOO NARROW FOR WHAT IT HOLDS - its `col-3` measured
             288 px in the 1152 px dialog while the `q-table` inside measured 337 px (49 px over its own column),
             clipping the Diff cell by 31 px. THE FIX IS ARITHMETIC, NOT TASTE: this half is 4/12 now (384 px,
             47 px of spare room) and the preview half opposite it gives up the same 1/12, 864 px -> 768 px, so
             the row is still 12/12. No column, no button, no rule and no behaviour moves - two widths. The
             `col-3` named in the comment under the preview half is NOT edited here: it reads as history. -->
        <div class="col-4">
          <q-table
            dense
            flat
            :rows="historyEntries"
            :columns="noteHistoryColumns"
            row-key="id"
            selection="single"
            :selected="selectedHistoryEntry"
            @update:selected="onHistorySelected"
            @row-click="onRowHistorySelect"
            :rows-number="historyTotal"
            :pagination="historyPagination"
            :rows-per-page-options="[historyPagination.rowsPerPage]"
            @update:pagination="onHistoryPagination"
            @request="onHistoryRequest"
          >
            <template v-slot:body-cell-createDate="props">
              <q-td>
                <!-- D-18 (2026-10-22, docs/P4-LOG.md sec 4): this cell prints the timestamp to the SECOND, on
                     ONE line. What the history endpoint sends is a NAIVE LOCAL value with microseconds and no
                     offset (e.g. 2025-04-01T23:29:46.085548) and this cell re-prints that same value as
                     YYYY-MM-DD HH:MM:SS instead of throwing the time part away. History only: the two notes
                     tables are untouched, and this cell gained no hover text and no popup - the value is simply
                     visible, because the popup family and the plain hover attribute were both rejected by the
                     owner's browser pass of 2026-10-22 ("This is worse actually, so we will have to revert
                     back", then "It does not work" on the hover attribute). The wrapper cell is validity, not
                     style: QTable puts a body-cell slot's OWN nodes straight into the row (quasar
                     QTable.js:500-513), so the slot's content needs a real cell to live in - the shape candidate
                     D-14 measured and never fixed. D-29 re-point (P5.0b, 2026-10-23): the short formatter THIS
                     file used to keep shifted a naive value into UTC before cutting the time off, so on this
                     +0200 box a row written at 00:30 local read as the PREVIOUS DAY; the formatter used here
                     reads the local parts back out and cannot shift the clock - which is why some rows' DAY
                     changed at that step. -->
                {{ formatDetailDate(props.row.createDate) }}
              </q-td>
            </template>

            <!-- THE ACTIVE CELL (2026-11-02, P5.2 row 1 pin 1 commit 2, beside the column of the same name in
                 ./useHistoryPanel.ts): it says a WORD and not `true` / `false`, the way the folder half's own
                 cell does (./FolderHistoryPane.vue), and it reads the raw boolean the column hands over - the
                 column keeps the boolean, only this cell says the word. Which two words, and why a history row
                 says one where a notes table prints nothing on a live row, are written once in
                 ./historyActiveWords.ts and pinned as data in ./useHistory.test.ts. -->
            <template v-slot:body-cell-active="props">
              <q-td>{{ noteHistoryActiveWords(props.row.active) }}</q-td>
            </template>

            <!-- P5.4 row 8 (2026-10-30, docs/P5-PLAN.md sec 6 row 8, owner's answer "button is enough I think",
                 on the History dialog that already lists the saved versions, so no second dialog was built):
                 the ONE write this dialog has ever held. The cell asks nothing of its own -
                 `canRestoreSavedVersion` answers whether this row may be brought back right now (the text the
                 note already carries, a marked note, or a restore already in flight all darken it), and
                 `restoreSavedVersion` asks for the write, adopts what the answer carries and asks the panel for
                 its rows again. Every rule behind both names lives in ./useVersionRestore.ts, and the request
                 itself is `NoteService.restoreVersion` in the note endpoint module under src - this markup
                 decides nothing and holds no URL of its own. -->
            <template v-slot:body-cell-restore="props">
              <q-td>
                <q-btn
                  dense
                  flat
                  size="xs"
                  color="primary"
                  icon="restore"
                  :label="msg('common.button.restore.label')"
                  :disable="!canRestoreSavedVersion(props.row)"
                  @click="restoreSavedVersion(props.row)"
                />
              </q-td>
            </template>
            <!-- P8 ROW R8.1 (2026-11-06, docs/P8-PLAN.md sec 2, 10 and 11; owner's ruling chose the hand-rolled
                 differ and the ADJACENT pair): the second control this dialog has ever held. It asks for nothing
                 on its own and holds no rule: `canShowHistoryDiff` answers whether this row has an older saved
                 version inside the rows on screen (the oldest row of a page does not - its older version sits on
                 the next page, so the control is dark rather than asking for a second request), `openHistoryDiff`
                 names the pair and hands the two `content` strings to ./historyDiff.ts, and which pair the
                 ruling means (the row below this one, newest-first) is spelled there and not here. No tooltip
                 and no hover attribute is added: the browser pass of 2026-10-22 rejected the popup family twice
                 and the plain `title` attribute once (D-18, docs/P4-LOG.md sec 4). -->
            <template v-slot:body-cell-diff="props">
              <q-td>
                <q-btn
                  dense
                  flat
                  size="xs"
                  color="primary"
                  icon="diff_stat"
                  :label="msg('common.button.diff.label')"
                  :disable="!canShowHistoryDiff(props.row)"
                  @click="openHistoryDiff(props.row)"
                />
              </q-td>
            </template>
          </q-table>
        </div>

        <!-- P8 ROW R8.1 SHAPE FIX (2026-11-06): this half is 8/12 (768 px in the owner's 1152 px dialog) beside
             the table half's new 4/12. The reading, the cell numbers and the word behind the change are written
             in the comment above the table half. -->
        <div class="col-8">
          <!-- P8 ROW R8.1 (2026-11-06): THE DIFF PANE, BESIDE THE PREVIEW AND NOT IN PLACE OF IT. The preview
               half keeps its own container id and its own card - `#vditorHistory` is what ./useHistoryPreview.ts
               mounts into on the shipped 100 ms timer, so the wrapper div around it is always drawn and only its
               WIDTH moves: the whole right half when no diff is open, half when one is. The diff half is
               ./HistoryDiffPane.vue - a new file rather than more markup here, which is this dialog's own
               recorded answer to its own length (decision D20's 250-line aim; `FolderHistoryPane.vue` above is
               the precedent this follows). What that pane is handed is what ./useHistoryDiff.ts decided - the
               pair, the line naming the change, the lines - and it decides nothing of its own and asks for
               nothing. What the split looks like on screen is a BROWSER READING THE OWNER OWNS (the same
               standing rule that rejected this dialog's tooltips on 2026-10-22); nothing here claims it. -->
          <div class="row">
            <div :class="historyDiffOpen ? 'col-6' : 'col-12'">
              <q-card flat bordered class="full-width q-pa-sm">
                <div id="vditorHistory"></div>
              </q-card>
            </div>

            <div v-if="historyDiffOpen" class="col-6">
              <HistoryDiffPane
                :visible="historyDiffOpen"
                :pair="historyDiffPair"
                :notice-line="historyDiffNoticeLine"
                :lines="historyDiffLines"
                @close="closeHistoryDiff"
              />
            </div>
          </div>
        </div>
      </div>

      <q-card-actions align="right">
        <q-btn dense size="sm" flat :label="msg('common.button.close.label')" @click="closeDialogHistory" />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- NETWORK ERROR -->
  <NetworkErrorDialog v-model="networkErrorDialogVisible" :message="networkErrorDialogMessage" />
</template>

<script lang="ts">
/* P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row, `git mv` from src/components/): this dialog is the RENDERER of the
   history feature. The state, the table column, the request and the network-error pair are in
   ./useHistoryPanel.ts; the preview editor (its own instance, toolbar, theme) is in ./useHistoryPreview.ts,
   which consumes `editorTheme()` from src/features/editor/vditorConfig.ts. D-13 (docs/P4-LOG.md §4, user
   report 2026-10-19) replaced the selection v-model binding with an explicit `:selected` plus an update
   listener, so the checkbox route goes through the panel's `onHistorySelected` instead of writing Quasar's
   payload straight onto the ref. The setup return keeps every name the template reads, which is what keeps
   gotcha G39's `TS18004` from appearing here. */
import { defineComponent, computed, toRef, PropType, watch } from 'vue';
import { msg } from '../../i18n/messages';

import NetworkErrorDialog from '../../components/NetworkErrorDialog.vue';
import type { Note } from '../../models/Note';
import { formatDetailDate } from './formatHistoryDate';
import { noteHistoryActiveWords } from './historyActiveWords';
import FolderHistoryPane from './FolderHistoryPane.vue';
import HistoryDiffPane from './HistoryDiffPane.vue';
import { useHistoryDiff } from './useHistoryDiff';
import { useHistoryPanel } from './useHistoryPanel';
import { useHistoryPreview } from './useHistoryPreview';

export default defineComponent({
  name: 'HistoryDialog',
  components: {
    NetworkErrorDialog,
    FolderHistoryPane,
    HistoryDiffPane,
  },

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },
    selectedNote: {
      type: Array as PropType<Note[]>,
      required: true,
    },
    /** WHAT THIS DIALOG WAS OPENED FOR - written by `src/features/history/useHistory.ts` at the moment it opens
     *  this dialog, and the only thing that decides which body this shell mounts. It is a prop and not a guess
     *  from the selections handed to this dialog, because both are live at once: a folder picked in the tree,
     *  then a note row's history opened from the table that folder's rows filled, is note mode. */
    historyTarget: {
      type: String as PropType<'note' | 'node'>,
      default: 'note',
    },
    isDark: { type: Boolean, required: true },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const historyDialogVisible = toRef(props, 'modelValue');
    const selectedNote = toRef(props, 'selectedNote');
    const isDark = toRef(props, 'isDark');

    /* The preview editor, moved out verbatim (its options, its `after()` hook, its `console` lines). `isDark`
       is handed over as this dialog's own prop ref, so the one direction `stores/uiStore.ts` writes down stays
       intact: store -> `Browse.vue` -> this prop -> the preview (read-only from here). */
    const preview = useHistoryPreview({ isDark });
    const {
      vditorHistoryInstance,
      vditorHistoryContent,
      getVDitorHistoryContent,
      setVDitorHistoryContent,
      updateDarkMode,
      setPreviewContent,
    } = preview;

    const {
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      historyEntries,
      historyTotal,
      historyPagination,
      noteHistoryColumns,
      selectedHistoryEntry,
      selectedHistoryActiveLine,
      loadHistory,
      onHistoryPagination,
      onRowHistorySelect,
      onHistorySelected,
      canRestoreSavedVersion,
      restoreSavedVersion,
      restoringSavedVersion,
      restoreRecordLine,
      restoreTotal,
    } = useHistoryPanel({ selectedNote, preview });

    /* THE PAGER'S OWN REQUEST (2026-11-21, owner's word "A" - `ASK 261` option A, F53): once this table carries
       a `rowsNumber`, Quasar answers a nav press in SERVER-SIDE mode: `setPagination` calls `sendServerRequest`
       and RETURNS (`node_modules/quasar/src/components/table/table-pagination.js:92-95`), so the vendor emits
       its `request` event (`:66-77`) and NO `update:pagination`, and the binding this dialog already carried
       answered 0 press (measured red twice by `e2e/noteSave.spec.ts` row 13). The vendor's payload is carried
       to the owner that already decides the page - `useHistoryPanel`'s `onHistoryPagination`, whose own guard
       still answers "the page you name is the page on screen" with 0 ask. This file decides nothing: the page
       number is taken, the rest of the payload is dropped, and `unknown` is the parameter because the vendor's
       shape is not this file's to type. */
    function onHistoryRequest(payload: unknown) {
      const request = payload as { pagination?: { page?: number } };

      onHistoryPagination(request.pagination ?? {});
    }

    /* P8 ROW R8.1 (2026-11-06): the diff view's own state, built beside the panel and NOT inside it - the panel
       owns the rows, the selection and the page (./useHistoryPanel.ts, at its pinned 250 lines) and hands its
       `historyEntries` in here, so the pair being diffed has one owner (./useHistoryDiff.ts) and the table's
       single selection - D-13, docs/P4-LOG.md sec 4 - is untouched. The ruled pair is the row and the saved
       version immediately below it, so the diff is a per-row action rather than a second selection state: a
       free two-row selection would let a user pick a pair the adjacent-pair ruling excludes. */
    const {
      historyDiffPair,
      historyDiffOpen,
      historyDiffLines,
      historyDiffNoticeLine,
      canShowHistoryDiff,
      openHistoryDiff,
      closeHistoryDiff,
    } = useHistoryDiff({ historyEntries });

    /* D-29 (candidate recorded by P4 at its tag close; phase P5, rung P5.0b, 2026-10-23): the dialog's OWN short
       formatter was DELETED in its own commit - decision D18: a cleanup is not a licence to delete a shipped
       function inside somebody else's commit. Its deleted body did `new Date(createDate)` followed by the
       UTC-round-trip reader and a cut at the date; the same round trip candidate D-28 is about in
       src/utils/dateUtils.ts is NOT touched here (D18 again: the fix and the cleanup are two commits). Why the
       copy was ever kept beside the util: the two were NOT the same function - for a falsy input the util
       answers `''` while the deleted one evaluated `new Date(null)` and rendered `1970-01-01` - and unifying
       them is a behaviour change this commit does not make. */

    /* THE ONE FORMATTER THIS FILE USED TO OWN is now in ./formatHistoryDate.ts and imported above, moved
       unchanged: the folder table and its plain-text pane print the same kind of value this cell prints, and a
       second copy here would turn the "two date formatters disagree" finding of docs/P5-PLAN.md section 5 into
       three of them. Decision D18 still forbids a behaviour change in a display change: no guard, an empty
       value reads as the epoch on this box's clock. */

    const closeDialogHistory = () => {
      emit('update:modelValue', false);
    };

    const isFolderHistory = computed(() => props.historyTarget === 'node');

    /* The dialog opens -> load the history (and rebuild the preview 100 ms later). `loadHistory` is
       `useHistoryPanel`'s; `Browse.vue`'s `useHistory().showHistory` is what decided this could happen at all
       (nothing selected, or more than one row, and the dialog never opens).

       THE BRANCH ADDED 2026-10-25 IS A FACT ABOUT THE PREVIEW: `loadHistory` asks for the note rows AND mounts
       the Vditor preview 100 ms later (`./useHistoryPanel.ts`'s own timer). A folder has nothing to preview -
       the ruling answers its right pane as plain text and the folder pane loads its own rows when mounted - so
       on the folder path this note request must not run, no editor is built, and the preview owner is
       untouched. */
    watch(historyDialogVisible, (visible) => {
      if (visible && !isFolderHistory.value) {
        loadHistory();
      }
    });

    watch(
      () => props.isDark,
      () => {
        updateDarkMode();
      },
    );

    /* D-2 fix (P4.fix-1): the selection checkbox and the row click must converge on one path. Before this, only
       @row-click wrote the preview, so ticking the selection checkbox changed `selectedHistoryEntry` and left
       the preview showing the previous entry. `deep: true` is required by the rule P4.fix-1 recorded: Quasar's
       QTable mutates the `selected` array in place (push/splice) and re-emits the same reference, so a shallow
       watch on the ref never fires. After D-13 this dialog's own writes replace the array, which makes
       `deep: true` belt-and-braces HERE; it is kept because it is the pinned P4.fix-1 rule and dropping it is
       how D-2 silently re-opens. `useHistory.test.ts` asserts it is still present, still on
       `selectedHistoryEntry`, still deep. */
    watch(
      selectedHistoryEntry,
      (entries) => {
        const entry = entries.length > 0 ? entries[entries.length - 1] : undefined;
        if (entry !== undefined) {
          // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 1 debug console.log lines removed here; 0 behavior moved beyond the printing.
          setPreviewContent(entry.content);
          updateDarkMode();
        }
      },
      { deep: true },
    );

    return {
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      historyEntries,
      noteHistoryColumns,
      vditorHistoryInstance,
      getVDitorHistoryContent,
      setVDitorHistoryContent,
      vditorHistoryContent,
      formatDetailDate,
      noteHistoryActiveWords,
      isFolderHistory,
      selectedHistoryEntry,
      selectedHistoryActiveLine,
      onRowHistorySelect,
      onHistorySelected,
      historyTotal,
      historyPagination,
      onHistoryPagination,
      onHistoryRequest,
      canRestoreSavedVersion,
      restoreSavedVersion,
      restoringSavedVersion,
      // Item 28 (2026-10-30, owner's word "4b"): the record line this dialog prints above its saved-version
      // table, and the count beside it. Both are read out of `useHistoryPanel`, which asks the read; this file
      // renders and asks nothing.
      restoreRecordLine,
      restoreTotal,
      // P8 ROW R8.1 (2026-11-06): the diff pane's names this dialog hands over - the pair on show, whether the
      // pane is drawn, its lines and the line naming the change, plus the two rules the table's new control
      // reads and the un-press of the pane's own Close. `historyDiffMarker` is NOT among them: it travels
      // inside ./HistoryDiffPane.vue, which is the file that renders the lines.
      historyDiffPair,
      historyDiffOpen,
      historyDiffNoticeLine,
      historyDiffLines,
      canShowHistoryDiff,
      openHistoryDiff,
      closeHistoryDiff,
      closeDialogHistory,
      historyDialogVisible,
      updateDarkMode,
      // `R8.3` (2026-11-07, owner's word "The dialogs are not done, do it"): the heading and the three controls
      // are asked from `src/i18n/messages.ts` at RENDER time, so the drawer's `Language` entry re-draws this
      // dialog.
      msg,
    };
  },
});
</script>

<!-- 2026-12-18 (review row 5, owner's ordered fix): this file's scoped style block is OUT - it held a copy of
     the night-panel rule byte for byte identical to `BrowseView.vue`'s, and both copies are removed. The one
     copy stands in `src/style.css`; being global it reaches this dialog's own `#vditorHistory` container the
     way the scoped copy did (measured: rgb(47,54,61) before, rgb(47,54,61) after), and reaches the two
     editors the scoped copies could not. -->
