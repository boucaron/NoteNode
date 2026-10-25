import { ref } from 'vue';

import { useSessionStore } from '../../stores/session';

import type { MenuGroup } from '../../models/MenuModel';

/**
 * P4.1 — the menu model, moved out of `Browse.vue` unchanged.
 *
 * `Browse.vue` built this 19-entry array (5 groups) inline and passed it to `MenuList.vue`, which
 * renders it twice: `variant="bar"` on the desktop toolbar and `variant="drawer"` in the mobile drawer
 * (P3.3, decision D15). Nothing here is new: the labels, icons, tooltips and the comments explaining
 * them are the ones `Browse.vue` carried, moved as a block.
 *
 * **2026-10-25: 20 entries, 6 groups.** One entry was added by your word ("let's add something to enable the
 * already logged in user to logout") and it is named here rather than hidden in the array: a sixth group, `Session`,
 * carrying ONE item, `Log out`. It is the first entry this menu has that ends the session, and until this rung the
 * application had exactly one logout affordance in the browser - the log-out button of the permission-refusal dialog,
 * which only a refused caller ever sees. A signed-in caller who is NOT refused had no way out of the session from the
 * SPA at all.
 *
 * Why a group of its own and not an entry bolted onto an existing one: the five groups this menu already has are
 * Node / Note / Edit / View / Help, and none of them is what ending a session is. And why the menu at all: `MenuList`
 * renders this one array in BOTH surfaces (decision D15), so one entry here is a logout on the desktop toolbar AND in
 * the mobile drawer, with the tooltip, the icon and the label the menu model already carries - no new markup anywhere.
 * The other thing that decides the place: this menu lives in `/browse`, and `/browse` is the one route this SPA guards
 * with the backend (`src/router/index.ts` asks `/check-auth`), so every caller who can see this item has a session the
 * backend has just validated.
 *
 * Two things this extraction deliberately does NOT change:
 *  - **the shortcut handlers stay global** (`Browse.vue`'s `handleKeyDown`), they move in P4.8;
 *  - **19 of the 20 commands are supplied by the caller as thunks**, which is how it already worked: the menu is
 *    built near the top of `setup()` while the handlers are declared further down, so the indirection
 *    defers the lookup. Passing the functions directly would hit them before they are initialised.
 *
 * **THE ONE ENTRY THAT IS NOT A CALLER THUNK, AND WHY.** `Session` / `Log out` is the exception, named here instead
 * of left for a reader to notice in the array: its command calls `useSessionStore()` reached inside THIS composable,
 * and `MenuHandlers` carries no `logout` member. Two measured reasons, not a preference:
 *  - the caller that supplies the other 19 thunks, `src/features/browse/useBrowseComposition.ts`, sits at EXACTLY 250
 *    lines - the whole of this project's file-size budget, zero headroom - and that number is pinned in two places
 *    (`src/features/browse/useBrowseComposition.test.ts` and `src/features/browse/useBrowseDialogViews.test.ts`, which
 *    measure each other). The thunk plus the store line took it to 257 and both pins failed; the rule for a file over
 *    budget is a smaller file, never an exception, and this entry is not worth splitting that file for.
 *  - a feature composable reaching the store its action belongs to is already the shape of this tree:
 *    `src/features/browse/useBrowseModel.ts` calls `useUserStore()`, `src/features/editor/useMarkdownEditor.ts`
 *    calls `useEditorStore()`, `src/features/navigation/useLayoutPanels.ts` calls `useUiStore()`. Ending the session
 *    is `src/stores/session.ts`'s action - the same one `src/App.vue` and `src/router/index.ts` already reach - and a
 *    menu is not the place to route it through a caller that does not own it.
 * So `useBrowseComposition.ts` keeps its 19 thunks and its 250 lines, and this file owns 1 of the 20 commands.
 *
 * Every entry keeps its `tooltip` (walk step 22 requires 19/19 in BOTH surfaces; the added entry keeps one too, so
 * the count this file's own test now answers is 20/20), and
 * `src/features/ui/useMenu.test.ts` pins the (group, label, icon, tooltip) tuples plus which handler
 * each command calls — so a later step cannot silently drop or re-wire a menu entry.
 */
export interface MenuHandlers {
  // Node
  newNode: () => void;
  renameNode: () => void;
  deleteNode: () => void;
  refreshTree: () => void;
  // Note
  newNote: () => void;
  renameNote: () => void;
  moveNote: () => void;
  saveNote: () => void;
  deleteNote: () => void;
  // Edit (stubs that only log to the console today — unchanged by P4)
  cutNote: () => void;
  copyNote: () => void;
  pasteNote: () => void;
  // View
  fontIncrease: () => void;
  fontDecrease: () => void;
  fontDefaults: () => void;
  dayMode: () => void;
  nightMode: () => void;
  // Help
  openHelp: () => void;
  showAbout: () => void;
  // 19 members, and 19 caller thunks - the 20th menu entry (`Session` / `Log out`) is NOT listed here on purpose:
  // its command reaches `src/stores/session.ts` from inside this composable, for the two measured reasons at the
  // top of this comment. `MenuHandlers` stays exactly what its name says: the handlers the caller owns.
}

export function useMenu(handlers: MenuHandlers) {
  /* Not a caller handler: the session store is the one owner of "end this session", and this menu reaches it the way
     useBrowseModel reaches the user store. `src/stores/session.ts` navigates the browser to the backend logout
     address; this file only offers the command. See this file's header for why it is not a caller thunk. */
  const sessionStore = useSessionStore();

  const modelItems = ref<MenuGroup[]>([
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
      // NEW 2026-10-25 - the sixth group, one entry. Appended last on purpose: `MenuList` renders groups in array
      // order, so this sits at the right-hand end of the desktop toolbar and at the foot of the mobile drawer, away
      // from the actions a caller is in the middle of, and it cannot displace a group whose place a shortcut or an
      // older pin already fixes.
      label: 'Session',
      icon: 'account_circle',
      items: [
        {
          label: 'Log out',
          // 'exit_to_app' and 'account_circle' are long-standing Material Icons ligatures - the set `main.ts` imports.
          // No shortcut on purpose, the same reason `Rename` and `Delete` have none: the global key handler is the
          // owner of Alt+... combinations and ending a session from a keystroke is not something to add unasked.
          icon: 'exit_to_app',
          command: () => sessionStore.logout(),
          // Says what it does and promises nothing about where the browser lands afterwards: the address the backend
          // sends a completed logout to is the backend's own configured post-logout address, not this file's call.
          tooltip: 'Sign out of this session',
        },
      ],
    },
  ]);

  return { modelItems };
}
