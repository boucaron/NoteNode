/*
 * THE SPLIT, and what it did NOT change (your word "Split it" of 2026-10-31; docs/P5-PLAN.md section 5, ask 17's
 * neighbour, `useMenu.test.ts` at 757 lines).
 *
 * 757 lines is the biggest file of any kind this plan names as an open. It is a TEST file, so it breaches neither the
 * 250-line aim (D20) nor the 500-line redesign line - both of which this project rules on non-test source - and it was
 * split anyway, along the three describes it already held, because each one asks a different question of the same
 * model and the file had grown across four re-points without ever being shed:
 *
 *   `useMenu.test.ts`             the shape census - 6 groups, 27 entries, 27 tooltips, 26 caller thunks, the Session
 *                                 entry (6 rows)   - THIS FILE, its name kept on purpose: six shipped comments in
 *                                                 `menuGroups.ts`, `menuGroupsScreenAndSession.ts`, `useMenu.ts`,
 *                                                 `deletedSelection.test.ts` and `useBrowseComposition.test.ts` name
 *                                                 this file for exactly the rows that live here
 *   `useMenuGreyouts.test.ts`     ask 29's nine `disable` thunks, over a seeded selection (9 rows)
 *   `useMenuProperties.test.ts`   item 28's two `Properties` entries, and the measurement of the file they were added
 *                                 to (3 rows)
 *   `menuTestFixtures.ts`         the shared harness - the pinned entry list, the model reader, the window stub, the
 *                                 seeded rows, the nine greyed names. NO test lives there: vitest collects only files
 *                                 named `X.test.ts`, so a needle cannot hide in it.
 *
 * WHAT TRAVELS IS MEASURED, not asserted: 1 test file / 18 tests went in, 3 test files / 18 tests came out, both read
 * from `vitest run` at this close. Every `it`, every `expect` and every counted needle was carried out of its own line
 * range untouched; nothing was added, merged or dropped, and 6 + 9 + 3 = 18 on both sides. The only lines re-typed are
 * this comment, each file's imports, and the seeding helper - which the old file declared TWICE (once per describe,
 * byte-identical) and which now lives once, in the harness.
 */

