import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useRestoreRecord } from './useRestoreRecord';
import { formatDetailDate } from './formatHistoryDate';
// RE-POINTED 2026-11-07 (`R8.3`, the history tranche): `NO_CHANGE_AUTHOR` and `NO_CHANGE_MOMENT` left this import list
// -- the two consts are GONE, and the words they spelled are rows of `src/i18n/messages.ts`
// (`common.change.noAuthor.label`, `common.change.noMoment.label`). The words themselves are pinned as data in
// `src/features/changeAttribution/changeLabels.test.ts` and in BOTH languages in `src/i18n/messages.test.ts`.
import { msg } from '../../i18n/messages';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import type { NoteRestoreEvent } from '../../models/NodeHistory';

// Vite `?raw` (the `src/api/client.test.ts` pattern): half of this file's claims are about SOURCE TEXT - that the
// address is spelled in the endpoint module and nowhere here, and that no request library reaches this file.
import recordSource from './useRestoreRecord?raw';
import endpointSource from '../../api/endpoints/noteRestoreHistoryService?raw';
import dialogSource from './HistoryDialog.vue?raw';

/*
 * ITEM 28, RULING 4 / 4b (2026-10-30, docs/P5-PLAN.md section 2) — the ONE LINE the History window prints about
 * who last brought a saved version back, and the read it is printed from.
 *
 * WHY THIS READ EXISTS AT ALL, in one measured fact: the saved copies of a note carry no author. Six postgres triggers
 * write `note_history` (`setup/sql/p5_13_historyChainOneTarget.SQL`) and a trigger never sees an HTTP caller, so nothing
 * in that table can answer "who brought this back". The note row's own `lastChangedBy` answers "who last WROTE the live
 * row", and every write of both tables overwrites it — so an ordinary save after a restore swallows the restore. Your
 * answer to "how do the two facts stay visibly different?" was 4b: a new backend address, read beside the saved
 * versions and printed in the open.
 *
 * WHAT THIS HARNESS CAN PROVE. The composable is driven: the endpoint module is stubbed through the same seam every
 * other feature test of this project stubs it through (G36 — no axios in a test outside `src/api`), and the claims are
 * the ones a driver can answer: what the line prints for an empty answer, for a page that carries events, for an id
 * there is nothing to ask about, and for a read that FAILED; which id the read is asked for; and that a failure keeps
 * the line the last good read produced. What this harness cannot prove is what the line looks like on the screen — that
 * the History window really prints it, in the open and not in a tooltip, is your browser reading, and none has been
 * taken of this piece. The markup half is pinned as source text below, which is the rung `RestoreRefusalDialog.test.ts`
 * and `BrowseDialogs.test.ts` stand on (`environment: 'node'`, no mount harness).
 *
 * WHAT IS DELIBERATELY NOT PINNED AS A STRING: the printed moment. It is `formatHistoryDate.ts`'s detailed formatter,
 * which reads the local clock, and this box is UTC+01:00 (read off the running backend's own log timestamps on
 * 2026-10-30) while a different box is not. So the moment is asserted through the SAME formatter the line calls, the
 * way `useHistory.test.ts` asserts the history date cell — the claim pinned is "this line prints the name and the
 * moment in the application's one spelling", not "this box prints 14:11:25".
 */

const restoreMock = vi.hoisted(() => ({ getRestoresOfNote: vi.fn() }));

vi.mock('../../api/endpoints/noteRestoreHistoryService', () => ({ NoteRestoreHistoryService: restoreMock }));

/** G48: `?raw` text is counted with `split`, never with `new RegExp`. */
const count = (source: string, needle: string) => source.split(needle).length - 1;

/** Which answer the next call gives, chosen by the test that runs (reset in `beforeEach`). */
let answer: NoteRestoreEvent[] = [];
let answerTotal = 0;
let failure: unknown = null;

restoreMock.getRestoresOfNote.mockImplementation(() => {
  if (failure !== null) {
    const error = failure;
    failure = null;

    return Promise.reject(error);
  }

  const rows = answer;
  const total = answerTotal;
  answer = [];
  answerTotal = 0;

  return Promise.resolve(pageOf(rows, total));
});

/** The eleven keys of `src/models/Page.ts`, the shape every list of this application answers (P5.10). */
function pageOf<T>(rows: T[], totalElements = rows.length, pageNumber = 0, pageSize = TABLE_PAGE_SIZE): Page<T> {
  return {
    content: rows,
    empty: rows.length === 0,
    first: pageNumber === 0,
    last: true,
    number: pageNumber,
    numberOfElements: rows.length,
    pageable: { offset: pageNumber * pageSize, pageNumber, pageSize, paged: true, unpaged: false, sort: UNSORTED },
    size: pageSize,
    sort: UNSORTED,
    totalElements,
    totalPages: 1,
  };
}

const event = (id: string, overrides: Partial<NoteRestoreEvent> = {}): NoteRestoreEvent => ({
  id,
  noteId: 'n-1',
  noteHistoryId: `h-${id}`,
  restoredBy: 'notenodedemo',
  restoredAt: '2026-10-30T13:11:25.00086Z',
  ...overrides,
});

