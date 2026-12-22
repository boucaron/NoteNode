/**
 * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the shape every list address of this application answers now.
 *
 * The backend answers a PAGE object (rows under `content`, plus whole-list facts) instead of a bare JSON array, so a
 * reader still doing `res.data || []` breaks: tree build, notes table, both trash feeds, both history views, the
 * attachment list and the search suggestions all read list answers.
 *
 * The eleven keys are measured, not remembered: read off the live backend 2026-10-29 (`logs/p5_r2_paging_20261029.md`
 * section 3) and re-read in the browser on the restarted process. Two carry their own shape and are typed out below:
 * `sort` / `pageable.sort` (same three-key object) and `pageable` (the page and size the backend really used).
 * `pageable.paged` / `pageable.unpaged` are typed as booleans because every list here is paged.
 *
 * No behaviour, no paging math, no request in this model: sizes and the page loop live in `../api/paging.ts`, and the
 * page a table is on is state owned by the list's owner (`src/stores/notesStore.ts`, the two history panels' files).
 * A model owning requests would be a second owner of a name those files own (decision D26).
 *
 * Pinned: `number`, `size`, `totalPages` describe the ANSWER, not the request. A size over the backend's ceiling is
 * answered WITH the ceiling (measured 2026-10-29: `size=5000` asked, `size=200` returned), so page math from the
 * request would lie and page math from the answer does not.
 */

/** `sort` and `pageable.sort`, as the answer carries them. This application's paging rule refuses a caller's sort
 *  (`backend/.../web/Paging.java`), so every answer carries the empty one and the order is the query's own. */
export interface PageSort {
  empty: boolean;
  sorted: boolean;
  unsorted: boolean;
}

/** The page the backend really used, which is what it answers so a caller can see a size it capped. */
export interface PagePageable {
  offset: number;
  pageNumber: number;
  pageSize: number;
  paged: boolean;
  unpaged: boolean;
  sort: PageSort;
}

/** One page of one list, the eleven keys as measured. */
export interface Page<T> {
  content: T[];
  empty: boolean;
  first: boolean;
  last: boolean;
  number: number;
  numberOfElements: number;
  pageable: PagePageable;
  size: number;
  sort: PageSort;
  totalElements: number;
  totalPages: number;
}

/** The `sort` every answer of this application carries, in one place so no reader has to build it inline. */
export const UNSORTED: PageSort = { empty: true, sorted: false, unsorted: true };

/**
 * Is this answer a page? Guard on the envelope: a `content` array plus the two counts (`totalElements`,
 * `totalPages`). It does not repair an answer; it names the nothing-to-read case (unparsed body, empty 204).
 */
export function isPage(value: unknown): value is Page<unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as { content?: unknown; totalElements?: unknown; totalPages?: unknown };

  return (
    Array.isArray(candidate.content) &&
    typeof candidate.totalElements === 'number' &&
    typeof candidate.totalPages === 'number'
  );
}

/**
 * A page that holds nothing, for the one case an answer carries no readable body: zero rows, zero elements, zero
 * pages, page `pageNumber` of size `pageSize`, so a reader of `totalElements` / `last` reads a fact, not `undefined`.
 * `last: true` on purpose: an empty answer is the last page of nothing.
 */
export function emptyPage<T>(pageNumber = 0, pageSize = 0): Page<T> {
  return {
    content: [],
    empty: true,
    first: pageNumber === 0,
    last: true,
    number: pageNumber,
    numberOfElements: 0,
    pageable: { offset: pageNumber * pageSize, pageNumber, pageSize, paged: true, unpaged: false, sort: UNSORTED },
    size: pageSize,
    sort: UNSORTED,
    totalElements: 0,
    totalPages: 0,
  };
}
