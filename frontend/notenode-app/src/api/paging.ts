import { emptyPage, isPage, type Page } from '../models/Page';

/**
 * P5.10: the sizes this application asks its lists with, and the one loop that reads a whole list out of a
 * paged address. Both live here rather than in the nine readers so the numbers cannot drift apart - the same
 * reason the backend put its own two numbers in one place (`application.yaml`:
 * `spring.data.web.pageable.default-page-size` 50, `max-page-size` 200).
 *
 * THE THREE NUMBERS, and the ruling each one stands on (docs/P5-PLAN.md section 0):
 *  - `TABLE_PAGE_SIZE` 50: the notes table, the note History dialog, the folder-history pane and the
 *    attachment list. It is the backend's own default, so a table that says nothing gets what a table that
 *    says nothing used to get. These four tables shipped with Quasar's client-side pager (5 rows, 10 for the
 *    attachment list), so a page gets longer than it was - what server paging costs on the screen.
 *  - `MAX_PAGE_SIZE` 200: the ceiling the backend answers with and never exceeds (measured: a request for
 *    `size=5000` came back `size=200`). Used by the two callers that want a WHOLE list rather than a page of
 *    one: the sidebar tree, which cannot be drawn half a page at a time (`src/stores/treeStore.ts`'s one-model
 *    rule), and the scan of `GET /notes/inactive`, which is answered for the whole application and has to be
 *    read to the end before one folder's deleted rows can be counted.
 *  - `SUGGESTION_PAGE_SIZE` 20: the search dropdown, one page, no pager. A dropdown is not a table and a
 *    pager in it is a second control the user did not ask for.
 */
export const TABLE_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 200;
export const SUGGESTION_PAGE_SIZE = 20;

/**
 * Unwrap a list answer into a `Page`. This replaces the `res.data || []` / `res.data ?? []` every endpoint module
 * used to write: the fallback there turned a missing body into an empty array, and an empty array is not a page.
 * `emptyPage` says the same thing in the shape the readers now expect, so a reader never sees `undefined`.
 */
export function readListPage<T>(data: unknown, pageNumber = 0, pageSize = 0): Page<T> {
  return isPage(data) ? (data as Page<T>) : emptyPage<T>(pageNumber, pageSize);
}

/**
 * Read a whole list, one page at a time, until the answer says there is no next page.
 *
 * WHO USES IT AND WHY: the sidebar tree and the trash scan. Both need everything the address holds, and the address
 * now refuses to send it in one answer. `fetchPage` is the caller's own request for one page number, which is what
 * keeps this file free of any address or service - the requests stay with their owners (decision D26).
 *
 * THREE STOPS, because `last` alone is not enough to be safe:
 *  - `page.last` - the honest stop, the answer's own word that this is the final page.
 *  - a page carrying no rows - stops the walk even if `last` were wrong, because a loop that keeps asking an answer
 *    that carries nothing asks forever.
 *  - `pageNumber + 1 >= page.totalPages` - the answer's own count of its pages, taken as a second opinion over both.
 * There is no invented cap on the number of pages: the walk ends when the answer says it has ended.
 */
export async function collectAllPages<T>(fetchPage: (pageNumber: number) => Promise<Page<T>>): Promise<T[]> {
  const rows: T[] = [];

  for (let pageNumber = 0; ; pageNumber += 1) {
    const page = await fetchPage(pageNumber);

    rows.push(...page.content);

    if (page.content.length === 0 || page.last) {
      return rows;
    }

    if (page.totalPages > 0 && pageNumber + 1 >= page.totalPages) {
      return rows;
    }
  }
}
