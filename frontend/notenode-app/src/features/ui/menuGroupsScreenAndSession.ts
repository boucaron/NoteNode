import type { MenuGroup } from '../../models/MenuModel';
import type { MenuHandlers } from './useMenu';

import { msg } from '../../i18n/messages';
import { setAppLocale } from '../../i18n/locale';

/**
 * THE FOUR GROUPS THIS FILE HOLDS -- `Edit`, `View`, `Help`, `Session` -- are a MOVE out of `./menuGroups.ts`, not a
 * rewrite: `useMenu.test.ts` pins them tuple for tuple, in the same order, with the same labels, icons, tooltips and
 * commands. Nothing was renamed or reworded on the way in.
 *
 * WHY A SPLIT (decision **D20**). The array lived in `./menuGroups.ts`, which went over this project's 250-line budget
 * for a non-test source file, and the rule for a file over budget is a smaller file, never an exception: split first,
 * add after. The recycle bin's browser half needed two entries (`docs/P5-PLAN.md` item 21 ruling (f)), one in the
 * `Node` group and one in the `Note` group, and `menuGroups.ts` had room for ONE entry of 7 to 9 lines, not for two.
 * The two groups that grew stayed where they were; these four, which no new entry touches, came here. Both menu files
 * now stand OVER the 250 aim and short of the 500-line redesign line, and `test/census.ts` holds both numbers. What
 * this file took on is the language group below, which is why it is the second candidate for a split.
 *
 * WHY THESE FOUR TRAVEL TOGETHER, said so the name is not a guess: they are the whole of what this menu offers that is
 * not an action on a folder or on a note. `Edit` is the clipboard triple (`Cut` / `Copy` / `Paste`, still the three
 * `console.log` stubs), `View` is the screen (font up, font down, font defaults, day, night, language), `Help` is the
 * page and the About dialog, `Session` is the log out. `Node` and `Note` act on something the user picked or is about
 * to create; these four act on the window and on the sign-in.
 *
 * TWO COMMANDS ARE HANDED IN to this function rather than read off `handlers`, for the one reason `./useMenu.ts`
 * writes down and keeps in full: a command belongs with the owner of the fact it reaches (**D26** rule 2), and the
 * caller that supplies the 26 `MenuHandlers` thunks sits at its own file-size budget, so it is the one file this tree
 * forbids growing to hold a thunk. `sessionLogout` because the `Log out` entry is not a caller thunk and its command
 * reaches `src/stores/session.ts` from inside that composable. The note export of **P8 row `R8.2` half 1** because
 * `useMenu.ts` already reaches `src/stores/editorStore.ts` for its grey-outs and reads `editorStore.currentNote`, so
 * the note is read there and this file only calls the command it is handed; that entry, and the ONE read of the flag
 * that switches it, now sit in the `Note` group of `./menuGroups.ts`, which forwards the command. `MenuHandlers`
 * stays at its 26 members and the composer gained no thunk -- the file-size rule (**D20**) that made this file exist.
 *
 * ONE FLAG READ, IN THE FILE THAT OWNS THE ENTRY IT SWITCHES: the `src/flags.ts` reader, ASK 112 option (A) -- OFF
 * filters the entry out of its group, so no command can reach the export with the flag off, the same switch shape
 * `src/features/history/historyPanelColumns.ts` carries for `R8.1`. `src/flags.test.ts` counts the one read there and
 * none here.
 *
 * EVERY WORD THESE FOUR GROUPS SHOW IS ASKED OF `src/i18n/messages.ts` (**P8 row `R8.3` STAGE B**): the label and the
 * tooltip of every entry plus the four group labels -- the same rule and the same English answers as `./menuGroups.ts`
 * (the asks, and the zero literals, are counted in `src/i18n/messages.test.ts`). No label, tooltip, icon, command,
 * order or meaning of these groups changed: what moved is where a word is looked up.
 *
 * THE LANGUAGE ENTRIES JOINED HERE (**`R8.3` STAGE C** and the acts after it), LAST in the `View` group as every entry
 * of this file is last in its own, because this file had the room and `./menuGroups.ts` is the bigger split candidate
 * -- an entry that does not fit is a split, never an exception (**D20**).
 */
