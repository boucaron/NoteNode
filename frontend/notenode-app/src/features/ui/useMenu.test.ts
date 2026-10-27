import { beforeEach, describe, expect, it } from 'vitest';

import { createPinia, setActivePinia } from 'pinia';

import { useMenu, type MenuHandlers } from './useMenu';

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
 * then to 22, and is re-pointed to 24 here; nothing was softened.
 *
 * HOW THE SESSION ENTRY IS PINED, and why it is not pinned like the other 23: `EXPECTED` below stays the list of
 * CALLER THUNKS - 23 entries, each naming a `MenuHandlers` member - because `useMenu(handlers)` receives exactly
 * those 23. The 24th entry is pinned in its own constant, because its command is not a caller thunk at all: it reaches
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
 */

interface ExpectedEntry {
  group: string;
  label: string;
  icon: string;
  tooltip: string;
  handler: keyof MenuHandlers;
}

const EXPECTED: ExpectedEntry[] = [
  { group: 'Node', label: 'New', icon: 'add', tooltip: 'Create a new node', handler: 'newNode' },
  { group: 'Node', label: 'Rename', icon: 'edit', tooltip: 'Rename a node', handler: 'renameNode' },
  { group: 'Node', label: 'Delete', icon: 'delete', tooltip: 'Delete a node', handler: 'deleteNode' },
  { group: 'Node', label: 'Refresh', icon: 'refresh', tooltip: 'Refresh the Tree Node', handler: 'refreshTree' },
  // Added 2026-10-25 (Piece B, the folder-history read side): the Node group's last entry, at its end rather than
  // spliced into a place an older pin already fixes. Its icon is the one `menuGroups.ts` writes and its handler is
  // the 20th caller thunk.
  {
    group: 'Node',
    label: 'History',
    icon: 'history',
    tooltip: 'Read the saved versions of a folder',
    handler: 'nodeHistory',
  },
  // CHANGED 2026-10-27 (docs/P5-PLAN.md item 22): this entry was the Node group's `Trash`, and it is its `Restore`.
  // Same position - last in the group - and the shape change is the ruling, not a re-labelling: it no longer opens a
  // dialog that lists the folders, it acts on the folder the tree has picked, like every other entry of this group. Its
  // guard is not in the menu and not in the caller: `src/features/trash/useTrashPanel.ts`'s `handleNodeRestore` answers
  // nothing when nothing is picked or the picked folder is not a soft deleted one, which the show-deleted tick is what
  // makes reachable (a marked folder is in the tree only while the tick is on). The icon is `restore`, measured against
  // `@quasar/extras/exports/material-icons/icons.json` (`matRestore`) - the glyph list the ligature font is built from.
  {
    group: 'Node',
    label: 'Restore',
    icon: 'restore',
    tooltip: 'Bring back the folder you deleted',
    handler: 'nodeRestore',
  },
  {
    group: 'Note',
    label: 'New',
    icon: 'add',
    tooltip: 'Create a new note (Alt+N/Cmd+N)',
    handler: 'newNote',
  },
  {
    group: 'Note',
    label: 'Rename',
    icon: 'edit',
    tooltip: 'Rename a note (Alt+R/Cmd+R, F2)',
    handler: 'renameNote',
  },
  { group: 'Note', label: 'Move', icon: 'move', tooltip: 'Move a note', handler: 'moveNote' },
  {
    group: 'Note',
    label: 'Save',
    icon: 'save',
    tooltip: 'Save a note (Alt+W/Cmd+W)',
    handler: 'saveNote',
  },
  {
    group: 'Note',
    label: 'Delete',
    icon: 'delete',
    tooltip: 'Delete a note (Alt+D/Cmd+D)',
    handler: 'deleteNote',
  },
  {
    // 2026-10-26: the `Note` group's twin of the `Node` group's `History` entry, last in its group like that one is
    // last in its own. Its handler is `handleHistory` under a name the menu can address - the same opener the
    // `History` button under the notes table calls, not a new opener and not a new guard.
    group: 'Note',
    label: 'History',
    icon: 'history',
    tooltip: 'Read the saved versions of a note',
    handler: 'noteHistory',
  },
  // 2026-10-27, the same change in the `Note` group: `Trash` -> `Restore`, same position, one entry per group as ruling
  // (f) asked for and as item 22 left it. Its handler is `src/features/trash/useTrashPanel.ts`'s `handleNoteRestore`,
  // reached through the row half (`src/features/browse/useBrowseRowWiring.ts`), which hands it up without owning it. The
  // guard is the panel's: no picked row, or a picked row whose own flag is not `active = false`, answers nothing at all.
  {
    group: 'Note',
    label: 'Restore',
    icon: 'restore',
    tooltip: 'Bring back the note you deleted',
    handler: 'noteRestore',
  },
  {
    group: 'Edit',
    label: 'Cut Note',
    icon: 'content_cut',
    tooltip: 'Cut a note (Alt+X) - not implemented yet',
    handler: 'cutNote',
  },
  {
    group: 'Edit',
    label: 'Copy Note',
    icon: 'content_copy',
    tooltip: 'Copy a note (Alt+C) - not implemented yet',
    handler: 'copyNote',
  },
  {
    group: 'Edit',
    label: 'Paste Note',
    icon: 'content_paste',
    tooltip: 'Paste a note (Alt+V) - not implemented yet',
    handler: 'pasteNote',
  },
  {
    group: 'View',
    label: 'Font Increase',
    icon: 'add',
    tooltip: 'Increase the font size',
    handler: 'fontIncrease',
  },
  {
    group: 'View',
    label: 'Font Decrease',
    icon: 'remove',
    tooltip: 'Decrease the font size',
    handler: 'fontDecrease',
  },
  {
    group: 'View',
    label: 'Font Defaults',
    icon: 'tune',
    tooltip: 'Reset the font size',
    handler: 'fontDefaults',
  },
  { group: 'View', label: 'Day Mode', icon: 'light_mode', tooltip: 'Day Mode Display', handler: 'dayMode' },
  { group: 'View', label: 'Night Mode', icon: 'dark_mode', tooltip: 'Night Mode Display', handler: 'nightMode' },
  {
    group: 'Help',
    label: 'Documentation',
    icon: 'menu_book',
    tooltip: 'Open Documentation',
    handler: 'openHelp',
  },
  { group: 'Help', label: 'About', icon: 'info', tooltip: 'About the application', handler: 'showAbout' },
];

