import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ref } from 'vue';

import { useVersionRestore } from './useVersionRestore';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';
// Vite `?raw` imports (the `src/api/client.test.ts` / `useHistory.test.ts` pattern): no gate can see that a template
// BINDS a name, and a `disable` binding dropped is a button that never darkens.
import historyDialogSource from './HistoryDialog.vue?raw';
import historyPanelSource from './useHistoryPanel?raw';
import versionRestoreSource from './useVersionRestore?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';
import noteServiceSource from '../../api/endpoints/noteService?raw';

/*
 * P5.4 row 8 (2026-10-30, "bring back a saved version of a note, and record who changed it"): the browser half of the
 * version restore, pinned as data. The real `useVersionRestore` is called with a `NoteService` standing in for
 * `../../api/endpoints/noteService` (no axios enters a test outside `src/api` - the rule `src/api/client.test.ts`
 * sweeps), a fake note row, and counters on the two things the panel owns: the error dialog and the history re-read.
 *
 * WHAT IS NOT CLAIMED here, as in `useHistory.test.ts`: no live reading that the address exists on a running backend,
 * no database reading that `public.note_restore` was applied and carries a name, no browser reading that the button is
 * what a user sees and can click (your reading, yours alone - "Browser evidence is yours, never mine").
 *
 * WHAT IS PINNED, each a ruling of this row rather than a preference of this file:
 *  - the three dark rules your word "accepted" settled (the text the note already carries / a marked note / one at a
 *    time), and that a dark button makes NO request at all;
 *  - that the counter named is the NOTE row's own (your answer 4: no new counter, a saved version carries none);
 *  - that the answer's counter is ADOPTED, the one rule `src/api/revisionAdoption.ts` owns and this file calls;
 *  - that the saved-version list is asked for again after a write, because a restore makes a new newest row;
 *  - that 204 ("nothing to bring back") patches nothing and re-reads nothing;
 *  - that a refusal shows the SERVER'S sentence, this file's copy only when the answer carried no body.
 */

const noteServiceMock = vi.hoisted(() => ({ restoreVersion: vi.fn() }));

vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));

const NOTE_ID = 'note-1';
const VERSION_ID = 'version-1';

const noteRow = (over: Partial<Note> = {}): Note => ({
  id: NOTE_ID,
  title: 'Now',
  content: 'CURRENT text',
  parentNotenodeId: 'folder-1',
  createDate: '2026-10-30T10:00:00',
  active: true,
  revision: 4,
  ...over,
});

const savedRow = (over: Partial<NoteHistory> = {}): NoteHistory => ({
  id: VERSION_ID,
  noteId: NOTE_ID,
  title: 'Old',
  content: 'OLD text',
  createDate: '2026-10-28T09:00:00',
  operation: 'UPDATE',
  active: true,
  ...over,
});

const harness = (note: Note | undefined) => {
  const errors: string[] = [];
  const reloads: number[] = [];

  const restore = useVersionRestore({
    selectedNote: ref(note === undefined ? [] : [note]),
    showNetworkError: (message: string) => errors.push(message),
    reloadHistory: () => reloads.push(reloads.length + 1),
  });

  return { restore, errors, reloads, note };
};

/** The exact refusal `backend/.../service/RevisionGuard.java` builds for this address, copied as a string on purpose:
 *  the point of the pin is that the browser shows THAT and not a paraphrase of it. */
const guardSentence =
  'This note has been changed by someone else since it was last seen: the version restore was ' + 'refused.';

const refused = (detail: string | undefined) => ({
  response: detail === undefined ? { status: 409 } : { status: 409, data: { detail } },
});

/** The count idiom of `useHistory.test.ts` (gotcha G48): split on a fixed string, never a regular expression. */
const count = (source: string, needle: string): number => source.split(needle).length - 1;

/** The one spelling of a URL literal this repo counts (`src/api/client.test.ts`): a `const url = …;` line. */
const urlLiteralsOf = (source: string): string[] =>
  [...source.matchAll(/^ *const (?:url|searchUrl) = (.*);/gm)].map((match) => match[1]!.trim());

beforeEach(() => {
  noteServiceMock.restoreVersion.mockReset();
});

