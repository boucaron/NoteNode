/*
 * THE SPLIT (your word "Split it" of 2026-10-31; docs/P5-PLAN.md section 5, ask 17's neighbour: `useMenu.test.ts` at
 * 757 lines). A TEST file, so it breaches neither the 250-line aim (D20) nor the 500-line redesign line - both of which
 * this project rules on non-test source - and it was split anyway along the three describes it already held:
 *
 *   `useMenu.test.ts`             the shape census - 6 groups, 27 entries, 27 tooltips, 26 caller thunks, the Session
 *                                 entry (6 rows)   - THIS FILE, its name kept on purpose: six shipped comments in
 *                                 `menuGroups.ts`, `menuGroupsScreenAndSession.ts`, `useMenu.ts`,
 *                                 `deletedSelection.test.ts` and `useBrowseComposition.test.ts` name the rows here
 *   `useMenuGreyouts.test.ts`     ask 29's nine `disable` thunks, over a seeded selection (9 rows)
 *   `useMenuProperties.test.ts`   item 28's two `Properties` entries, and the measurement of the file they were added
 *                                 to (3 rows)
 *   `menuTestFixtures.ts`         the shared harness - the pinned entry list, the model reader, the window stub, the
 *                                 seeded rows, the nine greyed names. NO test lives there: vitest collects only
 *                                 `X.test.ts`, so a needle cannot hide in it.
 *
 * WHAT TRAVELS IS MEASURED, not asserted: 1 test file / 18 tests went in, 3 test files / 18 tests came out, both read
 * from `vitest run` at this close, and 6 + 9 + 3 = 18 on both sides. Every `it`, every `expect` and every counted needle
 * was carried out of its own line range untouched. The only lines re-typed are this comment, each file's imports, and
 * the seeding helper - which the old file declared TWICE (once per describe, byte-identical) and which now lives once,
 * in the harness.
 */