/* The 24th entry, pinned outside the caller-thunk list because it has no `MenuHandlers` member to name: its command
   is `() => sessionStore.logout()`, built inside `useMenu()` over `src/stores/session.ts`. 2026-10-25, added to the
   pinned set rather than exempted from it. */
const SESSION_ENTRY = {
  group: 'Session',
  label: 'Log out',
  icon: 'exit_to_app',
  tooltip: 'Sign out of this session',
};

const HANDLER_NAMES: (keyof MenuHandlers)[] = EXPECTED.map((entry) => entry.handler);

const buildRecordingHandlers = (calls: string[]): MenuHandlers => {
  const handlers = {} as MenuHandlers;

  HANDLER_NAMES.forEach((name) => {
    handlers[name] = () => {
      calls.push(name);
    };
  });

  return handlers;
};

const flatten = () => {
  const calls: string[] = [];
  const { modelItems } = useMenu(buildRecordingHandlers(calls));

  const flat = modelItems.value.flatMap((group) =>
    group.items.map((item) => ({
      group: group.label,
      label: item.label,
      icon: item.icon,
      tooltip: item.tooltip ?? '',
      command: item.command,
    })),
  );

  return { calls, flat, groups: modelItems.value.map((group) => group.label) };
};

/* The STUB, named as one. `src/stores/session.ts` ends the session with one statement - a write to
   `window.location.href` - and `vitest.config.ts` runs `environment: 'node'`, so there is no window to write to. This
   object is the only thing the test harness puts in its place: it records the address, and it navigates nothing.
   `href` is the only member the store reads or writes, so the stub carries only `href`. */
interface StubLocation {
  href: string;
}

interface StubWindow {
  location: StubLocation;
}

const installWindowStub = (): StubLocation => {
  const holder = globalThis as unknown as { window: StubWindow };
  holder.window = { location: { href: '' } };
  return holder.window.location;
};

describe('useMenu (P4.1)', () => {
  // useMenu() reaches the session store for its 20th entry, so every test below needs a Pinia and a window to write
  // to. Fresh on every test, so no test inherits another one's recorded navigation.
  beforeEach(() => {
    setActivePinia(createPinia());
    installWindowStub();
  });

  it('keeps the 6 groups in the order they are built (five from Browse.vue, plus Session)', () => {
    const { groups } = flatten();

    expect(groups).toEqual(['Node', 'Note', 'Edit', 'View', 'Help', 'Session']);
  });

  it('keeps all 24 entries, each with its label, icon and tooltip, in order', () => {
    const { flat } = flatten();

    expect(flat.length).toBe(24);
    expect(flat.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip }))).toEqual([
      ...EXPECTED.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      SESSION_ENTRY,
    ]);
  });

  it('every entry carries a non-empty tooltip (walk step 22: 24 / 24, bar AND drawer)', () => {
    const { flat } = flatten();

    expect(flat.filter((entry) => entry.tooltip.length === 0)).toEqual([]);
  });

  it('every entry has a command, and the 23 caller thunks each call exactly their own handler, once', () => {
    const { calls, flat } = flatten();

    expect(flat.filter((entry) => entry.command === undefined)).toEqual([]);

    // The 23 caller entries only: their commands are the thunks the caller supplies, and they are the first 23 of
    // the flattened array because `Session` is appended last. The 24th is proved by its own two tests below.
    EXPECTED.forEach((expected, index) => {
      expect(flat[index]?.group, `entry ${index} group`).toBe(expected.group);
      flat[index]?.command?.();

      expect(calls[index]).toBe(expected.handler);
    });

    expect(calls.length).toBe(23);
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

    // Nothing reached the caller: `MenuHandlers` carries no session member, so this command cannot be one of the 20
    // thunks, and no other entry in the menu ends a session (the caller-thunk test above accounts for all 20).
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
