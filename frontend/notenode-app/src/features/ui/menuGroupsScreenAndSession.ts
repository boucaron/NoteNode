import type { MenuGroup } from '../../models/MenuModel';
import type { MenuHandlers } from './useMenu';

import { featureEnabled } from '../../flags';

/**
 * THE FOUR GROUPS THE MENU ARRAY MOVED INTO HERE ON 2026-10-26, and the move is a MOVE and not a rewrite: `Edit`,
 * `View`, `Help` and `Session` are the entries `useMenu.test.ts` pins, tuple for tuple, in the same order, with the same
 * labels, icons, tooltips, commands and comments - including the `Session` group's note about being appended last and
 * the `Help` group's note about the `Documentation` entry once having no command at all. Nothing was renamed and nothing
 * was reworded on the way in.
 *
 * WHY A SPLIT AND WHY THESE FOUR. The array lived in one file, `./menuGroups.ts`, since 2026-10-25, when that file went
 * over this project's 250-line budget for a non-test source file (decision **D20**) and the rule for a file over budget
 * is a smaller file, never an exception. On 2026-10-26 the recycle bin's browser half needed TWO entries - one in the
 * `Node` group and one in the `Note` group, ruling (f) of `docs/P5-PLAN.md` item 21 - and `menuGroups.ts` measured 241
 * with 9 lines to spare, which one entry of about 7 to 9 lines could just cover and two entries cannot. The answer the
 * rule has given every earlier time is the answer again: split first, add after. The two groups that grew are the two
 * that stayed where they were, and these four, which no new entry touches, came here.
 *
 * WHY THESE FOUR TRAVEL TOGETHER, said so the name is not a guess: they are the whole of what this menu offers that is
 * not an action on a folder or on a note. `Edit` is the clipboard pair (`Cut` / `Copy` / `Paste`, still the three
 * `console.log` stubs), `View` is the screen (font up, font down, font defaults, day, night), `Help` is the page and the
 * About dialog, `Session` is the log out. The `Node` and `Note` groups act on something the user picked or is about to
 * create; these four act on the window and on the sign-in.
 *
 * `sessionLogout` is handed to this function rather than read off `handlers` for the one measured reason `./useMenu.ts`
 * writes down: the `Log out` entry is not a caller thunk, and its command reaches `src/stores/session.ts` from inside
 * that composable. The reason travels with the entry, so the reason is named here too and `useMenu.ts` keeps the full
 * account of it.
 *
 * **2026-11-06 (P8 row `R8.2` half 1, the single-note Markdown export): a SECOND command is handed in the same way,
 * for the same measured reason.** `Export Note` joins the `Edit` group - the three clipboard entries of this group act
 * on the note on screen, which is the same subject an export has - and its command is NOT a `MenuHandlers` member,
 * because the caller that supplies those 26 thunks, `src/features/browse/useBrowseComposition.ts` (279 lines, 29 over
 * the 250 aim, pinned in `useBrowseComposition.test.ts`), is the one file this tree forbids growing to hold a thunk.
 * `useMenu.ts` already reaches `src/stores/editorStore.ts` for its grey-outs and reads `editorStore.currentNote` in
 * those thunks, so that file is where the note is read and this file only calls the command it is handed - the
 * `sessionLogout` route, one parameter further along, `menuGroups.ts` forwarding it. The flag that switches the entry
 * is read ONCE, HERE, in the file that owns the entry (`src/flags.ts`'s `featureEnabled`, the mechanism `ASK 112` ruled
 * "(A)"): OFF filters the entry out of the group, which is the same switch shape `src/features/history/historyPanelColumns.ts`
 * carries for `R8.1` - no entry means no command, so nothing can reach the export with the flag off.
 */
export function menuGroupsScreenAndSession(
  handlers: MenuHandlers,
  sessionLogout: () => void,
  exportNote: () => void,
): MenuGroup[] {
  return [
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
        // NEW 2026-11-06 (P8 row `R8.2` half 1, the owner's words that opened the row: "you can export a note as md").
        // LAST in this group, the standing position rule every entry above follows. No shortcut, the standing reason:
        // the global key handler owns the Alt+... combinations and this entry was not asked to have one. Its icon is
        // `save_alt`, measured against `@quasar/extras/exports/material-icons/icons.json` (`matSaveAlt`), the glyph list
        // the `material-icons.css` ligature font is built from - the same measurement `restore`, `info` and `move` were
        // checked against. Its subject is the note on screen, like the three clipboard entries above it - which is why it
        // joins HERE and not the `Note` group of `./menuGroups.ts`, a file measured at 333 lines (83 over the 250 aim,
        // pinned in `useMenuProperties.test.ts`) whose own header names the one thing the rule forbids: adding an entry
        // to an over-budget file.
        // NO grey-out: an export is a READ, and your answer (a) of 2026-10-30 (item 28) ruled that a reader is not an
        // action on a row - the same ruling that leaves the two `Properties` entries and the two `History` entries live
        // over a deleted selection, so a marked note can still be exported while it waits in the tree.
        // The guard is not here either: `src/features/export/markdownExport.ts` answers "no note on screen" with a named
        // refusal and downloads nothing, as `src/features/trash/useTrashPanel.ts` guards the two `Restore` entries the
        // same way for its own thunk.
        // THE SWITCH, read ONCE for this feature and read here: OFF and the entry is not in the group at all, so there is
        // no command to press (`src/flags.test.ts` pins that no other file reads this key).
        ...(featureEnabled('VITE_FEATURE_MARKDOWN_EXPORT')
          ? [
              {
                label: 'Export Note',
                icon: 'save_alt',
                command: () => exportNote(),
                tooltip: 'Save this note as a Markdown file',
              },
            ]
          : []),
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
