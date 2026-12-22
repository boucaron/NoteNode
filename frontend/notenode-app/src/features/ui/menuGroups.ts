import type { MenuGroup } from '../../models/MenuModel';
import type { MenuAvailability, MenuHandlers } from './useMenu';

import { menuGroupsScreenAndSession } from './menuGroupsScreenAndSession';

import { featureEnabled } from '../../flags';
import { msg } from '../../i18n/messages';

/**
 * THE MENU MODEL: six groups (Node / Note / Edit / View / Help / Session), built as data. This file composes
 * the model and builds the two groups that act on a folder or on a note: `Node` and `Note`. The four groups
 * no new entry touches live in `./menuGroupsScreenAndSession.ts`, and the spread at the bottom of this file
 * IS that move: the order is the order the single array had and `MenuList` still renders six groups.
 *
 * WHY THE FILE EXISTS (decision **D20**, 2026-10-30): the composable that used to hold this array inline went
 * over the project's 250-line budget for a non-test source file, and the rule for a file over budget is a
 * smaller file, never an exception. This file stands OVER that aim and short of the 500-line redesign line;
 * `test/census.ts` holds the number and `useMenuProperties.test.ts` re-takes it. The ruling this header
 * carries is split first, add after: the file still fits an entry, and the next entry that does not fit IS
 * the third split, whichever group it belongs to - the two groups that grew are the ones it would separate.
 *
 * WHY THE ORDER IS WHAT IT IS:
 *  - `MenuList` renders groups in array order, so a new group is APPENDED: `Session` sits at the right-hand
 *     end of the desktop toolbar and at the foot of the mobile drawer. Nothing is spliced into a place a
 *     shortcut or a pinned flat row index already fixes.
 *  - every entry joins LAST in its group, and `useMenu.test.ts` pins the last row of these two groups and the
 *     group boundary that follows it. A middle splice would move rows those tests name.
 *  - the two groups are twins entry by entry - the same eight entries in each, plus one export in each.
 *  - which group an entry belongs to is decided by its SUBJECT, not by its act: the `Node` thunks read
 *     `treeStore.selectedNode` (through `useMenu.ts`'s `folderActionBlocked` / `newNodeBlocked`), the `Note`
 *     thunks the picked notes row and the note on screen - why `Export Folder` sits in `Node` and `Export
 *     Note` in `Note` while both draw the same glyph.
 *  - a marked folder or note is reachable only because the show-deleted tick puts it in the tree or the
 *     table; nothing picked, or a picked row that is not deleted, answers nothing.
 *  - NO FOLDER ENTRY HAS A SHORTCUT, which every entry below repeats: the global key handler wires the
 *     `Alt+...` combinations to note actions only, and asking a folder action from a keystroke is not
 *     something to add unasked.
 *
 * THE GUARD FOR AN ENTRY IS NEVER IN THIS ARRAY: it lives with the owner of the handler the entry calls, so
 * it is written once and cannot disagree with itself. This file says only which entry asks which question.
 * `History` -> `src/features/history/useHistory.ts`: `showFolderHistory` opens nothing when the tree has no
 * selection; `handleHistory` - the notes panel's own button's handler, handed through the composition as
 * `noteHistory` - keeps the same rule for one note. Nothing picked means no dialog, no request, no error.
 * `Restore` -> `src/features/trash/useTrashPanel.ts`'s `handleNodeRestore` / `handleNoteRestore`: nothing
 * picked, or a picked row that is not deleted, answers nothing. `Properties` ->
 * `src/stores/propertiesStore.ts` writes nothing for a row with no identifier; the dialog reading the row is
 * `src/components/PropertiesDialog.vue`, mounted once by `src/components/BrowseOtherDialogs.vue`. `Move` ->
 * `src/features/move/useMoveFolderDialog.ts`'s `handleMoveFolder` opens nothing for a tree with no
 * selection; the rule itself is not here - whether a move closes a loop, whether either delete-marked side
 * moves, whether a ROOT moves (a ROOT cannot) and a stale counter are answered by
 * `backend/.../service/NoteNodeMoveService.java`, whose sentence the user reads, the loop guard one native
 * database statement behind it; the note side refuses a marked note or a marked destination with 409
 * (`NoteService.moveNote`). Exports -> `src/features/export/markdownExport.ts` answers "no note on screen"
 * with a named refusal and downloads nothing; `src/features/export/treeZipExport.ts` refuses nothing-picked
 * and a marked folder with its own copy. Each handle is read AT THE PRESS, in `./useMenu.ts`.
 *
 * THE GREY-OUTS. Ask 29 (2026-10-28; answers 29a C, 29b A, 29c A, 29d B, 29e A), item 26 answer 6
 * (2026-10-30) and **D2** (2026-11-02) put a `disable` field on ELEVEN entries of these two groups: the
 * eight ask 29 named, the folder `Move`, the two `New`. The rules the thunks answer live in
 * `src/features/trash/deletedSelection.ts` (the nine entries acting on a row that already exists) and
 * `src/features/tree/newRowRules.ts` (the two `New` entries, choosing where a row that does not exist yet
 * may be filed); the six questions are named in `useMenu.ts`'s `MenuAvailability`.
 *  - 29d B: `Note`'s `Rename` / `Move` / `Save` / `Delete` and `Node`'s `Rename` / `Delete` go dark over a
 *     deleted selection - the whole family, not `Delete` alone. The two `Restore` entries are its mirror
 *     (29e A): dark over a LIVE selection - what their handlers already answer for a live row is nothing.
 *     An entry that looks live and does nothing is what this ruling removes.
 *  - **D2**: `Note/New` dark when nothing is picked or the picked folder is marked - a note has no home
 *     without a folder. `Node/New` dark over a marked folder but STAYS LIVE over nothing picked: nothing
 *     picked IS a root, and an account whose tree holds no folder must still be able to make one
 *     (docs/P5.1-PLAN.md section 21 item 2) - darkening it there would strand its only door. The asymmetry
 *     is the ruling, not an oversight, and `useMenuGreyouts.test.ts` pins both directions.
 *  - `Refresh` stays live (a refresh re-reads the tree and needs no folder), and the two `History`, the two
 *     `Properties` and the two exports carry no grey-out - the exports no `disable` field at all, pinned as
 *     an absence by `useMenuGreyouts.test.ts`. Every dark entry guards a WRITE; a read is not an action on a
 *     row (item 28, answer (a)). Reading a deleted row's saved versions is what the tick is for - a marked
 *     folder's history is the only account of what it held - and a marked note stays exportable here.
 *  - a dark entry stays in the list, named, with icon and tooltip, through Quasar's own `q-item` disable
 *     (29c A): the entry is the answer the user sees, not a row that vanishes.
 *  - FOUR entries have a second opener no menu can grey out: `Alt+D` on `handleDeleteNote`, `Alt+R` and
 *     `F2` on `handleRenameNote`, `Alt+N` / `Cmd+N` on `handleNewNote`
 *     (`src/features/navigation/useShortcuts.ts`). Each handler refuses on the same account its entry asks
 *     (29b A, extended to the new pair by `newRowRules.ts`), so an entry whose tooltip names a keystroke is
 *     greyed AND refused; `handleSaveNote` already refused a marked note (ask 6,
 *     `src/features/editor/noteReadOnly.ts`) - its grey-out is the half a user could not see.
 *  - `handleMoveNote`, `handleRenameNode`, `handleDeleteNode`, `handleNewNode` and `handleMoveFolder` are
 *     reached from `useBrowseComposition.ts`'s menu thunk and nowhere else in `src` (measured): there the
 *     dark entry IS the whole refusal, and no second guard was written.
 *  - An export is never dark, including over a marked folder: that state is exactly what the show-deleted
 *     tick can put under the user's click, and a dark entry would answer it with a silence instead of a
 *     reason. `treeZipExport.ts` names the asymmetry - its folder walk covers the ACTIVE tree only.
 *
 * THE COMMANDS. 26 of the entries call a `MenuHandlers` thunk supplied by the composition; `sessionLogout`,
 * `exportNote` and `exportFolder` are handed to `menuGroups` instead - accounted in `./useMenu.ts`: the
 * caller supplying the 26 thunks sits at its own file-size budget, and a command belongs where the store or
 * feature it reaches is imported (**D26**) - `src/stores/session.ts` and the two export features are
 * imported there, not here. The exports travel this file only to be forwarded, so `MenuHandlers` stays at 26
 * members.
 *
 * ONE READ PER FEATURE (**D26**: one owner for one fact). `Export Note` behind
 * `VITE_FEATURE_MARKDOWN_EXPORT` and `Export Folder` behind `VITE_FEATURE_TREE_ZIP_EXPORT`, each read ONCE
 * in the file that owns the entry it switches - this one. OFF and the entry is not in its group at all, so
 * no command exists that could reach the export. `src/flags.test.ts` (which counts reads per file) and
 * `useMenu.test.ts` pin the single read here and its absence in the other menu file.
 *
 * EVERY LABEL AND EVERY TOOLTIP IN THESE TWO GROUPS IS A DICTIONARY ASK (P8 row `R8.3`), never a literal
 * word: `src/i18n/messages.test.ts` pins 20 label asks and 18 tooltip asks here and zero literals; the
 * tuples in `menuTestFixtures.ts` read as they always did - only WHERE a word comes from moved. The words
 * follow the language live because `./useMenu.ts` builds the model in a `computed` and the dictionary reads
 * the locale at call time; nothing here re-reads a locale and no second owner of that fact was added
 * (**D26**). Every entry keeps a tooltip because `MenuList.vue` renders one only when the field is present.
 *
 * AN ICON HERE is a glyph this application can draw, measured against
 * `@quasar/extras/exports/material-icons/icons.json` - the list the `material-icons.css` ligature font is
 * built from. `matRestore`, `matInfo`, `matMove` and `matSaveAlt` were each checked there.
 */
