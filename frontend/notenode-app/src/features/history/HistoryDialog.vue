<template>
  <!-- HISTORY -->
  <q-dialog v-model="historyDialogVisible">
    <q-card style="width: 90vw; max-width: 95vw">
      <q-card-section class="text-h6">{{ msg('common.history.label') }}</q-card-section>

      <!-- THE FOLDER BODY: one dialog for both saved-version lists, only the body changes. The folder table and its
           plain-text pane are in ./FolderHistoryPane.vue (that file's header writes the line-budget reason); which
           body mounts is read off `historyTarget` below, and nothing selected means nothing ever opens. -->
      <FolderHistoryPane v-if="isFolderHistory" :visible="historyDialogVisible" />

      <div class="row" v-else>
        <!-- THE LINE YOUR RULING 4 ASKED FOR (2026-10-30, docs/P5-PLAN.md section 2 item 28: "one line at the top of the
             History window naming the last text brought back from an old version, with its name and its moment", answered
             "4b"). It is a SECOND read, from `GET /notesVersionRestores/{noteId}` (`../features/history/useRestoreRecord.ts`
             beside this file), and it has to be one: the rows in the table under it are written by six postgres triggers,
             which never see an HTTP caller, so no saved-version row of this application has ever carried an author. The
             words are `../features/changeAttribution/changeLabels.ts`'s - `nobody` for a name that is not there, `never`
             for a moment that is not there - the same two words the note list, a folder row's hover text and the
             `Properties` dialog print, so this page cannot drift into a third spelling.

             PRINTED IN THE OPEN AND NOT IN A TOOLTIP, which is a measurement and not a taste: this dialog's tooltips were
             rejected twice by your own browser pass of 2026-10-22 ("the dialog is shrinking and growing very quickly when
             the tooltip is selected", then "a scroll that is shown on the right of the dialog nearly on the outside", then
             "This is worse actually, so we will have to revert back"), and the plain `title` attribute was rejected by the
             same pass ("It does not work"). What that pass committed is a moment printed in the cell, to the second, and
             this line follows it. The count beside the line is the ANSWER's own `totalElements`, shown only when more than
             one event exists; no page of the record is paged in this UI today, which is named here rather than hidden. -->
        <div class="col-12 text-caption q-mb-sm">
          {{ msg('history.restore.recordedStart.copy') }}{{ restoreRecordLine }}
          <span v-if="restoreTotal > 1">({{ restoreTotal }} {{ msg('history.restore.count.copy') }})</span>
        </div>
        <!-- THE LINE P5.2 ROW 1 PIN 1 ADDED (2026-11-02, ASK 1's ruling recorded in docs/P5.2-PLAN.md section 9, the
             split ruled (a) in section 10): WHICH MOMENT the `Active` word below speaks about, named in the open for the
             row this dialog is actually showing. The panel computes it (the computed `./useHistoryPanel.ts` returns, read
             off the ticked row and off the newest when nothing is ticked) and the words come from
             ./historyActiveWords.ts, so this markup decides nothing and holds no copy of either. Printed in the open and
             not in a tooltip for the measured reason the line above it names: the browser pass of 2026-10-22 rejected
             this dialog's popup family twice and the plain hover attribute once (D-18, docs/P4-LOG.md sec 4). The
             saved-version half of this dialog has printed a flag's `Live` / `Deleted` since 2026-10-28 on the folder side
             and nothing at all on the note side; this line is what closes that difference. -->
        <div class="col-12 text-caption q-mb-sm">
          {{ msg('history.rowOnShow.copy') }}{{ selectedHistoryActiveLine }}
        </div>
        <!-- P8 ROW R8.1 SHAPE FIX (2026-11-06, the owner's word "Do 1" on the measured reading): THIS HALF WAS TOO
             NARROW FOR WHAT IT HOLDS, and the number came from the owner's own tab, read read-only through
             ws://127.0.0.1:9224/session with nothing clicked, navigated or written. What that reading answered: this
             div's `col-3` measured 288 px in a 1152 px dialog while the `q-table` inside it measured 337 px -- 49 px
             over its own column -- and its cells measured selection 44 (the `selection="single"` below adds that
             column), Created At 137, Active 49, Restore 59 and Diff 48 with content that needs 79, i.e. the Diff cell
             clipped by 31 px. THE FIX IS ARITHMETIC, NOT TASTE: this half is 4/12 now (384 px, 47 px of spare room)
             and the preview half opposite it gives up the same 1/12, 864 px -> 768 px, so the row is still 12/12. No
             column, no button, no rule and no behaviour moves -- two widths. The `col-3` named in the comment under
             the preview half is NOT edited here: it is the state of 2026-11-06 and it reads as history. -->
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
                <!-- D-18 (2026-10-22, docs/P4-LOG.md sec 4): this cell now prints the timestamp to the SECOND, on
                     ONE line. What the history endpoint really sends is a NAIVE LOCAL value with microseconds and no
                     offset - e.g. 2025-04-01T23:29:46.085548 - and this cell re-prints that same value as
                     YYYY-MM-DD HH:MM:SS instead of throwing the time part away. History only: the two notes tables,
                     their date cells and their own hover attributes are untouched, and this cell gained NO hover
                     text and NO popup - the value is simply visible. How it got that shape is this step's own record:
                     a first attempt used Quasar's own popup, then the same popup moved to the right edge with an 8 px
                     offset, and this step's browser pass rejected BOTH, in the user's words: "the dialog is shrinking
                     and growing very quickly when the tooltip is selected", then "there is a scroll that is shown on
                     the right of the dialog nearly on the outside, really strange, it happens when the tooltip is
                     shown", then "This is worse actually, so we will have to revert back. It seems there is an
                     overflow that is propagated on the list and it affects the whole layout after, so the q-tooltip
                     was fine". The plain hover attribute the notes tables use was built after that and rejected by
                     the same pass ("It does not work"), so nothing of the popup family was committed and the value is
                     now shown in the open. The cell element around the text matters as validity, not as style: QTable
                     puts a body-cell slot's OWN nodes straight into the row (quasar QTable.js:500-513), so both the
                     old bare text this slot emitted and this wrapper need a real cell to live in - the shape candidate
                     D-14 measured and never fixed. Measured, not assumed AT THE D-18 STEP and re-pointed here by D-29
                     (candidate, phase P5, rung P5.0b, 2026-10-23): the short formatter THIS file used to keep - deleted
                     by its own cleanup commit, no longer in this file - shifted a naive value into UTC before cutting the
                     time off, so on this +0200 box a row written at 00:30 local read as the PREVIOUS DAY
                     (2025-04-01T00:30:00.085548 showed 2025-03-31); the formatter used here reads the local parts back
                     out and cannot shift the clock - which is why some rows' DAY changed at that step, named there
                     rather than left for a walk to notice. -->
                {{ formatDetailDate(props.row.createDate) }}
              </q-td>
            </template>

            <!-- THE ACTIVE CELL, added 2026-11-02 by P5.2 row 1 pin 1 commit 2 beside the column of the same name in
                 ./useHistoryPanel.ts. It says a WORD and not `true` / `false`, the way the folder half's own cell does
                 (`./FolderHistoryPane.vue`), and it reads the flag the column hands over - the column keeps the raw
                 boolean, only this cell says the word. Which two words, and why a history row says one where a notes
                 table prints nothing on a live row, are written once in ./historyActiveWords.ts and pinned as data in
                 ./useHistory.test.ts; what this cell looks like on screen is reading C of the four browser readings
                 docs/P5.2-PLAN.md section 10 hands to the owner, and nothing here claims it. -->
            <template v-slot:body-cell-active="props">
              <q-td>{{ noteHistoryActiveWords(props.row.active) }}</q-td>
            </template>

            <!-- P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, your answer 6 of this row's seven opening
                 questions - "button is enough I think", on the History dialog that already lists the saved versions, so
                 no second dialog was built): the ONE write this dialog has ever held. The cell asks nothing of its own -
                 `canRestoreSavedVersion` answers whether this row may be brought back right now (the text the note already
                 carries, a marked note, or a restore already in flight all darken it: your word "accepted" of the three
                 rules), and `restoreSavedVersion` asks for the write, adopts what the answer carries and asks the panel for
                 its rows again. Every rule behind both names lives in ./useVersionRestore.ts, and the request itself is
                 `NoteService.restoreVersion` in the note endpoint module under src - this markup decides nothing and holds
                 no URL of its own, which is what the URI sweep in `src` counts as a fact about this feature. -->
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
            <!-- P8 ROW R8.1 (2026-11-06, docs/P8-PLAN.md sections 2, 10 and 11; the owner's ruling chose the hand-rolled
                 differ and the ADJACENT pair): the second control this dialog has ever held. It asks for nothing on its
                 own and holds no rule: `canShowHistoryDiff` answers whether this row has an older saved version inside the
                 rows on screen (the oldest row of a page does not - its older version sits on the next page this page does
                 not hold, so the control is dark rather than asking for a second request), `openHistoryDiff` names the pair
                 and hands the two `content` strings to ./historyDiff.ts, and which pair the ruling means (the row below
                 this one, newest-first) is spelled there and not here. No tooltip and no hover attribute is added, because
                 this dialog's own browser pass of 2026-10-22 rejected the popup family twice and the plain `title`
                 attribute once (D-18, docs/P4-LOG.md sec 4). -->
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

        <!-- P8 ROW R8.1 SHAPE FIX (2026-11-06): this half is 8/12 (768 px in the owner's 1152 px dialog) beside the
             table half's new 4/12. The reading, the cell numbers and the word behind the change are written in the
             comment above the table half; the record of the split itself is unchanged below and says so. -->
        <div class="col-8">
          <!-- P8 ROW R8.1 (2026-11-06): THE DIFF PANE, BESIDE THE PREVIEW AND NOT IN PLACE OF IT. The preview half keeps
               its own container id and its own card - `#vditorHistory` is what ./useHistoryPreview.ts mounts into on the
               shipped 100 ms timer, so the wrapper div around it is always drawn and only its WIDTH moves: the whole right
               half when no diff is open, half when one is. The diff half is ./HistoryDiffPane.vue - a new file rather than
               more markup here, which is this dialog's own recorded answer to its own length (decision D20's 250-line aim;
               `FolderHistoryPane.vue` above is the precedent this follows). What that pane is handed is what
               ./useHistoryDiff.ts decided - the pair, the line naming the change, the lines - and it decides nothing of its
               own and asks for nothing. What this split looks like on screen - the two halves of the right column, and
               whether the table's fourth column fits its narrow `col-3` - is a BROWSER READING THE OWNER OWNS (the same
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
/* P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row, `git mv` from src/components/): this dialog is now the RENDERER of
   the history feature. The state, the table column, the request and the network-error pair are in
   ./useHistoryPanel.ts; the preview editor (its own `new Vditor(…)`, its toolbar, its theme) is in
   ./useHistoryPreview.ts, which consumes `editorTheme()` from src/features/editor/vditorConfig.ts — the module
   P4.6 created. Only one binding in the template above changed, and it is a FIX, not part of the move: D-13
   (docs/P4-LOG.md §4's defect list, user report 2026-10-19) replaced `v-model:selected` with `:selected` +
   `@update:selected` so the checkbox route goes through the panel's `onHistorySelected` instead of writing
   Quasar's payload straight onto the ref — see ./useHistoryPanel.ts's D-13 block for what each click now ends as.
   Not one other binding changed, and this file's `return { … }` keeps every name the template reads (one more,
   `onHistorySelected`), which is what keeps gotcha G39's `TS18004` from appearing here. The one `any` the lint
   gate still reported (`Browse.vue`'s attachment dialog) is cleared in the same commit, which is what lets
   `@typescript-eslint/no-explicit-any` become `error` (decision D9). */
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
    /** WHAT THIS DIALOG WAS OPENED FOR - written by `src/features/history/useHistory.ts` at the moment it opens this
     *  dialog, and the only thing that decides which body this shell mounts. It is a prop and not a guess from the
     *  selections handed to this dialog, because both are live at once: a folder picked in the tree, then a note row's
     *  history opened from the table that folder's rows filled, is note mode. */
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

    /* THE PAGER'S OWN REQUEST, ADDED 21 Nov 2026 AT THE OWNER'S WORD VERBATIM "A" (`ASK 261` option A, F53). Once this
       table carries a `rowsNumber` (sec 59), Quasar answers a nav press in SERVER-SIDE mode: `setPagination` calls
       `sendServerRequest` and RETURNS -- `node_modules/quasar/src/components/table/table-pagination.js:92-95` -- so the
       vendor emits its `request` event (`:66-77`) and NO `update:pagination`, and the binding this dialog already
       carried answered 0 press. Measured red twice by `e2e/noteSave.spec.ts` row 13, 21 Nov 23:26 and 23:28: the press
       made 0 request and left the bar naming `1-50 of 571` over the same 50 rows of page 1. So the vendor's payload is
       carried to the owner that already decides the page -- `useHistoryPanel`'s `onHistoryPagination`, whose own guard
       still answers "the page you name is the page on screen" with 0 ask. 0 decision is made in this file: the page
       number is taken, the rest of the payload is dropped, and `unknown` is the parameter because the vendor's shape is
       not this file's to type. */
    function onHistoryRequest(payload: unknown) {
      const request = payload as { pagination?: { page?: number } };

      onHistoryPagination(request.pagination ?? {});
    }

    /* P8 ROW R8.1 (2026-11-06): the diff view's own state, built beside the panel and NOT inside it - the panel owns the
       rows, the selection and the page (./useHistoryPanel.ts, at its pinned 250 lines) and hands its `historyEntries` in
       here, so the pair being diffed has one owner (./useHistoryDiff.ts) and the table's single selection - D-13,
       docs/P4-LOG.md sec 4 - is untouched. The ruled pair is the row and the saved version immediately below it, so the
       diff is a per-row action rather than a second selection state: a free two-row selection would let a user pick a
       pair the adjacent-pair ruling excludes. */
    const {
      historyDiffPair,
      historyDiffOpen,
      historyDiffLines,
      historyDiffNoticeLine,
      canShowHistoryDiff,
      openHistoryDiff,
      closeHistoryDiff,
    } = useHistoryDiff({ historyEntries });

    /* D-29 (candidate recorded by P4 at its tag close; phase P5; rung P5.0b, 2026-10-23): the dialog's OWN short
       formatter is DELETED in its own commit, which is what "cleanup candidate" means (decision D18 - a cleanup is not a
       licence to delete a shipped function inside somebody else's commit). Nothing in this file's markup ever called it:
       the date cell below prints the DETAILED formatter. What the deleted body did was `new Date(createDate)` followed by
       the UTC-round-trip reader and a cut at the date - the same round trip candidate D-28 is about in
       src/utils/dateUtils.ts, and this commit does NOT touch that file (D18 again: the fix and the cleanup are two
       commits, not one). Why this copy was ever kept beside the util is recorded in docs/P4-LOG.md sec 4.3 and
       docs/P5-LOG.md rather than restated here: the two were NOT the same function - for a falsy input the util answers
       `''` while this one evaluated `new Date(null)` and rendered `1970-01-01` - and unifying them is a behaviour change
       that this commit still does not make. What lands here is one declaration, its entry in the setup return block and
       the last writer of the UTC reader in this file; the declaration and the return entry go TOGETHER, because deleting
       one and leaving the other is exactly the TS18004 failure gotcha G39 records. */

    /* THE ONE FORMATTER THIS FILE USED TO OWN, now in ./formatHistoryDate.ts and imported above, moved unchanged - the
       folder table and its plain-text pane print the same kind of value this cell prints, and a second copy here would
       turn the "two date formatters disagree" finding of docs/P5-PLAN.md section 5 into three of them. Decision D18 still
       forbids a behaviour change in a display change: no guard, an empty value reads as the epoch on this box's clock. */

    const closeDialogHistory = () => {
      emit('update:modelValue', false);
    };

    const isFolderHistory = computed(() => props.historyTarget === 'node');

    /* The dialog opens -> load the history (and rebuild the preview 100 ms later). `loadHistory` is
       `useHistoryPanel`'s; `Browse.vue`'s `useHistory().showHistory` is what decided this could happen at all
       (nothing selected, or more than one row, and the dialog never opens).

       THE BRANCH ADDED 2026-10-25, AND IT IS A FACT ABOUT THE PREVIEW: `loadHistory` asks for the note rows AND mounts
       the Vditor preview 100 ms later (`useHistoryPanel.ts`'s own timer). A folder has nothing to preview - the ruling
       on this piece answers its right pane as plain text and the folder pane loads its own rows when mounted - so on
       the folder path this note request must not run, no editor is built, and the preview owner is untouched. */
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

    /* D-2 fix (P4.fix-1), kept exactly as it shipped: the selection checkbox and the row click must converge on
       one path. Before this, only @row-click wrote the preview, so ticking the selection checkbox changed
       `selectedHistoryEntry` and left the preview showing the previous entry.
       `deep: true` is required by the rule P4.fix-1 recorded: Quasar's QTable mutates the `selected` array in
       place (push/splice) and re-emits the same reference, so a shallow watch on the ref never fires.
       After D-13 this dialog's own writes replace the array, so the watcher also fires on identity — which makes
       `deep: true` belt-and-braces HERE, and it is kept anyway because it is the pinned P4.fix-1 rule and
       dropping it is how D-2 silently re-opens. `useHistory.test.ts` asserts it is still present, still on
       `selectedHistoryEntry`, still deep. The only word that changed below is
       `vditorHistoryInstance.value?.setValue(…)` -> `setPreviewContent(…)`, the preview composable's own name
       for the same `setValue` call. */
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
      // Item 28 (2026-10-30, your word "4b"): the record line this dialog prints above its saved-version table, and the
      // count beside it. Both are read out of `useHistoryPanel`, which asks the read; this file renders and asks nothing.
      restoreRecordLine,
      restoreTotal,
      // P8 ROW R8.1 (2026-11-06): the diff pane's names this dialog hands over - the pair on show, whether the pane is
      // drawn, its lines and the line naming the change, plus the two rules the table's new control reads and the
      // un-press of the pane's own Close. `historyDiffMarker` is NOT among them: it travels inside
      // ./HistoryDiffPane.vue, which is the file that renders the lines.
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
      // `R8.3` (2026-11-07, the owner's word "The dialogs are not done, do it"): the heading and the three controls are
      // asked from `src/i18n/messages.ts` at RENDER time, so the drawer's `Language` entry re-draws this dialog.
      msg,
    };
  },
});
</script>

<!-- 2026-12-18 (review row 5, the owner's ordered fix): this file's scoped style block is OUT, and with it
     the copy of the night-panel rule it held at :449-453 - `BrowseView.vue` spelled the same block byte for byte and
     both are removed. The one copy stands in `src/style.css`; being global it reaches this dialog's own
     `#vditorHistory` container the way this scoped copy did (measured: rgb(47,54,61) before, rgb(47,54,61) after),
     and reaches the two editors the scoped copies could not. The readings are recorded beside that rule. -->
