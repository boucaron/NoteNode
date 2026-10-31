import { beforeEach, describe, expect, it } from 'vitest';

import { createPinia, setActivePinia } from 'pinia';

import { useEditorStore } from '../../stores/editorStore';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';

import { useMenu, type MenuHandlers } from './useMenu';
// 2026-10-30 (docs/P5-PLAN.md section 2 item 28): the two `Properties` entries this piece added live in the array file,
// and the last row of this file measures THAT file's length - which is what the aim of 250 lines is pinned against.
import menuGroupsSource from './menuGroups?raw';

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
  // NEW 2026-10-30, docs/P5-PLAN.md section 2 item 28 (your word "1 both"): the `Node` group's last entry. Its icon is
  // `info`, measured against `@quasar/extras/exports/material-icons/icons.json` (`matInfo`), the glyph list the ligature
  // font `material-icons.css` is built from - the same measurement `restore` was checked against on 2026-10-26. Its
  // guard is not here and not in the caller: `src/stores/propertiesStore.ts` writes NOTHING for a row with no
  // identifier, which is the same nothing `useHistory.ts`'s `showFolderHistory` answers for a tree with nothing picked.
  {
    group: 'Node',
    label: 'Properties',
    icon: 'info',
    tooltip: 'Read who last wrote a folder and when',
    handler: 'nodeProperties',
  },
  // NEW 2026-10-30, docs/P5-PLAN.md section 2 item 26 (opened on your word "Start the folder move"; your answer 1 spells
  // the address, your answer 4 puts the browser half in `src/features/move/`): the `Node` group's last entry, the folder
  // twin of the `Note` group's `Move` entry below it. Same glyph (`move`, `matMove` in
  // `@quasar/extras/exports/material-icons/icons.json`, the list the ligature font is built from), no shortcut (the
  // standing reason: the global key handler owns the Alt+... combinations, and the note entry has none either). Its
  // guard is ask 29's family, not a new one: `availability.folderActionBlocked` - your answer 6, a folder the delete
  // marked may not MOVE - and the loop rule, the deleted-target rule, the ROOT rule (your word of 2026-10-30, "you
  // cannot move the root", the whole of it: the entry stays LIVE over a picked root and the service's sentence is what
  // the user reads) and the stale-counter rule are NOT here at all:
  // `backend/.../service/NoteNodeMoveService.java` answers those four and its sentence is what the user reads.
  {
    group: 'Node',
    label: 'Move',
    icon: 'move',
    tooltip: 'Move a folder into another folder',
    handler: 'moveFolder',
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
  // 2026-10-30, item 28 again: the twin, same position in its own group, same dialog behind it, the same store as guard.
  // Its subject is the picked note row, or the note on screen when the table has no picked row - the pair
  // `src/features/trash/deletedSelection.ts` reads for the note ACTION entries, used here to choose a row rather than to
  // darken one.
  {
    group: 'Note',
    label: 'Properties',
    icon: 'info',
    tooltip: 'Read who last wrote a note and when',
    handler: 'noteProperties',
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

/* The 27th entry, pinned outside the caller-thunk list because it has no `MenuHandlers` member to name: its command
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
      disable: item.disable,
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

/* ------------------------------------------------------------------ *
 * ASK 29 (your word of 2026-10-28): the grey-outs. Your sentence was "If a note is deleted, click on delete should
 * not raise the confirmation dialog ... just disable the menu entry, and same job for the node delete menu entry", and
 * your five rulings are what these tests read: 29a (C) either note handle, 29b (A) the hotkey follows, 29c (A) dark
 * and still present, 29d (B) the whole set of note entries, 29e (A) the two `Restore` entries are the mirror.
 *
 * WHAT IS PINED HERE and what is not: WHICH entries carry a `disable` thunk, and WHAT each thunk answers over a seeded
 * selection - all of it read through the same `useMenu()` the app calls, over the same three stores, in the same
 * `environment: 'node'` harness. What is NOT pinned here is the drawing: `MenuList.vue`'s two `:disable` bindings are
 * counted in `src/components/BrowseChrome.test.ts`, and the visible result - a greyed row, its label, its icon and its
 * tooltip still there - is `q-item`'s own `disable` (`QItem.js:76, :110, :196-199`) and belongs to your browser
 * reading, which has not been taken.
 * ------------------------------------------------------------------ */

const liveNote = (): Note => ({
  id: 'note-live',
  title: 'Live note',
  content: 'body',
  createDate: null,
  active: true,
  revision: 0,
});
const markedNote = (): Note => ({
  id: 'note-marked',
  title: 'Marked note',
  content: 'body',
  createDate: null,
  active: false,
  revision: 0,
});

/** Two folders, one live root and one child the delete marked - the shape the show-deleted tick puts in the tree. */
const twoFolders = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'folder-marked', name: 'Deleted folder', parentId: 'root-1', createDate: null, active: false, revision: 0 },
];

