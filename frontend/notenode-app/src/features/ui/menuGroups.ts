import type { MenuGroup } from '../../models/MenuModel';
import type { MenuHandlers } from './useMenu';

/**
 * THE MENU MODEL: 22 entries in 6 groups (Node / Note / Edit / View / Help / Session), built as data.
 *
 * It lives in this file since 2026-10-25 because the composable that used to hold it inline went over this project's
 * 250-line budget for a non-test source file (decision **D20**) and the rule for a file over budget is to split it,
 * never to excuse it (the same answer **D22** / **D23** / **D24** gave every earlier time). `useMenu.ts` is the
 * composable and the caller's contract; this file is the array, and the split moves no entry, no label, no icon, no
 * tooltip, no command and no order: the entries are the ones `useMenu.test.ts` pins, tuple for tuple, and its numbers
 * are re-pointed here rather than re-decided.
 *
 * HOW THE SIZE GOT THERE, said plainly because it is the reason a split is owed at all: the array was 207 lines in
 * `useMenu.ts` at the close of phase P4 and 269 lines with the `Session` group's `Log out` entry added on 2026-10-25 -
 * so this file was already over the cap before the folder-history piece touched it, and adding an entry to an
 * over-budget file is the one thing the rule forbids. Splitting it is the correction; the entry is the occasion.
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
 *  - every entry keeps a `tooltip` (walk step 22 requires one in BOTH surfaces: `MenuList.vue` renders a tooltip only
 *    when the field is present), which is why `useMenu.test.ts` counts 22/22.
 *
 * `sessionLogout` is the one command this file is handed rather than read off `handlers`: the `Log out` entry is not a
 * caller thunk, and the two measured reasons for that - the caller that supplies the other 21 sits at its own file-size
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
      ],
    },
    {
      label: 'Edit',
      icon: 'edit',
      items: [
        {
          label: 'Cut Note',
          icon: 'content_cut',
          command: () => handlers.cutNote(),
          // Alt-only on purpose (P3.3): Cmd+X / Ctrl+X belong to the editor. The stub
          // status is unchanged - these entries still only log to the console.
          tooltip: 'Cut a note (Alt+X) - not implemented yet',
        },
        {
          label: 'Copy Note',
          icon: 'content_copy',
          command: () => handlers.copyNote(),
          tooltip: 'Copy a note (Alt+C) - not implemented yet',
        },
        {
          label: 'Paste Note',
          icon: 'content_paste',
          command: () => handlers.pasteNote(),
          tooltip: 'Paste a note (Alt+V) - not implemented yet',
        },
      ],
    },
    {
      label: 'View',
      icon: 'visibility',
      items: [
        {
          label: 'Font Increase',
          icon: 'add',
          command: () => handlers.fontIncrease(),
          tooltip: 'Increase the font size',
        },
        {
          label: 'Font Decrease',
          icon: 'remove',
          command: () => handlers.fontDecrease(),
          tooltip: 'Decrease the font size',
        },
        {
          label: 'Font Defaults',
          icon: 'tune',
          command: () => handlers.fontDefaults(),
          tooltip: 'Reset the font size',
        },
        {
          label: 'Day Mode',
          icon: 'light_mode',
          command: () => handlers.dayMode(),
          tooltip: 'Day Mode Display',
        },
        {
          label: 'Night Mode',
          icon: 'dark_mode',
          command: () => handlers.nightMode(),
          tooltip: 'Night Mode Display',
        },
      ],
    },
    {
      label: 'Help',
      icon: 'help',
      items: [
        {
          label: 'Documentation',
          icon: 'menu_book',
          // P3.2: this item used to have a label, an icon and a tooltip and no command at
          // all - clicking it did nothing. /help is a real page now (src/views/HelpPage.vue)
          // and ?redirect is what its "Back" button uses to return here.
          command: () => handlers.openHelp(),
          tooltip: 'Open Documentation',
        },
        {
          label: 'About',
          icon: 'info',
          command: () => handlers.showAbout(),
          tooltip: 'About the application',
        },
      ],
    },
    {
      // NEW 2026-10-25 - the sixth group, one entry, added on your word ("let's add something to enable the already
      // logged in user to logout"). Appended last on purpose, for the reason this file's header names: `MenuList`
      // renders groups in array order, so this sits away from the actions a caller is in the middle of and cannot
      // displace a group whose place an older pin already fixes. It is the first entry this menu has that ends the
      // session, and until that rung the application had exactly one logout affordance in the browser - the log-out
      // button of the permission-refusal dialog, which only a refused caller ever sees.
      label: 'Session',
      icon: 'account_circle',
      items: [
        {
          label: 'Log out',
          // 'exit_to_app' and 'account_circle' are long-standing Material Icons ligatures - the set `main.ts` imports.
          // No shortcut on purpose, the same reason `Rename` and `Delete` have none: the global key handler is the
          // owner of Alt+... combinations and ending a session from a keystroke is not something to add unasked.
          icon: 'exit_to_app',
          command: () => sessionLogout(),
          // Says what it does and promises nothing about where the browser lands afterwards: the address the backend
          // sends a completed logout to is the backend's own configured post-logout address, not this file's call.
          tooltip: 'Sign out of this session',
        },
      ],
    },
  ];
}
