import { describe, expect, it } from 'vitest';

import { changedByName, changedLine, changedMoment } from './changeLabels';
// RE-POINTED 2026-11-07 (`R8.3`, the history tranche): `NO_CHANGE_AUTHOR` and `NO_CHANGE_MOMENT` left this import list,
// because the two consts this file EXPORTED and pinned are GONE. `nobody` and `never` are rows of the dictionary
// (`common.change.noAuthor.label`, `common.change.noMoment.label`); the constants below are this file's own words, so
// the assertions underneath still pin the pair against a fixture and not against the code's own answer. Both languages
// of the two rows are pinned in `src/i18n/messages.test.ts`.
import { msg } from '../../i18n/messages';

const NO_AUTHOR = 'nobody';
const NO_MOMENT = 'never';

/*
 * THE WORDS THEMSELVES, pinned as data (2026-10-30, your word "2 / never ok", docs/P5-PLAN.md section 2 item 28).
 * The claim this file protects is small and it is the whole of it: a row with no author prints `nobody`, a row with no
 * moment prints `never`, and a row with both prints both. Everything that renders this pair - the folder row's hover
 * text, the `Properties` dialog, the note list's cell, the History window's restore line - asks these three functions
 * instead of writing a word of its own, so a change of wording is one edit in one file with these rows telling it what
 * it changed.
 *
 * WHAT IS NOT CLAIMED HERE: that the moments below are what the live database holds. The values are this file's own
 * fixtures, spelled the two ways this application's answers really spell a moment - a `timestamptz` value arriving with
 * an offset (`note.last_changed_at`, which came back live on 2026-10-30 as `2026-10-30T13:11:25.00086Z`) and a naive
 * date-time with no offset (`note_history.create_date`, `2025-04-01T23:29:46.085548`) - because the formatter has to be
 * right on both, which is exactly the difference `features/history/formatHistoryDate.ts` records at its D-18/D-28
 * measurements. The live rows themselves are this piece's browser and psql readings.
 *
 * THE CLOCK THIS FILE IS READ ON matters and is therefore written down: this box runs at UTC+01:00 (read off the
 * running backend's own log timestamps, `2026-10-30T18:56:03.330+01:00`). A `...Z` value prints the LOCAL reading of
 * that instant here, which is why `13:11:25Z` prints `14:11:25`. Move this suite to a box in another zone and these two
 * rows move with it - which is the point of a clock ruling being one ruling (docs/P5-PLAN.md section 3), not of these
 * numbers being magic.
 */
describe('changeLabels - the two words and the line they make', () => {
  it('answers nobody for every spelling of no-name', () => {
    expect(changedByName(null)).toBe(NO_AUTHOR);
    expect(changedByName(undefined)).toBe(NO_AUTHOR);
    expect(changedByName('')).toBe(NO_AUTHOR);
    // A name of blanks is not a name. The backend refuses a write whose credentials name no user (service/CallerLogin),
    // so this arm exists for rows written before that rule existed - which is 12 of the 13 note rows and every folder
    // row this database holds today.
    expect(changedByName('   ')).toBe(NO_AUTHOR);
    // RE-POINTED 2026-11-07 (`R8.3`, the history tranche): the const this line pinned is a dictionary row now, asked at
    // the moment a cell reads it. `en` below is the locale this suite runs in -- the named default -- and the French
    // side is pinned in `src/i18n/messages.test.ts`, where all 37 rows of this tranche are pinned in both languages.
    expect(NO_AUTHOR).toBe(msg('common.change.noAuthor.label'));
  });

  it('hands back a name it was given, trimmed and unchanged', () => {
    expect(changedByName('notenodedemo')).toBe('notenodedemo');
    // The login name is what `service/CallerLogin` reads off the credentials (`preferred_username`, falling back to the
    // token's `sub`), and the database column is varchar(255) - no shortening here, no decoration there.
    expect(changedByName(' notenodedemo ')).toBe('notenodedemo');
    expect(changedByName('a.service.account')).toBe('a.service.account');
  });

  it('answers never for every spelling of no-moment', () => {
    expect(changedMoment(null)).toBe(NO_MOMENT);
    expect(changedMoment(undefined)).toBe(NO_MOMENT);
    expect(changedMoment('')).toBe(NO_MOMENT);
    expect(changedMoment('  ')).toBe(NO_MOMENT);
    // RE-POINTED 2026-11-07 (`R8.3`, the history tranche), the same measurement as the one above it makes for `nobody`.
    expect(NO_MOMENT).toBe(msg('common.change.noMoment.label'));
  });

  it('prints a timestamptz value as the local reading of that instant, to the second', () => {
    // The shape the live answer carried on 2026-10-30 for the version restore your own browser made.
    expect(changedMoment('2026-10-30T13:11:25.00086Z')).toBe('2026-10-30 14:11:25');
    // The same instant spelled with its offset, which is what a mocked answer prints (measured in
    // backend/src/test/.../NoteRestoreHistoryControllerTest: the offset travels as the value carries it).
    expect(changedMoment('2026-10-30T14:11:25.000086+01:00')).toBe('2026-10-30 14:11:25');
  });

  it('prints a naive value as the wall clock it spells, with no shift - the D-28 rule kept', () => {
    // The shape `note_history.create_date` and `note.create_date` answer. A value with no offset is LOCAL wall-clock
    // time in this application (measured at D-18/D-28: shifting it to UTC changed some rows' DAY), and it must print the
    // day and the clock it spells, not the day and the clock of some other zone.
    expect(changedMoment('2025-04-01T23:29:46.085548')).toBe('2025-04-01 23:29:46');
    expect(changedMoment('2025-04-01T00:30:00.085548')).toBe('2025-04-01 00:30:00');
  });

  it('pins what an unparseable value does today, instead of inventing a kinder third behaviour', () => {
    // `formatDetailDate` has no guard on purpose (its own file says why: adding one is a behaviour change riding inside
    // a display change, and docs/P5-PLAN.md section 3 keeps the shipped behaviour). This row is not an approval of the
    // output, it is the pin that stops a display helper from becoming a second formatter by accident - and it is the
    // reason `changedMoment` guards the EMPTY case (which is what real NULL columns produce) and only the empty case.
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