describe('the three dark rules, and that a dark button asks for nothing', () => {
  it('no button on the saved version that IS the text the note carries now', () => {
    const { restore } = harness(noteRow());

    expect(restore.canRestoreSavedVersion(savedRow({ title: 'Now', content: 'CURRENT text' }))).toBe(false);
  });

  it('the pair is what counts: the same text under a DIFFERENT title is still something to bring back', () => {
    const { restore } = harness(noteRow());

    // A restore writes title AND content, so a saved state that differs only in its title is a real write - and the
    // server answers it 200 rather than 204. A rule comparing the text alone would answer "nothing happened" here.
    expect(restore.canRestoreSavedVersion(savedRow({ title: 'Old title', content: 'CURRENT text' }))).toBe(true);
  });

  it('no button on a note the delete marked - un-marking is the menu entry, not this control', () => {
    const { restore, errors } = harness(noteRow({ active: false }));
    const saved = savedRow();

    expect(restore.canRestoreSavedVersion(saved)).toBe(false);

    // And the handler refuses too, so a click that raced the render still issues no request.
    return restore.restoreSavedVersion(saved).then(() => {
      expect(noteServiceMock.restoreVersion).not.toHaveBeenCalled();
      expect(errors).toEqual([]);
    });
  });

  it('no second one while one is in flight', async () => {
    const { restore } = harness(noteRow());
    let resolveFirst: (value: unknown) => void = () => undefined;

    noteServiceMock.restoreVersion.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );
    noteServiceMock.restoreVersion.mockResolvedValue({ title: 'Old', content: 'OLD text', revision: 5 });

    const first = restore.restoreSavedVersion(savedRow());

    expect(restore.restoringSavedVersion.value).toBe(true);
    expect(restore.canRestoreSavedVersion(savedRow())).toBe(false);

    resolveFirst({ title: 'Old', content: 'OLD text', revision: 5 });
    await first;

    expect(restore.restoringSavedVersion.value).toBe(false);
    // …and the SAME saved version is now dark for a better reason: this write put its text on the row, so the "text the
    // note already carries" rule applies to the row this restore itself produced. Pinned, not smoothed over.
    expect(restore.canRestoreSavedVersion(savedRow())).toBe(false);
  });

  it('nothing open in the dialog means no request and no error dialog', async () => {
    const { restore, errors, reloads } = harness(undefined);

    await restore.restoreSavedVersion(savedRow());

    expect(noteServiceMock.restoreVersion).not.toHaveBeenCalled();
    expect(errors).toEqual([]);
    expect(reloads).toEqual([]);
  });
});

describe('what the request names', () => {
  it('the note, the saved version, and the NOTE row’s own counter - which is all the address takes', () => {
    const { restore } = harness(noteRow({ revision: 7 }));

    noteServiceMock.restoreVersion.mockResolvedValue({ title: 'Old', content: 'OLD text', revision: 8 });

    return restore.restoreSavedVersion(savedRow()).then(() => {
      expect(noteServiceMock.restoreVersion).toHaveBeenCalledTimes(1);
      expect(noteServiceMock.restoreVersion).toHaveBeenCalledWith(NOTE_ID, VERSION_ID, 7);
    });
  });

  it('a saved version names no counter of its own, so the counter can only be the note’s', () => {
    // Answer 4 as a check: `NoteHistory` carries no `revision` member at all, so nothing here can be confused with it.
    const saved = savedRow() as unknown as Record<string, unknown>;

    expect('revision' in saved).toBe(false);
  });
});

