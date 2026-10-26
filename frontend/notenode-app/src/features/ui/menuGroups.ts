import type { MenuGroup } from '../../models/MenuModel';
import type { MenuHandlers } from './useMenu';

import { menuGroupsScreenAndSession } from './menuGroupsScreenAndSession';

/**
 * THE MENU MODEL: 24 entries in 6 groups (Node / Note / Edit / View / Help / Session), built as data. This file carries
 * the composer and the two groups that act on a folder or on a note; the other four groups left for
 * `./menuGroupsScreenAndSession.ts` on 2026-10-26 and every one of their entries, labels, icons, tooltips, commands,
 * order and attached comments came across unchanged.
 *
 * It has lived in this folder since 2026-10-25, when the composable that used to hold the array inline went over this
 * project's 250-line budget for a non-test source file (decision **D20**) and the rule for a file over budget is a
 * smaller file, never to excuse it (the same answer **D22** / **D23** / **D24** gave every earlier time). It was split
 * a second time on 2026-10-26 for the same reason and by the same measurement: the file stood at 241 lines with 9 to
 * spare, the recycle bin's browser half needed an entry in EACH of its two groups under ruling (f) of
 * `docs/P5-PLAN.md` item 21, two entries of 7 to 9 lines each do not fit in 9, and the answer to a 251 has never been
 * an exception here. The groups that grew stayed; the four that did not moved.
 *
 * HOW THE SIZE GOT THERE, kept from the header this array used to live under because it is the reason a second split
 * was owed before any entry was added: the array was 207 lines in `useMenu.ts` at the close of phase P4 and 269 lines
 * with the `Session` group's `Log out` entry added on 2026-10-25 - so the file was already over the cap before the
 * folder-history piece touched it, and adding an entry to an over-budget file is the one thing the rule forbids.
 *
 * WHY THE ENTRY ORDER IS WHAT IT IS, kept from the header this array used to live under:
 *  - `MenuList` renders groups in array order, so a new group is APPENDED (`Session` sits at the right-hand end of the
 *    desktop toolbar and at the foot of the mobile drawer) rather than spliced into a place a shortcut or an older pin
 *    already fixes.
 *  - the same rule placed the `Node` group's `History` entry (2026-10-25, Piece B: the folder history opens from the
 *    folder menu, one folder per dialog, nothing selected means nothing opens) at the END of its group, and the guard
 *    for it is not here: it is `src/features/history/useHistory.ts`'s `showFolderHistory`, which opens nothing when the
 *    tree has no selection.
 *  - the `Note` group's `History` entry (2026-10-26) is that entry's twin and is placed the same way - last in its
 *    group - so the two saved-version dialogs are reached from the same place in both groups. It is NOT a new opener:
 *    it calls `handleHistory`, the very handler the Notes panel's own `History` button under the notes table calls, and
 *    its guard is that owner's too (`src/features/history/useHistory.ts`, one note picked or nothing opens).
 *  - the two `Trash` entries (2026-10-26, ruling (f), your words "I would put it a link in the node and note menus")
 *    follow the same rule again - last in their group, one in each - and they are the first entries in either group
 *    that do NOT act on what the user picked. Every other entry of these two groups works on the selected folder or the
 *    selected note. A trash cannot: a marked folder is not in the tree at all, so it can never be the selection, and a
 *    guard for "nothing picked, nothing opens" would make the entry unreachable from the very things it lists. The
 *    measured reason is written in `src/features/trash/useTrash.ts`, which owns the opening and invents no guard.
 *  - every entry keeps a `tooltip` (walk step 22 requires one in BOTH surfaces: `MenuList.vue` renders a tooltip only
 *    when the field is present), which is why `useMenu.test.ts` counts 24/24.
 *
 * `sessionLogout` is the one command this file is handed rather than read off `handlers`: the `Log out` entry is not a
 * caller thunk, and the two measured reasons for that - the caller that supplies the other 23 sits at its own file-size
 * budget, and ending a session belongs to `src/stores/session.ts` - are written in `useMenu.ts`, which is where the
 * store is reached.
 */
