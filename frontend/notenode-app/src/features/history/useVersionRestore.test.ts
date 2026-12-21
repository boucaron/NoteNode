import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ref } from 'vue';

import { useVersionRestore } from './useVersionRestore';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';
// Vite `?raw` imports, the `src/api/client.test.ts` / `useHistory.test.ts` pattern: no gate can see that a template
// BINDS a name, and a `disable` binding dropped is a button that never darkens.
import historyDialogSource from './HistoryDialog.vue?raw';
import historyPanelSource from './useHistoryPanel?raw';
import versionRestoreSource from './useVersionRestore?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';
import noteServiceSource from '../../api/endpoints/noteService?raw';

/*
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8 - "bring back a saved version of a note, and record who
 * changed it"): the browser half of the version restore, pinned as data. The real `useVersionRestore` is called with a
 * `NoteService` standing in for `../../api/endpoints/noteService` (no axios enters a test outside `src/api` - the rule
 * `src/api/client.test.ts` sweeps), a fake note row, and counters on the two things the panel owns.
 *
 * WHAT IS NOT CLAIMED HERE, and it is the same three facts `useHistory.test.ts` states for this feature. Nothing in this
 * file proves: that the address exists on a running backend (that is a live reading, owed after the restart this row
 * needs), that `public.note_restore` was written and carries a name (a database reading, owed after the SQL file is
 * applied by the owner's hand), or that the button is what a user actually sees and can click (your browser reading,
 * yours alone - section 3 of the plan: "Browser evidence is yours, never mine").
 *
 * WHAT IS PINNED, and each one is a ruling of this row rather than a preference of this file:
 *  - the three dark rules your word "accepted" settled (the text the note already carries / a marked note / one at a
 *    time), and that a dark button makes NO request at all;
 *  - that the counter named is the NOTE row's own (your answer 4: no new counter, and a saved version carries none);
 *  - that the answer's counter is ADOPTED, which is the one rule `src/api/revisionAdoption.ts` owns and this file calls
 *    rather than restates;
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

/** The exact refusal `backend/.../service/RevisionGuard.java` builds for this address - copied as a string on purpose,
 *  because the point of the pin is that the browser shows THAT and not a paraphrase of it. */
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

    // A version restore writes title AND content, so a saved state that differs only in its title is a real write - and
    // the server answers it 200 rather than 204. Pinned here because a rule that compared the text alone would answer
    // "nothing happened" to a restore that changes the title.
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
    // …and the SAME saved version is now dark for a better reason: this write put its text on the row, so the rule
    // about "the text the note already carries" now applies to the row this restore itself produced. Pinned rather than
    // smoothed over, because it is the rule working on the application's own write.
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
    // The point of your answer 4 restated as a check: `NoteHistory` carries no `revision` member at all, so there is
    // nothing here a caller could confuse with the row's counter.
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
    // Adopted from the answer, through `src/api/revisionAdoption.ts` - the one rule, not a copy of it. Without this the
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
      // Named so a reader can see the action word this address supplies to the one guard that writes every refusal.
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
 * THE COUNTER AFTER A REFUSAL -- P5.2 row 1 pin 4 (docs/P5.2-PLAN.md section 10 item 4, ASK 2 ruled `(a)` 2026-11-02):
 * "a refusal changes nothing, so a counter must not move either".
 *
 * THE HALF OF THIS PIN THAT WAS ALREADY SHIPPED, measured before a row of it was written and left where it is:
 * `useVersionRestore.ts` already answers every refusal without touching the row -- the adoption line `:191` sits behind
 * `restoredRowOf` at `:177`, which answers `undefined` for the 204 that wrote nothing and never runs in the `catch` at
 * all. The rows below are therefore the STATEMENT of the rule at this site, and the one thing they can catch is a later
 * edit that patches a row from a failure. The counter half of the nothing-written answer was already pinned above at
 * "nothing was written, so nothing is patched and nothing is re-read", `revision` still 4; it is not pinned twice here.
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
    // The rule itself lives in `../../api/revisionAdoption.ts` and is pinned there. What is pinned here is that this
    // site never hands it the thing it caught (gotcha G48: counted with split, never new RegExp).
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
 * What these counts do NOT prove is what they never prove anywhere else in this repo: that the button is on the screen,
 * that it reads as a button, and that clicking it does what the paragraphs above say it does. That reading is yours -
 * section 3 of docs/P5-PLAN.md: "Browser evidence is yours, never mine".
 * ------------------------------------------------------------------ */