/** The eight entries ask 29 touches, in the order the two groups hold them - plus the NINTH, added 2026-10-30 by
 *  docs/P5-PLAN.md section 2 item 26 (your answer 6: a folder the delete marked may not MOVE). It joins AFTER
 *  `Node/Restore` because this list is pinned in the order the model holds its entries, and the `Node` group puts the
 *  new entry last - after `Restore`, after `Properties`. Same family as the two node entries above it in this list:
 *  one grey-out, `folderActionBlocked`, asked of the picked folder. */
const GREYED_ENTRIES = [
  'Node/Rename',
  'Node/Delete',
  'Node/Restore',
  'Node/Move',
  'Note/Rename',
  'Note/Move',
  'Note/Save',
  'Note/Delete',
  'Note/Restore',
];

describe('the ask 29 grey-outs (2026-10-28)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    installWindowStub();
  });

  /** Seed the three stores the grey-outs read, exactly as the app writes them: `loadTree` + `selectNodeKey` for the
   *  folder, the notes table's own `selectRow` for the picked row, and `editorStore.currentNote` for the note on
   *  screen. `null` / `null` / `null` is the empty-selection case. */
  const seed = (pickedFolder: string | null, pickedRow: Note | null, onScreen: Note | null) => {
    useTreeStore().loadTree(twoFolders());
    useTreeStore().selectNodeKey(pickedFolder);

    if (pickedRow === null) {
      useNotesStore().clearSelected();
    } else {
      useNotesStore().selectRow(pickedRow);
    }

    useEditorStore().currentNote = onScreen;
  };

  /** Ask the NINE thunks of a model that has ALREADY been built (eight since ask 29, the ninth since item 26). The
   *  order matters and is the point: `flatten()` calls `useMenu()` once, the way
   *  `src/features/browse/useBrowseComposition.ts` does, and the answers below come from that same built model after a
   *  selection was seeded - because a `disable` field is a thunk that `MenuList.vue` asks inside its own render. */
  const readAnswers = (flat: ReturnType<typeof flatten>['flat']): Record<string, boolean | undefined> => {
    const answers: Record<string, boolean | undefined> = {};

    for (const name of GREYED_ENTRIES) {
      const [group, label] = name.split('/');

      answers[name] = flat.find((item) => item.group === group && item.label === label)?.disable?.();
    }

    return answers;
  };

  const answersAfter = (
    pickedFolder: string | null,
    pickedRow: Note | null,
    onScreen: Note | null,
  ): Record<string, boolean | undefined> => {
    seed(pickedFolder, pickedRow, onScreen);

    return readAnswers(flatten().flat);
  };

  it('exactly nine of the 27 entries carry a `disable` thunk: the eight ask 29 named, plus the new `Node/Move` (item 26)', () => {
    const greyed = flatten()
      .flat.filter((entry) => entry.disable !== undefined)
      .map((entry) => `${entry.group}/${entry.label}`);

    // RE-POINTED 2026-10-30 by item 26: 8 -> 9. The ninth is the `Node` group's `Move` entry, which reads the same
    // `folderActionBlocked` the `Rename` and `Delete` entries of that group read (your answer 6).
    expect(greyed.length).toBe(9);
    expect(greyed).toEqual(GREYED_ENTRIES);
  });

  it('the other eighteen carry no grey-out: New, Refresh, the two History, the two Properties and the eleven screen entries', () => {
    // 29d (B) reached the entries that ACT on a row. `New` creates a row rather than acting on one, `Refresh` re-reads
    // the tree, and the two `History` entries read a deleted row's saved versions - which is what the show-deleted tick
    // exists for, and the reason a marked folder is reachable at all. The two `Properties` entries joined this list on
    // 2026-10-30 by your answer (a) to item 28's question: a reader is not a write. A field that is absent means "never
    // dark", and it is pinned here as the absence rather than as a thunk that happens to answer false.
    const plain = flatten()
      .flat.filter((entry) => entry.disable === undefined)
      .map((entry) => `${entry.group}/${entry.label}`);

    expect(plain.length).toBe(18);
    expect(plain).toEqual([
      'Node/New',
      'Node/Refresh',
      'Node/History',
      'Node/Properties',
      'Note/New',
      'Note/History',
      'Note/Properties',
      'Edit/Cut Note',
      'Edit/Copy Note',
      'Edit/Paste Note',
      'View/Font Increase',
      'View/Font Decrease',
      'View/Font Defaults',
      'View/Day Mode',
      'View/Night Mode',
      'Help/Documentation',
      'Help/About',
      'Session/Log out',
    ]);
  });

  it('with nothing picked the seven ACTION entries stay live and the two `Restore` entries are dark', () => {
    // An empty selection is not a deleted row - `noteRowIsDeleted(undefined)` and `folderRowIsDeleted(null)` answer
    // false, which is the standing case the handlers already answer by opening nothing. The two `Restore` entries are
    // the mirror (29e A): with nothing picked they have nothing to bring back, and today they answer a silent nothing.
    // RE-POINTED 2026-10-30 by item 26: six ACTION entries became seven, `Node/Move` among them - with nothing picked
    // it stays live, and what it does with nothing picked (open nothing) is pinned in
    // `src/features/move/useMoveFolderDialog.test.ts`.
    const answers = answersAfter(null, null, null);

    for (const name of GREYED_ENTRIES) {
      if (name.endsWith('/Restore')) {
        expect(answers[name], name).toBe(true);
      } else {
        expect(answers[name], name).toBe(false);
      }
    }
  });

  it('a folder the delete marked: its `Rename`, `Delete` and `Move` go dark and its `Restore` goes live', () => {
    const answers = answersAfter('folder-marked', null, null);

    expect(answers['Node/Rename']).toBe(true);
    expect(answers['Node/Delete']).toBe(true);
    // NEW 2026-10-30 (item 26, your answer 6): the marked folder may not MOVE either - and the client writes nothing,
    // the entry is simply dark. `src/features/move/useMoveFolderDialog.test.ts` pins the backend's sentence for the
    // same state, asked of a caller that ignored the dark entry.
    expect(answers['Node/Move']).toBe(true);
    expect(answers['Node/Restore']).toBe(false);
    // The tree's state cannot darken a NOTE entry - the two groups ask their own question.
    expect(answers['Note/Delete']).toBe(false);
  });

  it('a live folder: the opposite, which is what makes the node `Restore` honest', () => {
    const answers = answersAfter('root-1', null, null);

    expect(answers['Node/Rename']).toBe(false);
    expect(answers['Node/Delete']).toBe(false);
    // Dark, because `handleNodeRestore` answers NOTHING for a folder that is not marked - the silent nothing that
    // 29e (A) removes rather than describes.
    expect(answers['Node/Restore']).toBe(true);
  });

  it('29a (C), both directions: EITHER note handle being deleted darkens all four note ACTION entries', () => {
    const markedRowPicked = answersAfter('root-1', markedNote(), liveNote());

    for (const label of ['Rename', 'Move', 'Save', 'Delete']) {
      expect(markedRowPicked[`Note/${label}`], `picked marked, live on screen: ${label}`).toBe(true);
    }

    const markedOnScreen = answersAfter('root-1', liveNote(), markedNote());

    for (const label of ['Rename', 'Move', 'Save', 'Delete']) {
      expect(markedOnScreen[`Note/${label}`], `picked live, marked on screen: ${label}`).toBe(true);
    }
  });

  it('29a (C) at rest: a live picked row AND a live note on screen leave all four live', () => {
    const answers = answersAfter('root-1', liveNote(), liveNote());

    for (const label of ['Rename', 'Move', 'Save', 'Delete']) {
      expect(answers[`Note/${label}`], label).toBe(false);
    }

    expect(answers['Note/Restore']).toBe(true);
  });

  it('29e (A): the note `Restore` follows the picked row ALONE, not the pair the action entries use', () => {
    // The pair (`noteActionIsBlocked`) is the rule for an action that can act on either handle. A `Restore` acts on the
    // picked row and on nothing else, so its grey-out asks about that row alone: a `Restore` drawn live over a live
    // picked row would be the silent nothing this ask exists to remove, even when a deleted note happens to be on
    // screen in the editor.
    const markedRow = answersAfter('root-1', markedNote(), liveNote());

    expect(markedRow['Note/Restore']).toBe(false);
    expect(markedRow['Note/Delete']).toBe(true);

    const liveRowMarkedOnScreen = answersAfter('root-1', liveNote(), markedNote());

    expect(liveRowMarkedOnScreen['Note/Restore']).toBe(true);
    expect(liveRowMarkedOnScreen['Note/Delete']).toBe(true);
  });

  it('a `disable` is asked when the entry is rendered, not when the model is built - one model, two answers', () => {
    // `useMenu()` builds the 27 entries ONCE (`useMenu.ts`), and a `disable` field is a thunk: the SAME built model
    // answers differently before and after a selection changes, which is why `modelItems` is still a `ref` built from
    // `menuGroups(...)` rather than a computed over the stores. `live` and `dark` below read the same `flat`.
    seed('root-1', liveNote(), liveNote());

    const { flat } = flatten();

    expect(readAnswers(flat)['Note/Delete']).toBe(false);
    expect(readAnswers(flat)['Note/Restore']).toBe(true);

    seed('root-1', markedNote(), liveNote());

    expect(readAnswers(flat)['Note/Delete']).toBe(true);
    expect(readAnswers(flat)['Note/Restore']).toBe(false);
  });
});

