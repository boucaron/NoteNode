import type { MenuGroup } from '../../models/MenuModel';
import type { MenuHandlers } from './useMenu';

import { msg } from '../../i18n/messages';
import { setAppLocale } from '../../i18n/locale';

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
 *
 * **MOVED OUT OF THIS FILE THE SAME DAY, ON THE OWNER'S WORD, VERBATIM: "Put the export in the Note menu".** The
 * paragraph above stands as written - it is the account of the stop that built the entry, and this one supersedes it
 * rather than deleting it. `Export Note` now sits last in the `Note` group of `./menuGroups.ts`, its flag read goes
 * with it (still exactly one read, still in the file that owns the entry), and this function takes its TWO parameters
 * back: `handlers` and `sessionLogout`, exactly as it did before `R8.2` half 1 touched it. Nothing else about the four
 * groups this file holds moved, and the reason a command is handed in rather than read off `handlers` is unchanged -
 * it just lives one file further along now.
 *
 * P8 ROW `R8.3` STAGE B (2026-11-07, the owner's word "Implement the messages and add a language menu entry in the
 * frontend so I can change it easily"): the four groups this file builds now ask `src/i18n/messages.ts` for every
 * word they show -- 26 strings: 12 label and tooltip pairs for the `Edit` / `View` / `Help` / `Session` entries and
 * the four group labels. Same rule as `./menuGroups.ts`, same reason (the owner's key ruling "(b)"), same English
 * answers, so no label, tooltip, icon, command, order or comment of these four groups changed meaning: what moved
 * is where the text is looked up. `useMenu.test.ts` still pins these groups tuple for tuple, and it reads the same
 * words because the dictionary's `en` side holds exactly what these lines used to hold.
 *
 * P8 ROW `R8.3` STAGE C (2026-11-07, the same owner's word -- "add a language menu entry in the frontend so I can
 * change it easily"): THE SWITCH GETS ITS ENTRY, AND IT LANDS IN THIS FILE. The `View` group gains a SIXTH entry, LAST
 * in its group as every entry of this file is last in its own: one press flips the whole run between `en` and `fr`, and
 * its own label follows the language, because `msg` is read inside the `computed` build `./useMenu.ts` made at STAGE B.
 * WHY HERE AND NOT IN `./menuGroups.ts`: that file measures 439 lines and is the third split's candidate -- its own
 * measurement in `useMenuProperties.test.ts` says so, and its last paragraph says stage C's number belongs HERE. This
 * file had the room: MEASURED 173 -> 210 lines, 40 short of the 250 aim. WHAT THE ENTRY MOVES, re-pointed in the SAME
 * commit: the model 29 -> 30 entries (`useMenu.test.ts`'s order row and its three flag answers), the plain-entry list
 * of `useMenuGreyouts.test.ts` 18 -> 19, and `messages.test.ts`'s counts here (15 -> 16 labels, 11 -> 12 tooltips).
 * WHY NO GREY-OUT: a switch is not an action on a row -- the ruling your answer (a) of 2026-10-30 gives the two
 * `Properties` entries and the two exports. WHY THE COMMAND IS WRITTEN HERE AND NOT HANDED IN: `src/i18n/locale.ts` is
 * the one owner of the locale fact (the state, its storage, `setAppLocale`) and this entry needs no store, so the
 * command sits where the entry is. `MenuHandlers` stays at its 26 members; `useBrowseComposition.ts` (279 lines, 29
 * over the 250 aim) gains no thunk -- the file-size rule (D20) that made this file exist in the first place.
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
          // Alt-only on purpose (P3.3): Cmd+X / Ctrl+X belong to the editor. The stub
          // status is unchanged - these entries still only log to the console.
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
        // `Export Note` was built HERE on 2026-11-06 (P8 row `R8.2` half 1) and moved to the `Note` group of
        // `./menuGroups.ts` the same day on the owner's word ("Put the export in the Note menu"). The `Edit` group is
        // back to the three clipboard entries it has held since P3.3, in the same order, same labels, same tooltips,
        // no command added and none removed - which is what `useMenu.test.ts` pins, entry by entry.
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
          // NEW 2026-11-07 (`R8.3`, the owner's word "Ok I want a submenu for the languages and you move all inside"):
          // THE THREE PICKS BELOW BECOME CHILDREN OF THIS ROW, and THIS ROW IS THE OPENING. IT CARRIES `items` AND NO
          // `command` -- a parent has nothing to run and the press belongs to the child (`../../models/MenuModel.ts`
          // writes that rule). ITS LABEL IS THE COMMITTED ROW IT ALREADY HAD, RE-ASKED AND NOT NEWLY WRITTEN:
          // `menu.view.language.label`, the row the STAGE C toggle below held until the German act took the toggle out,
          // already names the language the screen is answering in ('Language: English' / 'Langue : français' /
          // 'Sprache: Englisch') and no file asked it until this row asked it again -- the one reuse this ruling had.
          // ITS OWN TOOLTIP IS THE ONE NEW ROW of this act, `menu.view.languageSubmenu.tip`, because the `.tip` the
          // toggle left behind promises a SWITCH and this row switches nothing: it opens.
          // HOW IT OPENS is `../../../components/MenuList.vue`'s half, measured there: a nested `<q-menu hover>` on the
          // desktop bar and a nested `<q-expansion-item>` in the drawer -- Quasar's own mechanism, no state added to a
          // component that holds none today, and the same feature on both surfaces (D15). WHAT TRAVELS DOWN the one
          // level is unchanged: three labels, three tooltips, three `setAppLocale` calls, one `translate` glyph, no
          // grey-out, no flag, no `MenuHandlers` member.
          label: msg('menu.view.language.label'),
          icon: 'translate',
          tooltip: msg('menu.view.languageSubmenu.tip'),
          // NO command, on purpose: the press belongs to the child. And STILL no `disable` thunk -- the ruling your
          // answer (a) of 2026-10-30 gives a switch, and it gives the three picks under this one alike.
          items: [
            {
              // P8 ROW `R8.3` STAGE C (2026-11-07): THE SWITCH'S OWN ENTRY, LAST in its group as every entry of this file is
              // last in its own. ONE press, ONE flip: a run answering `en` is handed `fr`, a run answering `fr` is handed back
              // `en`. It is a SWITCH and not an action on a row, so it carries NO `disable` thunk - the same ruling your
              // answer (a) of 2026-10-30 gives the two `Properties` entries and the two exports.
              // ITS LABEL FOLLOWS THE LANGUAGE: `msg` reads the live locale at call time, and `./useMenu.ts` reads `msg`
              // inside its `computed` build, so the label names the language the screen is IN ('Language: English' /
              // 'Langue : français') while the tooltip names the one a press takes you to - ruling "(a)" of
              // `docs/P8-PLAN.md` section 20, and no reload, store or timer is involved.
              // ITS COMMAND IS WRITTEN HERE, in the file that owns the entry, because `../../i18n/locale.ts` is the one owner
              // of the locale fact (the state, its storage, `setAppLocale`) and this entry needs no store. It is NOT a
              // `MenuHandlers` member and not a handed-in argument the way `sessionLogout` is: `MenuHandlers` stays at its 26
              // members and `src/features/browse/useBrowseComposition.ts` (279 lines, 29 over the 250 aim) gains no thunk.
              // ITS GLYPH is `translate`, measured against `@quasar/extras/exports/material-icons/icons.json` (`matTranslate`,
              // 2,122 names) - the same list `restore` and `info` were measured against, and nothing new was installed:
              // `main.ts` already imports this Material Icons set.
              // THE SAME SLOT, RESTATED BY THE OWNER'S WORD OF THIS ACT (2026-11-07, `R8.3`, GERMAN): "I don't want a
              // cycle, I want to have each language selectable". THREE ENTRIES now, one per language, LAST in the group as
              // every entry of this file is last in its own. The comment above stands exactly as committed and records the
              // STAGE C toggle that entry was; the toggle is gone, and the two dictionary rows it asked ('menu.view.language.
              // label' / '.tip') stay in `src/i18n/messages.ts` exactly as written and asked by NOTHING -- left, not deleted.
              // NOTHING ELSE OF THIS RULING MOVED: still no `disable` thunk, still no `MenuHandlers` member, still the
              // `translate` glyph measured against `matTranslate`, still a command written HERE because
              // `../../i18n/locale.ts` owns the locale fact. THE LABELS ARE EACH LANGUAGE'S OWN NAME ('English' /
              // 'Français' / 'Deutsch'), spelled the same way whatever language the screen is answering in -- the one shape a
              // reader who does not speak the language on screen can still pick. Only the tooltips follow the screen.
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
              // NEW 2026-11-07 (`R8.3`, SPANISH -- the owner's word "yes, one at a time in the given order", which named
              // portuguese, spanish and italian in that order): the same slot as the three above, the same `translate`
              // glyph, the same `setAppLocale` command written HERE rather than as a `MenuHandlers` member, and still no
              // `disable` thunk. The label reads 'Español' whichever language the screen is answering, exactly as the
              // three above read their own; only the tooltip follows the screen. Both framework halves were already on
              // disk -- `quasar/lang/es` and the mirror's `es_ES.js` -- so nothing was fetched for this row.
              label: msg('menu.view.langSpanish.label'),
              icon: 'translate',
              command: () => setAppLocale('es'),
              tooltip: msg('menu.view.langSpanish.tip'),
            },
            {
              // NEW 2026-11-08 (`R8.3`, PORTUGUESE -- the owner's word "ok now let's do the Portuguese", on his ruling
              // "yes, one at a time in the given order"): the same slot as the four above, the same `translate` glyph, the
              // same `setAppLocale` command written HERE rather than as a `MenuHandlers` member, and still no `disable`
              // thunk. The label reads 'Português' whichever language the screen is answering, exactly as the four above
              // read their own; only the tooltip follows the screen. THE COMMAND CARRIES 'pt-BR' AND NOT 'pt', for the
              // measured reason `../../i18n/locale.ts` writes down: Quasar's Portuguese pack is `quasar/lang/pt-BR.js` and
              // the local mirror's only Portuguese language file is `pt_BR.js`.
              label: msg('menu.view.langPortuguese.label'),
              icon: 'translate',
              command: () => setAppLocale('pt-BR'),
              tooltip: msg('menu.view.langPortuguese.tip'),
            },
            {
              // NEW 2026-11-08 (`R8.3`, SIMPLIFIED CHINESE -- the owner's word "Yes for languages the limit does not make
              // sense. Ok start the job", on his ruling "yes, one at a time in the given order" and on the order named at
              // this stop: zh-CN, then ru, then ja, then ko): the same slot as the five above, the same `translate` glyph,
              // the same `setAppLocale` command written HERE rather than as a `MenuHandlers` member, and still no `disable`
              // thunk. The label reads 中文 whichever language the screen is answering, exactly as the five above read their
              // own; only the tooltip follows the screen. THE COMMAND CARRIES 'zh-CN' AND NOT 'zh', for the measured reason
              // `../../i18n/locale.ts` writes down: Quasar's Simplified Chinese pack is `quasar/lang/zh-CN.js` (`isoName:
              // 'zh-CN'`) and the local mirror's Simplified Chinese language file is `zh_CN.js` -- Quasar ships no plain
              // `zh.js` and the mirror ships `zh_TW.js`, which this application does not open. Nothing was fetched for
              // this row.
              label: msg('menu.view.langChinese.label'),
              icon: 'translate',
              command: () => setAppLocale('zh-CN'),
              tooltip: msg('menu.view.langChinese.tip'),
            },
            {
              // NEW 2026-11-08 (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item", on his ruling
              // "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then
              // ko): the same slot as the six above, the same `translate` glyph, the same `setAppLocale` command written HERE
              // rather than as a `MenuHandlers` member, and still no `disable` thunk. The label reads 'Русский' whichever
              // language the screen is answering, exactly as the six above read their own; only the tooltip follows the screen.
              // THE COMMAND CARRIES 'ru' AND NOT 'ru-RU', for the measured reason `../../i18n/locale.ts` writes down: Quasar's
              // Russian pack is `quasar/lang/ru.js` (`isoName: 'ru'`) and it ships no `ru-RU.js`, while the local mirror's only
              // Russian language file is `ru_RU.js` -- the one locale of the seven where the app-side spelling and the name
              // Vditor loads differ. Nothing was fetched for this row: both halves were already on disk.
              label: msg('menu.view.langRussian.label'),
              icon: 'translate',
              command: () => setAppLocale('ru'),
              tooltip: msg('menu.view.langRussian.tip'),
            },
            {
              // NEW 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja", on his ruling "yes, one at a time in
              // the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko): the same slot as the
              // seven above, the same `translate` glyph, the same `setAppLocale` command written HERE rather than as a
              // `MenuHandlers` member, and still no `disable` thunk. The label reads the language's own name in its own script
              // whichever language the screen is answering, exactly as the seven above read their own; only the tooltip follows
              // the screen. THE COMMAND CARRIES 'ja' AND NOT 'ja-JP', for the measured reason `../../i18n/locale.ts` writes down:
              // Quasar's Japanese pack is `quasar/lang/ja.js` (`isoName: 'ja'`) and it ships no `ja-JP.js`, while the local
              // mirror's only Japanese language file is `ja_JP.js` -- the second locale, after `ru`, where the app-side spelling
              // and the name Vditor loads differ. Nothing was fetched for this row: both halves were already on disk.
              label: msg('menu.view.langJapanese.label'),
              icon: 'translate',
              command: () => setAppLocale('ja'),
              tooltip: msg('menu.view.langJapanese.tip'),
            },
            {
              // NEW 2026-11-08 (`R8.3`, KOREAN -- the owner's word "close ja, start next item", on his ruling "yes, one at a time in
              // the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko -- ko is the FOURTH and
              // LAST of those four): the same slot as the eight above, the same `translate` glyph, the same `setAppLocale` command
              // written HERE rather than as a `MenuHandlers` member, and still no `disable` thunk. The label reads the language's own
              // name in its own script whichever language the screen is answering, exactly as the eight above read their own; only the
              // tooltip follows the screen. THE COMMAND CARRIES 'ko-KR', spelled with its region for the measured reason
              // `../../i18n/locale.ts` writes down: Quasar's Korean pack is `quasar/lang/ko-KR.js` (`isoName: 'ko-KR'`) and it ships NO
              // plain `ko.js`, while the local mirror's only Korean language file is `ko_KR.js` -- the THIRD locale where BOTH halves
              // carry a region, beside `pt-BR` and `zh-CN`, so the command spells the region exactly as those two rows do and a bare
              // 'ko' would name a pack that is not on this disk. Nothing was fetched for this row: both halves were already on disk.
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
          // P3.2: this item used to have a label, an icon and a tooltip and no command at
          // all - clicking it did nothing. /help is a real page now (src/views/HelpPage.vue)
          // and ?redirect is what its "Back" button uses to return here.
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
      // NEW 2026-10-25 - the sixth group, one entry, added on your word ("let's add something to enable the already
      // logged in user to logout"). Appended last on purpose, for the reason this file's header names: `MenuList`
      // renders groups in array order, so this sits away from the actions a caller is in the middle of and cannot
      // displace a group whose place an older pin already fixes. It is the first entry this menu has that ends the
      // session, and until that rung the application had exactly one logout affordance in the browser - the log-out
      // button of the permission-refusal dialog, which only a refused caller ever sees.
      label: msg('menu.group.session.label'),
      icon: 'account_circle',
      items: [
        {
          label: msg('menu.session.logout.label'),
          // 'exit_to_app' and 'account_circle' are long-standing Material Icons ligatures - the set `main.ts` imports.
          // No shortcut on purpose, the same reason `Rename` and `Delete` have none: the global key handler is the
          // owner of Alt+... combinations and ending a session from a keystroke is not something to add unasked.
          icon: 'exit_to_app',
          command: () => sessionLogout(),
          // Says what it does and promises nothing about where the browser lands afterwards: the address the backend
          // sends a completed logout to is the backend's own configured post-logout address, not this file's call.
          tooltip: msg('menu.session.logout.tip'),
        },
      ],
    },
  ];
}
