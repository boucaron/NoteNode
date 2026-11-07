<template>
  <!-- P8 ROW R8.1 (2026-11-06, docs/P8-PLAN.md sections 2, 10 and 11): the History window's DIFF PANE - the two saved
       versions a press asked for, printed as text beside the preview rather than in place of it.

       WHAT THIS FILE IS: a renderer. It asks for nothing, owns no state, decides no pair and holds no rule about which
       two rows may be compared - the pair, the lines and the one line naming the change arrive as props from
       ./useHistoryDiff.ts through ./HistoryDialog.vue. It issues no request and builds no preview editor: the diff is
       plain text in a monospace block, so this file imports no service module and no editor package at all, and the
       preview half of the dialog keeps its own editor instance untouched.

       WHY A NEW FILE: decision D20's 250-line aim. ./HistoryDialog.vue stood at 342 lines before this row (its own
       pinned number in ./useVersionRestore.test.ts) and this row had markup, a fourth column and a new harness to add;
       the recorded answer to a file with no room is a smaller file, and the precedent inside this very dialog is
       ./FolderHistoryPane.vue, the other body of the same window.

       THE FOUR MARKS IT PRINTS come from ./historyDiff.ts and nowhere else (`historyDiffMarker`): a space for a line both
       versions hold, `+` for a line only the NEWER one has, `-` for a line only the OLDER one has, and `...` where a run
       of unchanged lines was cut. The two moments are printed through ./formatHistoryDate.ts, the same detailed formatter
       this table's own date cell prints, so the pane cannot spell a date differently from the table beside it. Nothing is
       hidden behind a click or a hover: this window's own browser pass of 2026-10-22 rejected its tooltip family twice
       and the plain `title` attribute with it (D-18, docs/P4-LOG.md sec 4), so the pair is named IN THE OPEN. -->
  <q-card v-if="visible && pair !== null" flat bordered class="full-width q-pa-sm">
    <div class="text-caption q-mb-sm">
      {{ msg('dialog.diff.header.copy') }} {{ formatDetailDate(pair.older.createDate) }} ->
      {{ msg('dialog.diff.savedWord.label') }} {{ formatDetailDate(pair.newer.createDate) }} -- {{ noticeLine }}
    </div>

    <div class="history-diff">
      <div
        v-for="(line, lineNumber) in lines"
        :key="lineNumber"
        class="history-diff-line"
        :class="'history-diff-' + line.kind"
      >
        {{ historyDiffMarker(line.kind) }}{{ line.text }}
      </div>
    </div>

    <q-btn dense flat size="sm" :label="msg('dialog.diff.close.label')" @click="$emit('close')" />
  </q-card>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';

import { msg } from '../../i18n/messages';
import { formatDetailDate } from './formatHistoryDate';
import { historyDiffMarker, type HistoryDiffLine } from './historyDiff';
import type { HistoryDiffPair } from './useHistoryDiff';

export default defineComponent({
  name: 'HistoryDiffPane',
  props: {
    /** Whether the pair this pane was handed is still the pair the adjacency rule would pick (`useHistoryDiff`'s answer). */
    visible: { type: Boolean, required: true },
    /** The pair itself, or null. Both rows are already read, so the pane needs no request to print them. */
    pair: { type: Object as PropType<HistoryDiffPair | null>, default: null },
    /** The one line naming the change, or the honest answer when nothing changed. */
    noticeLine: { type: String, default: '' },
    lines: { type: Array as PropType<HistoryDiffLine[]>, default: () => [] },
  },
  emits: ['close'],
  /* The two module-level names the markup reads are RETURNED, not left to the import: that is gotcha G39's TS18004, the
     same reason ./HistoryDialog.vue returns `formatDetailDate` today. */
  setup() {
    // `msg` joins the two names below for the same reason G39 names: a module-level name the markup reads must be
    // returned. `R8.3` (2026-11-07): the pane's header words and its close button are asked, not spelled.
    return { formatDetailDate, historyDiffMarker, msg };
  },
});
</script>

<style scoped>
/* A block that scrolls inside the card instead of growing the dialog, and three colours doing three jobs: `+` green,
   `-` red, and the grey of a cut. No new colour is invented (Quasar's own palette carries all three in both themes) and
   no `bg-` fill is used - this window already proved on 2026-10-22 that it does not cope with extra painting. */
.history-diff {
  max-height: 55vh;
  overflow: auto;
  font-family: monospace;
  font-size: 13px;
  line-height: 1.4;
  white-space: pre-wrap;
  word-break: break-word;
}

.history-diff-added {
  color: var(--q-positive);
}

.history-diff-removed {
  color: var(--q-negative);
}

.history-diff-notice {
  color: var(--q-grey-6);
}
</style>