describe('the button, the panel that hands it over, and what neither of them holds', () => {
  it('the dialog binds the two names once each, and holds no URL and no axios of its own', () => {
    expect(count(historyDialogSource, ':disable="!canRestoreSavedVersion(props.row)"')).toBe(1);
    expect(count(historyDialogSource, '@click="restoreSavedVersion(props.row)"')).toBe(1);
    expect(count(historyDialogSource, '<template v-slot:body-cell-restore="props">')).toBe(1);
    // The rule `useHistory.test.ts` counts for this feature, re-taken on the markup this row grew: the proxy prefix is
    // not in this dialog, and no request is spelled here.
    expect(count(historyDialogSource, '/api/')).toBe(0);
    expect(count(historyDialogSource, ['from', "'axios'"].join(' '))).toBe(0);
  });

  it('the panel hands the three names up, owns no decision about them, and gained no request of its own', () => {
    expect(count(historyPanelSource, 'useVersionRestore({')).toBe(1);
    // Each of the three names exactly twice in this file: once where the panel takes them from
    // `useVersionRestore`, once in its `return { … }` - which is the binding `HistoryDialog.vue` reads, and dropping one
    // of them is gotcha G39's `TS18004` (a name the template binds with nothing in scope behind it).
    expect(count(historyPanelSource, 'canRestoreSavedVersion')).toBe(2);
    expect(count(historyPanelSource, 'restoreSavedVersion')).toBe(2);
    expect(count(historyPanelSource, 'restoringSavedVersion')).toBe(2);
    // The panel's own request list is unchanged by this row: it still issues the ONE history request it always issued,
    // and `restoreSavedVersion` reaches the server through the endpoint module, not from here.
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
    // src/api - spelled prefix-free because the shared client joins `baseURL` (decision D16, gotcha G44). G36: read out
    // of that module's own template literal rather than spelled out here. It is NOT a `const url = …` line either, so
    // the seven-occurrence dialog-text sweep of `src/api/client.test.ts` is unchanged by this row.
    expect(noteServiceSource).toContain(['`', '/notes/${noteId}/restoreVersion/${savedVersionId}', '`'].join(''));
    expect(urlLiteralsOf(noteServiceSource).filter((literal) => literal.includes('/' + 'api'))).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * THE LINE BUDGET, measured and named rather than shaved (your ruling of 2026-10-30, docs/P5-PLAN.md section 3: AIM
 * under 250 lines, ALLOWED up to 500, and a file that REACHES 500 is REDESIGNED; between the two numbers a file is
 * measured and named in the test that reads it and nothing else is owed). Row 8 grew two files that were already over
 * the 250 aim and added one that is not.
 * ------------------------------------------------------------------ */
describe('the line budget of row 8, measured against both numbers of the ruling', () => {
  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

  it('the new file is inside the aim (219, 31 of room); the two files this piece grew are now 120 and 92 OVER it - all three inside 500', () => {
    // RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your words "3 (a)" and "4b"). Row 8 left these three
    // measured as 196 / 288 / 289. This piece moved all three, and every number below is re-taken off this tree:
    // 219 / 315 / 315. The new file is still INSIDE the 250 aim - it grew 23 lines and had 54 of room - and the two
    // files this piece grew are 65 OVER the aim, both named rather than shaved.
    /* 196 -> 219 (+23: `git diff HEAD --numstat` for this file reads 28 added, 5 removed). The lines are the write half
       of item 28: the `adoptStamp` call that lands the answer's name and moment on the note row this window is showing,
       the new OPTIONAL `refreshRestoreRecord` dep (optional because a caller that has no History window - and there is
       one: the dialog is the only place this write is reached today - hands nothing), its destructure line, the call that
       re-asks the restore record after the write lands, and the comment blocks naming both rulings. Optional on purpose:
       the alternative was making every caller invent a no-op. 31 lines of room LEFT under the aim, 281 short of the
       redesign line. */
    /* RE-POINTED 2026-11-07 (`R8.3`, the twelve sentences census #4 read -- the owner's word "Finish all the sentences 
       remaining"): 219 -> 223, `git diff --numstat` 5 / 1. The four lines net are ONE new import of 
       `../../i18n/messages.ts`, the three comment lines naming the keyed fallback, and prettier's wrap of the call from 
       one line into three. `refusalSentence`, `adoptStamp`, the optional `refreshRestoreRecord` dep and the write itself 
       did not move. THE FILE IS STILL INSIDE THE AIM: 27 lines of room left, 277 short of the redesign line. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): 223 -> 227 -- one debug
       console.log left `./useVersionRestore.ts` and the two refusal guards' lines were RE-CLASSIFIED log -> warn
       (they report an invalid attempt the path otherwise leaves silent; each carries a two-line justification),
       and one dated line names the act. Net +4 lines of comment for -3 lines of chatter; 0 behavior moved beyond
       the printing. THE FILE IS STILL INSIDE THE AIM: 23 lines of room left, 273 short of the redesign line. */
    expect(lines(versionRestoreSource)).toBe(EXPECTED_LINES['features/history/useVersionRestore.ts']);
    // Inside the 250 aim and short of the 500 redesign line; both rules now read the census value.
    expect(EXPECTED_LINES['features/history/useVersionRestore.ts']).toBeLessThan(250);
    expect(EXPECTED_LINES['features/history/useVersionRestore.ts']).toBeLessThan(500);

    /* 288 -> 315 (+27, 0 removed): the SECOND READ this dialog makes, which is what ruling 4b owed - the saved-version
       rows are written by six postgres triggers and a trigger never sees an HTTP caller, so no row of `note_history`
       has ever carried an author. The lines are the `useRestoreRecord` import, its call and the `showNetworkError` dep
       handed to it rather than copied (D26 rule 2 - the dialog's owner owns that pair), the `void loadRestoreRecord`
       line inside `loadHistory`, the `refreshRestoreRecord` thunk this file builds for the write half, the four names
       picked up and handed to the dialog, and the comments naming which ruling each comes from. `./useRestoreRecord.ts`
       itself is 118 lines - inside the aim - because the read is a file of its own rather than growth of this one.
       65 OVER the aim, 185 short of the redesign line.
       RE-POINTED 2026-10-31 (item 26 ask 5, your word `ok fix that`): 315 -> 333 (+18, 1 line removed and 19 written,
       all of them in the one pager handler `onHistoryPagination` and its comment). What the change is: the pager is now
       refused when it names the page the last load answered - measured live as FOUR reads for ONE press of the notes
       panel's `History` entry (`C:/msys64/tmp/p5_r194_historyOpeners.py`: `notesHistory/{id}` twice and
       `notesVersionRestores/{id}` twice), the second of each pair being Quasar echoing a pagination change back through
       `HistoryDialog.vue`'s `@update:pagination`. 83 OVER the aim, 167 short of the redesign line - carried as a
       measurement, the file not shaved to pass the pin. */
    /* RE-POINTED 2026-11-02 (P5.2 row 1 pin 1 commit 2, docs/P5.2-PLAN.md section 11 - ASK 1 ruled at the ~20:3x stop,
       ASK 2 ruled (a) at the ~20:4x one): 333 -> 370, +37 lines written and 0 removed, and the growth is the cost this
       pin was WARNED ABOUT before a line of it was written, in the plan section named above and again in the commit's own
       message - the note half of this dialog had to gain a column, a computed line and their comments, and the one route
       that kept the WORDS out of this file (./historyActiveWords.ts, the pair of word-pairs both halves read) could not
       keep out the column and the computed, because a column belongs to the table's owner and a computed belongs to the
       owner of the rows and the selection it is read off. The 37 lines are: the `active` column and the comment naming
       the ruling behind it, the `selectedHistoryActiveLine` computed and the comment naming which moment it speaks
       about, the two import lines and the returned name. 120 OVER the aim, 130 short of the redesign line - carried as a
       measurement, the file not shaved to pass the pin, and the file is on the 18-file over-budget list ASK 7 parks as a
       P6 item rather than being split inside a feature commit (D18). */
    /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 ruled "(b) as recommended" - the over-250 frontend row taken as its own
       row with the tallest two files only, and this act lands the HISTORY half of it alone): 370 -> 250, 133 lines
       removed from this file and 13 written into it, 208 lines MOVED OUT to two files of their own -
       historyPanelColumns.ts at 73 lines and useHistoryTableRoutes.ts at 135. The move is a slice-and-carry, not a
       rewrite: the two regions were taken by line range - 58..101, the `noteHistoryColumns` doc comment plus the
       three-column literal, and 254..342, the D-13 block, `onHistoryPagination`, `selectHistoryRow`,
       `onRowHistorySelect`, `onHistorySelected` - and written VERBATIM, same wording, same indentation, same
       punctuation, so only four lines differ from what stood here: the `const noteHistoryColumns = ref<QTableColumn[]>([`
       opener became `return [`, its `]);` became `];`, plus the two function wrappers the new files need. The panel keeps
       the `ref`, keeps `selectedHistoryEntry` (handed in as a dep) and still returns `noteHistoryColumns`,
       `onHistoryPagination`, `onRowHistorySelect` and `onHistorySelected` - `HistoryDialog.vue` was NOT touched and binds
       all four, at its lines 50, 54, 55, 59. Neither new file issues a request or imports axios, the client or a store:
       types only (`quasar`, `vue`, `NoteHistory`, `HistoryPreview`, `PaginationPayload`), which is why the axios sweep of
       `src/api/client.test.ts` owed only its swept file count moved 103 -> 105 and none of its six dialog-text claims.
       THE PANEL NOW SITS AT EXACTLY THE 250 AIM: 0 OVER it, 250 short of the 500 redesign line - stated plainly rather
       than dressed up, and the file is no longer on the over-budget list. The 370 above stands exactly as written: it
       was the true measurement of the tree it was written on, and a re-point is added beside the old ones, never over
       them. The second tall file this row named, `src/features/note/useNoteNewAndDeleteDialogs.ts` at 412, is NOT cut
       in this act - its re-point cost (at least five pinned text claims across two committed test files, plus this
       swept file count again) is named in docs/P6-PLAN.md section 18 and waits for the owner's word. */
    /* RE-POINTED 2026-11-07 (`R8.3`, the history tranche): 250 -> 255. `ref` became `computed` (a header a language
       press cannot rebuild is a header that is not translated), one import line arrived with it, and the one sentence
       this file answers moved out to a dictionary row -- 5 lines, all of them comments naming those three changes.
       THE PANEL IS 5 OVER THE 250 AIM now, 245 short of the 500 redesign line, and it is on `scripts/gate.sh`'s named
       list rather than being shaved inside a copy commit (D18). The 250 and the 370 above it stand exactly as written. */
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP D's leftover sentence, the owner's word "Yes all of it"): 255 -> 259. 
       `git diff --numstat` reads 5 / 1 for `useHistoryPanel.ts` -- the four lines net are THREE comment lines naming the
       keyed sentence and the wrap of the assignment from one line into two (`networkErrorDialogMessage.value =` / the
       composition). The `const url = '/api/notesHistory/' + row.id;` line did NOT move, `refusalSentence` did not move,
       and no request line moved. THE PANEL IS 9 OVER THE 250 AIM now, 241 short of the 500 redesign line -- named and not
       shaved, still on `scripts/gate.sh`'s named list (D18). The 250, the 370 and the 255 above stand exactly as written. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): 259 -> 256 -- four debug
       console.log lines left `./useHistoryPanel.ts` and one dated line names the act; 0 behavior moved beyond
       the printing. THE PANEL IS 6 OVER THE 250 AIM now, still named, still unshaved (D18); the 259 / 9 / 241
       above stand as the measurement of the tree they were written on. */
    expect(lines(historyPanelSource)).toBe(EXPECTED_LINES['features/history/useHistoryPanel.ts']);
    // 6 OVER the 250 aim; both rules now read the census value.
    expect(EXPECTED_LINES['features/history/useHistoryPanel.ts']).toBeGreaterThan(250);
    expect(EXPECTED_LINES['features/history/useHistoryPanel.ts']).toBeLessThan(500);

    /* 289 -> 315 (+26, 0 removed): one line of markup at the top of the note body - the restore record printed IN THE
       OPEN, because your own browser pass of 2026-10-22 rejected this dialog's tooltip family twice and then rejected
       the plain hover attribute too - its count span, shown only when more than one event exists, the three names it
       reads off the panel, and the comment block that records all of that. `FolderHistoryPane.vue` is still the
       precedent for what happens if this dialog ever reaches 500: a body splits out into a file of its own. 65 OVER the
       aim, 185 short of the redesign line. */
    /* RE-POINTED 2026-11-02 (P5.2 row 1 pin 1 commit 2): 315 -> 342, +27 written and 0 removed. The 27 are the
       `body-cell-active` slot with its comment, the which-moment caption line with its comment, the import of the word
       function and the two names this dialog now reads off the panel and returns. The same warning was given before it
       was written: this dialog and its panel were already over the aim, and pin 1 grows both - which is exactly why the
       WORDS moved to a file of their own at commit 1 rather than being copied into each half. 92 OVER the aim, 158 short
       of the redesign line. `FolderHistoryPane.vue` remains the precedent for what happens if this dialog ever reaches
       500: a body splits out into a file of its own. */
    /* RE-POINTED 2026-11-06 (P8 row R8.1, docs/P8-PLAN.md sections 2, 10 and 11, the owner's ruling choosing the
       hand-rolled differ and the ADJACENT pair): 342 -> 419, +80 written and 3 removed (the 3 are the preview card's own
       lines, re-wrapped inside the new width-split wrapper - the card and its container id are the same lines they were).
       The 80 are the `body-cell-diff` slot with its comment, the note body's new right-hand split (the preview's own
       card, wrapped so only its WIDTH moves, and the `HistoryDiffPane` half beside it) with its comment, the new import,
       the new component registration, the `useHistoryDiff` destructure and the seven names this dialog now hands over,
       the last of them the un-press of the pane's own Close. The pane is a FILE (./HistoryDiffPane.vue, 95 lines) and not
       more markup here because of decision D20's 250-line aim - the precedent is `FolderHistoryPane.vue` above, and the
       two files behind it sit inside the same aim (./historyDiff.ts 228 lines, ./useHistoryDiff.ts 148). 169 OVER the
       aim, 81 short of the redesign line - carried as a measurement rather than dressed up, and this dialog is now the
       tallest file in this feature and the closest thing to the 500 line this project redesigns at. The two numbers
       above stand exactly as written: each was the true measurement of the tree it was written on, and a re-point is
       added beside the old ones, never over them. */
    /* RE-POINTED 2026-11-06 (P8 row R8.1 SHAPE FIX, the owner's word "Do 1" on the read-only browser reading recorded
       in ledger block `p6_r776`): 419 -> 432, +13 lines written and 0 removed. The 13 are the two comments that carry
       the ruling (10 above the table half, 3 above the preview half); the only MARKUP that changes is the pair of
       widths itself -- the table half `col-3 -> col-4` and the preview half `col-9 -> col-8`, which is 384 px and
       768 px in the owner's measured 1152 px dialog. WHY: that reading answered a 337 px `q-table` inside a 288 px
       `col-3` -- 49 px over its own column -- with the `Diff` cell clipped by 31 px. The three numbers below are that
       file's own measurement today; the block above this one stands exactly as written. */
    /* RE-POINTED 2026-11-07 (`R8.3`, the owner's word "The dialogs are not done, do it"): 432 -> 436, +4 lines written
       and 0 removed: one import line, the two comment lines that carry the ruling, and the `msg` name this Options-API
       component must RETURN for its markup to read it (gotcha G39 / TS18004, the same reason `formatDetailDate` is
       returned here). The strings themselves -- this dialog's `History` heading, its `Restore` and `Diff` controls and
       the `Close` it shares with five other dialogs (rows `common.history.label`, `common.button.restore.label`,
       `common.button.diff.label`, `common.button.close.label` in `src/i18n/messages.ts`) -- are ASKED and add no markup
       line here. No line was deleted and no line re-wrapped: prettier left this file's formatting alone. `Live` and
       `Deleted` are NOT part of this act -- they belong to
       `features/history/historyActiveWords.ts` and `features/trash/trashLabels.ts`, which group B owns. */
    /* RE-POINTED 21 Nov 2026 (`ASK 261` answered VERBATIM "A", F53 -- the pager's own `request` event wired): 436 ->
       454, `git diff --numstat` 18 / 0 -- APPEND ONLY, 0 line removed and 0 line re-wrapped, prettier left the file's
       formatting alone. What the 18 are: ONE template line (`@request="onHistoryRequest"` beside the `@update:pagination`
       it already carried), the comment naming the vendor lines this answers
       (`node_modules/quasar/src/components/table/table-pagination.js:92-95` -- server-side `setPagination` emits
       `request` and RETURNS, and `:66-77` -- the payload of that event), the `onHistoryRequest` function itself, and the
       ONE name added to what this Options-API component returns (G39 / TS18004 again). WHY IT HAD TO BE WRITTEN: the
       `rowsNumber` field of `ASK 255` (sec 59) moved this table into Quasar's server-side mode, and a nav press then
       made 0 ask -- `e2e/noteSave.spec.ts` row 13 measured it red twice on 21 Nov (23:26 and 23:28), the bottom bar
       naming `1-50 of 571` over the same 50 rows of page 1. The file now stands 204 lines OVER the 250-line aim and 46
       short of the 500-line redesign line, carried as a measurement. The 436 / 186 / 64 above and every older pair in
       this block stand exactly as those acts recorded them. */
    /* RE-POINTED 2026-12-18 (review row 5, the owner's ordered word): 454 -> 452, and this is a SUBTRACTION -- the one
    this block has never carried. What left this dialog is its whole scoped style block: SEVEN lines (the opening tag,
    the "Dark mode customization for Vditor" comment, the selector, the commented-out #d1d1d1 line, the
    `--panel-background-color: #2f363d` line, its closing brace, the closing tag), and FIVE comment lines came back in
    its place recording that the rule stands once in `src/style.css` now and that a scoped copy here reached this
    dialog while the byte-identical copy in `BrowseView.vue` reached 0 element. 0 behaviour left this file: the History
    preview's night panel reads rgb(47,54,61) with the copy and rgb(47,54,61) without it (live probe, bundled
    chromium, `colorScheme: 'dark'` at context boot, 0 login, scratch runners under /c/msys64/Downloads named nn_w2).
    The file now stands 202 lines OVER the 250-line aim and 48 short of the 500-line redesign line. The 454 / 204 / 46
    below and every older pair above it stand exactly as those acts recorded them. */
    expect(lines(historyDialogSource)).toBe(EXPECTED_LINES['features/history/HistoryDialog.vue']);
    // 202 OVER the 250 aim and 48 short of the 500 redesign line; both rules now read the census value.
    expect(EXPECTED_LINES['features/history/HistoryDialog.vue']).toBeGreaterThan(250);
    expect(EXPECTED_LINES['features/history/HistoryDialog.vue']).toBeLessThan(500);
  });
});
