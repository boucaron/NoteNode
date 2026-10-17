import { ref } from 'vue';

import type { MenuGroup } from '../../models/MenuModel';

/**
 * P4.1 — the menu model, moved out of `Browse.vue` unchanged.
 *
 * `Browse.vue` built this 19-entry array (5 groups) inline and passed it to `MenuList.vue`, which
 * renders it twice: `variant="bar"` on the desktop toolbar and `variant="drawer"` in the mobile drawer
 * (P3.3, decision D15). Nothing here is new: the labels, icons, tooltips and the comments explaining
 * them are the ones `Browse.vue` carried, moved as a block.
 *
 * Two things this extraction deliberately does NOT change:
 *  - **the shortcut handlers stay global** (`Browse.vue`'s `handleKeyDown`), they move in P4.8;
 *  - **the commands are supplied by the caller as thunks**, which is how it already worked: the menu is
 *    built near the top of `setup()` while the handlers are declared further down, so the indirection
 *    defers the lookup. Passing the functions directly would hit them before they are initialised.
 *
 * Every entry keeps its `tooltip` (walk step 22 requires 19/19 in BOTH surfaces), and
 * `src/features/ui/useMenu.test.ts` pins the 19 (group, label, icon, tooltip) tuples plus which handler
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
}

export function useMenu(handlers: MenuHandlers) {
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
  ]);

  return { modelItems };
}