export function menuGroups(
  handlers: MenuHandlers,
  sessionLogout: () => void,
  availability: MenuAvailability,
  exportNote: () => void,
  exportFolder: () => void,
): MenuGroup[] {
  return [
    {
      label: msg('menu.group.node.label'),
      icon: 'folder',
      items: [
        {
          label: msg('menu.node.new.label'),
          icon: 'add',
          command: () => handlers.newNode(),
          tooltip: msg('menu.node.new.tip'),
          // **D2**: dark over a folder the delete marked and over NOTHING ELSE - the asymmetry and its
          // two-way pin are in the grey-out map above. The account is
          // `src/features/tree/newRowRules.ts`'s, asked by `handleNewNode` before the dialog opens
          // (`confirmNewNode`'s marked-parent sentence is the backstop). No shortcut reaches this entry, so
          // the dark entry is the whole refusal the menu side writes for it.
          disable: availability.newNodeBlocked,
        },
        {
          label: msg('menu.node.rename.label'),
          icon: 'edit',
          command: () => handlers.renameNode(),
          tooltip: msg('menu.node.rename.tip'),
          // Ask 29 (29d B): dark over a folder the delete marked. No shortcut on purpose: `Alt+R` belongs to
          // notes (`handleKeyDown` wires note actions only).
          disable: availability.folderActionBlocked,
        },
        {
          label: msg('menu.node.delete.label'),
          icon: 'delete',
          command: () => handlers.deleteNode(),
          tooltip: msg('menu.node.delete.tip'),
          // Ask 29 (29c A): a marked folder is not marked again. `Alt+D` belongs to notes, so no hotkey
          // reaches this handler and no panel button calls it: the dark entry is the whole refusal.
          disable: availability.folderActionBlocked,
        },
        {
          label: msg('menu.node.refresh.label'),
          icon: 'refresh',
          command: () => handlers.refreshTree(),
          tooltip: msg('menu.node.refresh.tip'),
        },
        {
          // The folder half of the saved-versions dialog, the same dialog the note route opens: the guard and
          // the absence of a grey-out are the `History` ruling's. No shortcut.
          label: msg('menu.node.history.label'),
          icon: 'history',
          command: () => handlers.nodeHistory(),
          tooltip: msg('menu.node.history.tip'),
        },
        {
          // Item 22 (2026-10-27): `Trash` -> `Restore`, acting on the picked folder, same last position,
          // guarded by `handleNodeRestore`. `Delete` marks the folder you picked, `Restore` brings back the
          // one the tick shows as deleted. No shortcut.
          label: msg('menu.node.restore.label'),
          icon: 'restore',
          command: () => handlers.nodeRestore(),
          tooltip: msg('menu.node.restore.tip'),
          // Ask 29 (29e A): the mirror. Dark over a live folder - `handleNodeRestore` already answers nothing
          // for one.
          disable: availability.folderRestoreBlocked,
        },
        {
          // Item 28: the who-and-when of the picked folder, last in the group. Its guard is the store its
          // thunk writes; its account is `src/components/PropertiesDialog.vue`'s. No shortcut; no grey-out.
          label: msg('menu.node.properties.label'),
          icon: 'info',
          command: () => handlers.nodeProperties(),
          tooltip: msg('menu.node.properties.tip'),
        },
        {
          // Item 26 (2026-10-30): the folder twin of the `Note` group's `Move` entry below it - same glyph,
          // last in this group, no shortcut. The opener's nothing-picked rule and the loop rule's backend
          // owner are in the guard map above: a guard belongs to the owner of the rule, and a guard written
          // twice can disagree with itself.
          label: msg('menu.node.move.label'),
          icon: 'move',
          command: () => handlers.moveFolder(),
          tooltip: msg('menu.node.move.tip'),
          // Answer 6: a folder the delete marked may not MOVE. Answer 5 (it may not RECEIVE a move) is not a
          // grey-out at all - it is a 409 the backend answers. The same thunk `Rename` and `Delete` above
          // read: a move is a write on this row exactly as they are.
          disable: availability.folderActionBlocked,
        },
        // P8 row `R8.2` frontend half (2026-11-06): LAST in this group, no shortcut, and the same glyph the
        // `Note` group's `Export Note` draws - the same act asked of the other subject. No grey-out and never
        // dark, as the grey-out map above rules; the guard and its copy for each refusal are
        // `src/features/export/treeZipExport.ts`'s, the folder handle is read at the press, in
        // `../ui/useMenu.ts`. THE SWITCH, read ONCE for this feature and read HERE: OFF and the entry is not
        // in the group at all, so no command exists that could reach the export.
        ...(featureEnabled('VITE_FEATURE_TREE_ZIP_EXPORT')
          ? [
              {
                label: msg('menu.node.exportFolder.label'),
                icon: 'save_alt',
                command: () => exportFolder(),
                tooltip: msg('menu.node.exportFolder.tip'),
              },
            ]
          : []),
      ],
    },
    {
      label: msg('menu.group.note.label'),
      icon: 'description',
      items: [
        {
          label: msg('menu.note.new.label'),
          icon: 'add',
          command: () => handlers.newNote(),
          tooltip: msg('menu.note.new.tip'),
          // **D2**: dark when NOTHING is picked (a note has no home without a folder) or when the picked
          // folder is one the delete marked. The account is `src/features/tree/newRowRules.ts`'s
          // `noteCreateBlocked`, asked at this entry AND at `handleNewNote`: this entry's own tooltip
          // advertises `Alt+N` / `Cmd+N`, which go from `src/features/navigation/useShortcuts.ts` straight to
          // the handler, past any menu.
          disable: availability.newNoteBlocked,
        },
        {
          label: msg('menu.note.rename.label'),
          icon: 'edit',
          command: () => handlers.renameNote(),
          tooltip: msg('menu.note.rename.tip'),
          // Ask 29 (29a C + 29d B): dark over a deleted note, and `handleRenameNote` refuses too, because
          // this entry's own tooltip advertises the two keys a grey-out cannot grey out.
          disable: availability.noteActionBlocked,
        },
        {
          label: msg('menu.note.move.label'),
          icon: 'move',
          command: () => handlers.moveNote(),
          tooltip: msg('menu.note.move.tip'),
          // Ask 29 (29d B): a deleted note does not move. The menu is this handler's only opener, measured.
          disable: availability.noteActionBlocked,
        },
        {
          label: msg('menu.note.save.label'),
          icon: 'save',
          command: () => handlers.saveNote(),
          tooltip: msg('menu.note.save.tip'),
          // Ask 29 (29d B): dark over a deleted note. Nothing was added behind it - a marked note's editor is
          // already read-only and `handleSaveNote` already refuses (ask 6,
          // `src/features/editor/noteReadOnly.ts`); this grey-out is the half a user could not see.
          disable: availability.noteActionBlocked,
        },
        {
          label: msg('menu.note.delete.label'),
          icon: 'delete',
          command: () => handlers.deleteNote(),
          tooltip: msg('menu.note.delete.tip'),
          // Ask 29 (29a C + 29b A + 29c A): dark here, and refused in `handleDeleteNote` for the same reason
          // `Rename` is: `Alt+D` / `Cmd+D` reach that handler straight from
          // `src/features/navigation/useShortcuts.ts`, past any menu.
          disable: availability.noteActionBlocked,
        },
        {
          // The `Node` group's `History` twin, so the two panels line up: same position, no shortcut, nothing
          // guarded here - the handler is `useHistory.ts`'s own `handleHistory` (the notes table's own
          // button), handed through the composition as `noteHistory`.
          label: msg('menu.note.history.label'),
          icon: 'history',
          command: () => handlers.noteHistory(),
          tooltip: msg('menu.note.history.tip'),
        },
        {
          // The twin above, `Trash` -> `Restore`, same position, same owner rule (`handleNoteRestore`). A
          // whole note that only the folder above it hides is NOT restored here: restoring an already active
          // note answers 200 with the row and nothing written.
          label: msg('menu.note.restore.label'),
          icon: 'restore',
          command: () => handlers.noteRestore(),
          tooltip: msg('menu.note.restore.tip'),
          // Ask 29 (29e A): its twin's mirror, on the one handle it acts on - the picked row.
          disable: availability.noteRestoreBlocked,
        },
        {
          // Item 28: the twin above, same position, same dialog, same store as guard, no grey-out. Its
          // subject is the picked note row, or the note on screen when the table has none.
          label: msg('menu.note.properties.label'),
          icon: 'info',
          command: () => handlers.noteProperties(),
          tooltip: msg('menu.note.properties.tip'),
        },
        // P8 row `R8.2` half 1 (2026-11-06): the export of a note as Markdown, in the `Note` group for the
        // subject rule above. LAST in this group, no shortcut, the same glyph as the folder half above, no
        // grey-out (a READ, answer (a): a marked note stays exportable). The guard is
        // `src/features/export/markdownExport.ts`'s - a named refusal answering "no note on screen" - and the
        // note is read at the press, in `./useMenu.ts`. THE SWITCH, read ONCE for this feature and read HERE:
        // OFF and the entry is not in its group at all, so no command exists that could reach the export.
        ...(featureEnabled('VITE_FEATURE_MARKDOWN_EXPORT')
          ? [
              {
                label: msg('menu.note.exportNote.label'),
                icon: 'save_alt',
                command: () => exportNote(),
                tooltip: msg('menu.note.exportNote.tip'),
              },
            ]
          : []),
      ],
    },
    // The four groups no new entry touches, moved whole to `./menuGroupsScreenAndSession.ts` so the two
    // groups above had room for the entries ruling (f) named. The spread IS the move: the order is the order
    // the single array had, `MenuList` still renders six groups, and nothing in these four groups copies a
    // name another owner already owns (**D26** rule 2 - data here, handlers in `useMenu.ts`'s `MenuHandlers`).
    ...menuGroupsScreenAndSession(handlers, sessionLogout),
  ];
}