/** The pair the whole application prints, built from the constants rather than re-spelled here. */
// RE-POINTED 2026-11-07 (`R8.3`, the history tranche): the sentence above still holds, with ONE change of source --
// the constants this line read are in the dictionary now, so the pair is built from the ROWS rather than from consts.
// The intent is untouched: this file never re-spells the words, it asks the one place that owns them.
const nobodyNever = `${msg('common.change.noAuthor.label')} · ${msg('common.change.noMoment.label')}`;

const harness = () => {
  const shown: (string | undefined)[] = [];
  const record = useRestoreRecord({ showNetworkError: (message?: string) => shown.push(message) });

  return { ...record, shown };
};

const askedIds = () => restoreMock.getRestoresOfNote.mock.calls.map((call) => call[0]);

beforeEach(() => {
  answer = [];
  answerTotal = 0;
  failure = null;
  restoreMock.getRestoresOfNote.mockClear();
});

describe('useRestoreRecord — the line, and the read it is printed from (item 28, ruling 4b)', () => {
  it('an empty answer prints `nobody · never` — the two words four surfaces already share', async () => {
    const { restoreRecordLine, latestRestoreEvent, loadRestoreRecord } = harness();

    await loadRestoreRecord('n-1');

    // `nobody` / `never` are pinned as DATA in `../features/changeAttribution/changeLabels.test.ts`, which the note
    // list's hover text, a folder row's hover text, the `Properties` dialog and this line all call. Re-spelling them
    // here would be a second account of a word that has one owner (D26 rule 2).
    expect(restoreRecordLine.value).toBe(nobodyNever);
    expect(latestRestoreEvent.value).toBeNull();
  });

  it('a row with no identifier asks NOTHING: null and the empty string each ask no request and raise nothing', async () => {
    const { loadRestoreRecord, shown, restoreRecordLine } = harness();

    await loadRestoreRecord(null);
    await loadRestoreRecord('');

    expect(askedIds()).toEqual([]);
    expect(shown).toEqual([]);
    // And the line still says what an unread row says — it is not made to look like a fact about the data.
    expect(restoreRecordLine.value).toBe(nobodyNever);
  });

  it('the newest event is the one printed, in the application’s one spelling of a name and a moment', async () => {
    answer = [event('e-new', { restoredBy: 'zed', restoredAt: '2026-10-30T13:11:25.00086Z' }), event('e-old')];
    const { restoreRecordLine, latestRestoreEvent, loadRestoreRecord } = harness();

    await loadRestoreRecord('n-1');

    // Newest first is the ADDRESS's own order (`NoteRestoreRepository#findRestoresOfNote`, ties broken by the row
    // identifier), and this file does not re-sort it: the first row of the answer IS the newest.
    expect(latestRestoreEvent.value?.id).toBe('e-new');
    expect(restoreRecordLine.value).toBe(`zed · ${formatDetailDate('2026-10-30T13:11:25.00086Z')}`);
  });

  it('the count beside the line is the answer’s own `totalElements`, not a length a client could mis-read', async () => {
    // A page carrying ONE row while the note has FIFTEEN events: a `.length` would print 1, the answer says 15. This
    // is the same lesson `HarnessPageable` records on the backend side of the same address.
    answer = [event('e-only')];
    answerTotal = 15;
    const { restoreTotal, loadRestoreRecord } = harness();

    await loadRestoreRecord('n-1');

    expect(restoreTotal.value).toBe(15);
  });

  it('ONE page, for the id the dialog was opened for, asked once per load', async () => {
    const { loadRestoreRecord } = harness();

    await loadRestoreRecord('n-1');

    expect(askedIds()).toEqual(['n-1']);
    // The page number is spelled here; the SIZE is the endpoint's default (`page = 0, size = TABLE_PAGE_SIZE`), which
    // is pinned in that file's own text below rather than repeated here.
    expect(restoreMock.getRestoresOfNote.mock.calls[0]).toEqual(['n-1']);
  });

  it('a FAILED read keeps the line it last read and raises the backend’s own sentence, not this file’s', async () => {
    answer = [event('e-keep', { restoredBy: 'kept-name', restoredAt: '2026-10-30T13:11:25.00086Z' })];
    const { restoreRecordLine, latestRestoreEvent, restoreEvents, loadRestoreRecord, shown } = harness();

    await loadRestoreRecord('n-1');

    const lineBefore = restoreRecordLine.value;
    const rowsBefore = restoreEvents.value;

    // The 400 of an identifier the database has never heard of, spelled in this application's one error shape
    // (`web/ApiProblemAdvice`): the sentence is in `detail`.
    failure = {
      response: { status: 400, data: { detail: 'A version-restore read names a note this database has none.' } },
    };
    await loadRestoreRecord('n-1');

    // WHAT THE FAILED READ DID NOT DO: it did not print `nobody · never`, and it did not empty the line. A read that
    // failed is not a read that answered "nobody has ever brought a version back", and printing that would be this
    // file making a claim about the data out of a network problem.
    expect(restoreRecordLine.value).toBe(lineBefore);
    expect(latestRestoreEvent.value?.id).toBe('e-keep');
    expect(restoreEvents.value).toBe(rowsBefore);

    // WHAT IT DID: raise the backend's sentence, verbatim, through the pair its caller owns.
    expect(shown).toEqual(['A version-restore read names a note this database has none.']);
  });

  it('when the answer carried no body at all, the file’s own copy is what is raised', async () => {
    failure = new Error('boom');
    const { loadRestoreRecord, shown, restoreRecordLine } = harness();

    await loadRestoreRecord('n-1');

    expect(shown).toEqual(['Could not read who brought a saved version back (note id=n-1)']);
    // `refusalSentence` answered the empty string, and the shipped idiom is "the backend first, this file's copy only
    // when there is no sentence" — the same shape `useTrashPanel.ts` and the four dialog owners use.
    expect(restoreRecordLine.value).toBe(nobodyNever);
  });

  it('a write RE-ASKS rather than inserting the event it just caused', async () => {
    answer = [event('e-first')];
    const { refreshRestoreRecord, latestRestoreEvent, restoreTotal, loadRestoreRecord } = harness();

    await loadRestoreRecord('n-1');

    answer = [event('e-second', { restoredBy: 'second-name' })];
    answerTotal = 2;
    await refreshRestoreRecord('n-1');

    // Two asks, one per call — and the record is the ANSWER's, not a row this file built. The event has an identifier
    // and a moment the server chose; a client that wrote one locally would keep a second account of a fact
    // `note_restore` already owns.
    expect(askedIds()).toEqual(['n-1', 'n-1']);
    expect(latestRestoreEvent.value?.id).toBe('e-second');
    expect(restoreTotal.value).toBe(2);
  });

  it('a re-ask for a row with no identifier asks nothing either (the same guard, both doors)', async () => {
    const { refreshRestoreRecord, shown } = harness();

    await refreshRestoreRecord(null);

    expect(askedIds()).toEqual([]);
    expect(shown).toEqual([]);
  });
});