/* ------------------------------------------------------------------ *
 * ITEM 28 (2026-10-30, docs/P5-PLAN.md section 2): the two `Properties` entries, and your answer (a) to the grey-out
 * question this stop asked - "is `Properties` dark over a deleted selection, following ask 29's grey-out family in
 * `src/features/trash/deletedSelection.ts`, or is it always live because reading a row is not an action on it?" Your
 * word: (a), always live.
 *
 * WHAT THAT MEANS IN CODE is an ABSENT `disable` field on both entries - the first row pins it in the very seeded state
 * that darkens all nine greyed entries (the eight ask 29 named plus item 26's `Node/Move`), so the answer is "these two
 * are not dark", measured against "those nine are". The second row pins the wiring: each entry calls its OWN thunk and
 * nothing else, which is what keeps the `Node` half reading the tree's handle and the `Note` half reading the note pair
 * (`src/features/browse/useBrowseComposition.ts` supplies both). The third row measures the file the two entries were
 * added to, re-taken at the item-26 stop.
 *
 * What is NOT pinned here is the drawing (`MenuList.vue`'s `:disable` bindings are counted in
 * `src/components/BrowseChrome.test.ts`) and what a `Properties` dialog shows - that is `src/components/PropertiesDialog.vue`'s
 * own test file and, for the screen, your browser reading, which has not been taken.
 * ------------------------------------------------------------------ */

