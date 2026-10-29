import { computed, ref } from 'vue';

import { TABLE_PAGE_SIZE } from '../../api/paging';

/**
 * P5.10 (2026-10-29): the page state of ONE server-driven table, written once for the three tables that need exactly
 * this and nothing else - the note History dialog, the folder-history pane and the attachment list.
 *
 * WHY A FILE OF ITS OWN. All three tables now ask the backend for one page at a time and all three need the same four
 * things: the count of the whole list, which page is on screen, the pagination object Quasar is shown, and the reading
 * of Quasar's payload back into a page number. Their own files are at or over this project's 250-line budget for a
 * source file (decision D20 - `src/features/history/useFolderHistoryPanel.ts` measures 267 on its own), and the plan's
 * rule for a file with no room is a new small file rather than growth. Nothing here owns a request, a row list or a
 * selection: those stay with each table's own owner (decision D26).
 *
 * THE TWO NUMBERINGS, once. `page` counts the way the backend and `src/stores/notesStore.ts` count - 0 is the newest
 * or first page. `pagination` is the object Quasar is shown, and ITS pager counts from 1. Both readings are this
 * file's, and `requestedPage` is the one conversion a table's own handler uses.
 */
export interface PaginationPayload {
  page?: number;
}

export function useServerPage() {
  /** How many rows the whole list has, read off the answer's own `totalElements`. */
  const total = ref(0);
  /** Which page is on screen, in the backend's counting (0 first). */
  const page = ref(0);
  /** The pagination object Quasar is shown, in its own counting (1 first), with the size pinned to this app's one
   *  table size so the pager offers no other size (a one-entry `rows-per-page-options` is Quasar's own way of hiding
   *  the size selector). */
  const pagination = computed(() => ({ page: page.value + 1, rowsPerPage: TABLE_PAGE_SIZE }));

  /** What one successful load leaves behind: the page it answered and the count that answer named. */
  function loaded(answeredPage: number, answerTotal: number) {
    page.value = answeredPage;
    total.value = answerTotal;
  }

  /** What every load starts with: the pager loses the old list's count rather than drawing pages for it. */
  function clear() {
    page.value = 0;
    total.value = 0;
  }

  /** Quasar's payload, in the backend's counting. A payload naming no page reads as the first one. */
  function requestedPage(payload: PaginationPayload): number {
    return Math.max(1, payload.page ?? 1) - 1;
  }

  return { total, page, pagination, loaded, clear, requestedPage };
}