/*
 * P4.1 - the menu model moved out of Browse.vue into src/features/ui/useMenu.ts.
 *
 * A preservation test, not a design test: it pins the EXACT entries (group, label, icon, tooltip) in order, and which
 * handler each entry's command calls. Two failure modes it exists to catch, neither visible to typecheck, lint or build:
 *   - an entry or a tooltip dropped by the move (walk step 22 requires the tooltips in the desktop bar AND in the
 *     mobile drawer, and `MenuList.vue` renders a tooltip only when the field is present);
 *   - an entry re-wired to the wrong handler while the thunks were being rewritten.
 *
 * THE CENSUS TODAY: 30 group-level entries in 6 groups (`flatten()`, what a group's own list holds and what every
 * positional test of this family reads), 39 rows a pointer can reach (`flattenDeep()`: those 30 plus the 9 picks the
 * language opening holds), 26 caller thunks, `MenuHandlers` 26 members.
 *
 * THE CENSUS HISTORY, every number re-pointed rather than softened (group-level entries, then caller thunks):
 *   19 in 5 groups (Browse.vue) -> 20 (`Log out`, added on your word so a logged-in caller can end the session from
 *   inside the application) -> 21 (`Node` / `History`, the folder-history read side, Piece B, 2026-10-25) -> 22 (`Note`
 *   / `History`, the same read side's other half, on your word so the two panels are reached the same way) -> 24
 *   (2026-10-26, the trash: two `Trash` entries, one per group, ruling (f) of docs/P5-PLAN.md item 21 - your words "I
 *   would put it a link in the node and note menus"), which item 22 changed on your word of 2026-10-27 into the two
 *   `Restore` entries pinned below: same 24 entries, same two positions, different label, icon and handler, plus a
 *   guard they were not allowed to have while the dialog they opened listed everything itself
 *   -> 27 / 26 (2026-10-30, item 26, the folder move: the `Node` group's `Move`, LAST in its group for the same standing
 *   reason as every entry before it, the folder twin of `Note` / `Move`, same icon `move`, same grey-out family
 *   `folderActionBlocked` - your answer 6: a folder the delete marked does not MOVE - no shortcut, no tooltip missing.
 *   Its thunk `handleMoveFolder` lives, new, at src/features/move/useMoveFolderDialog.ts (your answer 4), reached from
 *   this menu only, and its grey-out is the NINTH of `GREYED_ENTRIES`; 2026-10-31 scopes it to the dark entry this file
 *   writes)
 *   -> 28 / 26 (2026-11-06, `R8.2` half 1, the single-note Markdown export: `Export Note`, last in its group, and NO new
 *   `MenuHandlers` member - its command is the SECOND one `useMenu()` builds for itself)
 *   -> 29 / 26 (2026-11-06, `R8.2`'s frontend half: the `Node` group's `Export Folder`, your naming "one new menu entry
 *   \"Export Folder\" LAST IN THE Node group ... with no grey-out" - the THIRD command `useMenu()` owns, so it joins
 *   `MENU_OWNED_ENTRIES` in the harness rather than `EXPECTED` here, and `callerEntries()` filters THREE rows out of the
 *   flattened model instead of two. Every index of `EXPECTED` from 8 onward is one further from the model row it names:
 *   the two seams named below are re-taken and the group after `Note` moved from `flat[17]` to `flat[18]`)
 *   -> MOVED THE SAME DAY, on your word, verbatim: "Put the export in the Note menu". The entry is last in the `Note`
 *   group now, not the `Edit` one, so the seam the order test inserts at moved from index 19 to 16 and the source needles
 *   of the wiring test moved from `menuGroupsScreenAndSession.ts` to `menuGroups.ts`. The 28 entries this paragraph
 *   names at that stop, the 26 caller thunks and the flag's OFF answer of 27 are UNCHANGED by the move - what changed is
 *   where one entry sits and which file draws it, which is exactly what the two wiring tests below are for
 *   -> 30 / 26 (2026-11-07, `R8.3` STAGE C, the language switch, your word "add a language menu entry in the frontend so
 *   I can change it easily": `View` / `Language`, the FOURTH entry whose command is not a caller thunk and the FIRST of
 *   the four written in the file that owns the entry - `menuGroupsScreenAndSession.ts` calls `src/i18n/locale.ts`'s
 *   `setAppLocale` directly, because no store is involved)
 *   -> 32 / 26 (2026-11-07, `R8.3` GERMAN, your answer "I don't want a cycle, I want to have each language selectable":
 *   ONE entry left the census and THREE joined - the toggle became `View` / `English`, `View` / `Français` and `View` /
 *   `Deutsch`)
 *   -> 30 group-level / 33 deep (2026-11-07, `R8.3` SUBMENU, your word "Ok do it" taking (A): a nested `<q-menu hover>`
 *   on the bar and a nested `q-expansion-item` in the drawer, the parent REUSING the committed `menu.view.language.label`
 *   with ONE new `.tip` row)
 *   -> 30 / 34 (2026-11-07, `R8.3` SPANISH, your word "yes, one at a time in the given order", naming portuguese,
 *   spanish and italian; the opening's `childCount` 3 -> 4, the deep leaves 32 -> 33, and `./menuGroupsScreenAndSession.ts`
 *   255 -> 267)
 *   -> 30 / 35 (2026-11-08, `R8.3` PORTUGUESE, "ok now let's do the Portuguese"), 30 / 36 (same day CHINESE, "Yes for
 *   languages the limit does not make sense. Ok start the job"), 30 / 37 (2026-11-08 RUSSIAN, "Ok zh-CN done, now start
 *   the next item"), 30 / 38 (same day JAPANESE, "ru done, start ja") and 30 / 39 (same day KOREAN, "close ja, start
 *   next item") - on the order you named on 2026-11-08: zh-CN, then ru, then ja, then ko. The group-level number moved
 *   once in that run: a language added under the opening costs a DEEP row and nothing else, which is what the submenu
 *   act bought. `MenuHandlers` is STILL 26 throughout: a language pick calls no handler.
 *
 * TWO numbers and TWO walks, rather than one list that hides a level: flattening the children into the first walk would
 * have moved every `Help` and `Session` index this file names. The parent is the FIRST entry this menu has that is not a
 * press at all - it carries `items` and NO `command` - so the row that used to assert "every entry has a command" now
 * asserts it of every LEAF and names the one opening that has none.
 *
 * HOW THE SESSION ENTRY IS PINED, and why it is not pinned like the others: `EXPECTED` below stays the list of CALLER
 * THUNKS - 26 entries, each naming a `MenuHandlers` member - because `useMenu(handlers)` receives exactly those 26. An
 * entry whose command `useMenu()` builds for itself is pinned in its own constant instead, because it is not a caller
 * thunk at all: it reaches `useSessionStore()` inside `useMenu()` (the reasons are in `useMenu.ts`'s header - the caller
 * that would have supplied it sits at its file-size budget, and the action belongs to the session store). Such entries
 * are pinned like every other one - group, label, icon, tooltip, position in the order - plus what is specific to them,
 * for `Log out`: that it calls NO caller handler, and that calling it navigates the browser to the backend logout address.
 *
 * THE HARNESS: `useMenu()` now reaches a Pinia store, so every test here installs one, and the one thing that store
 * touches - `window.location.href` - is replaced by a hand-written STUB object on `globalThis`. It is a stub, not a
 * browser: `vitest.config.ts` runs `environment: 'node'`, there is no window here, nothing is navigated, no page is
 * loaded, and no browser evidence is claimed or produced. ASK 29 (your word of 2026-10-28, "...click on delete should
 * not raise the confirmation dialog ... just disable the menu entry, and same job for the node delete menu entry") added
 * the other thing the stores are read for - `treeStore`, `notesStore` and `editorStore` answering four grey-out
 * questions for eight entries - and that half is pinned in `useMenuGreyouts.test.ts`. The entries, their order, labels,
 * icons, tooltips and handlers are UNCHANGED by a grey-out, which is what the tests above are for and why they were not
 * softened: a grey-out is an added field on an entry, not a change to what the entry is or to where it sits.
 *
 * WHAT THIS FILE CANNOT PIN, and says so instead of hinting at it: the download half of the two exports needs a
 * `document` and their refusals need Quasar's `Notify` (G49), so both are pinned as SOURCE TEXT; that a hover opens the
 * list on the bar, that a tap opens it in the drawer and that a pick closes what was opened are browser readings, and
 * none has been taken (`MenuList.vue` has no test file of its own and adding a DOM is a fetch, therefore its own ask -
 * `src/components/BrowseChrome.test.ts` counts the drawing). The locale storage half is pinned in
 * `src/i18n/locale.test.ts` / `src/i18n/messages.test.ts` with a fake handle.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { Quasar } from 'quasar';

import { currentAppLocale, setAppLocale } from '../../i18n/locale';

// The three source files read as text: the wiring of a command `useMenu()` owns cannot be pinned by pressing it in this
// harness (the download half needs a `document`, which `vitest.config.ts`'s `environment: 'node'` does not have - G49 is
// the same reason `quasar`'s `Notify` is faked elsewhere in this family), so the needle is counted where it lives, the
// way `src/flags.test.ts` counts the flag reads and `useBrowseTreeWiring.test.ts` counts imports.
import useMenuSource from './useMenu?raw';
import menuGroupsSource from './menuGroups?raw';
import screenAndSessionSource from './menuGroupsScreenAndSession?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';

import {
  EXPORT_ENTRY,
  EXPORT_FOLDER_ENTRY,
  EXPECTED,
  HANDLER_NAMES,
  LANGUAGE_DE_ENTRY,
  LANGUAGE_EN_ENTRY,
  LANGUAGE_ES_ENTRY,
  LANGUAGE_ENTRY,
  LANGUAGE_FR_ENTRY,
  LANGUAGE_JA_ENTRY,
  LANGUAGE_KO_ENTRY,
  LANGUAGE_PARENT_ENTRY,
  LANGUAGE_PT_ENTRY,
  LANGUAGE_RU_ENTRY,
  LANGUAGE_ZH_ENTRY,
  SESSION_ENTRY,
  callerEntries,
  flatten,
  flattenDeep,
  installWindowStub,
} from './menuTestFixtures';

describe('useMenu (P4.1)', () => {
  // useMenu() reaches the session store for the entries whose command it owns, so every test below needs a Pinia and a
  // window to write to. Fresh on every test, so no test inherits another one's recorded navigation.
  beforeEach(() => {
    setActivePinia(createPinia());
    installWindowStub();
  });

  it('keeps the 6 groups in the order they are built (five from Browse.vue, plus Session)', () => {
    const { groups } = flatten();

    expect(groups).toEqual(['Node', 'Note', 'Edit', 'View', 'Help', 'Session']);
  });

  it('keeps all 30 group-level entries (census: 27 -> 28 at 2026-11-06 `R8.2` half 1, -> 29 at its frontend half the same day, -> 30 at 2026-11-07 `R8.3` STAGE C, 32 at `R8.3` GERMAN, 30 again at the `R8.3` SUBMENU the same day - the three picks moved ONE LEVEL DOWN and one opening took their place in the `View` list - and 30 STILL through `R8.3` SPANISH and 2026-11-08 PORTUGUESE, CHINESE, RUSSIAN, JAPANESE and KOREAN: each pick joins as a CHILD of the same opening, so no row joined or left the group list), each with its label, icon and tooltip, in order', () => {
    const { flat } = flatten();

    // THE SEAMS, named rather than trusted. `Export Note` joins its group AT ITS END, which is INSIDE the flattened
    // array rather than at its tail the way `Session` / `Log out` is, so the insertion point is pinned before it is used.
    // 2026-11-06, on your word "Put the export in the Note menu": the entry moved from `Edit` to `Note`, so the pinned
    // seam moved with it - index 15 is the last caller entry of `Note` (`Properties`) and 16 the first of `Edit`
    // (`Cut Note`).
    // 2026-11-06, `R8.2`'s frontend half, adds a THIRD seam, and it is the one this file never had to look at before:
    // `EXPECTED` is the CALLER-THUNK list and `Export Folder` is not a caller thunk, so the row that moved is not a row
    // of this list but the seam it is inserted before. Caller 7 is the last `Node` entry (`Move`) and caller 8 the first
    // `Note` entry (`New`); `Export Folder` sits between them in the MODEL, which is why every index from 8 onward is one
    // further from the model row it belongs to, and why all six seams are named below.
    expect(EXPECTED[7]!.group, 'the last caller entry of the Node group').toBe('Node');
    expect(EXPECTED[7]!.label).toBe('Move');
    expect(EXPECTED[8]!.group, 'the first caller entry of the Note group').toBe('Note');
    expect(EXPECTED[15]!.group).toBe('Note');
    expect(EXPECTED[15]!.label).toBe('Properties');
    expect(EXPECTED[16]!.group).toBe('Edit');

    // THE FOURTH SEAM (2026-11-07, `R8.3` STAGE C). `View` / `Language` is not a caller thunk either, so the composition
    // splits `View` from `Help` rather than running the two together: caller 23 (`Night Mode`) is the last caller entry
    // of `View` and the row the new entry is appended after, and caller 24 (`Documentation`) is what the model holds
    // after it. Both named, the way the three older seams are named.
    expect(EXPECTED[23]!.group, 'the last caller entry of the View group').toBe('View');
    expect(EXPECTED[23]!.label).toBe('Night Mode');
    expect(EXPECTED[24]!.group, 'the first caller entry of the Help group').toBe('Help');

    // `R8.3` GERMAN (2026-11-07): that seam is unchanged in KIND and changed in NUMBER. `Night Mode` is still the last
    // CALLER entry of `View` and the row the language entries are appended after; what is appended is THREE rows instead
    // of one (and since the SUBMENU, ONE opening), so every model index from here onward sits further from the caller
    // index that names it - which is what this file's `EXPECTED` slices keep straight below.
    expect(flat.length).toBe(30);
    expect(flat.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip }))).toEqual([
      ...EXPECTED.slice(0, 8).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      EXPORT_FOLDER_ENTRY,
      ...EXPECTED.slice(8, 16).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      EXPORT_ENTRY,
      ...EXPECTED.slice(16, 24).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      LANGUAGE_PARENT_ENTRY,
      ...EXPECTED.slice(24).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
      SESSION_ENTRY,
    ]);

    /* THE LEVEL THE ORDER TEST CANNOT SEE, pinned rather than assumed (2026-11-07, `R8.3`, your word "you move all
       inside"): the row that replaced the three picks OPENS them, and the deep walk names them in the order the model
       holds them - English, French, German - each one a row of the `View` group with its own parent named.
       THE COUNT IS TWO, group-level rows / rows a pointer can reach: 30 / 33 at the SUBMENU, 30 / 34 with `R8.3`
       SPANISH, 30 / 35 with 2026-11-08 PORTUGUESE ("ok now let's do the Portuguese"). THE GROUP-LEVEL NUMBER DID NOT
       MOVE for the second and third language running - a language added after the submenu costs a deep row and nothing
       else - and the DEEP NAMES below grew three -> four -> five. */
    const opening = flat.find((entry) => entry.label === LANGUAGE_PARENT_ENTRY.label)!;

    expect(opening, 'the opening is in the group-level list').toBeDefined();
    // 2026-11-08 (`R8.3`): the opening opens NINE entries (EIGHT after JAPANESE "ru done, start ja", NINE after KOREAN
    // "close ja, start next item", on the order named on 2026-11-08: zh-CN, then ru, then ja, then ko) and a pointer can
    // reach 39 rows - 30 group-level rows plus the opening's nine picks. The group-level number does not move, for the
    // third language running: a language added under the opening costs a DEEP row and nothing else.
    expect(
      opening.childCount,
      'and it opens nine entries (three at the 2026-11-07 `R8.3` SUBMENU, FOUR at `R8.3` SPANISH, FIVE at 2026-11-08 PORTUGUESE, SIX at CHINESE, EIGHT at JAPANESE, NINE at KOREAN)',
    ).toBe(9);
    expect(
      flattenDeep().flat.length,
      '30 group rows + 9 picks = 39 rows a pointer can reach (the deep walk answered 33 at the 2026-11-07 SUBMENU, 34 at SPANISH, 35 at 2026-11-08 PORTUGUESE, 36 at CHINESE, 37 at RUSSIAN, 38 at JAPANESE, 39 at KOREAN)',
    ).toBe(39);
    expect(
      flattenDeep()
        .flat.filter((entry) => entry.parent !== null)
        .map((entry) => `${entry.group}/${entry.parent}/${entry.label}`),
    ).toEqual([
      `View/${LANGUAGE_PARENT_ENTRY.label}/English`,
      `View/${LANGUAGE_PARENT_ENTRY.label}/Français`,
      `View/${LANGUAGE_PARENT_ENTRY.label}/Deutsch`,
      // 2026-11-07 (`R8.3`, SPANISH): the FOURTH name, in the order the model holds it.
      `View/${LANGUAGE_PARENT_ENTRY.label}/Español`,
      // 2026-11-08 (`R8.3`, PORTUGUESE): the FIFTH name. The LABEL is 'Português'; the command that row carries spells
      // the locale 'pt-BR', which is what `src/i18n/locale.ts` pins (Quasar ships `pt-BR.js`, the mirror `pt_BR.js`).
      `View/${LANGUAGE_PARENT_ENTRY.label}/Português`,
      // 2026-11-08 (`R8.3`, CHINESE): the SIXTH name. The LABEL is 中文; the command spells the locale 'zh-CN' (Quasar
      // ships `zh-CN.js`, the mirror `zh_CN.js`).
      `View/${LANGUAGE_PARENT_ENTRY.label}/中文`,
      // 2026-11-08 (`R8.3`, RUSSIAN): the SEVENTH name. The LABEL is 'Русский'; the command spells plain 'ru', and it is
      // the one pick whose command name and Vditor's own file name differ (Quasar ships `ru.js`, the mirror `ru_RU.js`).
      `View/${LANGUAGE_PARENT_ENTRY.label}/Русский`,
      // 2026-11-08 (`R8.3`, JAPANESE): the EIGHTH name. The LABEL is 日本語; the command spells plain 'ja' - the second
      // pick whose command name and Vditor's own file name differ, after `ru` (Quasar ships `ja.js`, the mirror `ja_JP.js`).
      `View/${LANGUAGE_PARENT_ENTRY.label}/日本語`,
      // 2026-11-08 (`R8.3`, KOREAN): the NINTH name. The LABEL is 한국어; the command spells the locale 'ko-KR', the
      // THIRD pick whose command name carries a region, beside `pt-BR` and `zh-CN` (Quasar ships no plain `ko.js`).
      `View/${LANGUAGE_PARENT_ENTRY.label}/한국어`,
    ]);
  });

  it('every entry carries a non-empty tooltip (walk step 22: 19 / 19 at P4.1, 27 / 27 at the 2026-10-31 split, bar AND drawer; since the 2026-11-07 `R8.3` SUBMENU the census reads the DEEP walk, so the picks a parent opens count with the rows a group holds: 33 / 33, 34 / 34 at `R8.3` SPANISH - the pick carries `menu.view.langSpanish.tip` and it is the half of a language entry that DOES follow the screen - 35 / 35 at 2026-11-08 PORTUGUESE (`menu.view.langPortuguese.tip`), 36 / 36 CHINESE (`menu.view.langChinese.tip`), 37 / 37 RUSSIAN, 38 / 38 JAPANESE, 39 / 39 KOREAN)', () => {
    const deep = flattenDeep().flat;

    // 2026-11-08 (`R8.3`): 34 -> 35 PORTUGUESE, 35 -> 36 CHINESE, 36 -> 37 RUSSIAN, 37 -> 38 JAPANESE ("ru done, start
    // ja"), 38 -> 39 KOREAN ("close ja, start next item") - each pick joins the deep walk carrying a tooltip like the
    // ones beside it.
    expect(deep.length).toBe(39);
    expect(deep.filter((entry) => entry.tooltip.length === 0)).toEqual([]);
  });

  it('every LEAF has a command (2026-11-07 `R8.3` SUBMENU: ONE row of the model is not a press at all, and it is named rather than filtered out of the claim - still the ONE opening through `R8.3` SPANISH, 2026-11-08 PORTUGUESE and CHINESE, because a language pick is a press whatever language it picks), and the 26 caller thunks each call exactly their own handler, once', () => {
    const { calls, flat } = flatten();

    /* THE OPENING, pinned as an opening (2026-11-07, `R8.3`, your word "Ok I want a submenu for the languages and you
       move all inside"): `MenuModel.ts`'s rule is that a parent carries `items` and NO `command`, because there is
       nothing to run - the press belongs to the child - and `MenuList.vue` draws that by giving such a row no `@click`.
       So "every entry has a command" is now "every entry that is not an opening has one", and the ONE opening is named,
       not slipped past. */
    const openings = flat.filter((entry) => entry.childCount > 0);

    expect(openings.length).toBe(1);
    expect(openings[0]!.group).toBe(LANGUAGE_PARENT_ENTRY.group);
    expect(openings[0]!.label).toBe(LANGUAGE_PARENT_ENTRY.label);
    expect(openings[0]!.command, 'an opening is not a press: it carries no command').toBeUndefined();
    // Every LEAF of the deep walk carries a command - a leaf being a row that opens nothing (`childCount` 0). The one
    // row that does not is the opening named above, and it is excluded by the definition rather than by a filter that
    // could hide another one. Deep rows / leaves: 33 / 32 at the 2026-11-07 SUBMENU, 34 / 33 with `R8.3` SPANISH, 35 /
    // 34 with 2026-11-08 PORTUGUESE, 36 / 35 with CHINESE.
    const deepRows = flattenDeep().flat;
    const deepLeaves = deepRows.filter((entry) => entry.childCount === 0);

    // 2026-11-08 (`R8.3`): 37 / 36 RUSSIAN, 38 / 37 JAPANESE ("ru done, start ja"), 39 / 38 KOREAN ("close ja, start
    // next item") - the ONE row that is not a leaf is still the same opening, and each new pick is a leaf beside it.
    expect(deepLeaves.length).toBe(38);
    expect(deepLeaves.filter((entry) => entry.command === undefined)).toEqual([]);
    expect(deepRows.filter((entry) => entry.childCount > 0)).toHaveLength(1);

    // The caller entries only: their commands are the thunks the caller supplies, and they are the FIRST entries of the
    // flattened array because `Session` is appended last.
    // 2026-10-30, item 26: 25 -> 26, the `moveFolder` thunk of the `Node` group's new `Move` entry - and the order pin
    // below is what proves it sits where `menuGroups.ts` puts it, LAST in the `Node` group.
    // 2026-11-06, `R8.2` half 1: UNCHANGED at 26, and what moved is HOW the rows are reached - `callerEntries(flat)` is
    // `flat` with the entries whose command `useMenu()` builds for itself taken out (the `Session` one this file always
    // skipped by position, and `Note` / `Export Note`, which sits in the MIDDLE of the model and would otherwise shift
    // every `View` and `Help` entry one row off). The 26 handlers, their order and their own-entry pairing are pinned
    // exactly as before, group AND label now named.
    const thunks = callerEntries(flat);

    expect(thunks.length).toBe(EXPECTED.length);

    EXPECTED.forEach((expected, index) => {
      expect(thunks[index]?.group, `entry ${index} group`).toBe(expected.group);
      expect(thunks[index]?.label, `entry ${index} label`).toBe(expected.label);
      thunks[index]?.command?.();

      expect(calls[index]).toBe(expected.handler);
    });

    expect(calls.length).toBe(26);
    expect([...calls].sort()).toEqual([...HANDLER_NAMES].sort());
  });

  it('the Session entry is the only entry that ends the session, and it calls NO caller handler', () => {
    const { calls, flat } = flatten();
    const sessionEntries = flat.filter((entry) => entry.group === 'Session');

    // One entry in the group, pinned with the same four fields as every other entry in this file.
    expect(sessionEntries.length).toBe(1);
    expect(sessionEntries[0]).toMatchObject(SESSION_ENTRY);
    expect(sessionEntries[0]?.command, 'the entry carries a command').not.toBeUndefined();

    sessionEntries[0]?.command?.();

    // Nothing reached the caller: `MenuHandlers` carries no session member, so this command cannot be one of the 26
    // thunks, and no other entry in the menu ends a session (the caller-thunk test above accounts for all 26).
    expect(calls).toEqual([]);
  });

  it('the Session entry navigates the browser to the backend logout address (STUB harness, not a browser)', () => {
    const location = installWindowStub();
    const { flat } = flatten();

    flat.find((entry) => entry.group === 'Session')?.command?.();

    // The address is the one `src/stores/session.ts` builds - the backend base this app reads from the environment
    // (`VITE_BACKEND_URL`, the same read `redirectToLogin` uses), then `/logout` - and this file builds no address of its
    // own. Read live in this harness on 2026-10-25: the recorded write is http://localhost:8085/logout.
    expect(location.href).toBe(`${import.meta.env['VITE_BACKEND_URL']}/logout`);
    expect(location.href.endsWith('/logout'), `navigated to: ${location.href}`).toBe(true);
    // Nothing here asserts where the browser ENDS UP after that navigation: the post-logout address is the backend's own
    // configured target, which this menu does not decide, `src/stores/session.ts` already names what it measured to be,
    // and this harness cannot read.
  });

  it("`Note` / `Export Note` (2026-11-06, `R8.2` half 1; MOVED out of `Edit` the same day on the owner's word) is the SECOND command useMenu() owns, and it calls no caller thunk", () => {
    // Pinned as fields plus a counted needle in each of the files the entry and its command are split across, because this
    // harness cannot press it: the download half needs a `document` and the refusal half needs Quasar's `Notify`, and
    // neither exists in `environment: 'node'`. What IS pinned is the wiring a later hand could silently re-wire.
    const { calls, flat } = flatten();
    const entry = flat.find((item) => item.group === 'Note' && item.label === EXPORT_ENTRY.label)!;

    expect(entry, 'the entry exists in the Note group').toBeDefined();
    expect(entry.group).toBe(EXPORT_ENTRY.group);
    expect(entry.icon).toBe(EXPORT_ENTRY.icon);
    expect(entry.tooltip).toBe(EXPORT_ENTRY.tooltip);
    // A READ, not an action: no grey-out, the same ruling your answer (a) of 2026-10-30 gives the two `Properties` entries.
    expect(entry.disable, 'the entry carries no disable field').toBeUndefined();
    expect(entry.command, 'the entry carries a command').not.toBeUndefined();
    // LAST in its group, the standing position rule: the entry that follows it in the flattened model is `Edit` /
    // `Cut Note`. 2026-11-06, `R8.2`'s frontend half: the `Node` group gained an entry of its own, so every row of the
    // model below the `Note` group sits one further down - the row that follows `Note` moved from index 17 to 18.
    expect(flat[18]!.group, 'the group that follows the Note group').toBe('Edit');

    // The command reaches the export feature from `useMenu.ts` and nothing else: ONE call of the export function over the
    // note the store holds, and no `MenuHandlers` member anywhere in the chain this entry travels.
    const count = (source: string, needle: string) => source.split(needle).length - 1;

    expect(count(useMenuSource, 'exportNoteToMarkdown(')).toBe(1);
    expect(count(useMenuSource, "from '../export/markdownExport'"), 'the import line').toBe(1);
    // 2026-11-06, the same day: the entry's own file is now `menuGroups.ts`, the one your word named, and
    // `menuGroupsScreenAndSession.ts` holds NONE of it - the last two rows are what prove the move left the four screen
    // groups exactly as they were.
    /* 2026-11-07 (`R8.3` STAGE B, the dictionary `src/i18n/messages.ts`): these two needles named the entry by the
       English literal it used to hold, and that literal left this file with the rest of the menu's labels. Same claim,
       one level deeper - the entry is drawn ONCE, in the file that owns it, and the file it came from holds neither the
       word nor the key that answers it. */
    expect(count(menuGroupsSource, "label: msg('menu.note.exportNote.label')")).toBe(1);
    expect(count(menuGroupsSource, 'command: () => exportNote(),')).toBe(1);
    expect(count(menuGroupsSource, 'exportNote: () => void'), 'the parameter it arrives on').toBe(1);
    expect(count(screenAndSessionSource, "label: msg('menu.note.exportNote.label')")).toBe(0);
    expect(count(screenAndSessionSource, 'exportNote')).toBe(0);

    // Pressing every entry of the `Edit` group - back to the three clipboard entries it held before this row - still
    // calls exactly those thunks and nothing more.
    callerEntries(flat)
      .filter((item) => item.group === 'Edit')
      .forEach((item) => item.command?.());

    expect(calls.sort()).toEqual(['copyNote', 'cutNote', 'pasteNote']);
  });

  it('flag OFF: the menu is the 28 group rows it was before the exports, no export entry among them, and no entry moved (the OFF answer was 27 at the 2026-10-31 split; 28 since 2026-11-07 `R8.3` STAGE C - the language entry is behind NEITHER export key - 30 with `R8.3` GERMAN, and 28 group rows again since the `R8.3` SUBMENU, one opening answering where three entries used to. The DEEP answer 31 -> 32 -> 33 -> 34 -> 35 -> 36 -> 37 across `R8.3` SPANISH and 2026-11-08 PORTUGUESE, CHINESE, RUSSIAN, JAPANESE and KOREAN: every pick is behind neither key)', () => {
    // `VITE_FEATURE_MARKDOWN_EXPORT` is read once, in the file that owns the entry (`src/flags.ts`'s mechanism, ASK 112
    // "(A)"), and OFF filters it out of the group the way `R8.1`'s flag drops the fourth history column: no entry, so no
    // command exists that could reach the export. The order of what remains is the order this file pinned before the
    // export landed - nothing shifts, which is why the entry was appended to its group rather than spliced.
    // BOTH keys are stubbed here, honestly rather than conveniently: since 2026-11-06 `R8.2`'s frontend half the model
    // has a SECOND export entry behind a SECOND key, so stubbing one no longer answers 27. The row below pins each key
    // against its OWN entry, so neither key can answer for the other's absence.
    // 2026-11-07 `R8.3` STAGE C: with BOTH keys off the model answers 28 and not 27, because the entry that joined -
    // `View` / `Language` - is behind neither key. The composition splits at `View` for the same reason the order row
    // splits there, and the row's own claim (no entry moved, neither export among them) is what the answers below pin -
    // the last one naming what the OFF answer did NOT lose.
    vi.stubEnv('VITE_FEATURE_MARKDOWN_EXPORT', 'false');
    vi.stubEnv('VITE_FEATURE_TREE_ZIP_EXPORT', 'false');

    try {
      const { groups, flat } = flatten();

      expect(groups).toEqual(['Node', 'Note', 'Edit', 'View', 'Help', 'Session']);
      expect(flat.length).toBe(28);
      expect(flat.map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip }))).toEqual([
        ...EXPECTED.slice(0, 24).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
        LANGUAGE_PARENT_ENTRY,
        ...EXPECTED.slice(24).map(({ group, label, icon, tooltip }) => ({ group, label, icon, tooltip })),
        SESSION_ENTRY,
      ]);
      expect(
        flat.some((item) => item.label === EXPORT_ENTRY.label),
        'no Export entry when the flag is off',
      ).toBe(false);
      expect(
        flat.some((item) => item.label === EXPORT_FOLDER_ENTRY.label),
        'no Export Folder entry when both flags are off',
      ).toBe(false);
      expect(
        flat.some((item) => item.label === LANGUAGE_PARENT_ENTRY.label),
        'a language OPENING is not an export: neither key switches it',
      ).toBe(true);
      // ...and neither key switches what the opening opens (read on the DEEP walk, because the picks are no longer rows
      // of a group's own list): a submenu is one row of the model and nine rows of the screen, and both halves answer
      // `src/i18n/locale.ts`'s switch rather than an export flag. The claim is unchanged through `R8.3` SPANISH (FOUR
      // picks), 2026-11-08 PORTUGUESE (FIVE), CHINESE (SIX), RUSSIAN (SEVEN), JAPANESE (EIGHT) and KOREAN (NINE). With
      // both keys off the DEEP walk answers 36 at the JAPANESE act - one row more than CHINESE's 35 - and 37 at KOREAN:
      // 28 group rows with both exports gone, plus the opening's nine picks.
      expect(
        flattenDeep().flat.filter((item) => item.parent === LANGUAGE_PARENT_ENTRY.label).length,
        'all nine picks answer with both export keys off (three at the 2026-11-07 SUBMENU, FOUR at `R8.3` SPANISH, FIVE at 2026-11-08 PORTUGUESE, SIX at CHINESE, AND SEVEN at RUSSIAN)',
      ).toBe(9);
      expect(flattenDeep().flat.length).toBe(37);
    } finally {
      vi.unstubAllEnvs();
    }

    // Back to ON (the named default in `src/flags.ts`), so the rows below inherit nothing from the stub. Group-level
    // census with both keys ON: 28 -> 29 (2026-11-06 `R8.2`'s frontend half), -> 30 (`R8.3` STAGE C), -> 32 (GERMAN),
    // -> 30 group rows with 33 deep at the SUBMENU, 34 deep at SPANISH, and 30 group rows UNCHANGED while the deep walk
    // answers 35 (2026-11-08 PORTUGUESE), 36 (CHINESE), 37 (RUSSIAN), 38 (JAPANESE "ru done, start ja") and 39 (KOREAN
    // "close ja, start next item") - each new pick joins the walk, not the group.
    expect(flatten().flat.length).toBe(30);
    expect(flattenDeep().flat.length).toBe(39);
  });

  it("each export key switches its OWN entry and not the other one's (two keys, two entries, two answers; one key OFF: 28 group rows at the 2026-10-31 split, 29 since 2026-11-07 `R8.3` STAGE C, 31 at `R8.3` GERMAN, and 29 group rows again since the `R8.3` SUBMENU - the language entries stopped being group rows - 29 STILL through `R8.3` SPANISH and 2026-11-08 PORTUGUESE, CHINESE, RUSSIAN, JAPANESE and KOREAN: a pick is neither an export nor a group row, so neither key costs or gains it)", () => {
    // The two keys of `R8.2` are two switches, not one switch read twice: OFF on either one answers the model minus that
    // one entry, and both ON answer the full census. `src/flags.ts` names both defaults, `src/flags.test.ts` pins that
    // each key is read in ONE file, and this row pins what each answer MEANS for the menu the user opens - each key costs
    // exactly ONE entry, its own, which the group counts below say entry by entry. `R8.3` STAGE C moved BOTH numbers the
    // paragraph above names because `View` / `Language` belongs to `src/i18n/locale.ts`'s switch and not to either export
    // key: it is still on the screen when an export is not.
    const labels = (flat: { label: string }[]) => flat.map((item) => item.label);

    vi.stubEnv('VITE_FEATURE_MARKDOWN_EXPORT', 'false');

    try {
      const { flat } = flatten();

      expect(flat.length).toBe(29);
      expect(labels(flat)).toContain(EXPORT_FOLDER_ENTRY.label);
      expect(labels(flat)).not.toContain(EXPORT_ENTRY.label);
      // The `Node` group keeps its nine entries and its new one is not the one that left.
      expect(flat.filter((item) => item.group === 'Node').length).toBe(9);
    } finally {
      vi.unstubAllEnvs();
    }

    vi.stubEnv('VITE_FEATURE_TREE_ZIP_EXPORT', 'false');

    try {
      const { flat } = flatten();

      expect(flat.length).toBe(29);
      expect(labels(flat)).toContain(EXPORT_ENTRY.label);
      expect(labels(flat)).not.toContain(EXPORT_FOLDER_ENTRY.label);
      expect(flat.filter((item) => item.group === 'Node').length).toBe(8);
      expect(flat.filter((item) => item.group === 'Note').length).toBe(9);
      // Nothing shifts inside either group: the entry that stays is where the pinned order above puts it.
      expect(flat[7]!.label, 'the Node group is one entry shorter, and it is the last one').toBe('Move');
      expect(flat[8]!.label).toBe('New');
    } finally {
      vi.unstubAllEnvs();
    }

    // Both keys ON: 30 group-level rows (unchanged since the 2026-11-07 `R8.3` SUBMENU), and the DEEP walk answers 34 at
    // `R8.3` SPANISH, 35 at 2026-11-08 PORTUGUESE, 36 at CHINESE, 37 at RUSSIAN, 38 at JAPANESE ("ru done, start ja") and
    // 39 at KOREAN ("close ja, start next item"). A language pick is behind neither export key, and that answer has now
    // survived every language added since the submenu.
    expect(flatten().flat.length).toBe(30);
    expect(flattenDeep().flat.length).toBe(39);
  });

  it("`Node` / `Export Folder` (2026-11-06, `R8.2`'s frontend half) is the THIRD command useMenu() owns, and it calls no caller thunk", () => {
    // Pinned the way `Export Note` is pinned above: fields plus a counted needle in each file the entry and its command
    // travel through, because this harness cannot press it - the download half needs a `document` and the two refusals
    // need Quasar's `Notify`, and neither exists in `environment: 'node'` (G49). What IS pinned is the wiring, the
    // position and the ABSENCE of a grey-out - the three things a later hand could change without any typecheck noticing.
    const { calls, flat } = flatten();
    const entry = flat.find((item) => item.group === 'Node' && item.label === EXPORT_FOLDER_ENTRY.label)!;

    expect(entry, 'the entry exists in the Node group').toBeDefined();
    expect(entry.group).toBe(EXPORT_FOLDER_ENTRY.group);
    expect(entry.icon).toBe(EXPORT_FOLDER_ENTRY.icon);
    expect(entry.tooltip).toBe(EXPORT_FOLDER_ENTRY.tooltip);
    // A READ, not an action: no grey-out, the same ruling your answer (a) of 2026-10-30 gives the two `Properties` entries.
    expect(entry.disable, 'the entry carries no disable field').toBeUndefined();
    expect(entry.command, 'the entry carries a command').not.toBeUndefined();
    // LAST in its group, the standing position rule: THE ROW ITSELF is `flat[8]`, the ninth of the `Node` group's nine
    // entries, and the row that follows the group is the first `Note` entry at `flat[9]`. Pinned both ways because the
    // harness reads the model flat and a group boundary is exactly where a flat index lies.
    expect(flat[8]!.label, 'the entry this row is about is the last of its group').toBe(EXPORT_FOLDER_ENTRY.label);
    expect(flat[9]!.group, 'the group that follows the Node group').toBe('Note');
    expect(flat[9]!.label).toBe('New');

    const count = (source: string, needle: string) => source.split(needle).length - 1;

    // The command reaches the export feature from `useMenu.ts` and nothing else: ONE call, over the folder the tree has
    // picked, and no `MenuHandlers` member anywhere in the chain this entry travels.
    expect(count(useMenuSource, 'exportFolderToZip(')).toBe(1);
    expect(count(useMenuSource, '() => exportFolderToZip(treeStore.selectedNode)'), 'the handle it is handed').toBe(1);
    expect(count(useMenuSource, "from '../export/treeZipExport'"), 'the import line').toBe(1);
    // 2026-11-07 (`R8.3` STAGE B), the same reason as the `Export Note` needles above: the entry is drawn by its
    // dictionary key now, and the count of that key in the owning file is still ONE.
    expect(count(menuGroupsSource, "label: msg('menu.node.exportFolder.label')")).toBe(1);
    expect(count(menuGroupsSource, 'command: () => exportFolder(),')).toBe(1);
    expect(count(menuGroupsSource, 'exportFolder: () => void'), 'the parameter it arrives on').toBe(1);
    expect(count(menuGroupsSource, "featureEnabled('VITE_FEATURE_TREE_ZIP_EXPORT')"), 'the ONE read of its key').toBe(
      1,
    );
    expect(count(screenAndSessionSource, 'Export Folder'), 'the four moved groups hold none of it').toBe(0);
    expect(count(screenAndSessionSource, 'exportFolder'), 'no command travels that file either').toBe(0);

    // Pressing every CALLER entry of the `Node` group still calls exactly those eight thunks and nothing more - which is
    // what proves this entry took no thunk with it: `MenuHandlers` is still 26 members and `callerEntries` now filters
    // three menu-owned rows out of the model instead of two.
    callerEntries(flat)
      .filter((item) => item.group === 'Node')
      .forEach((item) => item.command?.());

    expect(calls.sort()).toEqual([
      'deleteNode',
      'moveFolder',
      'newNode',
      'nodeHistory',
      'nodeProperties',
      'nodeRestore',
      'refreshTree',
      'renameNode',
    ]);
  });

  it('the language entries are NOT caller thunks, and ONE press moves the whole model to the language its own entry names (2026-11-07 `R8.3` STAGE C: ONE `View` / `Language` toggle; the same day `R8.3` GERMAN, your word "I don\'t want a cycle, I want to have each language selectable": THREE entries answering in their own languages; the same day the SUBMENU, your word "Ok do it" on your ask "Ok I want a submenu for the languages and you move all inside": the three picks are CHILDREN of an OPENING - `items`, no `command`, three children and its own new tooltip; then ONE child per stop, on your ruling "yes, one at a time in the given order": 2026-11-07 SPANISH, 2026-11-08 PORTUGUESE "ok now let\'s do the Portuguese", CHINESE "Yes for languages the limit does not make sense. Ok start the job", RUSSIAN "Ok zh-CN done, now start the next item", JAPANESE "ru done, start ja", KOREAN "close ja, start next item" - nine picks, each keeping its OWN name while its tooltip follows the screen)', () => {
    // WHY THIS ONE CAN BE PRESSED WHEN THE TWO EXPORTS CANNOT: `exportNote` and `exportFolder` need a `document` and
    // Quasar's `Notify`, and `vitest.config.ts`'s `environment: 'node'` has neither (G49). The switch needs only
    // `src/i18n/locale.ts`'s state, and `src/i18n/messages.ts`'s `msg` reads that state at CALL time - so the press, the
    // state it moves, and the labels a re-build produces from it are all readable in this harness. What it CANNOT pin is
    // the storage half: there is no `localStorage` here, so `locale.ts`'s default handle answers "written nowhere", and
    // `src/i18n/locale.test.ts` / `src/i18n/messages.test.ts` pin that half with a fake handle.
    // `Quasar.lang.set` is stubbed for the measured reason `src/i18n/locale.test.ts` writes down: the build of Quasar
    // that resolves here is the SSR one, whose `set` refuses a single argument. Watching Quasar's OWN labels move needs a
    // browser, and a browser (jsdom) is a fetch, therefore its own ask.
    const { calls, flat } = flatten();
    const view = flat.filter((item) => item.group === 'View');
    const opening = view.find((item) => item.label === LANGUAGE_PARENT_ENTRY.label)!;
    const picks = flattenDeep().flat.filter((item) => item.parent === LANGUAGE_PARENT_ENTRY.label);

    /* THE OPENING (2026-11-07, `R8.3`, your word "Ok I want a submenu for the languages and you move all inside"), pinned
       as an opening rather than described: it lives in the group, it carries the group's glyph, its label is the
       COMMITTED `menu.view.language.label` re-asked (not a new row), its tooltip is the ONE new row of this act
       (`menu.view.languageSubmenu.tip`), it carries NO command - the press belongs to the child, which is the half of
       `MenuModel.ts`'s rule `MenuList.vue` draws by giving such a row no `@click` - and it carries no grey-out, the same
       ruling answer (a) of 2026-10-30 gives a switch. */
    expect(opening, 'the opening is a row of the View group').toBeDefined();
    expect(opening.group).toBe(LANGUAGE_PARENT_ENTRY.group);
    expect(opening.icon).toBe(LANGUAGE_PARENT_ENTRY.icon);
    expect(opening.tooltip).toBe(LANGUAGE_PARENT_ENTRY.tooltip);
    // What it opens is NINE entries now (2026-11-08 JAPANESE: EIGHT. The honest half of that sentence, written rather
    // than slid under: the RUSSIAN act left the number at 7 and left its own pick out of the pinned list below, so that
    // act named both halves. 2026-11-08 KOREAN: NINE, the Korean pick joining in the same pass that moved the count, so
    // no unpinned pick is left behind - which is the fault the Japanese act named in the Russian one).
    expect(
      opening.childCount,
      'and what it opens is nine entries (three at the 2026-11-07 `R8.3` SUBMENU, FOUR at `R8.3` SPANISH, FIVE at 2026-11-08 PORTUGUESE, SIX at CHINESE, EIGHT at JAPANESE)',
    ).toBe(9);
    expect(opening.command, 'an opening is not a press: no command to run').toBeUndefined();
    expect(opening.disable, 'and no grey-out either').toBeUndefined();

    // THE PICKS (the FOURTH, FIFTH and SIXTH entries that are not caller thunks, and every language since), pinned field
    // by field the way they were pinned when they were rows of the group: group (still `View`, because a submenu does not
    // move an entry to another group), label, icon, tooltip, a command, and NO grey-out - a PICK and not an action on a
    // row, which is the same ruling answer (a) of 2026-10-30 gives the two `Properties` entries and the two exports. TWO
    // reads join: the `parent` naming which row opens this one, and `childCount` answering ZERO - a pick opens nothing.
    for (const [entry, pinned] of [
      [picks.find((item) => item.label === LANGUAGE_EN_ENTRY.label), LANGUAGE_EN_ENTRY],
      [picks.find((item) => item.label === LANGUAGE_FR_ENTRY.label), LANGUAGE_FR_ENTRY],
      [picks.find((item) => item.label === LANGUAGE_DE_ENTRY.label), LANGUAGE_DE_ENTRY],
      [picks.find((item) => item.label === LANGUAGE_ES_ENTRY.label), LANGUAGE_ES_ENTRY],
      [picks.find((item) => item.label === LANGUAGE_PT_ENTRY.label), LANGUAGE_PT_ENTRY],
      [picks.find((item) => item.label === LANGUAGE_ZH_ENTRY.label), LANGUAGE_ZH_ENTRY],
      // 2026-11-08 (`R8.3`, JAPANESE "ru done, start ja"): the SEVENTH and EIGHTH picks. The SEVENTH is named here for
      // the first time: the RUSSIAN act moved the count below to 7 without adding its own pick to this list, and a count
      // that pins eight rows while the list pins six is the kind of gap this harness exists to catch.
      [picks.find((item) => item.label === LANGUAGE_RU_ENTRY.label), LANGUAGE_RU_ENTRY],
      [picks.find((item) => item.label === LANGUAGE_JA_ENTRY.label), LANGUAGE_JA_ENTRY],
      // 2026-11-08 (`R8.3`, KOREAN "close ja, start next item"): the NINTH pick, the LAST of the four languages you named
      // on 2026-11-08. Its fixture spells the label 한국어 and its tooltip the English answer of
      // `menu.view.langKorean.tip`; the command the model carries spells the locale 'ko-KR'.
      [picks.find((item) => item.label === LANGUAGE_KO_ENTRY.label), LANGUAGE_KO_ENTRY],
    ] as const) {
      expect(entry, `the entry ${pinned.label} is a child of the opening`).toBeDefined();
      expect(entry!.group).toBe(pinned.group);
      expect(entry!.parent, 'named by the row that opens it').toBe(LANGUAGE_PARENT_ENTRY.label);
      expect(entry!.childCount, 'a pick is the press: it opens nothing').toBe(0);
      expect(entry!.icon).toBe(pinned.icon);
      expect(entry!.tooltip).toBe(pinned.tooltip);
      expect(entry!.disable, 'a pick, not an action on a row: no disable field').toBeUndefined();
      expect(entry!.command, 'and each pick carries its own command').not.toBeUndefined();
    }

    /* THE LABEL THE TOGGLE USED IS BACK IN THE MODEL, ON A DIFFERENT KIND OF ROW - said out loud, because the row this
       one replaces used to assert the opposite. `LANGUAGE_ENTRY` (the STAGE C toggle) is still exported in
       `./menuTestFixtures.ts` as the record of what landed at STAGE C, and its LABEL is exactly the label this act
       re-used for the opening: so the label answers a row again, and what does NOT answer is the toggle - a row with a
       command and with the `.tip` that promised a switch. */
    expect(
      flat.filter((item) => item.label === LANGUAGE_ENTRY.label),
      'the reused label answers exactly one row, and it is the opening',
    ).toEqual([opening]);
    expect(opening.tooltip !== LANGUAGE_ENTRY.tooltip, "not the toggle's switch tooltip").toBe(true);
    // 2026-11-08 (`R8.3`): EIGHT picks at JAPANESE and NINE at KOREAN, same level - and the field-by-field list above
    // names all NINE, the Korean pick having joined in the same pass as this count.
    expect(
      picks.length,
      "and the picks are no longer rows of the group's own list (three at the 2026-11-07 `R8.3` SUBMENU, FOUR at `R8.3` SPANISH, FIVE at 2026-11-08 PORTUGUESE, SIX at CHINESE, EIGHT at JAPANESE, NINE at KOREAN - same level each time)",
    ).toBe(9);

    // LAST in its group, the standing position rule, still pinned the way `Export Folder` pins it: the `View` group holds
    // SIX entries now (five caller entries plus the ONE opening, which sits where the three picks used to sit), and the
    // row the model holds after them is `Help` / `Documentation`. 2026-11-07 `R8.3` SUBMENU: EIGHT became SIX at GROUP
    // level - the three picks moved one level down and their opening took their place - and the row that follows the
    // group moved from `flat[29]` to `flat[27]`, which is exactly the two-row shift the level costs.
    expect(view.map((item) => item.label)).toEqual([
      'Font Increase',
      'Font Decrease',
      'Font Defaults',
      'Day Mode',
      'Night Mode',
      LANGUAGE_PARENT_ENTRY.label,
    ]);
    expect(flat[27]!.group, 'the group that follows View').toBe('Help');
    expect(flat[27]!.label).toBe('Documentation');

    const applyLang = vi.spyOn(Quasar.lang, 'set').mockImplementation(() => {});

    try {
      // The row starts from the named default, so it says the same thing whichever order this file runs its rows in.
      setAppLocale('en');
      expect(currentAppLocale()).toBe('en');

      // THE PRESS THIS ACT ADDED A LANGUAGE FOR (2026-11-07 `R8.3` GERMAN): the GERMAN pick, pressed from English - and
      // the press is a CHILD's, because the row the user reaches is the opening and the command lives on the pick under it.
      picks.find((item) => item.label === LANGUAGE_DE_ENTRY.label)!.command?.();

      expect(calls, 'the press reached no caller thunk -- `MenuHandlers` gained neither a member nor a call').toEqual(
        [],
      );
      expect(currentAppLocale(), 'the live locale moved').toBe('de');
      // And the framework's own switch was handed the framework's own pack, the same fact `locale.ts`'s test pins.
      expect(applyLang.mock.calls.map((call) => call[0].isoName)).toContain('de');

      // A re-build reads the state `msg` reads and answers GERMAN: the group labels, the labels of the group the picks
      // live in, and the pick's OWN label - which is the point of your ruling, that a language is named in itself. No
      // reload, no store, no timer: the same model route every other entry travels.
      // 2026-11-07 `R8.3` SUBMENU: the walk is the DEEP one, so the opening and the picks under it are all named, in the
      // order a pointer meets them - and the OPENING'S label follows the screen (it is the reused
      // `menu.view.language.label`, 'Sprache: Englisch' on a German run) while each pick keeps its own language's name.
      const germanRun = flattenDeep();
      const german = germanRun.flat;

      // 2026-11-08 (`R8.3`): the deep walk of a GERMAN run answers 38 rows at the JAPANESE act ("ru done, start ja") and
      // 39 at KOREAN ("close ja, start next item"), and the `Ansicht` pick list gains 日本語 and 한국어 - both read
      // themselves on a GERMAN screen too.
      expect(german.length).toBe(39);
      expect(germanRun.groups).toEqual(['Knoten', 'Notiz', 'Bearbeiten', 'Ansicht', 'Hilfe', 'Sitzung']);
      expect(german.filter((item) => item.group === 'Ansicht').map((item) => item.label)).toEqual([
        'Schrift vergrößern',
        'Schrift verkleinern',
        'Standardschrift',
        'Tagmodus',
        'Nachtmodus',
        'Sprache: Englisch',
        'English',
        'Français',
        'Deutsch',
        // 2026-11-07 (`R8.3`, SPANISH): the fourth name - 'Español' reads itself on a GERMAN screen too, which is the
        // point: a language names itself whichever language the screen is answering.
        'Español',
        // 2026-11-08 (`R8.3`, PORTUGUESE): the fifth name, 'Português' here too.
        'Português',
        // 2026-11-08 (`R8.3`, CHINESE): the sixth name, 中文 here too.
        '中文',
        // 2026-11-08 (`R8.3`, RUSSIAN "Ok zh-CN done, now start the next item"): the seventh name, 'Русский' here too.
        'Русский',
        // 2026-11-08 (`R8.3`, JAPANESE "ru done, start ja"): the eighth name, 日本語 here too.
        '日本語',
        // 2026-11-08 (`R8.3`, KOREAN "close ja, start next item"): the ninth name, 한국어 here too.
        '한국어',
      ]);

      const germanOpening = german.find((item) => item.label === 'Sprache: Englisch')!;

      expect(
        germanOpening,
        'the opening answers in German too -- it is the label the dictionary already had',
      ).toBeDefined();
      expect(germanOpening.parent).toBe(null);
      expect(germanOpening.tooltip).toBe('Sprache der Oberfläche auswählen');
      // 2026-11-08 (`R8.3`): the opening on a GERMAN screen opens EIGHT picks at the JAPANESE act and NINE at KOREAN,
      // the Korean one among them.
      expect(germanOpening.childCount).toBe(9);
      expect(germanOpening.command).toBeUndefined();

      const germanEntry = german.find((item) => item.label === 'Deutsch')!;

      expect(
        germanEntry,
        'the German entry answers in German, and it is still in the list its opening holds (since 2026-11-07 `R8.3` SPANISH `Deutsch` is the THIRD pick of nine - the Korean entry is last)',
      ).toBeDefined();
      expect(germanEntry.group).toBe('Ansicht');
      expect(germanEntry.parent, "and it is still the opening's child").toBe('Sprache: Englisch');
      expect(germanEntry.icon).toBe('translate');
      // Its TOOLTIP is the one half of a language entry that does follow the screen: on a German screen the German
      // entry says, in German, what pressing it does.
      expect(germanEntry.tooltip).toBe('Oberfläche auf Deutsch anzeigen');
      expect(germanEntry.disable, 'and it still carries no grey-out').toBeUndefined();

      /* THE SPANISH ENTRY ON A GERMAN SCREEN (2026-11-07, `R8.3`, SPANISH - new rows beside the German ones above, the
         German rows standing exactly as committed). It pins the HALF of a language entry your ruling turns on: the LABEL
         names itself - 'Español', the same word a German, French and Spanish screen all answer - while the TOOLTIP is
         written in the language the SCREEN is answering, which is why this entry says, in German, what pressing it does:
         moving the screen TO Spanish. Read out of `src/i18n/messages.ts`: `menu.view.langSpanish.label` answers 'Español'
         in all four locales and `menu.view.langSpanish.tip` answers 'Oberfläche auf Spanisch anzeigen' to a German run.
         The Spanish sentence 'Mostrar la interfaz en alemán' belongs to the GERMAN pick on a Spanish screen, and it is
         pinned in Spanish in `src/i18n/messages.test.ts`. */
      const spanishEntry = german.find((item) => item.label === 'Español')!;

      expect(spanishEntry, 'the Spanish entry answers its own name on a German screen').toBeDefined();
      expect(spanishEntry.group).toBe('Ansicht');
      expect(spanishEntry.parent, 'and it is opened by the same row as the other three').toBe('Sprache: Englisch');
      expect(spanishEntry.childCount, 'a pick opens nothing').toBe(0);
      expect(spanishEntry.icon).toBe('translate');
      expect(spanishEntry.tooltip, 'the tooltip follows the SCREEN, not the entry').toBe(
        'Oberfläche auf Spanisch anzeigen',
      );
      expect(spanishEntry.disable, 'and it carries no grey-out either').toBeUndefined();

      /* THE PORTUGUESE ENTRY ON A GERMAN SCREEN (2026-11-08, `R8.3`, PORTUGUESE - new rows beside the Spanish ones above,
         the Spanish and German rows standing exactly as committed): the same claim one language further. The LABEL names
         itself - 'Português', the same word a German, Spanish and Portuguese screen all answer - while the TOOLTIP
         follows the SCREEN, which is why this entry says, in German, what pressing it does: moving the screen TO `pt-BR`.
         `src/i18n/messages.ts`: `menu.view.langPortuguese.label` answers 'Português' in all five locales and
         `menu.view.langPortuguese.tip` answers 'Oberfläche auf Portugiesisch anzeigen' to a German run. The Portuguese
         sentence 'Mostrar a interface em português' belongs to this pick on a PORTUGUESE screen, pinned below and in
         `src/i18n/messages.test.ts`. */
      const portugueseEntryOnGerman = german.find((item) => item.label === 'Português')!;

      expect(portugueseEntryOnGerman, 'the Portuguese entry answers its own name on a German screen').toBeDefined();
      expect(portugueseEntryOnGerman.group).toBe('Ansicht');
      expect(portugueseEntryOnGerman.parent, 'and it is opened by the same row as the other four').toBe(
        'Sprache: Englisch',
      );
      expect(portugueseEntryOnGerman.childCount, 'a pick opens nothing').toBe(0);
      expect(portugueseEntryOnGerman.icon).toBe('translate');
      expect(portugueseEntryOnGerman.tooltip, 'the tooltip follows the SCREEN, not the entry').toBe(
        'Oberfläche auf Portugiesisch anzeigen',
      );
      expect(portugueseEntryOnGerman.disable, 'and it carries no grey-out either').toBeUndefined();

      // THE OTHER HALF OF THE RULING, and the half a cycle could not fake: the SECOND press picks the language the
      // entry it lands on NAMES -- French -- rather than the next language in a ring.
      german.find((item) => item.label === 'Français')!.command?.();
      expect(currentAppLocale(), 'a press answers the language its own entry names').toBe('fr');

      // And the third pick answers English, the language every one of these rows was written in.
      // NEW 2026-11-07 (`R8.3`, SPANISH): the FOURTH press lands FIRST, and it answers the language its own entry
      // names -- Spanish -- from a French run, which is the half a cycle could not fake: the ring would have answered
      // the NEXT language, not the named one.
      flattenDeep()
        .flat.find((item) => item.label === 'Español')!
        .command?.();
      expect(currentAppLocale(), 'the Spanish entry answers Spanish').toBe('es');

      /* THE FIFTH PRESS (2026-11-08, `R8.3`, PORTUGUESE - your word "ok now let's do the Portuguese"): the pick from a
         SPANISH run answers the language its own entry NAMES, and the code it carries is 'pt-BR', spelled that way
         because Quasar's pack is `quasar/lang/pt-BR.js` and the mirror's only Portuguese language file is `pt_BR.js`
         (`src/i18n/locale.ts` writes the same sentence, and its own test row pins it). The model then re-builds in
         Portuguese the way it re-built in German: the group labels, the `Exibir` group the picks live in, the OPENING's
         own label - 'Idioma: inglês', the reused `menu.view.language.label`, naming the language the screen answers and
         not the language being picked - and the picks each keeping their own language's name. */
      flattenDeep()
        .flat.find((item) => item.label === LANGUAGE_PT_ENTRY.label)!
        .command?.();
      expect(currentAppLocale(), 'the Portuguese entry answers pt-BR').toBe('pt-BR');
      expect(applyLang.mock.calls.map((call) => call[0].isoName)).toContain('pt-BR');

      const portugueseRun = flattenDeep();

      // 2026-11-08 (`R8.3`): 38 rows on a PORTUGUESE run at the JAPANESE act ("ru done, start ja") and 39 at KOREAN
      // ("close ja, start next item"), and the `Exibir` pick list gains 日本語 and 한국어 - both read themselves here too.
      expect(portugueseRun.flat.length).toBe(39);
      expect(portugueseRun.groups).toEqual(['Nodo', 'Nota', 'Editar', 'Exibir', 'Ajuda', 'Sessão']);
      expect(portugueseRun.flat.filter((item) => item.group === 'Exibir').map((item) => item.label)).toEqual([
        'Aumentar fonte',
        'Diminuir fonte',
        'Fonte padrão',
        'Modo diurno',
        'Modo noturno',
        'Idioma: inglês',
        'English',
        'Français',
        'Deutsch',
        'Español',
        // THE FIFTH PICK, read on a PORTUGUESE screen -- its label is its own language's word, as the four above it are.
        'Português',
        // 2026-11-08 (`R8.3`, CHINESE): the sixth name, 中文 on a PORTUGUESE screen exactly as the five above it read
        // their own names.
        '中文',
        // 2026-11-08 (`R8.3`, RUSSIAN): the seventh name, 'Русский' here too - a language names itself.
        'Русский',
        // 2026-11-08 (`R8.3`, JAPANESE): the eighth name, 日本語 here too.
        '日本語',
        // 2026-11-08 (`R8.3`, KOREAN): the ninth name, 한국어 here too.
        '한국어',
      ]);

      const portugueseOpening = portugueseRun.flat.find((item) => item.label === 'Idioma: inglês')!;

      expect(portugueseOpening, 'the opening answers in Portuguese too').toBeDefined();
      expect(portugueseOpening.parent).toBe(null);
      // 2026-11-08 (`R8.3`): EIGHT picks on a PORTUGUESE screen at JAPANESE, NINE at KOREAN.
      expect(portugueseOpening.childCount).toBe(9);
      expect(portugueseOpening.tooltip).toBe('Escolher o idioma da interface');
      expect(portugueseOpening.command).toBeUndefined();

      const portuguesePick = portugueseRun.flat.find((item) => item.label === 'Português')!;

      expect(portuguesePick, 'the Portuguese pick answers Portuguese').toBeDefined();
      expect(portuguesePick.group).toBe('Exibir');
      expect(portuguesePick.parent, 'and it is opened by the same row as the other four').toBe('Idioma: inglês');
      expect(portuguesePick.childCount, 'a pick opens nothing').toBe(0);
      expect(portuguesePick.icon).toBe('translate');
      // On its OWN screen this pick's tooltip is its own language's sentence -- the half that follows the screen.
      expect(portuguesePick.tooltip).toBe('Mostrar a interface em português');
      expect(portuguesePick.disable, 'and it carries no grey-out').toBeUndefined();

      /* THE SIXTH PRESS (2026-11-08, `R8.3`, SIMPLIFIED CHINESE - your word "Yes for languages the limit does not make
         sense. Ok start the job", on the ruling "yes, one at a time in the given order" and the order named at this stop:
         zh-CN, then ru, then ja, then ko): the pick from a PORTUGUESE run answers Chinese, and the code it carries is
         'zh-CN' because Quasar's pack is `quasar/lang/zh-CN.js` (`isoName: 'zh-CN'`) and the mirror's Simplified Chinese
         language file is `zh_CN.js` (`src/i18n/locale.ts` writes the same sentence, and its own test row pins it). The
         model re-builds in Chinese the way it re-built in Portuguese: the group labels, the 视图 group the picks live in,
         the OPENING's own label - '语言：中文', the reused `menu.view.language.label` - and the picks each keeping
         their own language's name. */
      flattenDeep()
        .flat.find((item) => item.label === LANGUAGE_ZH_ENTRY.label)!
        .command?.();
      expect(currentAppLocale(), 'the Chinese entry answers zh-CN').toBe('zh-CN');
      expect(applyLang.mock.calls.map((call) => call[0].isoName)).toContain('zh-CN');

      const chineseRun = flattenDeep();

      // 2026-11-08 (`R8.3`): 38 rows on a CHINESE run at JAPANESE and 39 at KOREAN; the 视图 pick list gains 日本語 and
      // 한국어 - it reads itself on a CHINESE screen as the rows above it read theirs.
      expect(chineseRun.flat.length).toBe(39);
      expect(chineseRun.groups).toEqual(['节点', '笔记', '编辑', '视图', '帮助', '会话']);
      expect(chineseRun.flat.filter((item) => item.group === '视图').map((item) => item.label)).toEqual([
        '放大字号',
        '缩小字号',
        '默认字号',
        '日间模式',
        '夜间模式',
        '语言：中文',
        'English',
        'Français',
        'Deutsch',
        'Español',
        'Português',
        // THE SIXTH PICK, read on a CHINESE screen -- its label is its own language's word, as the five above it are.
        '中文',
        // 2026-11-08 (`R8.3`, RUSSIAN "Ok zh-CN done, now start the next item"): the seventh name, 'Русский' on a
        // CHINESE screen exactly as the six above it read their own names.
        'Русский',
        // 2026-11-08 (`R8.3`, JAPANESE): the eighth name, 日本語 here too.
        '日本語',
        // 2026-11-08 (`R8.3`, KOREAN): the ninth name, 한국어 here too.
        '한국어',
      ]);

      const chineseOpening = chineseRun.flat.find((item) => item.label === '语言：中文')!;

      expect(chineseOpening, 'the opening answers in Chinese too').toBeDefined();
      expect(chineseOpening.parent).toBe(null);
      // 2026-11-08 (`R8.3`): EIGHT picks on a CHINESE screen at JAPANESE, NINE at KOREAN.
      expect(chineseOpening.childCount).toBe(9);
      expect(chineseOpening.tooltip).toBe('选择界面语言');
      expect(chineseOpening.command).toBeUndefined();

      const chinesePick = chineseRun.flat.find((item) => item.label === '中文')!;

      expect(chinesePick, 'the Chinese pick answers Chinese').toBeDefined();
      expect(chinesePick.group).toBe('视图');
      expect(chinesePick.parent, 'and it is opened by the same row as the other five').toBe('语言：中文');
      expect(chinesePick.childCount, 'a pick opens nothing').toBe(0);
      expect(chinesePick.icon).toBe('translate');
      // On its OWN screen this pick's tooltip is its own language's sentence -- the half that follows the screen.
      expect(chinesePick.tooltip).toBe('以中文显示界面');
      expect(chinesePick.disable, 'and it carries no grey-out').toBeUndefined();

      /* THE SEVENTH PRESS (2026-11-08, `R8.3`, RUSSIAN - your word "Ok zh-CN done, now start the next item", on the order
         named on 2026-11-08: zh-CN, then ru, then ja, then ko): the pick from a CHINESE run answers Russian, and the code
         it carries is plain 'ru' because Quasar's pack is `quasar/lang/ru.js` (`isoName: 'ru'`, and no `ru-RU.js` among
         the 74 `.js` packs there) while the mirror's Russian file is `ru_RU.js`. `src/i18n/locale.ts` writes the same
         sentence and its own test row pins it, including the refusal of 'ru-RU'. The model re-builds in Russian the way
         it re-built in Chinese: the group labels, the Вид group the picks live in, the OPENING's own label - 'Язык:
         русский', the reused `menu.view.language.label` - and the picks each keeping their own language's name. */
      flattenDeep()
        .flat.find((item) => item.label === LANGUAGE_RU_ENTRY.label)!
        .command?.();
      expect(currentAppLocale(), 'the Russian entry answers ru').toBe('ru');
      expect(applyLang.mock.calls.map((call) => call[0].isoName)).toContain('ru');

      const russianRun = flattenDeep();

      // 2026-11-08 (`R8.3`): 38 rows on a RUSSIAN run at JAPANESE and 39 at KOREAN; the Вид pick list gains 日本語 and
      // 한국어 - it reads itself on a RUSSIAN screen as the rows above it read theirs.
      expect(russianRun.flat.length).toBe(39);
      expect(russianRun.groups).toEqual(['Узел', 'Заметка', 'Правка', 'Вид', 'Справка', 'Сессия']);
      expect(russianRun.flat.filter((item) => item.group === 'Вид').map((item) => item.label)).toEqual([
        'Увеличить шрифт',
        'Уменьшить шрифт',
        'Шрифт по умолчанию',
        'Дневной режим',
        'Ночной режим',
        'Язык: русский',
        'English',
        'Français',
        'Deutsch',
        'Español',
        'Português',
        '中文',
        // THE SEVENTH PICK, read on a RUSSIAN screen -- its label is its own language's word, as the six above it are.
        'Русский',
        // 2026-11-08 (`R8.3`, JAPANESE "ru done, start ja"): the eighth name, 日本語 on this RUSSIAN screen too.
        '日本語',
        // 2026-11-08 (`R8.3`, KOREAN "close ja, start next item"): the ninth name, 한국어 here too - the LAST of the four
        // languages you named on 2026-11-08, and no fifth is named here.
        '한국어',
      ]);

      const russianOpening = russianRun.flat.find((item) => item.label === 'Язык: русский')!;

      expect(russianOpening, 'the opening answers in Russian too').toBeDefined();
      expect(russianOpening.parent).toBe(null);
      // 2026-11-08 (`R8.3`): EIGHT picks on a RUSSIAN screen at JAPANESE, NINE at KOREAN.
      expect(russianOpening.childCount).toBe(9);
      expect(russianOpening.tooltip).toBe('Выбрать язык интерфейса');
      expect(russianOpening.command).toBeUndefined();

      const russianPick = russianRun.flat.find((item) => item.label === 'Русский')!;

      expect(russianPick, 'the Russian pick answers Russian').toBeDefined();
      expect(russianPick.group).toBe('Вид');
      expect(russianPick.parent, 'and it is opened by the same row as the other six').toBe('Язык: русский');
      expect(russianPick.childCount, 'a pick opens nothing').toBe(0);
      expect(russianPick.icon).toBe('translate');
      // On its OWN screen this pick's tooltip is its own language's sentence -- the half that follows the screen.
      expect(russianPick.tooltip).toBe('Показать интерфейс на русском');
      expect(russianPick.disable, 'and it carries no grey-out').toBeUndefined();

      /* THE CHINESE PICK, read the way the Spanish and Portuguese blocks above read theirs: its label is 中文 on EVERY
         screen this application answers (the rows above pinned five of them), and its tooltip is the sentence of the
         SCREEN it is read on - '以中文显示界面' here, because this run answers Chinese. */

      flattenDeep()
        .flat.find((item) => item.label === 'English')!
        .command?.();
      expect(currentAppLocale(), 'the English entry answers English').toBe('en');
    } finally {
      applyLang.mockRestore();
      // Left where it found itself, so every other row of this file reads the language it was written for.
      setAppLocale('en');
    }

    expect(currentAppLocale()).toBe('en');
    // 2026-11-08 (`R8.3`), and this row's own walk is the proof: the press chain above ends where it began - 30
    // group-level rows stand, and the deep walk answers 38 at the JAPANESE act and 39 at KOREAN (30 group rows plus the
    // opening's nine picks, the Korean one among them).
    expect(flatten().flat.length).toBe(30);
    expect(flattenDeep().flat.length).toBe(39);
    // The group's OWN list answers the opening, not the picks (the shift this act made), and the picks are reached one
    // level down - both halves pinned, because a reader who only ever read the flat list would conclude the picks left.
    expect(
      flatten()
        .flat.filter((item) => item.group === 'View')
        .map((item) => item.label),
    ).toEqual([
      'Font Increase',
      'Font Decrease',
      'Font Defaults',
      'Day Mode',
      'Night Mode',
      LANGUAGE_PARENT_ENTRY.label,
    ]);
    expect(
      flattenDeep()
        .flat.filter((item) => item.parent !== null)
        .map((item) => item.label),
    ).toEqual(['English', 'Français', 'Deutsch', 'Español', 'Português', '中文', 'Русский', '日本語', '한국어']);
  });

  it('the file that owns the language entry is MEASURED (2026-11-07 `R8.3` STAGE C: 210 lines, 40 short of the 250-line aim (D20); 232 at `R8.3` GERMAN; 255 at the `R8.3` SUBMENU - FIVE LINES OVER THE AIM, and 245 short of the 500-line redesign line; 267 at `R8.3` SPANISH; 2026-11-08: 280 PORTUGUESE, 296 CHINESE, 311 RUSSIAN, 326 JAPANESE, 342 KOREAN - named, not shaved, and the split question stays yours; the live value and both rule assertions below read `test/census.ts`)', () => {
    /* WHY THIS NUMBER LIVES HERE: the entry joined `./menuGroupsScreenAndSession.ts` and not `./menuGroups.ts`, for the
       rule that made the split in the first place - 439 lines against a 250-line aim, measured in
       `useMenuProperties.test.ts`, whose last paragraph writes "STAGE C adds an entry, in the OTHER file, and its
       number is re-taken there". THIS is that there. The count uses `wc -l`'s convention (a trailing newline leaves one
       more element in the split), the same convention that file names. */
    const lines = (source: string) => source.split('\n').length - 1;

    // 2026-11-08 (`R8.3`): 311 -> 326 at JAPANESE ("ru done, start ja") and 326 -> 342 at KOREAN ("close ja, start next
    // item", on the order you named: zh-CN, then ru, then ja, then ko - ko being the FOURTH and LAST of the four).
    // `git diff --numstat` reads the file 15 / 0 then 16 / 0: PURE APPENDS, no committed line of it removed. The 15 are
    // the eighth pick's own 5 lines (`{`, `label:` / `icon:` / `command:` / `tooltip:`), 9 lines of the new comment block
    // naming the ruling, the order you named and why the command carries 'ja' and not 'ja-JP', and the closing brace the
    // entry sits inside. The 16 are the ninth pick's own 6 lines (its `{`, the four fields and its `},`) and 10 lines of
    // its comment block, which names why the command spells 'ko-KR' - Quasar ships `ko-KR.js` (`isoName: 'ko-KR'`) and NO
    // plain `ko.js`, and the mirror's only Korean file is `ko_KR.js`. At 342 the file stood 92 OVER its 250-line aim and
    // 158 short of the 500-line redesign line; the split question stays yours, exactly as the paragraphs below say.
    expect(lines(screenAndSessionSource)).toBe(EXPECTED_LINES['features/ui/menuGroupsScreenAndSession.ts']);
    /* OVER THE AIM NOW, and written as a number rather than excused. The file had 18 lines of headroom and the SUBMENU
       act cost 23 (`git diff --numstat` reads it +23 / -0, and where they went: 16 lines of the NEW comment block naming
       the ruling and the reuse, 3 lines of the opening's own label / icon / tooltip, `items: [` and its `],`, the two
       lines naming the absent command and absent grey-out, and the one line the parent's closing brace added). Nesting a
       level costs lines even when nothing is added to it. The rule this file's own header carries is "split first, add
       after", and the precedent for a file that crosses the aim is not a shave but a number: `./menuGroups.ts` is pinned
       at 439 / 189 OVER in `useMenuProperties.test.ts`, `src/features/browse/useBrowseComposition.ts` at 279, and
       `src/features/trash/useTrashPanel.ts` at 278 with this stop's own words - "named and not shaved". WHAT IS OWED
       NOW, AND IS YOURS AND NOT THIS HAND'S: this file is the second candidate for a split (the first is
       `menuGroups.ts`, 189 over), and an entry that does not fit is that split, not an exception. */
    /* THE DATED COST OF EACH LANGUAGE ENTRY, each one a PURE APPEND - `git diff --numstat` 12 / 0 for `R8.3` SPANISH
       (2026-11-07, 12 lines: 8 of the new pick's own, including the comment block naming the ruling, then label / icon /
       command / tooltip, and 4 of the closing braces and the row it sits between), 13 / 0 for 2026-11-08 PORTUGUESE (13
       lines: the new pick's own 5 - `label:` / `icon:` / `command:` / `tooltip:` and the `{` that opens the entry - 6 of
       the comment block naming the ruling and why the command carries 'pt-BR' and not 'pt', and 2 of the braces the entry
       sits between), 16 / 0 for CHINESE (16 lines: the pick's own 6 and 10 of comment naming the ruling, naming the order
       you named - zh-CN, then ru, then ja, then ko - and naming why the command carries 'zh-CN' and not 'zh': Quasar
       ships `zh-CN.js` and `zh-TW.js` and no plain `zh.js`, and the mirror ships `zh_CN.js` and `zh_TW.js`). What the
       SPANISH, PORTUGUESE and CHINESE acts wrote about this file still holds word for word: the entry joined the file the
       language entries already live in, the split question is yours, and the second candidate for that split is this
       file, after `menuGroups.ts`. */
    expect(EXPECTED_LINES['features/ui/menuGroupsScreenAndSession.ts']).toBeGreaterThan(250);
    expect(EXPECTED_LINES['features/ui/menuGroupsScreenAndSession.ts']).toBeLessThan(500);
    // BUILT here, not moved here: the new key and the new command are drawn ONCE in the owning file, and the file the
    // entry did NOT join -- `menuGroups.ts`, the two groups that act on a row -- holds neither of them.
    const count = (source: string, needle: string) => source.split(needle).length - 1;

    // 2026-11-07 `R8.3` GERMAN: the toggle's own two needles answer ZERO, and they are pinned at zero instead of
    // deleted - the key and the ternary command STAGE C built are gone from this file, while the two dictionary rows
    // they asked stay in `src/i18n/messages.ts` exactly as written. What answers is the key family, the glyph and the
    // setter call: THREE at GERMAN (three entries, three labels, three tooltips, three picks, one file).
    /* `R8.3` THE SUBMENU, and one of the two ZEROs is a ONE now - honestly, and it is the point of the ruling: the
       OPENING re-ASKS the committed `menu.view.language.label` rather than writing a new row, so the key the toggle used
       is drawn once again in this file. The TOGGLE's own two halves are still gone: the ternary command answers zero,
       and so does the `.tip` row (pinned below in its own needle, because the family needle underneath cannot answer it -
       `menu.view.languageSubmenu.tip` shares the family's prefix and would hide a zero).
       THE FAMILY NEEDLES, and the honest word about them: `label: msg('menu.view.lang` is a PREFIX, so on this file it
       answers the opening's reused `language.label` plus every pick - FIVE with `R8.3` SPANISH, SIX with 2026-11-08
       PORTUGUESE, SEVEN with CHINESE, and TEN today - and the tooltip needle answers the same count for the same reason.
       The picks are pinned individually below, needle by needle, so the family count cannot quietly stand for them. The
       two ZEROs are re-taken at every stop: this file still asks neither the toggle's `.tip` nor its ternary command, and
       it still never asks which language it is in. Each entry's own line cost is in the paragraphs above. */
    expect(
      count(screenAndSessionSource, "label: msg('menu.view.language.label')"),
      'the committed label is RE-ASKED, once, by the opening',
    ).toBe(1);
    expect(
      count(screenAndSessionSource, "tooltip: msg('menu.view.languageSubmenu.tip')"),
      'the ONE new row of this act, asked once (the needle is the ASK: the comment naming the key above is not an ask)',
    ).toBe(1);
    expect(
      count(screenAndSessionSource, 'menu.view.language.tip'),
      "and the toggle's switch tooltip is still asked NOWHERE",
    ).toBe(0);
    expect(
      count(screenAndSessionSource, "command: () => setAppLocale(currentAppLocale() === 'en' ? 'fr' : 'en')"),
      'and so is the cycle-free ternary it carried',
    ).toBe(0);
    expect(count(screenAndSessionSource, 'currentAppLocale'), 'the file no longer asks which language it is in').toBe(
      0,
    );
    /* 2026-11-08 (`R8.3`): the family needle answers SIX on both halves at PORTUGUESE, SEVEN at CHINESE, EIGHT at
       RUSSIAN, NINE at JAPANESE and TEN at KOREAN (one opening plus the picks of that stop), and each pick is pinned
       needle by needle below, so the family count cannot stand in for the picks. The two ZEROs answer ZERO here too. */
    expect(
      count(screenAndSessionSource, "label: msg('menu.view.lang"),
      'the family: one opening plus every pick (four at the 2026-11-07 SUBMENU, FIVE at `R8.3` SPANISH, SIX at 2026-11-08 PORTUGUESE, SEVEN at CHINESE, EIGHT at RUSSIAN, NINE at JAPANESE, TEN at KOREAN = one opening + nine picks)',
    ).toBe(10);
    expect(count(screenAndSessionSource, "tooltip: msg('menu.view.lang"), 'same family, other half').toBe(10);
    // Each pick drawn EXACTLY ONCE here (2026-11-08: 'langPortuguese', 'langChinese', 'langJapanese' and 'langKorean'
    // joined the list): a pick drawn TWICE or NOWHERE in this file is caught here rather than in a review.
    for (const key of [
      'langEnglish',
      'langFrench',
      'langGerman',
      'langSpanish',
      'langPortuguese',
      'langChinese',
      'langRussian',
      'langJapanese',
      'langKorean',
    ]) {
      expect(
        count(screenAndSessionSource, `label: msg('menu.view.${key}.label')`),
        `the pick ${key} is drawn once`,
      ).toBe(1);
    }
    // 2026-11-08 (`R8.3`): 5 commands at PORTUGUESE ('pt-BR'), 6 at CHINESE ('zh-CN'), 7 at RUSSIAN, 8 at JAPANESE
    // ("ru done, start ja" - the eighth carries plain 'ja', not 'ja-JP') and 9 at KOREAN ("close ja, start next item" -
    // the ninth carries 'ko-KR', spelled with its region because Quasar ships no plain `ko.js`).
    expect(count(screenAndSessionSource, 'command: () => setAppLocale(')).toBe(9);
    expect(
      count(screenAndSessionSource, "icon: 'translate',"),
      'one glyph on every language row (four at the 2026-11-07 `R8.3` SUBMENU, FIVE at `R8.3` SPANISH, SIX at 2026-11-08 PORTUGUESE, SEVEN at CHINESE, EIGHT at RUSSIAN, NINE at JAPANESE, TEN at KOREAN)',
    ).toBe(10);
    // THE LEVEL ITSELF, pinned rather than described: four group arrays and ONE submenu array -- the first nested list
    // this menu file has ever held.
    expect(count(screenAndSessionSource, 'items: [')).toBe(5);
    expect(count(menuGroupsSource, 'menu.view.language'), 'the other menu file gained no entry').toBe(0);
    expect(count(menuGroupsSource, 'setAppLocale'), 'and no command').toBe(0);
  });
});
