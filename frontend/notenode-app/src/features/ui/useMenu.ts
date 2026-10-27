import { ref } from 'vue';

import { useSessionStore } from '../../stores/session';

import type { MenuGroup } from '../../models/MenuModel';
import { menuGroups } from './menuGroups';

/**
 * P4.1 — the menu composable. `Browse.vue` built the 19-entry model array (5 groups) inline and passed it to
 * `MenuList.vue`, which renders it twice: `variant="bar"` on the desktop toolbar and `variant="drawer"` in the mobile
 * drawer (P3.3, decision D15). P4.1 moved that array here unchanged; 2026-10-25 moved the ARRAY one file further, to
 * `./menuGroups.ts`, when this file went over the project's 250-line budget for a non-test source file (decision
 * D20) - that file's header carries the array's own story, the entry order, the tooltip rule and what each entry is.
 *
 * WHAT STAYS HERE: the caller's contract (`MenuHandlers`) and the one command the caller does not supply.
 *
 * **THE ONE ENTRY THAT IS NOT A CALLER THUNK, AND WHY.** `Session` / `Log out` is the exception, named instead of
 * left for a reader to notice in the array: its command calls `useSessionStore()` reached inside THIS composable, and
 * `MenuHandlers` carries no session member. Two measured reasons, not a preference:
 *  - the caller that supplies the other thunks, `src/features/browse/useBrowseComposition.ts`, sits at this project's
 *    whole file-size budget with zero headroom, and the number is pinned in two places
 *    (`useBrowseComposition.test.ts` and `useBrowseDialogViews.test.ts`, which measure each other). The thunk plus the
 *    store line took it past the cap and both pins failed; the rule for a file over budget is a smaller file, never an
 *    exception, and this entry is not worth splitting that file for.
 *  - a feature composable reaching the store its action belongs to is already the shape of this tree:
 *    `src/features/browse/useBrowseModel.ts` calls `useUserStore()`, `src/features/editor/useMarkdownEditor.ts` calls
 *    `useEditorStore()`, `src/features/navigation/useLayoutPanels.ts` calls `useUiStore()`. Ending the session is
 *    `src/stores/session.ts`'s action - the same one `src/App.vue` and `src/router/index.ts` already reach - and a
 *    menu is not the place to route it through a caller that does not own it.
 * So the caller keeps its thunks and its budget, and this file owns 1 of the 24 commands. `src/features/ui/useMenu.test.ts`
 * pins the (group, label, icon, tooltip) tuples, the order, and which handler each command calls - so a later step
 * cannot silently drop or re-wire a menu entry.
 *
 * Two things this extraction deliberately does NOT change (P4.1's note, still true): the shortcut handlers stay
 * global (`useShortcuts.ts` owns them since P4.8), and the commands are thunks because the menu is built near the top
 * of a setup body while the handlers it calls are declared further down - passing the functions directly would hit
 * them before they are initialised.
 */
export interface MenuHandlers {
  // Node
  newNode: () => void;
  renameNode: () => void;
  deleteNode: () => void;
  refreshTree: () => void;
  /** Piece B, 2026-10-25: the folder menu entry. Its guard is not here - `src/features/history/useHistory.ts`'s
   *  `showFolderHistory` opens nothing when the tree has no folder picked. */
  nodeHistory: () => void;
  /** 2026-10-26, changed by docs/P5-PLAN.md item 22 (your word "you can click on it and restore (also in the menu)").
   *  This member was `nodeTrash`, the opener of the folder half of the trash dialog, and the dialog is gone. It is
   *  `nodeRestore`: the `Node` group's entry that brings the PICKED folder back, guarded by
   *  `src/features/trash/useTrashPanel.ts` (`handleNodeRestore` answers nothing when the tree has nothing picked or the
   *  picked folder is not a marked one) exactly as `nodeHistory` above is guarded by `useHistory.ts`. */
  nodeRestore: () => void;
  // Note
  newNote: () => void;
  renameNote: () => void;
  moveNote: () => void;
  saveNote: () => void;
  deleteNote: () => void;
  /** 2026-10-26: the `Note` group's `History` entry. It is `src/features/history/useHistory.ts`'s `handleHistory` -
   *  the same opener the `History` button under the notes table calls - so no new owner and no new guard here. */
  noteHistory: () => void;
  /** 2026-10-26, the same change in the `Note` group: `noteTrash` -> `noteRestore`, the same owner behind it
   *  (`useTrashPanel.ts`'s `handleNoteRestore`, through `src/features/browse/useBrowseComposition.ts` and the row half
   *  `src/features/browse/useBrowseRowWiring.ts` hands it from). Guarded the same way: no picked row, or a picked row
   *  that is not a row the delete marked, answers nothing at all. */
  noteRestore: () => void;
  // Edit (stubs that only log to the console today - unchanged by P4)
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
  // 23 members, and 23 caller thunks - the 24th menu entry (`Session` / `Log out`) is NOT listed here on purpose: its
  // command reaches `src/stores/session.ts` from inside this composable, for the two measured reasons above.
  // `MenuHandlers` stays exactly what its name says: the handlers the caller owns.
}

export function useMenu(handlers: MenuHandlers) {
  /* Not a caller handler: the session store is the one owner of "end this session", and this menu reaches it the way
     useBrowseModel reaches the user store. `src/stores/session.ts` navigates the browser to the backend logout
     address; this file only offers the command, and `./menuGroups.ts` only ever calls the thunk handed to it. */
  const sessionStore = useSessionStore();

  const modelItems = ref<MenuGroup[]>(menuGroups(handlers, () => sessionStore.logout()));

  return { modelItems };
}
