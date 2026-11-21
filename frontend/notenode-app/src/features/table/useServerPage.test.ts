import { describe, it, expect } from 'vitest';

import { useServerPage } from './useServerPage';
import { TABLE_PAGE_SIZE } from '../../api/paging';

/*
 * `ASK 255` answered VERBATIM "A" (21 Nov 2026): the repair of F49, written as a pin on the helper that owns it.
 *
 * WHAT F49 IS, IN ONE LINE (`docs/PUBLISH-PLAN.md` sec 58 holds the measurement): a note the backend counted at 495
 * saved states was shown by its own History dialog as `1-50 of 50`, before a save and after it, twice, on 21 Nov at
 * 23:05. The number the dialog printed was the length of the page it was handed, not the count it was given.
 *
 * WHY THE FIX IS ONE FIELD OF THIS OBJECT AND NOTHING ELSE, read off the vendor rather than assumed: Quasar 2.35.5
 * declares NO `rowsNumber` prop on `QTable` (`grep rowsNumber node_modules/quasar/src/components/table/QTable.js`
 * answers 0 line), and `node_modules/quasar/src/components/table/table-pagination.js` reads the field off the
 * pagination object instead -- `:56` sets `isServerSide` from `computedPagination.rowsNumber !== void 0` and `:129`
 * answers the rows number as `pagination.rowsNumber` when that is true and as the rows in hand when it is false. This
 * helper is what the server-driven tables of this app hand to Quasar, so the field joins here or it joins nowhere.
 *
 * WHAT THIS FILE PINNS: that the object exists on a fresh page and carries the count, that the count is the answer's
 * own number and 0 number is invented, that a page change moves the page and LEAVES the count alone, that `clear`
 * takes the count back to 0 rather than leaving the previous list's total on screen, and that the field is present as
 * a number on every reading -- because Quasar's own test is `!== void 0`, and a field that could go `undefined` would
 * put a server-driven table back into the client-side shape this repair exists to leave.
 *
 * WHAT IS NOT CLAIMED HERE, and it is the same three facts every test in this feature states. Nothing in this file
 * proves: that a `QTable` on a mounted page renders the count a user can read (that is a browser reading, and the
 * harness's own e2e row is what names it), that the backend counted 495 (a live reading of the running stack, written
 * in `docs/PUBLISH-PLAN.md` sec 58), or that the nine other paths reading `useServerPage` behave as their own tests
 * pin them -- they are named here, not vouched for.
 */

describe('useServerPage hands the pager the count the answer named (F49)', () => {
  it('carries rowsNumber on a fresh page, as a number and not as a hole', () => {
    const tablePage = useServerPage();

    expect(tablePage.pagination.value).toEqual({
      page: 1,
      rowsPerPage: TABLE_PAGE_SIZE,
      rowsNumber: 0,
    });
    expect(typeof tablePage.pagination.value.rowsNumber).toBe('number');
  });

  it('carries the answer total, the number the backend said and nothing this file invented', () => {
    const tablePage = useServerPage();

    tablePage.loaded(0, 495);

    expect(tablePage.total.value).toBe(495);
    expect(tablePage.pagination.value).toEqual({
      page: 1,
      rowsPerPage: TABLE_PAGE_SIZE,
      rowsNumber: 495,
    });
  });

  it('moves the page on a page change and LEAVES the count where the answer left it', () => {
    const tablePage = useServerPage();

    tablePage.loaded(0, 495);
    tablePage.loaded(2, 495);

    expect(tablePage.page.value).toBe(2);
    expect(tablePage.pagination.value).toEqual({
      page: 3,
      rowsPerPage: TABLE_PAGE_SIZE,
      rowsNumber: 495,
    });
  });

  it('answers a page whose own count shrank with that count, not with the previous list', () => {
    const tablePage = useServerPage();

    tablePage.loaded(0, 495);
    tablePage.loaded(9, 495);
    tablePage.loaded(0, 1);

    expect(tablePage.pagination.value).toEqual({
      page: 1,
      rowsPerPage: TABLE_PAGE_SIZE,
      rowsNumber: 1,
    });
  });

  it('puts the count back to 0 on clear, because a pager drawing pages for a list it no longer has is a lie', () => {
    const tablePage = useServerPage();

    tablePage.loaded(1, 495);
    tablePage.clear();

    expect(tablePage.pagination.value).toEqual({
      page: 1,
      rowsPerPage: TABLE_PAGE_SIZE,
      rowsNumber: 0,
    });
  });

  it('keeps the page conversion this repair did not touch', () => {
    const tablePage = useServerPage();

    expect(tablePage.requestedPage({ page: 3 })).toBe(2);
    expect(tablePage.requestedPage({})).toBe(0);
    expect(tablePage.requestedPage({ page: 1 })).toBe(0);
  });
});