describe('the two `Properties` entries (2026-10-30, item 28: your word "1 both", your answer (a) on the grey-out)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    installWindowStub();
  });

  /** The same seeding the ask 29 block above uses, re-declared here rather than shared between two describes. */
  const seedSelection = (pickedFolder: string | null, pickedRow: Note | null, onScreen: Note | null) => {
    useTreeStore().loadTree(twoFolders());
    useTreeStore().selectNodeKey(pickedFolder);

    if (pickedRow === null) {
      useNotesStore().clearSelected();
    } else {
      useNotesStore().selectRow(pickedRow);
    }

    useEditorStore().currentNote = onScreen;
  };

  it('neither entry carries a grey-out, in the very state that darkens all nine greyed entries', () => {
    // A marked folder picked in the tree, a marked note picked in the table AND a marked note on screen: every handle
    // ask 29 (C) and (D) reads is deleted at once - and item 26's `Node/Move` is darkened by the same read.
    seedSelection('folder-marked', markedNote(), markedNote());

    const { flat } = flatten();

    const dark = flat.filter((entry) => entry.disable !== undefined).map((entry) => `${entry.group}/${entry.label}`);

    // The nine are dark - so the two below are not dark because they were left out, not because nothing is.
    expect(dark).toEqual(GREYED_ENTRIES);

    for (const [group, label] of [
      ['Node', 'Properties'],
      ['Note', 'Properties'],
    ]) {
      const entry = flat.find((item) => item.group === group && item.label === label)!;

      expect(entry, `${group}/${label} exists`).toBeDefined();
      expect(entry.disable, `${group}/${label} carries no disable field`).toBeUndefined();
      expect(entry.command, `${group}/${label} keeps its command`).not.toBeUndefined();
      expect(entry.icon, `${group}/${label} keeps its icon`).toBe('info');
      // A dark entry is still drawn with its tooltip (29c A); a live one is drawn with its tooltip for the same reason
      // walk step 22 asks: `MenuList.vue` renders one only when the field is present.
      expect(entry.tooltip.length, `${group}/${label} keeps a tooltip`).toBeGreaterThan(0);
    }
  });

  it('each entry calls its OWN thunk, once, and nothing else - the two are not one thunk wearing two labels', () => {
    for (const [group, label, handler] of [
      ['Node', 'Properties', 'nodeProperties'],
      ['Note', 'Properties', 'noteProperties'],
    ] as const) {
      const { calls, flat } = flatten();
      const entry = flat.find((item) => item.group === group && item.label === label)!;

      entry.command?.();

      expect(calls, `${group}/${label}`).toEqual([handler]);
    }
  });

  it('the file the entries were added to is MEASURED: 287 lines, 37 OVER the 250 aim, 213 short of 500', () => {
    /* The ruling of 2026-10-30 (docs/P5-PLAN.md section 3): aim under 250, allowed up to 500, a file that REACHES 500 is
       redesigned. `menuGroups.ts` crossed the aim on item 28 - it read 233 before the two entries joined - and the
       number is written as a number rather than excused: an 11-line entry and an 8-line twin into a 233-line file,
       plus four lines of re-typed header naming them, landed at 256 (6 OVER, 244 short of 500 at that stop).
       RE-POINTED the same day by item 26 (the folder move): 256 -> 287, read off `git diff HEAD --numstat` as 34
       insertions / 3 deletions - a 22-line entry (the `Move` block with its 11 comment lines), and 15 re-typed header
       lines: the model count 26 -> 27, the bullet naming where the new entry's rules live, the caller-thunk count 23 ->
       26, and the paragraph that names the entries with no other opener (`handleMoveFolder` joined that family, and for
       it the dark entry IS the whole refusal THIS file writes - the wording of 2026-10-31, which scopes it: the note
       move is refused below `menuGroups.ts` too). 37 OVER the aim, 213 short of the redesign line - and the answer to
       a full file is still a smaller file (D20): the next entry that does not fit is a THIRD split, not an exception.
       The count below uses `wc -l`'s convention (the split answers one MORE than `wc -l` because a final newline
       leaves an empty element), the same convention `useBrowseComposition.test.ts` names. */
    const lines = (source: string) => source.split('\n').length - 1;

    expect(lines(menuGroupsSource)).toBe(287);
    expect(lines(menuGroupsSource) - 250).toBe(37);
    expect(500 - lines(menuGroupsSource)).toBe(213);
  });
});