/*
 * P4.1 — the menu model moved out of Browse.vue into src/features/ui/useMenu.ts.
 *
 * This is a preservation test, not a design test: it pins the EXACT 19 entries Browse.vue used to build
 * (group, label, icon, tooltip) in order, and it pins which handler each entry's command calls. Two
 * failure modes it exists to catch:
 *   - an entry or a tooltip dropped by the move (walk step 22 requires 19/19 tooltips in the desktop bar
 *     AND in the mobile drawer, and `MenuList.vue` renders a tooltip only when the field is present);
 *   - an entry re-wired to the wrong handler while the thunks were being rewritten.
 * Neither is visible to typecheck, lint or build.
 *
 * **Behind the facts as of 2026-10-30 (FIFTH re-point, docs/P5-PLAN.md section 2 item 26 - the folder move): the array
 * is 27 entries in 6 groups now, and `MenuHandlers` carries 26 members.** The 27th entry is the `Node` group's `Move`,
 * LAST in its group for the same standing reason as every entry before it, the folder twin of the `Note` group's `Move`
 * entry, same icon (`move`), same grey-out family (`folderActionBlocked` - your answer 6: a folder the delete marked
 * does not MOVE), no shortcut, no tooltip missing. It is a CALLER THUNK like the 26 above it: `handleMoveFolder` lives,
 * new, at `src/features/move/useMoveFolderDialog.ts` (your answer 4), reached from this menu only; its grey-out joins
 * `GREYED_ENTRIES` below as the NINTH, and 2026-10-31 scopes it: the dark entry is the refusal THIS file writes.
 *
 * **Behind the facts as of 2026-10-30 (fourth re-point): the array was 26 entries in 6 groups at that stop.** The 24 the next
 * paragraph counts are joined by the two `Properties` entries docs/P5-PLAN.md section 2 item 28 asked for on your word
 * "1 both" - one in the `Node` group, one in the `Note` group, each LAST in its group (the standing position rule this
 * file has followed since `Log out`), each calling its own thunk of `MenuHandlers` (25 members at that stop, 26 today), each with a
 * tooltip and no shortcut, and NEITHER carrying a grey-out: your answer to this stop's question was (a), "always live",
 * because every dark entry of these two groups guards a WRITE and reading a row is not one. That ruling is pinned in
 * its own describe at the end of this file, not left to this paragraph.
 *
 * **Behind the facts as of 2026-10-26 (second re-point, the trash), corrected here rather than left standing:** the
 * array is 24 entries in 6 groups, not 19 in 5, not the 20 the `Log out` entry made it, not the 21 the `Node` group's
 * `History` entry made it and not the 22 the `Note` group's `History` entry made it. Five entries arrived in three
 * working days: the Session group's `Log out` (added on your word so a logged-in caller has a way to end the session
 * from inside the application), the `Node` group's `History` (the folder-history read side, Piece B), the `Note`
 * group's `History` (the same read side's other half, added on your word so the two panels are reached the same way),
 * and the two `Trash` entries (2026-10-26, one per group, ruling (f) of `docs/P5-PLAN.md` item 21 - your words "I would
 * put it a link in the node and note menus"), which item 22 changed on your word of 2026-10-27 into the two `Restore`
 * entries pinned below - same 24 entries, same two positions, different label, different icon, different handler and a
 * guard they were not allowed to have while the dialog they opened listed everything itself. Every number that was written for 19 was re-pointed to 20, then to 21,
 * then to 22, then to 24 here, and to 27 / 26 at item 26 of 2026-10-30 (the `Node` group's `Move` entry); nothing was
 * softened.
 *
 * HOW THE SESSION ENTRY IS PINED, and why it is not pinned like the other 26: `EXPECTED` below stays the list of
 * CALLER THUNKS - 26 entries, each naming a `MenuHandlers` member - because `useMenu(handlers)` receives exactly
 * those 26. The 27th entry is pinned in its own constant, because its command is not a caller thunk at all: it reaches
 * `useSessionStore()` inside `useMenu()` (the reasons are written in `useMenu.ts`'s header - the caller that would
 * have supplied it sits at its file-size budget, and the action belongs to the session store). So this file pins the
 * entry the same way it pins every other one - group, label, icon, tooltip, and its position in the order - plus the
 * two things that are specific to it: that it calls NO caller handler, and that calling it navigates the browser to
 * the backend logout address.
 *
 * **2026-10-25, Piece B - the 20th caller thunk, and where its guard lives.** `History` sits in the `Node` group at
 * its END, for the reason `menuGroups.ts` writes down (a new entry goes at the end of a group, where no older pin or
 * shortcut has to move), and it is the first entry in this file whose GUARD is not in the menu or in the caller that
 * supplies its thunk: it is `src/features/history/useHistory.ts`'s `showFolderHistory`, which opens nothing when the
 * tree has no selection. This file pins that the entry calls the caller's `nodeHistory` thunk and nothing else; the
 * "nothing selected opens nothing" half is pinned in `src/features/history/useHistory.test.ts`.
 *
 * ONE THING THIS FILE SETS UP THAT THE OLD ONE DID NOT: `useMenu()` now reaches a Pinia store, so every test here
 * installs a Pinia first, and the one thing that store touches - `window.location.href` - is replaced by a hand-written
 * STUB object on `globalThis`. It is a stub, not a browser: `vitest.config.ts` runs `environment: 'node'`, there is no
 * window here, nothing is navigated, no page is loaded and no browser evidence is claimed or produced.
 *
 * **ASK 29 (your word of 2026-10-28) adds a SECOND thing the stores are asked for, and the last describe block below
 * pins it.** `useMenu()` now also reads `treeStore`, `notesStore` and `editorStore` to answer four grey-out questions,
 * and eight entries of the 24 carry a `disable` thunk that answers them ("...click on delete should not raise the
 * confirmation dialog ... just disable the menu entry, and same job for the node delete menu entry"). The 24 entries,
 * their order, their labels, their icons, their tooltips and the handler each one calls are UNCHANGED by that - which
 * is what the four tests above this new block are for, and why they were not softened: a grey-out is an added field on
 * an entry, not a change to what the entry is or to where it sits. What the greying LOOKS like on a screen is a browser
 * reading, and none has been taken.
 *
 * **RE-POINTED 2026-11-06 (P8 row `R8.2` half 1, the single-note Markdown export): the census is 28 entries in 6 groups
 * and the caller thunks are still 26.** What joined is one entry of the `Edit` group - `Export Note`, last in its group -
 * and what did NOT join is a `MenuHandlers` member: its command is the SECOND command `useMenu()` builds for itself, the
 * `sessionLogout` shape, handed down through `menuGroups.ts` to the array file that owns the entry. That is why this file
 * reads the caller thunks through `callerEntries()` now: `Log out` sits at the tail of the flattened array, where an index
 * could not be wrong, while `Export Note` sits inside the `Edit` group, where one would be. Two tests were added below -
 * the wiring of the new entry, pinned off the two source files it lives in, and the flag's OFF state, which answers the
 * 27 entries this file counted before. The export's own behaviour (the file name, the body, the refusal) is pinned in
 * `src/features/export/markdownExport.test.ts`, not here: this file pins the MENU.
 *
 * **RE-POINTED THE SAME DAY A THIRD TIME (2026-11-06, `R8.2`'S FRONTEND HALF, the owner's naming of this stop: "one new
 * menu entry \"Export Folder\" LAST IN THE Node group ... with no grey-out").** The census is 29 entries in 6 groups and
 * the caller thunks are STILL 26: what joined is one entry of the `Node` group and what did NOT join is a
 * `MenuHandlers` member - `Export Folder` is the THIRD command `useMenu()` builds for itself, so it joins
 * `MENU_OWNED_ENTRIES` in the harness rather than `EXPECTED` here, and `callerEntries()` now filters THREE rows out of the
 * flattened model instead of two. Because the new entry sits at the END OF THE `Node` GROUP, every index of `EXPECTED`
 * from 8 onward is one further from the row the model holds it in front of: the two seams this test names below are
 * re-taken (caller 7 `Node` / `Move` then the new entry, caller 8 `Note` / `New`; and caller 15 `Note` / `Properties` then
 * `Export Note`, caller 16 `Edit` / `Cut Note`), and the group that follows `Note` in the model moved from `flat[17]` to
 * `flat[18]`. The flag rows moved too, and honestly rather than quietly: this file now stubs BOTH keys to read the 27 the
 * model was before `R8.2` touched it, and a second row pins each key switching ITS OWN entry and not the other one's.
 *
 * **MOVED THE SAME DAY, ON THE OWNER'S WORD, VERBATIM: "Put the export in the Note menu".** The entry is last in the
 * `Note` group now, not the `Edit` one, so the seam the order test inserts at moved from index 19 to index 16 and the
 * source needles of the wiring test moved from `menuGroupsScreenAndSession.ts` to `menuGroups.ts`. The 28 entries, the 26
 * caller thunks and the flag's OFF answer of 27 are UNCHANGED by the move - what changed is where one entry sits and
 * which file draws it, which is exactly what the two tests below are for.
 *
 * **RE-POINTED 2026-11-07 (P8 row `R8.3` STAGE C -- the language switch, the owner's word "add a language menu entry in
 * the frontend so I can change it easily").** The census is 30 entries in 6 groups and the caller thunks are STILL 26.
 * What joined is `View` / `Language`: the FOURTH entry whose command is not a caller thunk, and the FIRST of the four
 * whose command is written in the file that owns the entry -- `menuGroupsScreenAndSession.ts` calls
 * `src/i18n/locale.ts`'s `setAppLocale` directly, because no store is involved and no command needs to travel the
 * `sessionLogout` route. Because it sits in the MIDDLE of the model (last in `View`, with `Help` and `Session` after
 * it), the order test splits a FOURTH pair of `EXPECTED` slices, and the flag rows move 27 -> 28 and 28 -> 29: a
 * language switch is behind NEITHER export key. A FIFTH census test joins below, and it is the one entry of these four
 * this harness CAN press -- the two exports need a `document` and Quasar's `Notify` (G49), while the switch needs only
 * the locale's own state, which `msg` reads at call time. So the press is pinned on the state moving and on a re-built
 * model answering French, this entry's own French label included. What stays unpinned here is the storage half:
 * `environment: 'node'` has no `localStorage` to press against, and `src/i18n/locale.test.ts` /
 * `src/i18n/messages.test.ts` pin that half with a fake handle.
 *
 * **RE-POINTED THE SAME DAY A SECOND TIME (2026-11-07, `R8.3` GERMAN -- the owner's answer to this act's control
 * question, verbatim: "I don't want a cycle, I want to have each language selectable").** The census is **32** entries in
 * 6 groups and the caller thunks are STILL 26. What left the census is ONE entry and what joined it is THREE: the
 * `View` / `Language` toggle became `View` / `English`, `View` / `Français` and `View` / `Deutsch`, so the menu-owned list
 * in `./menuTestFixtures.ts` answers SIX and every index from 24 onward of `EXPECTED` is three further from the model row
 * it names. The flag rows move 28 -> 30 and 29 -> 31 for the same reason they moved before: a language entry is behind
 * NEITHER export key. The press test below is re-taken rather than replaced in spirit: it now presses GERMAN, because
 * German is the language this act added, and it pins a second press answering FRENCH -- the proof that three selectable
 * languages are three PICKS and not a cycle in disguise.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { Quasar } from 'quasar';

import { currentAppLocale, setAppLocale } from '../../i18n/locale';

// The two files the new entry is split across, read as text: the wiring of a command `useMenu()` owns cannot be pinned
// by pressing it in this harness (the download half needs a `document`, which `vitest.config.ts`'s `environment: 'node'`
// does not have - G49 is the same reason `quasar`'s `Notify` is faked elsewhere in this family), so the needle is counted
// where it lives, the way `src/flags.test.ts` counts the flag reads and `useBrowseTreeWiring.test.ts` counts imports.
import useMenuSource from './useMenu?raw';
import menuGroupsSource from './menuGroups?raw';
import screenAndSessionSource from './menuGroupsScreenAndSession?raw';

import {
  EXPORT_ENTRY,
  EXPORT_FOLDER_ENTRY,
  EXPECTED,
  HANDLER_NAMES,
  LANGUAGE_DE_ENTRY,
  LANGUAGE_EN_ENTRY,
  LANGUAGE_ENTRY,
  LANGUAGE_FR_ENTRY,
  SESSION_ENTRY,
  callerEntries,
  flatten,
  installWindowStub,
} from './menuTestFixtures';

describe('useMenu (P4.1)', () => {
  // useMenu() reaches the session store for its 27th entry, so every test below needs a Pinia and a window to write
  // to. Fresh on every test, so no test inherits another one's recorded navigation.
  beforeEach(() => {
    setActivePinia(createPinia());
    installWindowStub();
  });

  it('keeps the 6 groups in the order they are built (five from Browse.vue, plus Session)', () => {
    const { groups } = flatten();

    expect(groups).toEqual(['Node', 'Note', 'Edit', 'View', 'Help', 'Session']);
  });

  it('keeps all 30 entries (RE-POINTED 2026-11-06 by `R8.2` half 1: 27 became 28; RE-POINTED the same day by its frontend half: 28 became 29; RE-POINTED 2026-11-07 by `R8.3` STAGE C: 29 became 30; RE-POINTED THE SAME DAY BY `R8.3` GERMAN: 30 became 32 -- one toggle out, three language entries in), each with its label, icon and tooltip, in order', () => {
    const { flat } = flatten();

    // `Export Note` joins its group AT ITS END, which is INSIDE the flattened array rather than at its tail the way
    // `Session` / `Log out` is - so the insertion point is pinned before it is used.
    // RE-POINTED the same day it was written, on the owner's word "Put the export in the Note menu": the entry moved from
    // the `Edit` group to the `Note` group, so the pinned seam moved with it - index 15 is now the last caller entry of
    // `Note` (`Properties`) and 16 the first of `Edit` (`Cut Note`). Both seams named below rather than trusted.
    // RE-POINTED THE SAME DAY A SECOND TIME, by `R8.2`'s frontend half: a THIRD seam joins, and it is the one this file
    // never had to look at before - `EXPECTED` is the CALLER-THUNK list and `Export Folder` is not a caller thunk, so the
    // row that moved is not a row of this list but the seam it is inserted before. Caller 7 is the last `Node` entry
    // (`Move`) and caller 8 the first `Note` entry (`New`): `Export Folder` sits between them in the MODEL, which is why
    // every index from 8 onward is now one further from the model row it belongs to, and why all six seams are named below.
    expect(EXPECTED[7]!.group, 'the last caller entry of the Node group').toBe('Node');
    expect(EXPECTED[7]!.label).toBe('Move');
    expect(EXPECTED[8]!.group, 'the first caller entry of the Note group').toBe('Note');
    expect(EXPECTED[15]!.group).toBe('Note');
    expect(EXPECTED[15]!.label).toBe('Properties');
    expect(EXPECTED[16]!.group).toBe('Edit');

    // THE FOURTH SEAM (RE-POINTED 2026-11-07, `R8.3` STAGE C). `View` / `Language` is not a caller thunk either, so the
    // composition splits `View` from `Help` rather than running the two together: caller 23 (`Night Mode`) is the last
    // caller entry of `View` and the row the new entry is appended after, and caller 24 (`Documentation`) is what the
    // model holds after it. Both named, the way the three older seams are named.
    expect(EXPECTED[23]!.group, 'the last caller entry of the View group').toBe('View');
    expect(EXPECTED[23]!.label).toBe('Night Mode');
    expect(EXPECTED[24]!.group, 'the first caller entry of the Help group').toBe('Help');

    // RE-POINTED 2026-11-07 (`R8.3` GERMAN): the seam is unchanged in KIND and changed in NUMBER. `View` / `Night Mode`
    // is still the last CALLER entry of `View` and the row the language entries are appended after; what is appended is
    // now THREE rows instead of one, so every index of the model from here onward sits three further from the caller
    // index that names it, which is what this file's `EXPECTED` slices keep straight below.
    expect(flat.length).toBe(32);
    expect(flat.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip }))).toEqual([
      ...EXPECTED.slice(0, 8).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      EXPORT_FOLDER_ENTRY,
      ...EXPECTED.slice(8, 16).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      EXPORT_ENTRY,
      ...EXPECTED.slice(16, 24).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      LANGUAGE_EN_ENTRY,
      LANGUAGE_FR_ENTRY,
      LANGUAGE_DE_ENTRY,
      ...EXPECTED.slice(24).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      SESSION_ENTRY,
    ]);
  });

  it('every entry carries a non-empty tooltip (walk step 22: 27 / 27, bar AND drawer)', () => {
    const { flat } = flatten();

    expect(flat.filter((entry) => entry.tooltip.length === 0)).toEqual([]);
  });

  it('every entry has a command, and the 26 caller thunks each call exactly their own handler, once', () => {
    const { calls, flat } = flatten();

    expect(flat.filter((entry) => entry.command === undefined)).toEqual([]);

    // The caller entries only: their commands are the thunks the caller supplies, and they are the FIRST entries of
    // the flattened array because `Session` is appended last.
    // RE-POINTED 2026-10-30 by item 26: 25 -> 26, the `moveFolder` thunk of the `Node` group's new `Move` entry - and
    // the order pin below is what proves it sits where `menuGroups.ts` puts it, LAST in the `Node` group.
    // RE-POINTED 2026-11-06 by `R8.2` half 1, and the count is UNCHANGED at 26: what moved is HOW the rows are reached.
    // `callerEntries(flat)` is `flat` with the two entries whose command `useMenu()` builds for itself taken out - the
    // `Session` one this file always skipped by position, and `Edit` / `Export Note`, which sits in the MIDDLE of the
    // model and would otherwise shift every `View` and `Help` entry one row off. The 26 handlers, their order and their
    // own-entry pairing are pinned exactly as before, group AND label now named.
    const thunks = callerEntries(flat);

    expect(thunks.length).toBe(EXPECTED.length);

    EXPECTED.forEach((expected, index) => {
      expect(thunks[index]?.group, `entry ${index} group`).toBe(expected.group);
      expect(thunks[index]?.label, `entry ${index} label`).toBe(expected.label);
      thunks[index]?.command?.();

      expect(calls[index]).toBe(expected.handler);
    });

    expect(calls.length).toBe(26);
    expect([...calls].sort()).toEqual([...HANDLER_NAMES].sort());
  });

  it('the Session entry is the only entry that ends the session, and it calls NO caller handler', () => {
    const { calls, flat } = flatten();
    const sessionEntries = flat.filter((entry) => entry.group === 'Session');

    // One entry in the group, pinned with the same four fields as every other entry in this file.
    expect(sessionEntries.length).toBe(1);
    expect(sessionEntries[0]).toMatchObject(SESSION_ENTRY);
    expect(sessionEntries[0]?.command, 'the entry carries a command').not.toBeUndefined();

    sessionEntries[0]?.command?.();

    // Nothing reached the caller: `MenuHandlers` carries no session member, so this command cannot be one of the 25
    // thunks, and no other entry in the menu ends a session (the caller-thunk test above accounts for all 25).
    expect(calls).toEqual([]);
  });

  it('the Session entry navigates the browser to the backend logout address (STUB harness, not a browser)', () => {
    const location = installWindowStub();
    const { flat } = flatten();

    flat.find((entry) => entry.group === 'Session')?.command?.();

    // The address is the one `src/stores/session.ts` builds - the backend base this app reads from the environment
    // (`VITE_BACKEND_URL`, the same read `redirectToLogin` uses), then `/logout` - and this file builds no address of
    // its own. Read live in this harness on 2026-10-25, the recorded write is http://localhost:8085/logout.
    expect(location.href).toBe(`${import.meta.env['VITE_BACKEND_URL']}/logout`);
    expect(location.href.endsWith('/logout'), `navigated to: ${location.href}`).toBe(true);
    // Nothing here asserts where the browser ENDS UP after that navigation: the post-logout address is the backend's
    // own configured target, which this menu does not decide, `src/stores/session.ts` already names what it measured
    // to be, and this harness cannot read.
  });

  it("`Note` / `Export Note` (2026-11-06, `R8.2` half 1; MOVED out of `Edit` the same day on the owner's word) is the SECOND command useMenu() owns, and it calls no caller thunk", () => {
    // Pinned as fields plus a counted needle in each of the files the entry and its command are split across, because this
    // harness cannot press it: the download half needs a `document` and the refusal half needs Quasar's `Notify`, and
    // neither exists in `environment: 'node'`. What IS pinned is the wiring a later hand could silently re-wire.
    const { calls, flat } = flatten();
    const entry = flat.find((item) => item.group === 'Note' && item.label === EXPORT_ENTRY.label)!;

    expect(entry, 'the entry exists in the Note group').toBeDefined();
    expect(entry.group).toBe(EXPORT_ENTRY.group);
    expect(entry.icon).toBe(EXPORT_ENTRY.icon);
    expect(entry.tooltip).toBe(EXPORT_ENTRY.tooltip);
    // A READ, not an action: no grey-out, the same ruling your answer (a) of 2026-10-30 gives the two `Properties` entries.
    expect(entry.disable, 'the entry carries no disable field').toBeUndefined();
    expect(entry.command, 'the entry carries a command').not.toBeUndefined();
    // LAST in its group, the standing position rule: the entry that follows it in the flattened model is `Edit` / `Cut Note`.
    // RE-POINTED the same day by `R8.2`'s frontend half: the `Node` group gained an entry of its own, so every row of the
    // model below the `Note` group sits one further down - the row that follows `Note` moved from index 17 to 18.
    expect(flat[18]!.group, 'the group that follows the Note group').toBe('Edit');

    // The command reaches the export feature from `useMenu.ts` and nothing else: ONE call of the export function over
    // the note the store holds, and no `MenuHandlers` member anywhere in the chain this entry travels.
    const count = (source: string, needle: string) => source.split(needle).length - 1;

    expect(count(useMenuSource, 'exportNoteToMarkdown(')).toBe(1);
    expect(count(useMenuSource, "from '../export/markdownExport'"), 'the import line').toBe(1);
    // RE-POINTED the same day: the entry's own file is now `menuGroups.ts`, the one the owner's word named, and
    // `menuGroupsScreenAndSession.ts` holds NONE of it - the last two rows are what prove the move left the four screen
    // groups exactly as they were.
    /* RE-POINTED 2026-11-07 (`R8.3` STAGE B, the dictionary `src/i18n/messages.ts`): these two needles named the entry
       by the English literal it used to hold, and that literal left this file with the rest of the menu's labels. Same
       claim, one level deeper - the entry is drawn ONCE, in the file that owns it, and the file it came from holds
       neither the word nor the key that answers it. */
    expect(count(menuGroupsSource, "label: msg('menu.note.exportNote.label')")).toBe(1);
    expect(count(menuGroupsSource, 'command: () => exportNote(),')).toBe(1);
    expect(count(menuGroupsSource, 'exportNote: () => void'), 'the parameter it arrives on').toBe(1);
    expect(count(screenAndSessionSource, "label: msg('menu.note.exportNote.label')")).toBe(0);
    expect(count(screenAndSessionSource, 'exportNote')).toBe(0);

    // Pressing every entry of the `Edit` group - back to the three clipboard entries it held before this row - still
    // calls exactly those thunks and nothing more.
    callerEntries(flat)
      .filter((item) => item.group === 'Edit')
      .forEach((item) => item.command?.());

    expect(calls.sort()).toEqual(['copyNote', 'cutNote', 'pasteNote']);
  });

  it('flag OFF: the menu is the 27 entries it was, `Edit` / `Export Note` is not among them, and no entry moved (RE-POINTED 2026-11-07 by `R8.3` STAGE C: the OFF answer is 28 today -- the language switch is behind NEITHER export key, so it is the one entry this answer keeps; RE-POINTED THE SAME DAY BY `R8.3` GERMAN: 28 became 30 -- THREE language entries answer instead of one)', () => {
    // `VITE_FEATURE_MARKDOWN_EXPORT` is read once, in the file that owns the entry (`src/flags.ts`'s mechanism, `ASK 112`
    // "(A)"), and OFF filters it out of the group the way `R8.1`'s flag drops the fourth history column: no entry, so no
    // command exists that could reach the export. The order of the 27 that remain is the order this file pinned before
    // the export landed - nothing shifts, which is why the entry was appended to its group rather than spliced.
    // RE-POINTED 2026-11-06 by `R8.2`'s FRONTEND HALF, and the re-point is honest rather than convenient: the model gained
    // a SECOND export entry behind a SECOND key, so stubbing one key no longer answers 27 - it answers 28, the model with
    // the folder export still in it. To keep THIS row's claim ("the 27 entries it was") reading what it says, both keys are
    // stubbed here; the row below pins each key against its OWN entry, so neither key can be the one that answers for the
    // other's absence. The title above keeps the `Edit` group it was written under, and that is the record of the stop
    // that wrote it: the entry left that group the same day (`Note` / `Export Note`), which the wiring row above pins.
    // RE-POINTED 2026-11-07 by `R8.3` STAGE C: with BOTH keys off the model answers 28 and not 27, because the entry
    // that joined -- `View` / `Language` -- is behind neither key. The composition splits at `View` for the same reason
    // the order row splits there, and the row's own claim (no entry moved, neither export among them) is what the three
    // answers below still pin -- the third one naming the one OFF answer did NOT lose.
    vi.stubEnv('VITE_FEATURE_MARKDOWN_EXPORT', 'false');
    vi.stubEnv('VITE_FEATURE_TREE_ZIP_EXPORT', 'false');

    try {
      const { groups, flat } = flatten();

      expect(groups).toEqual(['Node', 'Note', 'Edit', 'View', 'Help', 'Session']);
      expect(flat.length).toBe(30);
      expect(flat.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip }))).toEqual([
        ...EXPECTED.slice(0, 24).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
        LANGUAGE_EN_ENTRY,
        LANGUAGE_FR_ENTRY,
        LANGUAGE_DE_ENTRY,
        ...EXPECTED.slice(24).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
        SESSION_ENTRY,
      ]);
      expect(
        flat.some((item) => item.label === EXPORT_ENTRY.label),
        'no Export entry when the flag is off',
      ).toBe(false);
      expect(
        flat.some((item) => item.label === EXPORT_FOLDER_ENTRY.label),
        'no Export Folder entry when both flags are off',
      ).toBe(false);
      expect(
        flat.some(
          (item) =>
            item.label === LANGUAGE_EN_ENTRY.label ||
            item.label === LANGUAGE_FR_ENTRY.label ||
            item.label === LANGUAGE_DE_ENTRY.label,
        ),
        'a language entry is not an export: neither key switches any of the three',
      ).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }

    // Back to ON (the named default in `src/flags.ts`), so the rows below inherit nothing from the stub.
    // RE-POINTED 2026-11-06 by `R8.2`'s frontend half: 28 -> 29, the `Node` group's `Export Folder` entry joining.
    // RE-POINTED 2026-11-07 by `R8.3` STAGE C: 29 -> 30, `View` / `Language` joining.
    // RE-POINTED THE SAME DAY by `R8.3` GERMAN: 30 -> 32, the toggle out and the three language entries in.
    expect(flatten().flat.length).toBe(32);
  });

  it("each export key switches its OWN entry and not the other one's (two keys, two entries, two answers; the two 29s below are RE-POINTED 2026-11-07 by `R8.3` GERMAN: 29 became 31 on each key, because the three language entries sit behind neither key)", () => {
    // The two keys of `R8.2` are two switches, not one switch read twice: OFF on either one answers 28 - the model minus
    // that one entry - and both ON answer 29. `src/flags.ts` names both defaults, `src/flags.test.ts` pins that each key is
    // read in ONE file, and this row pins what each answer MEANS for the menu the user opens.
    // RE-POINTED 2026-11-07 by `R8.3` STAGE C, and it moves BOTH numbers the paragraph above names: OFF on either key
    // answers 29 today and both ON answer 30, because `View` / `Language` belongs to `src/i18n/locale.ts`'s switch and
    // not to either export key -- so it is still on the screen when an export is not. What each answer MEANS is
    // unchanged: each key costs exactly ONE entry, its own, and the group counts below say so entry by entry.
    const labels = (flat: { label: string }[]) => flat.map((item) => item.label);

    vi.stubEnv('VITE_FEATURE_MARKDOWN_EXPORT', 'false');

    try {
      const { flat } = flatten();

      expect(flat.length).toBe(31);
      expect(labels(flat)).toContain(EXPORT_FOLDER_ENTRY.label);
      expect(labels(flat)).not.toContain(EXPORT_ENTRY.label);
      // The `Node` group keeps its nine entries and its new one is not the one that left.
      expect(flat.filter((item) => item.group === 'Node').length).toBe(9);
    } finally {
      vi.unstubAllEnvs();
    }

    vi.stubEnv('VITE_FEATURE_TREE_ZIP_EXPORT', 'false');

    try {
      const { flat } = flatten();

      expect(flat.length).toBe(31);
      expect(labels(flat)).toContain(EXPORT_ENTRY.label);
      expect(labels(flat)).not.toContain(EXPORT_FOLDER_ENTRY.label);
      expect(flat.filter((item) => item.group === 'Node').length).toBe(8);
      expect(flat.filter((item) => item.group === 'Note').length).toBe(9);
      // Nothing shifts inside either group: the entry that stays is where the pinned order above puts it.
      expect(flat[7]!.label, 'the Node group is one entry shorter, and it is the last one').toBe('Move');
      expect(flat[8]!.label).toBe('New');
    } finally {
      vi.unstubAllEnvs();
    }

    expect(flatten().flat.length).toBe(32);
  });

  it("`Node` / `Export Folder` (2026-11-06, `R8.2`'s frontend half) is the THIRD command useMenu() owns, and it calls no caller thunk", () => {
    // Pinned the way `Export Note` is pinned above: fields plus a counted needle in each file the entry and its command
    // travel through, because this harness cannot press it - the download half needs a `document` and the two refusals need
    // Quasar's `Notify`, and neither exists in `environment: 'node'` (G49). What IS pinned is the wiring, the position and
    // the ABSENCE of a grey-out - the three things a later hand could change without any typecheck noticing.
    const { calls, flat } = flatten();
    const entry = flat.find((item) => item.group === 'Node' && item.label === EXPORT_FOLDER_ENTRY.label)!;

    expect(entry, 'the entry exists in the Node group').toBeDefined();
    expect(entry.group).toBe(EXPORT_FOLDER_ENTRY.group);
    expect(entry.icon).toBe(EXPORT_FOLDER_ENTRY.icon);
    expect(entry.tooltip).toBe(EXPORT_FOLDER_ENTRY.tooltip);
    // A READ, not an action: no grey-out, the same ruling your answer (a) of 2026-10-30 gives the two `Properties` entries.
    expect(entry.disable, 'the entry carries no disable field').toBeUndefined();
    expect(entry.command, 'the entry carries a command').not.toBeUndefined();
    // LAST in its group, the standing position rule: THE ROW ITSELF is `flat[8]`, the ninth of the `Node` group's nine
    // entries, and the row that follows the group is the first `Note` entry at `flat[9]`. Pinned both ways because the
    // harness reads the model flat and a group boundary is exactly where a flat index lies.
    expect(flat[8]!.label, 'the entry this row is about is the last of its group').toBe(EXPORT_FOLDER_ENTRY.label);
    expect(flat[9]!.group, 'the group that follows the Node group').toBe('Note');
    expect(flat[9]!.label).toBe('New');

    const count = (source: string, needle: string) => source.split(needle).length - 1;

    // The command reaches the export feature from `useMenu.ts` and nothing else: ONE call, over the folder the tree has
    // picked, and no `MenuHandlers` member anywhere in the chain this entry travels.
    expect(count(useMenuSource, 'exportFolderToZip(')).toBe(1);
    expect(count(useMenuSource, '() => exportFolderToZip(treeStore.selectedNode)'), 'the handle it is handed').toBe(1);
    expect(count(useMenuSource, "from '../export/treeZipExport'"), 'the import line').toBe(1);
    // RE-POINTED 2026-11-07 (`R8.3` STAGE B), the same reason as the `Export Note` needles above: the entry is drawn by
    // its dictionary key now, and the count of that key in the owning file is still ONE.
    expect(count(menuGroupsSource, "label: msg('menu.node.exportFolder.label')")).toBe(1);
    expect(count(menuGroupsSource, 'command: () => exportFolder(),')).toBe(1);
    expect(count(menuGroupsSource, 'exportFolder: () => void'), 'the parameter it arrives on').toBe(1);
    expect(count(menuGroupsSource, "featureEnabled('VITE_FEATURE_TREE_ZIP_EXPORT')"), 'the ONE read of its key').toBe(
      1,
    );
    expect(count(screenAndSessionSource, 'Export Folder'), 'the four moved groups hold none of it').toBe(0);
    expect(count(screenAndSessionSource, 'exportFolder'), 'no command travels that file either').toBe(0);

    // Pressing every CALLER entry of the `Node` group still calls exactly those eight thunks and nothing more - which is
    // what proves this entry took no thunk with it: `MenuHandlers` is still 26 members and `callerEntries` now filters
    // three menu-owned rows out of the model instead of two.
    callerEntries(flat)
      .filter((item) => item.group === 'Node')
      .forEach((item) => item.command?.());

    expect(calls.sort()).toEqual([
      'deleteNode',
      'moveFolder',
      'newNode',
      'nodeHistory',
      'nodeProperties',
      'nodeRestore',
      'refreshTree',
      'renameNode',
    ]);
  });

  it('`View` / `Language` (2026-11-07, `R8.3` STAGE C) is the FOURTH entry that is not a caller thunk, and ONE press moves the whole model to the other language -- RE-POINTED THE SAME DAY BY `R8.3` GERMAN: it is THREE entries now (the FOURTH, FIFTH and SIXTH), and a press moves the model to the language its OWN label names', () => {
    // WHY THIS ONE CAN BE PRESSED WHEN THE TWO EXPORTS CANNOT: `exportNote` and `exportFolder` need a `document` and
    // Quasar's `Notify`, and `vitest.config.ts`'s `environment: 'node'` has neither (G49). The switch needs only
    // `src/i18n/locale.ts`'s state, and `src/i18n/messages.ts`'s `msg` reads that state at CALL time -- so the press,
    // the state it moves, and the labels a re-build produces from it are all readable in this harness. What it CANNOT
    // pin is the storage half: there is no `localStorage` here, so `locale.ts`'s default handle answers "written
    // nowhere", and `src/i18n/locale.test.ts` / `src/i18n/messages.test.ts` pin that half with a fake handle.
    // `Quasar.lang.set` is stubbed for the measured reason `src/i18n/locale.test.ts` writes down: the build of Quasar
    // that resolves here is the SSR one, whose `set` refuses a single argument. Watching Quasar's OWN labels move needs
    // a browser, and a browser (jsdom) is a fetch, therefore its own ask.
    const { calls, flat } = flatten();
    const view = flat.filter((item) => item.group === 'View');

    // THREE ENTRIES (2026-11-07, `R8.3` GERMAN, the owner's ruling "I don't want a cycle, I want to have each language
    // selectable"), pinned field by field the way the toggle they replace was pinned: group, label, icon, tooltip, a
    // command, and NO grey-out -- a PICK and not an action on a row, which is the same ruling answer (a) of 2026-10-30
    // gives the two `Properties` entries and the two exports.
    for (const [entry, pinned] of [
      [view.find((item) => item.label === LANGUAGE_EN_ENTRY.label), LANGUAGE_EN_ENTRY],
      [view.find((item) => item.label === LANGUAGE_FR_ENTRY.label), LANGUAGE_FR_ENTRY],
      [view.find((item) => item.label === LANGUAGE_DE_ENTRY.label), LANGUAGE_DE_ENTRY],
    ] as const) {
      expect(entry, `the entry ${pinned.label} exists in the View group`).toBeDefined();
      expect(entry!.group).toBe(pinned.group);
      expect(entry!.icon).toBe(pinned.icon);
      expect(entry!.tooltip).toBe(pinned.tooltip);
      expect(entry!.disable, 'a pick, not an action on a row: no disable field').toBeUndefined();
      expect(entry!.command, 'and each pick carries its own command').not.toBeUndefined();
    }

    // THE TOGGLE THIS ROW USED TO PIN IS GONE from the model, and the absence is pinned rather than left to a diff:
    // `LANGUAGE_ENTRY` stays exported in `./menuTestFixtures.ts` as the record of what STAGE C landed, and it is named
    // here so a reader can see it answers NOTHING on the screen any more.
    expect(
      flat.some((item) => item.label === LANGUAGE_ENTRY.label),
      'no single toggle entry is in the model',
    ).toBe(false);

    // LAST in its group, the standing position rule, still pinned the way `Export Folder` pins it: the `View` group
    // holds EIGHT entries now (five caller entries plus the three language picks, in English / French / German order),
    // and the row the model holds after them is `Help` / `Documentation`.
    expect(view.map((item) => item.label)).toEqual([
      'Font Increase',
      'Font Decrease',
      'Font Defaults',
      'Day Mode',
      'Night Mode',
      LANGUAGE_EN_ENTRY.label,
      LANGUAGE_FR_ENTRY.label,
      LANGUAGE_DE_ENTRY.label,
    ]);
    expect(flat[29]!.group, 'the group that follows View').toBe('Help');
    expect(flat[29]!.label).toBe('Documentation');

    const applyLang = vi.spyOn(Quasar.lang, 'set').mockImplementation(() => {});

    try {
      // The row starts from the named default, so it says the same thing whichever order this file runs its rows in.
      setAppLocale('en');
      expect(currentAppLocale()).toBe('en');

      // THE PRESS THIS ACT ADDED A LANGUAGE FOR: the GERMAN entry, pressed from English.
      view.find((item) => item.label === LANGUAGE_DE_ENTRY.label)!.command?.();

      expect(calls, 'the press reached no caller thunk -- `MenuHandlers` gained neither a member nor a call').toEqual(
        [],
      );
      expect(currentAppLocale(), 'the live locale moved').toBe('de');
      // And the framework's own switch was handed the framework's own pack, the same fact `locale.ts`'s test pins.
      expect(applyLang.mock.calls.map((call) => call[0].isoName)).toContain('de');

      // A re-build reads the state `msg` reads and answers GERMAN: the group labels, the labels of the group the picks
      // live in, and the pick's OWN label -- which is the point of the owner's ruling, that a language is named in
      // itself. No reload, no store, no timer: the same model route every other entry travels.
      const germanRun = flatten();
      const german = germanRun.flat;

      expect(german.length).toBe(32);
      expect(germanRun.groups).toEqual(['Knoten', 'Notiz', 'Bearbeiten', 'Ansicht', 'Hilfe', 'Sitzung']);
      expect(german.filter((item) => item.group === 'Ansicht').map((item) => item.label)).toEqual([
        'Schrift vergrößern',
        'Schrift verkleinern',
        'Standardschrift',
        'Tagmodus',
        'Nachtmodus',
        'English',
        'Français',
        'Deutsch',
      ]);

      const germanEntry = german.find((item) => item.label === 'Deutsch')!;

      expect(germanEntry, 'the German entry answers in German, and it is still last in its group').toBeDefined();
      expect(germanEntry.group).toBe('Ansicht');
      expect(germanEntry.icon).toBe('translate');
      // Its TOOLTIP is the one half of a language entry that does follow the screen: on a German screen the German
      // entry says, in German, what pressing it does.
      expect(germanEntry.tooltip).toBe('Oberfläche auf Deutsch anzeigen');
      expect(germanEntry.disable, 'and it still carries no grey-out').toBeUndefined();

      // THE OTHER HALF OF THE RULING, and the half a cycle could not fake: the SECOND press picks the language the
      // entry it lands on NAMES -- French -- rather than the next language in a ring.
      german.find((item) => item.label === 'Français')!.command?.();
      expect(currentAppLocale(), 'a press answers the language its own entry names').toBe('fr');

      // And the third pick answers English, the language every one of these rows was written in.
      flatten()
        .flat.find((item) => item.label === 'English')!
        .command?.();
      expect(currentAppLocale(), 'the English entry answers English').toBe('en');
    } finally {
      applyLang.mockRestore();
      // Left where it found itself, so every other row of this file reads the language it was written for.
      setAppLocale('en');
    }

    expect(currentAppLocale()).toBe('en');
    expect(flatten().flat.length).toBe(32);
    expect(
      flatten()
        .flat.filter((item) => item.group === 'View')
        .map((item) => item.label),
    ).toContain(LANGUAGE_EN_ENTRY.label);
  });

  it('the file that owns the language entry is MEASURED: 210 lines, 40 short of the 250-line aim (D20) (MEASURED 2026-11-07, `R8.3` STAGE C; RE-POINTED THE SAME DAY BY `R8.3` GERMAN: 210 became 232, 18 short -- three entries and their ruling took 22 lines)', () => {
    /* WHY THIS NUMBER LIVES HERE: the entry joined `./menuGroupsScreenAndSession.ts` and not `./menuGroups.ts`, for the
       rule that made the split in the first place -- 439 lines against a 250-line aim, measured in
       `useMenuProperties.test.ts`, whose last paragraph writes "STAGE C adds an entry, in the OTHER file, and its
       number is re-taken there". THIS is that there. The count uses `wc -l`'s convention (a trailing newline leaves one
       more element in the split), the same convention that file names. */
    const lines = (source: string) => source.split('\n').length - 1;

    expect(lines(screenAndSessionSource)).toBe(232);
    expect(lines(screenAndSessionSource)).toBeLessThan(250);
    expect(250 - lines(screenAndSessionSource)).toBe(18);
    // BUILT here, not moved here: the new key and the new command are drawn ONCE in the owning file, and the file the
    // entry did NOT join -- `menuGroups.ts`, the two groups that act on a row -- holds neither of them.
    const count = (source: string, needle: string) => source.split(needle).length - 1;

    // RE-POINTED 2026-11-07 (`R8.3` GERMAN). The toggle's own two needles answer ZERO now, and they are pinned at zero
    // instead of deleted: the key and the ternary command that STAGE C built are gone from this file, while the two
    // dictionary rows they asked stay in `src/i18n/messages.ts` exactly as written. What answers THREE is the new key
    // family, the glyph and the setter call -- three entries, three labels, three tooltips, three picks, one file.
    expect(count(screenAndSessionSource, "label: msg('menu.view.language.label')"), 'the toggle entry is gone').toBe(0);
    expect(
      count(screenAndSessionSource, "command: () => setAppLocale(currentAppLocale() === 'en' ? 'fr' : 'en')"),
      'and so is the cycle-free ternary it carried',
    ).toBe(0);
    expect(count(screenAndSessionSource, 'currentAppLocale'), 'the file no longer asks which language it is in').toBe(
      0,
    );
    expect(count(screenAndSessionSource, "label: msg('menu.view.lang")).toBe(3);
    expect(count(screenAndSessionSource, "tooltip: msg('menu.view.lang")).toBe(3);
    expect(count(screenAndSessionSource, 'command: () => setAppLocale(')).toBe(3);
    expect(count(screenAndSessionSource, "icon: 'translate',"), 'one glyph, named THREE times').toBe(3);
    expect(count(menuGroupsSource, 'menu.view.language'), 'the other menu file gained no entry').toBe(0);
    expect(count(menuGroupsSource, 'setAppLocale'), 'and no command').toBe(0);
  });
});
