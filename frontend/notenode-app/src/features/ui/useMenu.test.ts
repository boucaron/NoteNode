import { describe, expect, it } from 'vitest';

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

describe('useMenu (P4.1)', () => {
  it('keeps the 5 groups in the order Browse.vue built them', () => {
    const { groups } = flatten();

    expect(groups).toEqual(['Node', 'Note', 'Edit', 'View', 'Help']);
  });

  it('keeps all 19 entries, each with its label, icon and tooltip, in order', () => {
    const { flat } = flatten();

    expect(flat.length).toBe(19);
    expect(flat.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip }))).toEqual(
      EXPECTED.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
    );
  });

  it('every entry carries a non-empty tooltip (walk step 22: 19 / 19, bar AND drawer)', () => {
    const { flat } = flatten();

    expect(flat.filter((entry) => entry.tooltip.length === 0)).toEqual([]);
  });

  it('every entry has a command and it calls exactly its own handler, once', () => {
    const { calls, flat } = flatten();

    expect(flat.filter((entry) => entry.command === undefined)).toEqual([]);

    flat.forEach((entry, index) => {
      entry.command?.();

      expect(calls[index]).toBe(EXPECTED[index]!.handler);
    });

    expect(calls.length).toBe(19);
    expect([...calls].sort()).toEqual([...HANDLER_NAMES].sort());
  });
});