/* Needles built from pieces (G36 / G50): an assertion that spells the very import it counts would match its own file,
   and this file's header names the address it pins. */
const AXIOS_FROM = ['from', "'axios'"].join(' ');
const CLIENT_IMPORT = ['../../', "api/client'"].join('');
const URL_LITERAL = 'const url = ';
/* The PROXY PREFIX as a STRING LITERAL. A bare `/api/` needle would count this feature file's own header, which names
   `src/api/client.test.ts` and the endpoint module that owns the address (G50). */
const PROXY_PREFIX = ["'", '/api/'].join('');

describe('the read stays in the one file that owns the address (D16 / G44)', () => {
  it('no request library and no proxy prefix in this feature file — the address lives in src/api', () => {
    expect(recordSource).not.toContain(AXIOS_FROM);
    expect(recordSource).not.toContain(CLIENT_IMPORT);
    expect(recordSource).not.toContain(PROXY_PREFIX);
    expect(recordSource).not.toContain(URL_LITERAL);
    // The one way this file reaches the network.
    expect(recordSource).toContain('NoteRestoreHistoryService.getRestoresOfNote(noteId)');
  });

  it('the address itself is spelled once, in the endpoint module, prefix-free', () => {
    expect(endpointSource).toContain('const url = `/notesVersionRestores/${noteId}`;');
    expect(endpointSource).not.toContain(PROXY_PREFIX);
    // The shipped page size, spelled where the default lives rather than repeated by every caller.
    expect(endpointSource).toContain('page = 0,');
    expect(endpointSource).toContain('size = TABLE_PAGE_SIZE');
  });

  it('the History window prints the line IN THE OPEN — no tooltip, no hover attribute, one line (your 2026-10-22 reading)', () => {
    /* The measurement this shape rests on is yours, not this file's: your own browser pass of 2026-10-22 rejected
       Quasar's popup in this dialog twice ("the dialog is shrinking and growing very quickly", "a scroll that is shown
       on the right of the dialog nearly on the outside", "This is worse actually, so we will have to revert back") and
       then rejected the plain hover attribute too ("It does not work"). `HistoryDialog.vue`'s own comment block records
       it; the counts below are the shape that record left committed. */
    const template = dialogSource.slice(dialogSource.indexOf('<template>'), dialogSource.indexOf('</template>'));

    expect(count(template, '<q-tooltip')).toBe(0);
    expect(count(template, ':title=')).toBe(0);
    expect(count(template, 'restoreRecordLine')).toBe(1);
    expect(count(template, '{{ restoreRecordLine }}')).toBe(1);
    // The count beside the line is the answer's own total, and it is drawn only when there IS more than one event.
    expect(count(template, '<span v-if="restoreTotal > 1">')).toBe(1);
    // RE-POINTED 2026-11-07 (`R8.3`, the history tranche): the word beside that count is ASKED, not spelled --
    // `history.restore.count.copy`. The old spelling is kept as a needle counted ZERO, which is what proves the ask
    // replaced it instead of sitting beside it.
    expect(count(template, "msg('history.restore.count.copy')")).toBe(1);
    expect(count(template, 'recorded)')).toBe(0);
  });
});