export function menuGroupsScreenAndSession(handlers: MenuHandlers, sessionLogout: () => void): MenuGroup[] {
  return [
    {
      label: msg('menu.group.edit.label'),
      icon: 'edit',
      items: [
        {
          label: msg('menu.edit.cutNote.label'),
          icon: 'content_cut',
          command: () => handlers.cutNote(),
          // Alt-only (P3.3): Cmd+X / Ctrl+X belong to the editor. These entries still only log to the console.
          tooltip: msg('menu.edit.cutNote.tip'),
        },
        {
          label: msg('menu.edit.copyNote.label'),
          icon: 'content_copy',
          command: () => handlers.copyNote(),
          tooltip: msg('menu.edit.copyNote.tip'),
        },
        {
          label: msg('menu.edit.pasteNote.label'),
          icon: 'content_paste',
          command: () => handlers.pasteNote(),
          tooltip: msg('menu.edit.pasteNote.tip'),
        },
        // The `Export Note` entry built here under `R8.2` half 1 moved to the `Note` group of `./menuGroups.ts` the
        // same day: `Edit` is back to the three clipboard entries it has held since P3.3, same order, labels and
        // tooltips - which is what `useMenu.test.ts` pins.
      ],
    },
    {
      label: msg('menu.group.view.label'),
      icon: 'visibility',
      items: [
        {
          label: msg('menu.view.fontIncrease.label'),
          icon: 'add',
          command: () => handlers.fontIncrease(),
          tooltip: msg('menu.view.fontIncrease.tip'),
        },
        {
          label: msg('menu.view.fontDecrease.label'),
          icon: 'remove',
          command: () => handlers.fontDecrease(),
          tooltip: msg('menu.view.fontDecrease.tip'),
        },
        {
          label: msg('menu.view.fontDefaults.label'),
          icon: 'tune',
          command: () => handlers.fontDefaults(),
          tooltip: msg('menu.view.fontDefaults.tip'),
        },
        {
          label: msg('menu.view.dayMode.label'),
          icon: 'light_mode',
          command: () => handlers.dayMode(),
          tooltip: msg('menu.view.dayMode.tip'),
        },
        {
          label: msg('menu.view.nightMode.label'),
          icon: 'dark_mode',
          command: () => handlers.nightMode(),
          tooltip: msg('menu.view.nightMode.tip'),
        },
        {
          // THE LANGUAGE OPENING (**P8 row `R8.3`**): the picks below are the children of this row. It carries `items`
          // and NO `command` -- a parent has nothing to run and the press belongs to the child, the rule
          // `../../models/MenuModel.ts` writes. NO `disable` EITHER: a `disable` guards an action on a row and a switch
          // is not one -- the ruling of answer (a) is what leaves the two `Properties` entries and the two exports
          // without a grey-out, and the entries that do have one are the write entries `./menuGroups.ts` maps (ask 29,
          // item 26 answer 6, **D2**). ITS LABEL IS THE COMMITTED ROW RE-ASKED, not a new one:
          // `menu.view.language.label`, the row the STAGE C toggle held, which already names the language the screen
          // is answering in. ITS TOOLTIP IS THE ONE NEW ROW, `menu.view.languageSubmenu.tip`: the `.tip` the toggle
          // left behind promises a switch, and this row switches nothing -- it opens. HOW IT OPENS is
          // `../../../components/MenuList.vue`'s half: a nested `<q-menu hover>` on the desktop bar and a nested
          // `<q-expansion-item>` in the drawer -- Quasar's own mechanism, no state added, the same feature on both
          // surfaces (**D15**). Nothing else travels down: no flag, no `MenuHandlers` member.
          label: msg('menu.view.language.label'),
          icon: 'translate',
          tooltip: msg('menu.view.languageSubmenu.tip'),
          items: [
            {
              // THE LANGUAGE PICKS, LAST in the group as every entry of this file is last in its own. THE FIRST ONE
              // WAS A TOGGLE, one press flipping `en` and `fr`; the owner's ruling -- "I don't want a cycle, I want to
              // have each language selectable" -- turned it into one entry per language, no cycle. The toggle's own two
              // dictionary rows stay in `src/i18n/messages.ts` exactly as written and are asked by nothing: left, not
              // deleted. EVERY PICK HAS THE SAME SHAPE, so only what differs is written per pick: an entry of its own
              // with the `translate` glyph, measured against the Material Icons list `main.ts` already imports, nothing
              // installed; a label naming the language IN ITS OWN SCRIPT AND SPELLING whatever language the screen
              // answers in -- the one shape a reader who does not speak that language can still pick; a tooltip that
              // DOES follow the screen, because `msg` reads the live locale at call time and `./useMenu.ts` rebuilds
              // the model inside its `computed`; no `disable` thunk, the ruling on the row above; and the command
              // written HERE, in the file that owns the entry, because `../../i18n/locale.ts` is the one owner of the
              // locale fact (the state, its storage, `setAppLocale`) and no store is needed (**D26** rule 2) -- so it
              // is neither a `MenuHandlers` member nor a command handed in the way `sessionLogout` is. Each command
              // carries the spelling `../../i18n/locale.ts` names for one reason every time: Quasar's own language
              // pack and the file the editor mirror loads must both be on this disk, and nothing was fetched for any
              // of these rows.
              label: msg('menu.view.langEnglish.label'),
              icon: 'translate',
              command: () => setAppLocale('en'),
              tooltip: msg('menu.view.langEnglish.tip'),
            },
            {
              label: msg('menu.view.langFrench.label'),
              icon: 'translate',
              command: () => setAppLocale('fr'),
              tooltip: msg('menu.view.langFrench.tip'),
            },
            {
              label: msg('menu.view.langGerman.label'),
              icon: 'translate',
              command: () => setAppLocale('de'),
              tooltip: msg('menu.view.langGerman.tip'),
            },
            {
              // Plain 'es': Quasar's pack is `quasar/lang/es` and the mirror's is `es_ES.js`.
              label: msg('menu.view.langSpanish.label'),
              icon: 'translate',
              command: () => setAppLocale('es'),
              tooltip: msg('menu.view.langSpanish.tip'),
            },
            {
              // 'pt-BR' AND NOT 'pt': Quasar's pack is `quasar/lang/pt-BR.js` and the mirror's only Portuguese file is
              // `pt_BR.js`.
              label: msg('menu.view.langPortuguese.label'),
              icon: 'translate',
              command: () => setAppLocale('pt-BR'),
              tooltip: msg('menu.view.langPortuguese.tip'),
            },
            {
              // 'zh-CN' AND NOT 'zh': Quasar's pack is `quasar/lang/zh-CN.js` (`isoName: 'zh-CN'`) and it ships no
              // plain `zh.js`, while the mirror's Simplified Chinese file is `zh_CN.js` and its `zh_TW.js` names a
              // language this application does not open.
              label: msg('menu.view.langChinese.label'),
              icon: 'translate',
              command: () => setAppLocale('zh-CN'),
              tooltip: msg('menu.view.langChinese.tip'),
            },
            {
              // 'ru' AND NOT 'ru-RU': Quasar's pack is `quasar/lang/ru.js` (`isoName: 'ru'`) and ships no `ru-RU.js`,
              // while the mirror's only Russian file is `ru_RU.js` -- the first locale where the two names differ.
              label: msg('menu.view.langRussian.label'),
              icon: 'translate',
              command: () => setAppLocale('ru'),
              tooltip: msg('menu.view.langRussian.tip'),
            },
            {
              // 'ja' AND NOT 'ja-JP': Quasar's pack is `quasar/lang/ja.js` (`isoName: 'ja'`) and ships no `ja-JP.js`,
              // while the mirror's only Japanese file is `ja_JP.js` -- the second locale where the two names differ.
              label: msg('menu.view.langJapanese.label'),
              icon: 'translate',
              command: () => setAppLocale('ja'),
              tooltip: msg('menu.view.langJapanese.tip'),
            },
            {
              // 'ko-KR' WITH ITS REGION: Quasar's pack is `quasar/lang/ko-KR.js` (`isoName: 'ko-KR'`) and ships NO
              // plain `ko.js`, while the mirror's only Korean file is `ko_KR.js` -- the third region on both halves,
              // beside `pt-BR` and `zh-CN`, so a bare 'ko' would name a pack that is not on this disk.
              label: msg('menu.view.langKorean.label'),
              icon: 'translate',
              command: () => setAppLocale('ko-KR'),
              tooltip: msg('menu.view.langKorean.tip'),
            },
          ],
        },
      ],
    },
    {
      label: msg('menu.group.help.label'),
      icon: 'help',
      items: [
        {
          label: msg('menu.help.documentation.label'),
          icon: 'menu_book',
          // P3.2: this entry once had a label, an icon and a tooltip and no command at all - clicking it did nothing.
          // `/help` is a real page now (`src/views/HelpPage.vue`) and `?redirect` is what its Back uses.
          command: () => handlers.openHelp(),
          tooltip: msg('menu.help.documentation.tip'),
        },
        {
          label: msg('menu.help.about.label'),
          icon: 'info',
          command: () => handlers.showAbout(),
          tooltip: msg('menu.help.about.tip'),
        },
      ],
    },
    {
      // The sixth group, one entry, appended LAST on purpose: `MenuList` renders groups in array order, so this sits
      // away from the actions a caller is in the middle of and cannot displace a group whose place an older pin
      // already fixes. It is the first entry this menu has that ends the session, and until it the browser had exactly
      // one logout affordance: the button of the permission-refusal dialog.
      label: msg('menu.group.session.label'),
      icon: 'account_circle',
      items: [
        {
          label: msg('menu.session.logout.label'),
          // 'exit_to_app' and 'account_circle' are long-standing Material Icons ligatures, the set `main.ts` imports.
          // No shortcut on purpose, as for `Rename` and `Delete`: the global key handler owns the Alt+... keys.
          icon: 'exit_to_app',
          command: () => sessionLogout(),
          // Says what it does and promises nothing about where the browser lands: the post-logout address is the
          // backend's own configured one.
          tooltip: msg('menu.session.logout.tip'),
        },
      ],
    },
  ];
}