export function menuGroups(handlers: MenuHandlers, sessionLogout: () => void): MenuGroup[] {
  return [
    {
      label: 'Node',
      icon: 'folder',
      items: [
        {
          label: 'New',
          icon: 'add',
          command: () => handlers.newNode(),
          tooltip: 'Create a new node',
        },
        {
          label: 'Rename',
          icon: 'edit',
          command: () => handlers.renameNode(),
          // No shortcut on purpose: Alt+R belongs to notes (see handleKeyDown, which wires
          // only note actions). Same style as "Create a new node" / "Refresh the Tree Node".
          tooltip: 'Rename a node',
        },
        {
          label: 'Delete',
          icon: 'delete',
          command: () => handlers.deleteNode(),
          // Alt+D belongs to notes as well - deleting a node has no hotkey.
          tooltip: 'Delete a node',
        },
        {
          label: 'Refresh',
          icon: 'refresh',
          command: () => handlers.refreshTree(),
          tooltip: 'Refresh the Tree Node',
        },
        {
          // NEW 2026-10-25 (Piece B, the folder-history read side): the folder half of the saved-versions dialog, and
          // the same dialog the note route opens. Its guard lives with the owner of that dialog, not in this array:
          // `useHistory.ts`'s `showFolderHistory` opens nothing when the tree has no selection, so clicking this entry
          // with nothing picked does nothing at all - no dialog, no request, no error dialog, the same three nothing
          // the note route has always answered for the same case.
          // No shortcut on purpose, the same reason `Rename` and `Delete` have none: the global key handler owns the
          // Alt+... combinations, and asking for a folder's history from a keystroke is not something to add unasked.
          label: 'History',
          icon: 'history',
          command: () => handlers.nodeHistory(),
          tooltip: 'Read the saved versions of a folder',
        },
        {
          // NEW 2026-10-26 (docs/P5-PLAN.md item 21, rulings (b)4, (d)1, (e)1 and (f), all your word): the folder half
          // of the trash. It opens `src/features/trash/TrashDialog.vue` for folders, and it is deliberately WITHOUT the
          // guard its `History` neighbour above has: a folder that was deleted is not in the tree, cannot be selected,
          // and an entry that waited for a selection would never be able to list what this one lists. The icon is the
          // same `delete` ligature the `Delete` entry uses because it is a name this application already renders, and
          // the two are told apart by the label - `Delete` marks the folder you picked, `Trash` shows the folders a
          // marking delete already took away and offers the restore nothing else in this app offers.
          // No shortcut, for the standing reason: the global key handler owns the Alt+... combinations.
          label: 'Trash',
          icon: 'delete',
          command: () => handlers.nodeTrash(),
          tooltip: 'Show the folders you deleted',
        },
      ],
    },
    {
      label: 'Note',
      icon: 'description',
      items: [
        {
          label: 'New',
          icon: 'add',
          command: () => handlers.newNote(),
          tooltip: 'Create a new note (Alt+N/Cmd+N)',
        },
        {
          label: 'Rename',
          icon: 'edit',
          command: () => handlers.renameNote(),
          tooltip: 'Rename a note (Alt+R/Cmd+R, F2)',
        },
        {
          label: 'Move',
          icon: 'move',
          command: () => handlers.moveNote(),
          tooltip: 'Move a note',
        },
        {
          label: 'Save',
          icon: 'save',
          command: () => handlers.saveNote(),
          tooltip: 'Save a note (Alt+W/Cmd+W)',
        },
        {
          label: 'Delete',
          icon: 'delete',
          command: () => handlers.deleteNote(),
          tooltip: 'Delete a note (Alt+D/Cmd+D)',
        },
        {
          // NEW 2026-10-26: the `Note` group's twin of the `Node` group's `History` entry, added on your word so the
          // two panels line up. Same position (last in its group), same icon, no shortcut for the same reason the
          // `Rename` / `Delete` entries have none. The opener is not new and nothing here guards it: the handler is
          // `src/features/history/useHistory.ts`'s own `handleHistory` - the button under the notes table's handler -
          // handed through the composition as `noteHistory`, and it keeps that owner's "no note picked, nothing opens".
          label: 'History',
          icon: 'history',
          command: () => handlers.noteHistory(),
          tooltip: 'Read the saved versions of a note',
        },
        {
          // NEW 2026-10-26, the note twin of the entry above and the other half of ruling (f): one dialog, two entries,
          // one in each of the two groups this file keeps. Same lack of guard and the same measured reason for it. What
          // this list shows is decided by the backend's query, not here: a note the delete marked, and a note that is
          // whole and still active under a folder that is marked or gone (ruling (d)1), which is why the table says
          // which of the two a row is.
          label: 'Trash',
          icon: 'delete',
          command: () => handlers.noteTrash(),
          tooltip: 'Show the notes you deleted',
        },
      ],
    },
    // The four groups that no new entry touches, moved whole to `./menuGroupsScreenAndSession.ts` on 2026-10-26 so the
    // two groups above had room for the entries ruling (f) named. The spread is the move: the order is the order the
    // single array had, `MenuList` still renders it as six groups, and nothing in these four groups is a copy of a
    // name another owner already owns (D26 rule 2 - the entries are data, and the handlers they call stay in
    // `useMenu.ts`'s `MenuHandlers` contract).
    ...menuGroupsScreenAndSession(handlers, sessionLogout),
  ];
}
