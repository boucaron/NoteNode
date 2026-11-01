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
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { EXPECTED, HANDLER_NAMES, SESSION_ENTRY, flatten, installWindowStub } from './menuTestFixtures';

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

  it('keeps all 27 entries, each with its label, icon and tooltip, in order', () => {
    const { flat } = flatten();

    expect(flat.length).toBe(27);
    expect(flat.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip }))).toEqual([
      ...EXPECTED.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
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
    // the flattened array because `Session` is appended last. The last one is proved by its own two tests below.
    // RE-POINTED 2026-10-30 by item 26: 25 -> 26, the `moveFolder` thunk of the `Node` group's new `Move` entry - and
    // the order pin below is what proves it sits where `menuGroups.ts` puts it, LAST in the `Node` group.
    EXPECTED.forEach((expected, index) => {
      expect(flat[index]?.group, `entry ${index} group`).toBe(expected.group);
      flat[index]?.command?.();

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
});