describe('what a successful restore does to what is on screen', () => {
  it('the row becomes the row the answer describes: the restored text and the counter the ROW now carries', async () => {
    const { restore, note, reloads } = harness(noteRow({ revision: 4 }));

    noteServiceMock.restoreVersion.mockResolvedValue({
      id: NOTE_ID,
      title: 'Old',
      content: 'OLD text',
      parentNotenodeId: 'folder-1',
      createDate: '2026-10-30T10:00:00',
      active: true,
      revision: 5,
    });

    await restore.restoreSavedVersion(savedRow());

    expect(note!.title).toBe('Old');
    expect(note!.content).toBe('OLD text');
    // Adopted from the answer through `src/api/revisionAdoption.ts` - the one rule, not a copy of it: without this the
    // user's NEXT save would be refused by their own restore.
    expect(note!.revision).toBe(5);
    expect(reloads).toHaveLength(1);
  });

  it('an answer that names no counter still leaves the client able to save: the writes rule, one higher than the claim', () => {
    const { restore, note } = harness(noteRow({ revision: 4 }));

    noteServiceMock.restoreVersion.mockResolvedValue({ title: 'Old', content: 'OLD text' });

    return restore.restoreSavedVersion(savedRow()).then(() => {
      expect(note!.revision).toBe(5);
    });
  });

  it('nothing was written, so nothing is patched and nothing is re-read (the 204 half)', async () => {
    const { restore, note, reloads, errors } = harness(noteRow());

    // The shape axios hands for a 204 with no body.
    noteServiceMock.restoreVersion.mockResolvedValue('');

    await restore.restoreSavedVersion(savedRow({ title: 'Old', content: 'OLD text' }));

    expect(note!.title).toBe('Now');
    expect(note!.content).toBe('CURRENT text');
    expect(note!.revision).toBe(4);
    expect(reloads).toEqual([]);
    expect(errors).toEqual([]);
  });

  it('the saved versions are asked for again, and only once, because the restore wrote a new newest row', async () => {
    const { restore, reloads } = harness(noteRow());

    noteServiceMock.restoreVersion.mockResolvedValue({ title: 'Old', content: 'OLD text', revision: 5 });

    await restore.restoreSavedVersion(savedRow());

    expect(reloads).toHaveLength(1);
  });
});

describe('what a refusal shows', () => {
  it('the sentence the backend wrote, read out of detail before this file has a chance to copy anything', async () => {
    const { restore, errors, reloads } = harness(noteRow());

    noteServiceMock.restoreVersion.mockRejectedValue(refused(guardSentence));

    await restore.restoreSavedVersion(savedRow());

    expect(errors).toEqual([guardSentence]);
    expect(reloads).toEqual([]);
    expect(restore.restoringSavedVersion.value).toBe(false);
  });

  it('a refusal about the row moving says so in the servers own words, every one of them', () => {
    const { restore, errors } = harness(noteRow());

    noteServiceMock.restoreVersion.mockRejectedValue(refused(guardSentence));

    return restore.restoreSavedVersion(savedRow()).then(() => {
      expect(errors[0]).toBe(
        'This note has been changed by someone else since it was last seen: the version restore ' + 'was refused.',
      );
      // The action word this address supplies to the one guard that writes every refusal.
      expect(errors[0]!.includes('version restore')).toBe(true);
    });
  });

  it('a failure with no sentence at all falls back, exactly as it did before this piece', () => {
    const { restore, errors } = harness(noteRow());

    noteServiceMock.restoreVersion.mockRejectedValue(refused(undefined));

    return restore.restoreSavedVersion(savedRow()).then(() => {
      expect(errors).toEqual([`Failed to restore a saved version (id=${VERSION_ID})`]);
    });
  });

  it('a version the server does not have is shown as the server said it', () => {
    const sentence =
      'A version restore must name a saved version of the note it writes: no saved version with ID ' +
      VERSION_ID +
      ' for note with ID ' +
      NOTE_ID +
      '.';
    const { restore, errors } = harness(noteRow());

    noteServiceMock.restoreVersion.mockRejectedValue({ response: { status: 400, data: { detail: sentence } } });

    return restore.restoreSavedVersion(savedRow()).then(() => {
      expect(errors).toEqual([sentence]);
    });
  });
});

/* ------------------------------------------------------------------ *
 * THE COUNTER AFTER A REFUSAL -- P5.2 row 1 pin 4 (2026-11-02, ASK 2 ruled `(a)`): "a refusal changes nothing, so a
 * counter must not move either".
 *
 * THE HALF OF THIS PIN THAT WAS ALREADY SHIPPED: `useVersionRestore.ts` answers every refusal without touching the row
 * - its one `carriedRevision` line sits behind `restoredRowOf`, which answers `undefined` for the 204 that wrote
 * nothing and never runs in the `catch`. These rows state the rule at this site; the one thing they can catch is a
 * later edit that patches a row from a failure. The counter half of the nothing-written answer is pinned above
 * ("nothing was written, so nothing is patched and nothing is re-read", `revision` still 4), not pinned twice here.
 * ------------------------------------------------------------------ */
