import { describe, expect, it } from 'vitest';

import { changedByName, changedLine, changedMoment } from './changeLabels';
// RE-POINTED 2026-11-07 (`R8.3`, the history tranche): the consts this file EXPORTED, `NO_CHANGE_AUTHOR` and
// `NO_CHANGE_MOMENT`, are GONE - `nobody` and `never` are dictionary rows (`common.change.noAuthor.label`,
// `common.change.noMoment.label`) now. The consts below are this file's own words, so the assertions below pin the pair
// against a fixture and not against the code's own answer; both languages of those rows are pinned in
// `src/i18n/messages.test.ts`.
import { msg } from '../../i18n/messages';

const NO_AUTHOR = 'nobody';
const NO_MOMENT = 'never';

/*
 * THE WORDS THEMSELVES, pinned as data (2026-10-30, the owner's "2 / never ok", docs/P5-PLAN.md section 2 item 28).
 * The claim this file protects is small and it is the whole of it: a row with no author prints `nobody`, a row with no
 * moment prints `never`, and a row with both prints both. The four renderers of this pair - the folder row's hover
 * text, the `Properties` dialog, the note list's cell, the History window's restore line - ask these three functions,
 * so a change of wording is one edit in one file.
 *
 * WHAT IS NOT CLAIMED HERE: that the moments below are what the live database holds. They are this file's own fixtures,
 * one per spelling a real answer uses - the offset `timestamptz` of `note.last_changed_at`, the naive date-time of
 * `note_history.create_date` - because the formatter has to be right on both, which is the difference
 * `features/history/formatHistoryDate.ts` records at its D-18/D-28 measurements.
 *
 * THE CLOCK THIS FILE IS READ ON: UTC+01:00 (the backend's own log timestamps read `2026-10-30T18:56:03.330+01:00`), so
 * a `...Z` value prints the LOCAL reading of that instant and `13:11:25Z` prints `14:11:25`. Another zone moves those
 * two rows with it - the point of a clock ruling being one ruling (docs/P5-PLAN.md section 3), not magic numbers.
 */
describe('changeLabels - the two words and the line they make', () => {
  it('answers nobody for every spelling of no-name', () => {
    expect(changedByName(null)).toBe(NO_AUTHOR);
    expect(changedByName(undefined)).toBe(NO_AUTHOR);
    expect(changedByName('')).toBe(NO_AUTHOR);
    // A name of blanks is not a name. `service/CallerLogin` refuses a write naming no user, so this arm covers the rows
    // written before that rule (measured 2026-10-30: 12 of 13 note rows, every folder row).
    expect(changedByName('   ')).toBe(NO_AUTHOR);
    // RE-POINTED 2026-11-07 (`R8.3`): a dictionary row now. `en` is this suite's locale, the named default; the French
    // side is pinned in `src/i18n/messages.test.ts`.
    expect(NO_AUTHOR).toBe(msg('common.change.noAuthor.label'));
  });

  it('hands back a name it was given, trimmed and unchanged', () => {
    expect(changedByName('notenodedemo')).toBe('notenodedemo');
    // `service/CallerLogin` reads the name off the credentials (`preferred_username`, else the token's `sub`); the
    // column is varchar(255) - no shortening here, no decoration there.
    expect(changedByName(' notenodedemo ')).toBe('notenodedemo');
    expect(changedByName('a.service.account')).toBe('a.service.account');
  });

  it('answers never for every spelling of no-moment', () => {
    expect(changedMoment(null)).toBe(NO_MOMENT);
    expect(changedMoment(undefined)).toBe(NO_MOMENT);
    expect(changedMoment('')).toBe(NO_MOMENT);
    expect(changedMoment('  ')).toBe(NO_MOMENT);
    // RE-POINTED 2026-11-07 (`R8.3`): the same measurement as the one above, for `never`.
    expect(NO_MOMENT).toBe(msg('common.change.noMoment.label'));
  });

  it('prints a timestamptz value as the local reading of that instant, to the second', () => {
    // The live answer's shape on 2026-10-30, from a browser-made version restore.
    expect(changedMoment('2026-10-30T13:11:25.00086Z')).toBe('2026-10-30 14:11:25');
    // The same instant with its offset, what a mocked answer prints (`NoteRestoreHistoryControllerTest`: the offset
    // travels as the value carries it).
    expect(changedMoment('2026-10-30T14:11:25.000086+01:00')).toBe('2026-10-30 14:11:25');
  });

  it('prints a naive value as the wall clock it spells, with no shift - the D-28 rule kept', () => {
    // The shape `note_history.create_date` and `note.create_date` answer. No offset means LOCAL wall-clock time here
    // (measured at D-18/D-28: shifting it to UTC changed some rows' DAY), so the day and clock printed are the ones the
    // value spells.
    expect(changedMoment('2025-04-01T23:29:46.085548')).toBe('2025-04-01 23:29:46');
    expect(changedMoment('2025-04-01T00:30:00.085548')).toBe('2025-04-01 00:30:00');
  });

  it('pins what an unparseable value does today, instead of inventing a kinder third behaviour', () => {
    // `formatDetailDate` has no guard on purpose: adding one is a behaviour change riding inside a display change, and
    // docs/P5-PLAN.md section 3 keeps the shipped behaviour. No approval of the output here - the pin stops a display
    // helper becoming a second formatter by accident, and it is why `changedMoment` guards the EMPTY case (what NULL
    // columns produce) and only that case.
    expect(changedMoment('not a moment at all')).toBe('NaN-NaN-NaN NaN:NaN:NaN');
  });

  it('makes one line out of the pair, with the separator it uses named', () => {
    expect(changedLine({ lastChangedBy: 'notenodedemo', lastChangedAt: '2026-10-30T13:11:25.00086Z' })).toBe(
      'notenodedemo \u00b7 2026-10-30 14:11:25',
    );
    expect(changedLine({})).toBe('nobody \u00b7 never');
    expect(changedLine({ lastChangedBy: 'notenodedemo' })).toBe('notenodedemo \u00b7 never');
    expect(changedLine({ lastChangedAt: '2025-04-01T23:29:46.085548' })).toBe('nobody \u00b7 2025-04-01 23:29:46');
  });
});
