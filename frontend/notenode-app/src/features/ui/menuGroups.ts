import type { MenuGroup } from '../../models/MenuModel';
import type { MenuAvailability, MenuHandlers } from './useMenu';

import { menuGroupsScreenAndSession } from './menuGroupsScreenAndSession';

import { featureEnabled } from '../../flags';
import { msg } from '../../i18n/messages';

/**
 * THE MENU MODEL: 27 entries in 6 groups (Node / Note / Edit / View / Help / Session), built as data. This file carries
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
 *    followed the same rule - last in their group, one in each - and they were the first entries in either group that
 *    did NOT act on what the user picked. That is the shape item 22 replaced on your word ("you remove me the dialog for
 *    the trash"): the two entries are `Restore` entries now, one at the end of each group again, and they are back to
 *    acting on the selection like every other entry of these two groups. The guard they could not have had before is
 *    reachable now precisely because the show-deleted tick puts a marked folder INTO the tree, where it can be picked;
 *    nothing picked, or a picked row that is not deleted, answers nothing at all. The guard itself is not here: it is
 *    `src/features/trash/useTrashPanel.ts`'s `handleNodeRestore` / `handleNoteRestore`, the same way the two `History`
 *    entries' guard is `src/features/history/useHistory.ts`'s.
 *  - the two `Properties` entries (2026-10-30, docs/P5-PLAN.md item 28, your word "1 both") followed the same rule -
 *    one per group, last in each - and they are READERS: each hands the picked row to
 *    `src/stores/propertiesStore.ts`, and the dialog that reads it is mounted once by `src/components/BrowseOtherDialogs.vue`.
 *  - the `Node` group's `Move` entry (2026-10-30, docs/P5-PLAN.md section 2 item 26, opened on your word "Start the folder
 *    move") is last in its group for the same standing reason, and it is the folder twin of the `Note` group's `Move`
 *    entry below it: same icon (`move`, `matMove`), same grey-out family (`folderActionBlocked`, your answer 6 - a folder
 *    the delete marked does not move), same shape of opener (a dialog the tree's own selection opens, no shortcut, no
 *    second opener in this application, measured). What is NOT in this array is the rule itself: whether the move closes a
 *    loop, either marked side, a ROOT (your word of 2026-10-30, "you cannot move the root") or a stale counter -
 *    `backend/.../service/NoteNodeMoveService.java` answers all four and its sentence is what the user reads, shown by
 *    `src/features/move/useMoveFolderDialog.ts`.
 *  - every entry keeps a `tooltip` (walk step 22 requires one in BOTH surfaces: `MenuList.vue` renders a tooltip only
 *    when the field is present), which is why `useMenu.test.ts` counts 27/27.
 *
 * P8 ROW `R8.3` STAGE B (2026-11-07, the owner's word "Implement the messages and add a language menu entry in the
 * frontend so I can change it easily"): EVERY LABEL AND EVERY TOOLTIP IN THE TWO GROUPS THIS FILE BUILDS IS NOW
 * `msg('menu.<group>.<entry>.label' / '.tip')`, not a literal. The words did not change -- the English side of
 * `src/i18n/messages.ts` answers these exact strings, which is why the pinned tuples in `menuTestFixtures.ts` read
 * as they always did -- only WHERE a word comes from moved, to the dictionary the owner keyed by identifier with
 * his answer "(b)". Why the keys and not the sentences is `src/i18n/messages.ts`'s own header; what does NOT move
 * here is any entry's `icon`, its `command`, its `disable` thunk, its position in its group, or the flag read that
 * switches the `Export Folder` entry -- 38 strings came out of this file's body and into that dictionary: 18 label
 * and tooltip pairs in the `Node` group, 18 in the `Note` group, and the two group labels themselves. Every count
 * this file's tests hold was re-taken after that move, and `useMenuProperties.test.ts` re-takes this file's line
 * number because of it.
 *
 * WHAT MAKES THOSE WORDS FOLLOW THE LANGUAGE LIVE: not this file. `../useMenu.ts` builds the model in a `computed`
 * now, and `msg` reads the locale at call time, so a press that changes the language invalidates the model and Vue
 * re-draws the bar and the drawer. Nothing here re-reads a locale, and no second owner of that fact was added
 * (D-26) -- this file asks the dictionary for a string and nothing else.
 *
 * `sessionLogout` is the one command this file is handed rather than read off `handlers`: the `Log out` entry is not a
 * caller thunk, and the two measured reasons for that - the caller that supplies the other 26 sits at its own file-size
 * budget, and ending a session belongs to `src/stores/session.ts` - are written in `useMenu.ts`, which is where the
 * store is reached.
 *
 * **`exportNote` is the SECOND command handed this way (2026-11-06, P8 row `R8.2` half 1), and it travels this file
 * only to be forwarded.** It is not a `MenuHandlers` member for the same two measured reasons `sessionLogout` has,
 * and the entry it commands is flagged: its key is read in `./menuGroupsScreenAndSession.ts`, the file that owns the
 * entry, and this file adds no read of its own (D-26, one owner for one fact - `src/flags.test.ts` pins the count).
 * This file's own length pin, in `useMenuProperties.test.ts`, moves 325 -> 333 by EIGHT lines and nothing else: this
 * paragraph (seven lines) and the parameter below it. No entry of this array changed, and none of the 26 caller thunks did.
 *
 * **THE SAME RULING MOVED THE ENTRY ITSELF INTO THIS FILE HOURS LATER, ON THE OWNER'S WORD, VERBATIM: "Put the export
 * in the Note menu".** `Export Note` is now LAST IN THE `NOTE` GROUP, the standing position every other entry of this
 * group follows (`History`, `Restore`, `Properties` each joined last in theirs), and it costs this file 43 lines on the
 * page - 30 of entry and comment, 11 of header, 2 of the flag import - which `git diff --numstat` reports as 44 insertions
 * and 1 deletion because the spread of the four groups below no longer takes the argument. `useMenuProperties.test.ts`
 * re-takes the number: **376 lines, 126 OVER the 250 aim, 124 short of the 500-line redesign line.** The rule this
 * file's header has always given - split first, add after - is not dodged here, it is DELAYED and NAMED: at 124 short
 * of the redesign line the file can still
 * hold an entry, and the next entry that does not fit is the third split, whichever group it belongs to. The paragraph
 * above, which says no entry of this array changed, stands as the record of the earlier stop and is superseded by this one.
 *
 * **THE `NODE` GROUP GREW THE SAME DAY, AT `R8.2`'S FRONTEND HALF (2026-11-06, the owner's naming of this stop: "one new
 * menu entry \"Export Folder\" LAST IN THE Node group of `features/ui/menuGroups.ts` with no grey-out").** It is the folder
 * twin of the `Note` group's `Export Note` below it, and it sits last in this group for the standing reason every entry
 * above it does (`History`, `Restore`, `Properties`, `Move` each joined last in their turn). WHY THIS GROUP AND NOT THE
 * `Note` ONE, since the two exports now sit in two different groups: the subject of THIS entry is a FOLDER, and the `Node`
 * group is the group that acts on a folder - it is the group whose thunks read `treeStore.selectedNode`, through
 * `useMenu.ts`'s `folderActionBlocked` / `newNodeBlocked` - and `Export Note` stayed last in the `Note` group, where the
 * owner put it. Its icon is `save_alt` again, the same measured glyph (`matSaveAlt` in
 * `@quasar/extras/exports/material-icons/icons.json`, the list the `material-icons.css` ligature font is built from), so
 * the two exports look like the same act on two different subjects. NO shortcut, the standing reason. NO grey-out, your
 * answer (a) of 2026-10-30: an export is a READ, and the same ruling keeps `History` and the two `Properties` entries live
 * over a deleted selection - which is also why a marked note is exportable in the group below while a marked FOLDER is
 * refused in the file this entry calls (`src/features/export/treeZipExport.ts` names that asymmetry and its reason: half 2
 * walks the ACTIVE tree only). THE SWITCH is read ONCE for it, in this file, on the key `VITE_FEATURE_TREE_ZIP_EXPORT`, in
 * the same shape as the read below it - and the command travels `useMenu.ts`'s way for the two measured reasons
 * `sessionLogout` carries, which is why `MenuHandlers` still holds 26 members and `useBrowseComposition.ts` still supplies
 * 26 thunks. What this file does NOT hold is the guard: `treeStore.selectedNode` is read at the press, in `useMenu.ts`, and
 * the two refusals belong to `src/features/export/treeZipExport.ts`.
 *
 * THE GREY-OUTS (ask 29, your word of 2026-10-28: "If a note is deleted, click on delete should not raise the
 * confirmation dialog ... just disable the menu entry, and same job for the node delete menu entry", with your answers
 * 29a choice C, 29b A, 29c A, 29d B and 29e A) reached ELEVEN entries of these two groups by 2026-11-02 - the eight
 * ask 29 named, item 26's `Node/Move`, and the two `New` entries under **D2** (docs/P5.1-PLAN.md section 29's queue,
 * your word "Yes it makes sense" to the observation section 23 opened: "the `New note` / `New node` menu entries are
 * **not greyed out** (the refusal sits in the confirm, which is what `Alt+N` reaches too)"). This file only says WHICH
 * entries ask WHICH question; the rules a thunk answers live in TWO files - `src/features/trash/deletedSelection.ts`
 * for the nine that act on a row that exists, `src/features/tree/newRowRules.ts` for the two that choose where a row
 * that does not exist yet may be filed - and the SIX questions are named in `useMenu.ts`'s `MenuAvailability`:
 *  - `Rename` / `Move` / `Save` / `Delete` in the `Note` group and `Rename` / `Delete` in the `Node` group go dark over
 *    a deleted selection (29d B, the whole set, not only `Delete`).
 *  - **RE-POINTED 2026-11-02 by D2, because the sentence that sat here is now false.** It read "`New` and `Refresh`
 *    stay live in both groups because they do not act on a row", and it stays true of `Refresh` alone: a `Refresh`
 *    re-reads the tree and needs no folder at all. A `New` entry acts on no row YET, but it acts SOMETHING WHERE -
 *    the folder the tree has picked - and that is the row D2 asks about. `Note/New` goes dark when nothing is picked
 *    or the picked folder is a marked one (the two states the confirm answers today, `useNoteNewAndDeleteDialogs.ts:155`
 *    and `:163`, both read live on 2026-11-02 at `C:/msys64/tmp/p6_r285_d1_out.txt` and `C:/msys64/tmp/p6_r293_d1_out.txt`,
 *    at :138 / :146 before D2's own opener refusal moved them).
 *    `Node/New` goes dark over the marked folder and STAYS LIVE over nothing picked, because nothing picked IS a root
 *    and the standing ruling of docs/P5.1-PLAN.md section 21 item 2 - an account with an empty tree must still be able
 *    to make a root - forbids darkening the only door such an account has. The asymmetry is the ruling, not an
 *    oversight, and `useMenuGreyouts.test.ts` pins it in both directions. `Refresh` stays live in both groups, exactly
 *    as it was: it re-reads the tree. The two `History` entries stay live because reading a deleted row's saved
 *    versions is what the tick is for - a marked folder's history is the only account of what it held - and the two
 *    `Properties` entries carry no grey-out either (your answer (a) of 2026-10-30: every dark entry here guards a WRITE).
 *  - the two `Restore` entries are the mirror (29e A): dark over a live selection, which is honest, because what each
 *    of them answers today for a live selection is NOTHING - `src/features/trash/useTrashPanel.ts`'s
 *    two guards already refuse it. An entry that looks live and does nothing is what this ask removes.
 *  - the entries stay in the list, named, with icon and tooltip (`MenuList.vue` renders them through Quasar's own `q-item`
 * disable), which is 29c A. FOUR of them have a SECOND opener no menu can grey out - `Alt+D` on `handleDeleteNote`,
 * `Alt+R` and `F2` on `handleRenameNote`, and since D2 `Alt+N` / `Cmd+N` on `handleNewNote`
 * (`src/features/navigation/useShortcuts.ts:90`, reached live on 2026-11-02 by the same keystroke that carried D1's
 * reading) - and those three handlers refuse on the SAME account their entry asks, which is 29b A extended to the new
 * pair by `src/features/tree/newRowRules.ts`. `Save` needed nothing: `handleSaveNote` already refuses a marked note (ask 6, the
 * read-only switch in `src/features/editor/noteReadOnly.ts`). `Move`, the `Node` group's `Rename` / `Delete` and -
 * since D2 - that group's own `New` have no other opener - measured, `handleMoveNote` / `handleRenameNode` /
 * `handleDeleteNode` / `handleNewNode` are called from
 * `useBrowseComposition.ts`'s menu thunk and nowhere else in `src` (a grep of every `.vue` file under `src` finds them
 * only in
 * `BrowseDialogs.test.ts`'s prop census) - so the dark entry IS the whole refusal THIS file writes for them and no
 * second guard was written. Since 2026-10-31 the note move is refused
 * below this file too: `NoteService.moveNote` answers 409 for a marked note or a marked destination. The `Node` group's
 * `Move` entry (item 26, 2026-10-30) joins that family: measured, `handleMoveFolder` is reached from its menu thunk only.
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
          // D2 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense"): dark over a folder the
          // delete marked, and over NOTHING ELSE. Nothing picked stays LIVE - nothing picked IS a root, and an account
          // whose tree holds no folder must still be able to make one (section 21 item 2, pinned on an empty tree in
          // `src/features/node/useNewNodeDialog.test.ts`), so darkening it on an empty selection would strand the one
          // door such an account has. The account lives in `src/features/tree/newRowRules.ts`, and `handleNewNode` asks
          // it too before the dialog opens; `confirmNewNode`'s marked-parent sentence (read live at :104, now :119) stays
          // as the backstop. No shortcut reaches this entry - the
          // standing reason - so the dark entry is the whole refusal the menu side writes for it.
          disable: availability.newNodeBlocked,
        },
        {
          label: msg('menu.node.rename.label'),
          icon: 'edit',
          command: () => handlers.renameNode(),
          // No shortcut on purpose: Alt+R belongs to notes (see handleKeyDown, which wires
          // only note actions). Same style as "Create a new node" / "Refresh the Tree Node".
          tooltip: msg('menu.node.rename.tip'),
          // ASK 29 (29d B): dark over a folder the delete marked.
          disable: availability.folderActionBlocked,
        },
        {
          label: msg('menu.node.delete.label'),
          icon: 'delete',
          command: () => handlers.deleteNode(),
          // Alt+D belongs to notes as well - deleting a node has no hotkey.
          tooltip: msg('menu.node.delete.tip'),
          // ASK 29 (your sentence's second half, 29c A): a marked folder is not marked again. No hotkey reaches this
          // handler and no panel button calls it, so the dark entry is the whole refusal for this entry.
          disable: availability.folderActionBlocked,
        },
        {
          label: msg('menu.node.refresh.label'),
          icon: 'refresh',
          command: () => handlers.refreshTree(),
          tooltip: msg('menu.node.refresh.tip'),
        },
        {
          // NEW 2026-10-25 (Piece B, the folder-history read side): the folder half of the saved-versions dialog, and
          // the same dialog the note route opens. Its guard lives with the owner of that dialog, not in this array:
          // `useHistory.ts`'s `showFolderHistory` opens nothing when the tree has no selection, so clicking this entry
          // with nothing picked does nothing at all - no dialog, no request, no error dialog, the same three nothing
          // the note route has always answered for the same case.
          // No shortcut on purpose, the same reason `Rename` and `Delete` have none: the global key handler owns the
          // Alt+... combinations, and asking for a folder's history from a keystroke is not something to add unasked.
          label: msg('menu.node.history.label'),
          icon: 'history',
          command: () => handlers.nodeHistory(),
          tooltip: msg('menu.node.history.tip'),
        },
        {
          // CHANGED 2026-10-26 (docs/P5-PLAN.md item 22, your word "I want to add a checkbox for both the node panel and
          // the note panel to show deleted item, and you can click on it and restore (also in the menu)"): this entry was
          // `Trash` and opened a dialog for folders. It is `Restore` now and it acts on the picked folder, like every
          // other entry of this group. Position is unchanged - last in the group - and so is the rule that the guard is
          // NOT here: `src/features/trash/useTrashPanel.ts`'s `handleNodeRestore` answers nothing when the tree has
          // nothing picked or the picked folder is not deleted, which is what the tick makes possible (a marked folder is
          // in the tree only while the tick is on). The icon is `restore` - measured against
          // `@quasar/extras/exports/material-icons/icons.json` (`matRestore`), which is the glyph list the
          // `material-icons.css` ligature font is built from - so it is a name this application can actually draw, and
          // it says the opposite of the `Delete` entry above in one word: `Delete` marks the folder you picked,
          // `Restore` brings back the folder you picked while the tick shows it as deleted.
          // No shortcut, for the standing reason: the global key handler owns the Alt+... combinations.
          label: msg('menu.node.restore.label'),
          icon: 'restore',
          command: () => handlers.nodeRestore(),
          tooltip: msg('menu.node.restore.tip'),
          // ASK 29 (29e A): the mirror. Dark over a live folder, which says out loud what `handleNodeRestore` already
          // answers for one - nothing.
          disable: availability.folderRestoreBlocked,
        },
        {
          // NEW 2026-10-30, item 28 (your word "1 both"): the who-and-when of the picked folder, last in the group like
          // every new entry before it. Its guard is the store its thunk writes (`src/stores/propertiesStore.ts` writes
          // nothing for a row with no identifier) and its account is `src/components/PropertiesDialog.vue`'s, not this
          // array's. No shortcut, the standing reason; no grey-out, your answer (a) above; `info` is `matInfo` in
          // `@quasar/extras/exports/material-icons/icons.json`, the glyph list this ligature font is built from.
          label: msg('menu.node.properties.label'),
          icon: 'info',
          command: () => handlers.nodeProperties(),
          tooltip: msg('menu.node.properties.tip'),
        },
        {
          // NEW 2026-10-30, docs/P5-PLAN.md section 2 item 26 (opened on your word "Start the folder move"; your answer 1
          // spells the address and your answer 4 puts the browser half in `src/features/move/`): the folder twin of the
          // `Note` group's `Move` entry below it, last in this group like every new entry before it. Its icon is the same
          // glyph the note entry draws (`move`, `matMove` in `@quasar/extras/exports/material-icons/icons.json`, the list
          // this ligature font is built from). No shortcut, the standing reason - the global key handler owns the Alt+...
          // combinations, and the note `Move` entry has none either. Its opener is new and lives in a new file:
          // `src/features/move/useMoveFolderDialog.ts`'s `handleMoveFolder`, which opens nothing when the tree has nothing
          // picked, the same nothing `useHistory.ts`'s `showFolderHistory` answers for the same tree. What this array does
          // NOT carry is the loop rule and the two marked-folder refusals: your ruling 3 puts the loop guard in one native
          // database statement behind that service, and your word of 2026-10-27 on the marked folders of
          // `MoveNoteDialog.vue` still rules here - the guard belongs to the owner of the rule, and a guard written twice
          // can disagree with itself.
          label: msg('menu.node.move.label'),
          icon: 'move',
          command: () => handlers.moveFolder(),
          tooltip: msg('menu.node.move.tip'),
          // Your answer 6 of item 26: a folder the delete marked may not MOVE. Your answer 5 (it may not RECEIVE a move)
          // is not a grey-out at all - it is a 409 the backend answers and this entry cannot see. Same thunk the `Rename`
          // and `Delete` entries above read, because a move is a write on this row exactly as they are.
          disable: availability.folderActionBlocked,
        },
        // NEW 2026-11-06 (P8 row `R8.2`, the frontend half of the folder export; the owner's naming of this stop, verbatim:
        // "one new menu entry \"Export Folder\" LAST IN THE Node group ... with no grey-out"). LAST in this group, the standing
        // position rule the eight entries above it follow. No shortcut, the standing reason. Its icon is `save_alt`, the same
        // measured glyph the `Note` group's `Export Note` draws, because this is the same act asked of the other subject.
        // NO grey-out: a READ, your answer (a) of 2026-10-30 - the ruling that keeps the two `History` entries and the two
        // `Properties` entries of these groups live over a deleted selection. It is the entry of this group that carries no
        // `disable` field, which `useMenuGreyouts.test.ts` pins as an absence, and it is NOT dark over a marked folder: the
        // refusal of a marked folder happens at the press and says why, because the marked folder is exactly the state the
        // show-deleted tick can put under the user's click and the dark entry would answer with a silence.
        // The guard is not here either: `src/features/export/treeZipExport.ts` refuses nothing-picked and refuses a folder
        // the delete marked with its own copy, downloading nothing - the way `../trash/useTrashPanel.ts` guards the
        // `Restore` entry above for its own thunk. The folder handle is read at the press, in `../ui/useMenu.ts`.
        // THE SWITCH, read ONCE for this feature and read HERE, in the file that owns the entry: `VITE_FEATURE_TREE_ZIP_EXPORT`,
        // OFF and the entry is not in the group at all, so no command exists that could reach the export (`src/flags.test.ts`
        // pins that no other file on this entry's path reads the key).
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
          // D2 (2026-11-02): dark when NOTHING is picked (a note has no home without a folder) or when the picked folder
          // is one the delete marked - the two states the confirm answers today at `useNoteNewAndDeleteDialogs.ts:155`
          // and `:163` (read at :138 / :146, before this ruling's opener refusal moved them). The account is
          // `src/features/tree/newRowRules.ts`'s
          // `noteCreateBlocked`, asked at this entry AND at `handleNewNote`, because this entry's own tooltip advertises
          // the two keys a grey-out cannot grey out: `Alt+N` / `Cmd+N` go from `src/features/navigation/useShortcuts.ts:90`
          // straight to the handler, past any menu.
          disable: availability.newNoteBlocked,
        },
        {
          label: msg('menu.note.rename.label'),
          icon: 'edit',
          command: () => handlers.renameNote(),
          tooltip: msg('menu.note.rename.tip'),
          // ASK 29 (29a C + 29d B): dark over a deleted note, and `handleRenameNote` refuses too, because this entry's
          // own tooltip advertises the two keys a grey-out cannot grey out.
          disable: availability.noteActionBlocked,
        },
        {
          label: msg('menu.note.move.label'),
          icon: 'move',
          command: () => handlers.moveNote(),
          tooltip: msg('menu.note.move.tip'),
          // ASK 29 (29d B): a deleted note does not move. The menu is this handler's only opener, measured.
          disable: availability.noteActionBlocked,
        },
        {
          label: msg('menu.note.save.label'),
          icon: 'save',
          command: () => handlers.saveNote(),
          tooltip: msg('menu.note.save.tip'),
          // ASK 29 (29d B): dark over a deleted note. Nothing was added behind it - a marked note's editor is already
          // read-only and `handleSaveNote` already refuses (ask 6, `src/features/editor/noteReadOnly.ts`), so this
          // entry is the only half of that rule a user could not see.
          disable: availability.noteActionBlocked,
        },
        {
          label: msg('menu.note.delete.label'),
          icon: 'delete',
          command: () => handlers.deleteNote(),
          tooltip: msg('menu.note.delete.tip'),
          // ASK 29 (29a C + 29b A + 29c A): your sentence's first half. Dark here, and refused in `handleDeleteNote`
          // for the same reason `Rename` is: `Alt+D` / `Cmd+D` reach that handler straight from
          // `src/features/navigation/useShortcuts.ts`, past any menu.
          disable: availability.noteActionBlocked,
        },
        {
          // NEW 2026-10-26: the `Note` group's twin of the `Node` group's `History` entry, added on your word so the
          // two panels line up. Same position (last in its group), same icon, no shortcut for the same reason the
          // `Rename` / `Delete` entries have none. The opener is not new and nothing here guards it: the handler is
          // `src/features/history/useHistory.ts`'s own `handleHistory` - the button under the notes table's handler -
          // handed through the composition as `noteHistory`, and it keeps that owner's "no note picked, nothing opens".
          label: msg('menu.note.history.label'),
          icon: 'history',
          command: () => handlers.noteHistory(),
          tooltip: msg('menu.note.history.tip'),
        },
        {
          // CHANGED 2026-10-26 by the same word: the `Note` group's twin, `Trash` -> `Restore`, same position, same
          // handler-owner rule (`useTrashPanel.ts`'s `handleNoteRestore`, which answers nothing when the notes table has
          // no picked row or the picked row is not a row the delete marked - a whole note that only the folder above it
          // hides is NOT restored by this entry, for the measured reason item 21's live proof gives: restoring an already
          // active note answers 200 with the row and nothing written).
          label: msg('menu.note.restore.label'),
          icon: 'restore',
          command: () => handlers.noteRestore(),
          tooltip: msg('menu.note.restore.tip'),
          // ASK 29 (29e A): its twin's mirror, on the one handle it acts on - the picked row.
          disable: availability.noteRestoreBlocked,
        },
        {
          // 2026-10-30, item 28 (your word "1 both"): the twin above, same position, same dialog, same store as guard,
          // no grey-out - except that its subject is the picked note row, or the note on screen when the table has none.
          label: msg('menu.note.properties.label'),
          icon: 'info',
          command: () => handlers.noteProperties(),
          tooltip: msg('menu.note.properties.tip'),
        },
        // NEW 2026-11-06 (P8 row `R8.2` half 1, the owner's words that opened the row: "you can export a note as md";
        // and the word that placed it here, verbatim: "Put the export in the Note menu"). It was built last in the `Edit`
        // group at the first stop of this half and MOVED to this group the same day - the group that acts on a note the
        // user picked or is reading is the group an export of a note belongs to, and that is the whole of the reason.
        // LAST in this group, the standing position rule every entry above follows. No shortcut, the standing reason: the
        // global key handler owns the Alt+... combinations and this entry was not asked to have one. Its icon is
        // `save_alt`, measured against `@quasar/extras/exports/material-icons/icons.json` (`matSaveAlt`), the glyph list
        // the `material-icons.css` ligature font is built from - the same measurement `restore`, `info` and `move` were
        // checked against.
        // NO grey-out: an export is a READ, and your answer (a) of 2026-10-30 (item 28) ruled that a reader is not an
        // action on a row - the same ruling that leaves `History` and the two `Properties` entries of these two groups
        // live over a deleted selection, so a marked note can still be exported while it waits in the tree. It is the
        // SEVENTH entry of this group and the one that carries no `disable` field, which `useMenuGreyouts.test.ts` pins
        // as an absence.
        // The guard is not here either: `src/features/export/markdownExport.ts` answers "no note on screen" with a named
        // refusal and downloads nothing, as `src/features/trash/useTrashPanel.ts` guards the `Restore` entry above the
        // same way for its own thunk.
        // THE SWITCH, read ONCE for this feature and read HERE, in the file that owns the entry: OFF and the entry is not
        // in the group at all, so no command exists that could reach the export (`src/flags.test.ts` pins that no other
        // file on this entry's path reads the key).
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
    // The four groups that no new entry touches, moved whole to `./menuGroupsScreenAndSession.ts` on 2026-10-26 so the
    // two groups above had room for the entries ruling (f) named. The spread is the move: the order is the order the
    // single array had, `MenuList` still renders it as six groups, and nothing in these four groups is a copy of a
    // name another owner already owns (D26 rule 2 - the entries are data, and the handlers they call stay in
    // `useMenu.ts`'s `MenuHandlers` contract).
    ...menuGroupsScreenAndSession(handlers, sessionLogout),
  ];
}