describe('the counter after a refusal, and the counter the next attempt names (pin 4)', () => {
  it('leaves the note holding the counter it named, and every other key of that row where it was', async () => {
    const { restore, note } = harness(noteRow({ revision: 4 }));

    noteServiceMock.restoreVersion.mockRejectedValue(refused(guardSentence));

    await restore.restoreSavedVersion(savedRow());

    expect(note!.revision).toBe(4);
    expect(note!.title).toBe('Now');
    expect(note!.content).toBe('CURRENT text');
    expect(note!.active).toBe(true);
  });

  it('names THE SAME counter on the next attempt: a refusal spends no number and invents none', async () => {
    const { restore } = harness(noteRow({ revision: 4 }));

    noteServiceMock.restoreVersion.mockRejectedValue(refused(guardSentence));

    await restore.restoreSavedVersion(savedRow());
    await restore.restoreSavedVersion(savedRow());

    expect(noteServiceMock.restoreVersion).toHaveBeenCalledTimes(2);
    expect(noteServiceMock.restoreVersion.mock.calls.map((call) => call[2])).toEqual([4, 4]);
  });

  it('hands the failure to nothing: this file calls the counter rule ONCE, on the row a success answered', () => {
    // The rule itself lives in `../../api/revisionAdoption.ts` and is pinned there. Pinned here: this site never hands
    // it the thing it caught (gotcha G48: counted with split, never new RegExp).
    expect(count(versionRestoreSource, 'carriedRevision(')).toBe(1);
    expect(count(versionRestoreSource, 'carriedRevision(restored, claimed)')).toBe(1);
    expect(count(versionRestoreSource, 'carriedRevision(error')).toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * THE BUTTON, THE PANEL THAT HANDS IT OVER, AND WHAT NEITHER OF THEM HOLDS - as source text (gotcha G46: no gate and
 * no backend reading can see that a template BINDS a name, and a `:disable` binding dropped is a button that never
 * darkens; a name dropped from the panel's `return { … }` is gotcha G39's `TS18004`).
 *
 * What these counts do NOT prove, here as everywhere else in this repo: that the button is on the screen, that it reads
 * as a button, and that clicking it does what the paragraphs above say. That reading is yours - "Browser evidence is
 * yours, never mine".
 * ------------------------------------------------------------------ */
describe('the button, the panel that hands it over, and what neither of them holds', () => {
  it('the dialog binds the two names once each, and holds no URL and no axios of its own', () => {
    expect(count(historyDialogSource, ':disable="!canRestoreSavedVersion(props.row)"')).toBe(1);
    expect(count(historyDialogSource, '@click="restoreSavedVersion(props.row)"')).toBe(1);
    expect(count(historyDialogSource, '<template v-slot:body-cell-restore="props">')).toBe(1);
    // The rule `useHistory.test.ts` counts for this feature, re-taken on the markup this row grew: no proxy prefix, and
    // no request spelled here.
    expect(count(historyDialogSource, '/api/')).toBe(0);
    expect(count(historyDialogSource, ['from', "'axios'"].join(' '))).toBe(0);
  });

  it('the panel hands the three names up, owns no decision about them, and gained no request of its own', () => {
    expect(count(historyPanelSource, 'useVersionRestore({')).toBe(1);
    // Each of the three names exactly twice in this file: once where the panel takes them from `useVersionRestore`,
    // once in its `return { … }` - the binding `HistoryDialog.vue` reads, and dropping one is gotcha G39's `TS18004`.
    expect(count(historyPanelSource, 'canRestoreSavedVersion')).toBe(2);
    expect(count(historyPanelSource, 'restoreSavedVersion')).toBe(2);
    expect(count(historyPanelSource, 'restoringSavedVersion')).toBe(2);
    // The panel's own request list is unchanged by this row: the ONE history request it always issued, and
    // `restoreSavedVersion` reaches the server through the endpoint module, not from here.
    expect(historyPanelSource).toContain('NoteService.notesHistory(row.id, pageNumber, TABLE_PAGE_SIZE)');
    expect(count(historyPanelSource, 'restoreVersion(')).toBe(0);
  });

  it('the history feature imports neither axios nor the shared client, in the new file or in the two it grew', () => {
    const axiosFrom = ['from', "'axios'"].join(' ');

    for (const source of [versionRestoreSource, historyPanelSource, historyDialogSource]) {
      expect(source).not.toContain(axiosFrom);
      expect(source).not.toContain('../api/client');
    }

    // The one request this row added lives where every other address of this app lives - the note endpoint module under
    // src/api - spelled prefix-free because the shared client joins `baseURL` (decision D16, gotcha G44), and read out
    // of that module's own template literal rather than spelled out here (G36). It is NOT a `const url = …` line
    // either, so the dialog-text sweep of `src/api/client.test.ts` is unchanged by this row.
    expect(noteServiceSource).toContain(['`', '/notes/${noteId}/restoreVersion/${savedVersionId}', '`'].join(''));
    expect(urlLiteralsOf(noteServiceSource).filter((literal) => literal.includes('/' + 'api'))).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * THE LINE BUDGET, measured and named rather than shaved (your ruling of 2026-10-30: AIM under 250 lines, ALLOWED up
 * to 500, and a file that REACHES 500 is REDESIGNED; between the two numbers a file is measured and named in the test
 * that reads it and nothing else is owed). Row 8 grew two files that were already over the 250 aim and added one that
 * is not. Every number in the blocks below is the measurement of the tree it was written on: a re-point is added
 * beside the old ones, never over them.
 * ------------------------------------------------------------------ */
describe('the line budget of row 8, measured against both numbers of the ruling', () => {
  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

  it('the new file is inside the aim (219, 31 of room); the two files this piece grew are now 120 and 92 OVER it - all three inside 500', () => {
    // RE-POINTED 2026-10-30 (item 28, your words "3 (a)" and "4b"): row 8 left these three measured as 196 / 288 / 289,
    // this piece moved all three, and every number below is re-taken off this tree: 219 / 315 / 315. The new file is
    // INSIDE the 250 aim (23 lines grown, 54 of room); the two files this piece grew are 65 OVER it, named not shaved.
    /* 196 -> 219 (+23, `git diff HEAD --numstat` 28 added / 5 removed): the write half of item 28 - `adoptStamp` landing
       the answer's name and moment on the note row this window shows, the new OPTIONAL `refreshRestoreRecord` dep
       (optional: a caller with no History window hands nothing, and the dialog is the only place this write is reached
       today), its destructure, the re-ask of the restore record after the write lands. 31 of room LEFT, 281 short. */
    /* RE-POINTED 2026-11-07 (`R8.3`, the twelve sentences census #4 read): 219 -> 223 (numstat 5 / 1) - one import of
       `../../i18n/messages.ts`, three comment lines naming the keyed fallback, prettier's wrap. `refusalSentence`,
       `adoptStamp`, the dep and the write unmoved. INSIDE THE AIM: 27 lines of room, 277 short. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the console strip): 223 -> 227 - one debug console.log left, the two
       refusal guards RE-CLASSIFIED log -> warn (they report an invalid attempt the path otherwise leaves silent), one
       dated line names the act; 0 behavior moved. INSIDE THE AIM: 23 lines of room, 273 short. */
    expect(lines(versionRestoreSource)).toBe(EXPECTED_LINES['features/history/useVersionRestore.ts']);
    // Inside the 250 aim and short of the 500 redesign line; both rules now read the census value.
    expect(EXPECTED_LINES['features/history/useVersionRestore.ts']).toBeLessThan(250);
    expect(EXPECTED_LINES['features/history/useVersionRestore.ts']).toBeLessThan(500);

    /* 288 -> 315 (+27, 0 removed): the SECOND READ this dialog makes, what ruling 4b owed - the saved-version rows come
       from six postgres triggers and a trigger never sees an HTTP caller, so no row of `note_history` has ever carried
       an author. The 27: the `useRestoreRecord` import and call, the `showNetworkError` dep handed to it rather than
       copied (D26 rule 2), the `void loadRestoreRecord` inside `loadHistory`, the `refreshRestoreRecord` thunk, and the
       four names handed to the dialog; `./useRestoreRecord.ts` is a file of its own rather than growth here. 65 OVER the
       aim, 185 short.
       RE-POINTED 2026-10-31 (item 26 ask 5, your word `ok fix that`): 315 -> 333 (+18: 1 removed, 19 written, all in
       the pager handler `onHistoryPagination` and its comment) - the pager is now refused when it names the page the
       last load answered, measured live as FOUR reads for ONE press of the notes panel's `History` entry
       (`notesHistory/{id}` twice, `notesVersionRestores/{id}` twice), the second of each pair being Quasar echoing a
       pagination change back through `HistoryDialog.vue`'s `@update:pagination`. 83 OVER, 167 short. */
    /* RE-POINTED 2026-11-02 (P5.2 row 1 pin 1 commit 2, ASK 1 and ASK 2 ruled `(a)`): 333 -> 370 (+37, 0 removed) - the
       growth this pin was WARNED ABOUT before a line of it was written. The note half had to gain the `active` column,
       the `selectedHistoryActiveLine` computed and their comments; ./historyActiveWords.ts kept the WORDS out but not a
       column (which belongs to the table's owner) or a computed (which belongs to the owner of the rows and the
       selection it is read off). 120 OVER the aim, 130 short - on the 18-file over-budget list ASK 7 parks as a P6 item,
       not split inside a feature commit (D18). */
    /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 ruled "(b) as recommended" - the over-250 frontend row as its own row with
       the tallest two files, this act landing the HISTORY half alone): 370 -> 250 - 133 lines removed, 13 written, 208
       MOVED OUT to historyPanelColumns.ts (73) and useHistoryTableRoutes.ts (135). A slice-and-carry, not a rewrite:
       regions 58..101 (the `noteHistoryColumns` doc comment and the three-column literal) and 254..342 (the D-13 block,
       `onHistoryPagination`, `selectHistoryRow`, `onRowHistorySelect`, `onHistorySelected`) taken by line range and
       written VERBATIM - only four lines differ: the `ref<QTableColumn[]>([` opener became `return [`, `]);` became
       `];`, plus the two function wrappers. The panel keeps the `ref`, keeps `selectedHistoryEntry` as a dep and still
       returns the four names `HistoryDialog.vue` binds; neither new file issues a request or imports axios, the client
       or a store (types only), which is why the axios sweep of `src/api/client.test.ts` owed only its swept file count
       (103 -> 105) and none of its dialog-text claims. THE PANEL SITS AT EXACTLY THE 250 AIM: 0 OVER, 250 short, off
       the over-budget list. The second tall file this row named, `useNoteNewAndDeleteDialogs.ts` at 412, is NOT cut. */
    /* RE-POINTED 2026-11-07 (`R8.3`, the history tranche): 250 -> 255 - `ref` became `computed` (a header a language
       press cannot rebuild is a header that is not translated), one import line, and the one sentence this file answers
       moved to a dictionary row. 5 OVER the 250 AIM, 245 short - on `scripts/gate.sh`'s named list (D18). */
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP D's leftover sentence, your word "Yes all of it"): 255 -> 259 (numstat 5 / 1)
       - three comment lines naming the keyed sentence and the wrap of the `networkErrorDialogMessage.value =`
       assignment. The `const url = '/api/notesHistory/' + row.id;` line, `refusalSentence` and every request line did
       NOT move. 9 OVER the AIM, 241 short - named, not shaved (D18). */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): 259 -> 256 - four debug console.log
       lines left and one dated line names the act; 0 behavior moved beyond the printing. THE PANEL IS 6 OVER THE AIM,
       still named, still unshaved (D18). */
    expect(lines(historyPanelSource)).toBe(EXPECTED_LINES['features/history/useHistoryPanel.ts']);
    // 6 OVER the 250 aim; both rules now read the census value.
    expect(EXPECTED_LINES['features/history/useHistoryPanel.ts']).toBeGreaterThan(250);
    expect(EXPECTED_LINES['features/history/useHistoryPanel.ts']).toBeLessThan(500);

    /* 289 -> 315 (+26, 0 removed): one line of markup at the top of the note body - the restore record printed IN THE
       OPEN, because your browser pass of 2026-10-22 rejected this dialog's tooltip family twice and then the plain
       hover attribute too - its count span (shown only when more than one event exists), the three names read off the
       panel, and the comment recording that. `FolderHistoryPane.vue` stays the precedent if this dialog reaches 500.
       65 OVER the aim, 185 short. */
    /* RE-POINTED 2026-11-02 (P5.2 row 1 pin 1 commit 2): 315 -> 342 (+27, 0 removed) - the `body-cell-active` slot with
       its comment, the which-moment caption with its comment, the import of the word function, and the two names this
       dialog reads off the panel and returns. The warning given before it was written: dialog and panel were already
       over the aim and pin 1 grows both - which is why the WORDS moved to a file of their own at commit 1. 92 OVER the
       aim, 158 short. */
    /* RE-POINTED 2026-11-06 (P8 row R8.1, the ruling choosing the hand-rolled differ and the ADJACENT pair): 342 -> 419
       (+80 written, 3 removed: the preview card re-wrapped inside the new width-split wrapper, same card and same
       container id). The 80: the `body-cell-diff` slot and comment, the note body's new right-hand split (the preview
       card wrapped so only its WIDTH moves, the `HistoryDiffPane` half beside it) and its comment, the import, the
       component registration, the `useHistoryDiff` destructure and the seven names handed over. The pane is a FILE
       (./HistoryDiffPane.vue, 95 lines), not markup, because of D20's 250-line aim. 169 OVER the aim, 81 short - the
       tallest file in the feature, closest to the 500 line this project redesigns at. */
    /* RE-POINTED 2026-11-06 (R8.1 SHAPE FIX, your word "Do 1", ledger block `p6_r776`): 419 -> 432 (+13, 0 removed) -
       the two comments carrying the ruling (10 above the table half, 3 above the preview half) and, as the only MARKUP,
       the pair of widths: `col-3 -> col-4` and `col-9 -> col-8`, 384 px and 768 px in the measured 1152 px dialog.
       WHY: a 337 px `q-table` inside a 288 px `col-3` - 49 px over its own column - clipped the `Diff` cell by 31 px. */
    /* RE-POINTED 2026-11-07 (`R8.3`, your word "The dialogs are not done, do it"): 432 -> 436 (+4, 0 removed) - one
       import, the two comments carrying the ruling, and the `msg` name this Options-API component must RETURN for its
       markup to read it (G39 / TS18004, as `formatDetailDate` is returned here). The strings themselves - the `History`
       heading, the `Restore` and `Diff` controls, the `Close` shared with five other dialogs (rows `common.history.label`,
       `common.button.restore.label`, `common.button.diff.label`, `common.button.close.label`) - are ASKED and add no
       markup line. `Live` and `Deleted` belong to `historyActiveWords.ts` and `trashLabels.ts`, not to this act. */
    /* RE-POINTED 21 Nov 2026 (`ASK 261` answered VERBATIM "A", F53 - the pager's own `request` event wired): 436 -> 454
       (numstat 18 / 0) - APPEND ONLY, 0 removed, 0 re-wrapped. The 18: ONE template line (`@request="onHistoryRequest"`
       beside the `@update:pagination` it carried), the comment naming the vendor lines this answers
       (`node_modules/quasar/src/components/table/table-pagination.js:92-95` - server-side `setPagination` emits
       `request` and RETURNS - and `:66-77`, its payload), the `onHistoryRequest` function, and ONE returned name. WHY:
       the `rowsNumber` of `ASK 255` moved this table into Quasar's server-side mode and a nav press then made 0 ask -
       `e2e/noteSave.spec.ts` row 13 measured it red twice on 21 Nov (23:26, 23:28), the bar naming `1-50 of 571` over
       the same 50 rows of page 1. 204 OVER the aim, 46 short. */
    /* RE-POINTED 2026-12-18 (review row 5, your ordered word): 454 -> 452 - a SUBTRACTION, the one this block has never
       carried. What left is the whole scoped style block: SEVEN lines (tag, the "Dark mode customization for Vditor"
       comment, the selector, the commented-out #d1d1d1 line, the `--panel-background-color: #2f363d` line, its brace,
       its tag); FIVE comment lines came back recording that the rule stands once in `src/style.css` now and that a
       scoped copy here reached this dialog while the byte-identical copy in `BrowseView.vue` reached 0 element. 0
       behaviour left: the History preview's night panel reads rgb(47,54,61) with the copy and without it (live probe,
       bundled chromium, `colorScheme: 'dark'` at boot, 0 login). 202 OVER the aim, 48 short. */
    expect(lines(historyDialogSource)).toBe(EXPECTED_LINES['features/history/HistoryDialog.vue']);
    // 202 OVER the 250 aim and 48 short of the 500 redesign line; both rules now read the census value.
    expect(EXPECTED_LINES['features/history/HistoryDialog.vue']).toBeGreaterThan(250);
    expect(EXPECTED_LINES['features/history/HistoryDialog.vue']).toBeLessThan(500);
  });
});
