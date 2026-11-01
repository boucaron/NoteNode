/**
 * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the shape every list address of this application answers now.
 *
 * WHY THIS FILE EXISTS. Until this piece every list answer was a JSON array and every reader here treated it as one
 * (`res.data || []`). The backend now answers a PAGE: an object that carries the rows under `content` and, beside
 * them, what it knows about the whole list. `[]` is not in that answer at all, which is why a reader that still
 * treats the answer as an array stops working - the tree build, the notes table, both trash feeds, both history
 * views, the attachment list and the search suggestions are all readers of a list answer.
 *
 * THE ELEVEN KEYS ARE MEASURED, NOT REMEMBERED. They were read off the running backend on 2026-10-29 (the live
 * readings are written in `logs/p5_r2_paging_20261029.md` section 3, and the same eleven were re-read in the browser
 * on the restarted process): `content`, `empty`, `first`, `last`, `number`, `numberOfElements`, `pageable`, `size`,
 * `sort`, `totalElements`, `totalPages`. Two of the eleven carry a shape of their own and are written out below
 * instead of being typed `unknown`: `sort` and `pageable.sort` are the same three-key object, and `pageable` is the
 * page and the size the backend actually used. `pageable.paged` / `pageable.unpaged` are the framework's own words
 * for "this is a real page" and "this is the whole list at once"; every list of this application is paged, so both
 * are typed as the booleans they are.
 *
 * WHAT THIS MODEL DOES NOT DO. It holds no behaviour, no paging math and no request: the sizes live in
 * `../api/paging.ts`, the loop over pages lives there too, and the page a table is on is state that lives with the
 * owner of that list (`src/stores/notesStore.ts` for the notes table, the two history panels' own files for their
 * tables). A model that also owned requests would be a second owner of a name those files already own (decision D26).
 *
 * THE ONE THING A READER MUST NOT ASSUME. `number`, `size` and `totalPages` describe the answer, not the request:
 * asking for a size over the backend's ceiling is answered WITH the ceiling (measured 2026-10-29: a request for
 * `size=5000` came back `size=200`), so a page number computed from what came back is honest and one computed from
 * what was asked for is not.
 */

/** `sort` and `pageable.sort`, as the answer carries them. This application's own paging rule refuses a caller's
 *  sort (`backend/.../web/Paging.java` says why in one page of its own comment), so every answer here carries the
 *  empty one and the order is the order the query behind the address wrote. */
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
 * Is this answer a page? The shape guard `res.data || []` used to be: an answer with a `content` array and the two
 * counts is a page, anything else is not, and a reader that got a page-shaped thing can then use it as one. It is a
 * guard on the envelope and nothing else - it does not repair an answer, it names the case where there is nothing
 * to read (a body the client did not parse, a 204 with no body at all).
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
 * A page that holds nothing, for the one case an answer carries no readable body. It says what it is: zero rows,
 * zero elements, zero pages, page `pageNumber` of size `pageSize` - so a caller that reads `totalElements` or `last`
 * reads a fact and not `undefined`. `last: true` on purpose: an empty answer is the last page of nothing.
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
