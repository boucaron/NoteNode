import { LOCALE_NAMES, useAppLocale } from '../i18n/app';
import type { AppKey, AppLocale } from '../i18n/app';
import type { MenuGroup, MenuItem } from './menuModel';

// NoteNode's grouping habit (its builders: src/features/ui/menuGroups.ts and
// menuGroupsScreenAndSession.ts): named groups, each a fixed-order list of rows, each row a
// label + an icon + a command; the order is suite-pinned (there: useMenu.test.ts; here:
// src/__tests__/menu-bar.test.ts -- RE-TAKEN 2026-12-22: "here" named ScopedChat2's OWN suite path, the repo
// this file landed from at 03a3ea2; that suite (21 files / 120 tests) was NOT ported and this repo holds 0 test
// pinning this file's order -- the pin gates in ScopedChat2's repo).
//
// WHICH ROW SITS IN WHICH GROUP is this hand's ruling, 17 Dec 2026, open to the owner's
// restack: Session holds what a session IS (New, Clear, Fork, Fork selection); Context holds
// what goes into the prompt (Remove / Restore from context); View holds what you do with the
// session as seen data (Export, Import; the Language picker joined in slice 2, mirroring
// NoteNode's View group, menuGroupsScreenAndSession.ts:109-157; the Day/Night rows did
// NOT come across -- RE-TAKEN 2026-12-22, this note stood the other way: the 17 Dec TRIM
// left this panel 0 toggle, darkMode.ts header). Icons follow
// NoteNode where the group exists: 'account_circle' for Session (its :326), 'visibility' for
// View (its :110); Context is this app's own group, so 'layers' is this hand's pick.
//
// Slice 2 landed the same day (17 Dec 2026): the Language opening (nine children) joined
// View and LanguageSwitch.vue left the tree; the native names below are the ones its select
// carried. The Day/Night Mode rows did NOT join (RE-TAKEN 2026-12-22: this note and the
// flip-command sentence below it stood the other way): the 17 Dec TRIM deleted the
// darkMode.ts writers and this panel holds 0 toggle -- its locale commands call setLocale
// from the i18n/locale module, which here is src/i18n/app.ts.
//
// The 8 rows keep the labels, icons and handlers Header.vue carried: the move changes the
// SURFACE only, and the en strings (and so the suites that match them verbatim) are untouched.

// Native name order, copied from LanguageSwitch.vue before it left the tree:
// German first, Chinese last.
const LOCALE_ORDER: AppLocale[] = ['de_DE', 'en_US', 'es_ES', 'fr_FR', 'ja_JP', 'ko_KR', 'pt_BR', 'ru_RU', 'zh_CN'];

export interface MenuHandlers {
  newNow: () => void;
  clearSession: () => void;
  fork: (isSel?: boolean) => void;
  remove: () => void;
  restore: () => void;
  /** THE SELECTION PAIR (17 Dec 2026, the owner's ordered ask "Select All/Unselect All"):
   *  fill / empty the checkbox set the two context rows consume. */
  selectAll: () => void;
  unselectAll: () => void;
  exportAll: () => void;
  /** The Import row is an opening, not a press: this clicks the hidden file input. */
  importNow: () => void;
  /** The About row (17 Dec 2026): raises the App.vue dialog flag -- the row itself shows
   *  nothing but the dialog (AboutDialog.vue). */
  aboutNow: () => void;
  /** The Close tab row (17 Dec 2026): raises the App.vue Close-tab flag; the removal itself
   *  waits for the dialog's confirm (CloseTabDialog.vue -> useSession.closeSession). */
  closeTabNow: () => void;
}

export function buildMenuGroups(t: (key: AppKey) => string, h: MenuHandlers): MenuGroup[] {
  const session: MenuItem[] = [
    { label: t('newSession'), icon: 'add', command: h.newNow },
    { label: t('clearSession'), icon: 'delete', command: h.clearSession },
    { label: t('forkSession'), icon: 'fork_right', command: () => h.fork(false) },
    { label: t('forkSelection'), icon: 'fork_right', command: () => h.fork(true) },
    // THE CLOSE TAB ROW (17 Dec 2026): last in Session -- the group that owns what a session
    // IS also owns its end. The row only raises the validation dialog; 0 store work here.
    { label: t('closeTab'), icon: 'close', command: h.closeTabNow },
  ];
  const context: MenuItem[] = [
    { label: t('removeFromContext'), icon: 'remove_circle', command: h.remove },
    { label: t('restoreFromContext'), icon: 'undo', command: h.restore },
    // THE SELECTION PAIR, last in Context: beside the rows that consume the selection --
    // menus are transient, so 0 screen height is spent.
    { label: t('selectAll'), icon: 'select_all', command: h.selectAll },
    { label: t('unselectAll'), icon: 'deselect', command: h.unselectAll },
  ];
  const { setLocale } = useAppLocale();
  const view: MenuItem[] = [
    { label: t('exportAll'), icon: 'download', command: h.exportAll },
    { label: t('importSession'), icon: 'upload', command: h.importNow },
    // THE LANGUAGE ROW IS AN OPENING, NOT A PRESS (NoteNode R8.3): items, no command, the
    // 'translate' glyph, no grey-out -- the four traits measured at
    // menuGroupsScreenAndSession.ts:142-190. Child labels are each language's OWN name
    // whatever language the screen answers in (NoteNode's ruling; LOCALE_NAMES obeys it);
    // the commands call setLocale here, per the ownership note above.
    {
      label: t('language'),
      icon: 'translate',
      items: LOCALE_ORDER.map((l) => ({
        label: LOCALE_NAMES[l],
        icon: 'translate',
        command: () => setLocale(l),
      })),
    },
    // THE ABOUT ROW (17 Dec 2026): a leaf, last in View, the 'info' glyph; the command raises
    // the App.vue flag and the dialog lives in AboutDialog.vue. One row, both surfaces -- the
    // bar and the drawer render this same builder. NoteNode precedent measured the same day:
    // its About opens from a menu thunk into a titled dialog with a version line and a Close
    // (AboutDialog.vue:1-22 there).
    { label: t('about'), icon: 'info', command: h.aboutNow },
  ];
  return [
    { label: t('sessionGroup'), icon: 'account_circle', items: session },
    { label: t('contextGroup'), icon: 'layers', items: context },
    { label: t('viewGroup'), icon: 'visibility', items: view },
  ];
}
