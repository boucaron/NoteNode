import type { MenuGroup } from '../../models/MenuModel';
import type { MenuAvailability, MenuHandlers } from './useMenu';

import { menuGroupsScreenAndSession } from './menuGroupsScreenAndSession';

import { featureEnabled } from '../../flags';
import { msg } from '../../i18n/messages';

/**
 * THE MENU MODEL: six groups (Node / Note / Edit / View / Help / Session), built as data. This file composes
 * the model and builds the two groups that act on a folder or on a note: `Node` and `Note`. The four groups no
 * new entry touches live in `./menuGroupsScreenAndSession.ts`, and the spread at the bottom of this file IS
 * that move: the order is the order the single array had and `MenuList` still renders six groups.
 *
 * WHY THE FILE EXISTS (decision **D20**): the composable that used to hold this array inline went over the
 * project's 250-line budget for a non-test source file, and the rule for a file over budget is a smaller file,
 * never an exception - the answers **D22** / **D23** / **D24** gave every earlier time. This file stands OVER
 * that aim and short of the 500-line redesign line; `test/census.ts` holds the number and
 * `useMenuProperties.test.ts` re-takes it. The ruling this header carries is split first, add after: the file
 * still fits an entry, and the next entry that does not fit IS the third split, whichever group it belongs to -
 * the two groups that grew are the ones it would separate.
 *
 * WHY THE ORDER IS WHAT IT IS:
 *  - `MenuList` renders groups in array order, so a new group is APPENDED: `Session` sits at the right-hand end
 *     of the desktop toolbar and at the foot of the mobile drawer. Nothing is spliced into a place a shortcut
 *     or a pinned flat row index already fixes.
 *  - every entry joins LAST in its group. `History`, `Restore`, `Properties`, `Move` and the two exports each
 *     joined last, in both groups, and `useMenu.test.ts` pins the last row of these two groups and the group
 *     boundary that follows it. An entry spliced into the middle would move rows those tests name.
 *  - the two groups are twins entry by entry - the same eight entries in each, plus one export in each - so a
 *     folder and a note are reached from the same place in both.
 *  - which group an entry belongs to is decided by its SUBJECT, not by its act: the `Node` group's thunks read
 *     `treeStore.selectedNode` (through `useMenu.ts`'s `folderActionBlocked` / `newNodeBlocked`), the `Note`
 *     group's read the picked notes row and the note on screen. That is why `Export Folder` sits in `Node` and
 *     `Export Note` in `Note` while both draw the same glyph.
 *  - a marked folder or a marked note is reachable at all only because the show-deleted tick puts it in the
 *     tree or the table, where a row can be picked. Nothing picked, or a picked row that is not deleted,
 *     answers nothing.
 *  - NO FOLDER ENTRY HAS A SHORTCUT, which is the standing reason every entry below repeats it: the global key
 *     handler wires the `Alt+...` combinations to note actions only, and asking a folder's rename, delete,
 *     history, restore, properties or move from a keystroke is not something to add unasked.
 *
 * THE GUARD FOR AN ENTRY IS NEVER IN THIS ARRAY. It lives with the owner of the handler the entry calls, so it
 * is written once and cannot disagree with itself. This file says only which entry asks which question:
 *  - the two `History` entries: `src/features/history/useHistory.ts`. `showFolderHistory` opens nothing when the
 *     tree has no selection; `handleHistory` - the notes panel's own button's handler, handed through the
 *     composition as `noteHistory` - keeps the same rule for one note. Nothing picked means no dialog, no
 *     request and no error dialog.
 *  - the two `Restore` entries: `src/features/trash/useTrashPanel.ts`'s `handleNodeRestore` /
 *     `handleNoteRestore`, which answer nothing when nothing is picked or the picked row is not deleted.
 *  - the two `Properties` entries: `src/stores/propertiesStore.ts` writes nothing for a row with no identifier,
 *     and the dialog that reads the row is `src/components/PropertiesDialog.vue`, mounted once by
 *     `src/components/BrowseOtherDialogs.vue`.
 *  - the two `Move` entries: the opener is `src/features/move/useMoveFolderDialog.ts`'s `handleMoveFolder`,
 *     which opens nothing for a tree with no selection. The rule itself is not here: whether a move closes a
 *     loop, whether either delete-marked side moves, whether a ROOT moves (a ROOT cannot) and a stale counter
 *     are answered by `backend/.../service/NoteNodeMoveService.java`, whose sentence the user reads, and the
 *     loop guard is one native database statement behind that service. The note side refuses a marked note or a
 *     marked destination with 409 (`NoteService.moveNote`).
 *  - the two export entries: `src/features/export/markdownExport.ts` answers "no note on screen" with a named
 *     refusal and downloads nothing; `src/features/export/treeZipExport.ts` refuses nothing-picked and refuses
 *     a marked folder with its own copy. The handle each needs is read AT THE PRESS, in `./useMenu.ts`.
 *
 * THE GREY-OUTS. Ask 29 (its answers 29a C, 29b A, 29c A, 29d B, 29e A), item 26 answer 6 and **D2** put a
 * `disable` field on ELEVEN entries of these two groups: the eight ask 29 named, the folder `Move`, and the two
 * `New` entries. This file only names which entry asks which question. The rules the thunks answer live in two
 * files - `src/features/trash/deletedSelection.ts` for the nine entries that act on a row that already exists,
 * and `src/features/tree/newRowRules.ts` for the two `New` entries, which choose where a row that does not exist
 * yet may be filed - and the six questions are named in `useMenu.ts`'s `MenuAvailability`:
 *  - `Rename` / `Move` / `Save` / `Delete` in the `Note` group and `Rename` / `Delete` in the `Node` group go
 *     dark over a deleted selection (29d B: the whole family, not `Delete` alone).
 *  - the two `Restore` entries are the mirror (29e A): dark over a LIVE selection, which says out loud what
 *     their handlers already answer for one - nothing. An entry that looks live and does nothing is what this
 *     ruling removes.
 *  - `Note/New` goes dark when nothing is picked or the picked folder is a marked one (**D2**): a note has no
 *     home without a folder, and those are the two states the confirm answers.
 *  - `Node/New` goes dark over a marked folder and STAYS LIVE over nothing picked. Nothing picked IS a root,
 *     and an account whose tree holds no folder must still be able to make one (docs/P5.1-PLAN.md section 21
 *     item 2), so darkening it on an empty selection would strand the only door such an account has. The
 *     asymmetry is the ruling, not an oversight, and `useMenuGreyouts.test.ts` pins both directions.
 *  - `Refresh` stays live in both groups: a refresh re-reads the tree and needs no folder at all.
 *  - the two `History`, the two `Properties` and the two export entries carry no grey-out - the two exports
 *     carry no `disable` field at all, which `useMenuGreyouts.test.ts` pins as an absence. Every dark entry here
 *     guards a WRITE; a read is not an action on a row (item 28, answer (a)). Reading a deleted row's saved
 *     versions is what the tick is for - a marked folder's history is the only account of what it held - and a
 *     marked note stays exportable here.
 *  - a dark entry stays in the list, named, with its icon and its tooltip: `MenuList.vue` renders it through
 *     Quasar's own `q-item` disable (29c A). The entry is the answer the user sees, not a row that vanishes.
 *  - FOUR entries have a second opener no menu can grey out: `Alt+D` on `handleDeleteNote`, `Alt+R` and `F2` on
 *     `handleRenameNote`, and `Alt+N` / `Cmd+N` on `handleNewNote`
 *     (`src/features/navigation/useShortcuts.ts`). Each of those handlers refuses on the same account its entry
 *     asks (29b A, extended to the new pair by `newRowRules.ts`), which is why an entry whose tooltip names a
 *     keystroke is greyed AND refused. `handleSaveNote` already refused a marked note (ask 6,
 *     `src/features/editor/noteReadOnly.ts`), so its grey-out is the half of that rule a user could not see.
 *  - `handleMoveNote`, `handleRenameNode`, `handleDeleteNode`, `handleNewNode` and `handleMoveFolder` are
 *     reached from `useBrowseComposition.ts`'s menu thunk and nowhere else in `src` (measured). For those
 *     entries the dark entry IS the whole refusal, and no second guard was written.
 *  - an export is never dark, including over a marked folder: that state is exactly what the show-deleted tick
 *     can put under the user's click, and a dark entry would answer it with a silence instead of a reason.
 *     `treeZipExport.ts` names the asymmetry - its folder walk covers the ACTIVE tree only.
 *
 * THE COMMANDS. 26 of the entries call a `MenuHandlers` thunk supplied by the composition. Three are handed to
 * `menuGroups` instead: `sessionLogout`, `exportNote` and `exportFolder`. Why, measured and written in
 * `./useMenu.ts`: the caller that supplies the 26 thunks sits at its own file-size budget, and a command belongs
 * where the store or feature it reaches is imported - `src/stores/session.ts` and the two export features are
 * imported there, not here. The two exports travel this file only to be forwarded, so `MenuHandlers` stays at
 * 26 members.
 *
 * ONE READ PER FEATURE (**D26**: one owner for one fact). `Export Note` is behind
 * `VITE_FEATURE_MARKDOWN_EXPORT` and `Export Folder` behind `VITE_FEATURE_TREE_ZIP_EXPORT`, each read ONCE in the
 * file that owns the entry it switches - this one. OFF and the entry is not in its group at all, so no command
 * exists that could reach the export. `src/flags.test.ts` (which counts reads per file) and `useMenu.test.ts` pin
 * the single read here and its absence in the other menu file.
 *
 * EVERY LABEL AND EVERY TOOLTIP IN THESE TWO GROUPS IS A DICTIONARY ASK (P8 row `R8.3`), never a literal word:
 * `src/i18n/messages.test.ts` pins 20 label asks and 18 tooltip asks here and zero literals. The English side of
 * `src/i18n/messages.ts` answers the words the tuples in `menuTestFixtures.ts` name, so those fixtures read as
 * they always did - only WHERE a word comes from moved, and no icon, command, grey-out, position or flag read
 * moved with it. The words follow the language live because `./useMenu.ts` builds the model in a `computed` and
 * the dictionary reads the locale at call time. Nothing here re-reads a locale and no second owner of that fact
 * was added (**D26**). Every entry keeps a tooltip because `MenuList.vue` renders one only when the field is
 * present.
 *
 * AN ICON HERE is a glyph this application can draw, measured against
 * `@quasar/extras/exports/material-icons/icons.json` - the list the `material-icons.css` ligature font is built
 * from. `matRestore`, `matInfo`, `matMove` and `matSaveAlt` were each checked there before use.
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
          // **D2**: dark over a folder the delete marked and over NOTHING ELSE - the asymmetry the grey-out map
          // above carries with its reason and its pin. The account lives in
          // `src/features/tree/newRowRules.ts`, and `handleNewNode` asks it before the dialog opens;
          // `confirmNewNode`'s marked-parent sentence stays as the backstop. No shortcut reaches this entry, so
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
          // Ask 29 (29c A): a marked folder is not marked again. `Alt+D` belongs to notes, so no hotkey reaches
          // this handler and no panel button calls it: the dark entry is the whole refusal for this entry.
          disable: availability.folderActionBlocked,
        },
        {
          label: msg('menu.node.refresh.label'),
          icon: 'refresh',
          command: () => handlers.refreshTree(),
          tooltip: msg('menu.node.refresh.tip'),
        },
        {
          // The folder half of the saved-versions dialog, the same dialog the note route opens, with the guard
          // and the absence of a grey-out the maps above state for the two `History` entries: nothing picked
          // does nothing at all - no dialog, no request, no error dialog. No shortcut.
          label: msg('menu.node.history.label'),
          icon: 'history',
          command: () => handlers.nodeHistory(),
          tooltip: msg('menu.node.history.tip'),
        },
        {
          // Item 22: this entry was `Trash` and opened a dialog for folders; it is `Restore` and acts on the
          // picked folder, like every other entry of this group, in the same last position, guarded by
          // `handleNodeRestore`. The icon says the opposite of the `Delete` entry above in one word: `Delete`
          // marks the folder you picked, `Restore` brings back the one the tick shows as deleted. No shortcut.
          label: msg('menu.node.restore.label'),
          icon: 'restore',
          command: () => handlers.nodeRestore(),
          tooltip: msg('menu.node.restore.tip'),
          // Ask 29 (29e A): the mirror. Dark over a live folder, which says out loud what `handleNodeRestore`
          // already answers for one - nothing.
          disable: availability.folderRestoreBlocked,
        },
        {
          // Item 28: the who-and-when of the picked folder, last in the group. Its guard is the store its thunk
          // writes and its account is `src/components/PropertiesDialog.vue`'s, as the maps above say for the two
          // `Properties` entries. No shortcut; no grey-out, answer (a).
          label: msg('menu.node.properties.label'),
          icon: 'info',
          command: () => handlers.nodeProperties(),
          tooltip: msg('menu.node.properties.tip'),
        },
        {
          // Item 26: the folder twin of the `Note` group's `Move` entry below it, same glyph, last in this
          // group, no shortcut. Its opener is new and lives in a new file:
          // `src/features/move/useMoveFolderDialog.ts`'s `handleMoveFolder`, which opens nothing when the tree
          // has nothing picked. The loop rule and the two marked-folder refusals are NOT here: a guard belongs
          // to the owner of the rule, and a guard written twice can disagree with itself.
          label: msg('menu.node.move.label'),
          icon: 'move',
          command: () => handlers.moveFolder(),
          tooltip: msg('menu.node.move.tip'),
          // Answer 6: a folder the delete marked may not MOVE. Answer 5 (it may not RECEIVE a move) is not a
          // grey-out at all - it is a 409 the backend answers and this entry cannot see. The same thunk the
          // `Rename` and `Delete` entries above read, because a move is a write on this row exactly as they are.
          disable: availability.folderActionBlocked,
        },
        // P8 row `R8.2`, the frontend half of the folder export: LAST in this group, no shortcut, and the same
        // glyph the `Note` group's `Export Note` draws, because this is the same act asked of the other subject.
        // NO grey-out - a READ, answer (a) - and NOT dark over a marked folder either: that state is what the
        // show-deleted tick can put under the user's click, and the refusal at the press says why instead of
        // answering it with a silence. The guard is `src/features/export/treeZipExport.ts`'s, with its own copy
        // for each refusal, and the folder handle is read at the press, in `../ui/useMenu.ts`. THE SWITCH, read
        // ONCE for this feature and read HERE: OFF and the entry is not in the group at all, so no command
        // exists that could reach the export.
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
          // **D2**: dark when NOTHING is picked (a note has no home without a folder) or when the picked folder
          // is one the delete marked - the two states the confirm answers today. The account is
          // `src/features/tree/newRowRules.ts`'s `noteCreateBlocked`, asked at this entry AND at
          // `handleNewNote`, because this entry's own tooltip advertises `Alt+N` / `Cmd+N`, which go from
          // `src/features/navigation/useShortcuts.ts` straight to the handler, past any menu.
          disable: availability.newNoteBlocked,
        },
        {
          label: msg('menu.note.rename.label'),
          icon: 'edit',
          command: () => handlers.renameNote(),
          tooltip: msg('menu.note.rename.tip'),
          // Ask 29 (29a C + 29d B): dark over a deleted note, and `handleRenameNote` refuses too, because this
          // entry's own tooltip advertises the two keys a grey-out cannot grey out.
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
          // `src/features/editor/noteReadOnly.ts`), so this entry is the only half of that rule a user could not
          // see.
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
          // guarded here. The handler is `useHistory.ts`'s own `handleHistory` - the notes table's own button's
          // handler - handed through the composition as `noteHistory`.
          label: msg('menu.note.history.label'),
          icon: 'history',
          command: () => handlers.noteHistory(),
          tooltip: msg('menu.note.history.tip'),
        },
        {
          // The twin above, `Trash` -> `Restore`, same position, same owner rule (`handleNoteRestore`). A whole
          // note that only the folder above it hides is NOT restored by this entry: restoring an already active
          // note answers 200 with the row and nothing written.
          label: msg('menu.note.restore.label'),
          icon: 'restore',
          command: () => handlers.noteRestore(),
          tooltip: msg('menu.note.restore.tip'),
          // Ask 29 (29e A): its twin's mirror, on the one handle it acts on - the picked row.
          disable: availability.noteRestoreBlocked,
        },
        {
          // Item 28: the twin above, same position, same dialog, same store as guard, no grey-out. Its subject
          // is the picked note row, or the note on screen when the table has none.
          label: msg('menu.note.properties.label'),
          icon: 'info',
          command: () => handlers.noteProperties(),
          tooltip: msg('menu.note.properties.tip'),
        },
        // P8 row `R8.2` half 1: the export of a note as Markdown, in the `Note` group for the subject rule
        // above (it joined the `Edit` group first and moved the same day). LAST in this group, no shortcut, the
        // same glyph as the folder half above, and NO grey-out: a READ, answer (a), so a marked note can still
        // be exported while it waits in the tree. The guard is `src/features/export/markdownExport.ts`'s - a
        // named refusal answering "no note on screen" - and the note is read at the press, in `./useMenu.ts`.
        // THE SWITCH, read ONCE for this feature and read HERE: OFF and the entry is not in its group at all, so
        // no command exists that could reach the export.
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
    // The four groups no new entry touches, moved whole to `./menuGroupsScreenAndSession.ts` so the two groups
    // above had room for the entries ruling (f) named. The spread IS the move: the order is the order the single
    // array had, `MenuList` still renders six groups, and nothing in these four groups copies a name another
    // owner already owns (D26 rule 2 - the entries are data, and the handlers they call stay in `useMenu.ts`'s
    // `MenuHandlers` contract).
    ...menuGroupsScreenAndSession(handlers, sessionLogout),
  ];
}
