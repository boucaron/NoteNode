/* ------------------------------------------------------------------ *
 * ASK 29 (your word of 2026-10-28): the grey-outs. Your sentence was "If a note is deleted, click on delete should
 * not raise the confirmation dialog ... just disable the menu entry, and same job for the node delete menu entry", and
 * your five rulings are what these tests read: 29a (C) either note handle, 29b (A) the hotkey follows, 29c (A) dark
 * and still present, 29d (B) the whole set of note entries, 29e (A) the two `Restore` entries are the mirror.
 *
 * WHAT IS PINED HERE and what is not: WHICH entries carry a `disable` thunk, and WHAT each thunk answers over a seeded
 * selection - all of it read through the same `useMenu()` the app calls, over the same three stores, in the same
 * `environment: 'node'` harness. What is NOT pinned here is the drawing: `MenuList.vue`'s two `:disable` bindings are
 * counted in `src/components/BrowseChrome.test.ts`, and the visible result - a greyed row, its label, its icon and its
 * tooltip still there - is `q-item`'s own `disable` (`QItem.js:76, :110, :196-199`) and belongs to your browser
 * reading, which has not been taken.
 * ------------------------------------------------------------------ */

import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import type { Note } from '../../models/Note';

import {
  GREYED_ENTRIES,
  flatten,
  flattenDeep,
  installWindowStub,
  liveNote,
  markedNote,
  seedSelection,
} from './menuTestFixtures';

describe('the ask 29 grey-outs (2026-10-28)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    installWindowStub();
  });

  /** Ask the ELEVEN thunks of a model that has ALREADY been built (eight since ask 29, the ninth since item 26, the
   *  two `New` entries since D2 on 2026-11-02). The
   *  order matters and is the point: `flatten()` calls `useMenu()` once, the way
   *  `src/features/browse/useBrowseComposition.ts` does, and the answers below come from that same built model after a
   *  selection was seeded - because a `disable` field is a thunk that `MenuList.vue` asks inside its own render. */
  const readAnswers = (flat: ReturnType<typeof flatten>['flat']): Record<string, boolean | undefined> => {
    const answers: Record<string, boolean | undefined> = {};

    for (const name of GREYED_ENTRIES) {
      const [group, label] = name.split('/');

      answers[name] = flat.find((item) => item.group === group && item.label === label)?.disable?.();
    }

    return answers;
  };

  const answersAfter = (
    pickedFolder: string | null,
    pickedRow: Note | null,
    onScreen: Note | null,
  ): Record<string, boolean | undefined> => {
    seedSelection(pickedFolder, pickedRow, onScreen);

    return readAnswers(flatten().flat);
  };

  it('exactly eleven of the 30 group-level entries carry a `disable` thunk (RE-POINTED 2026-11-06: the model is 29, the eleven are not; RE-POINTED 2026-11-07 by `R8.3` STAGE C: the model is 30, the eleven still are; RE-POINTED THE SAME DAY by `R8.3` GERMAN: the model is 32, the eleven STILL are; RE-POINTED THE SAME DAY A THIRD TIME BY THE `R8.3` SUBMENU: the group-level model is 30 and the deep one is 33, and the eleven are STILL the eleven -- neither the opening nor its three picks grey out for anything): ask 29, item 26, and the two `New` entries (D2)', () => {
    const greyed = flatten()
      .flat.filter((entry) => entry.disable !== undefined)
      .map((entry) => `${entry.group}/${entry.label}`);

    // RE-POINTED 2026-10-30 by item 26: 8 -> 9. The ninth is the `Node` group's `Move` entry, which reads the same
    // `folderActionBlocked` the `Rename` and `Delete` entries of that group read (your answer 6).
    // RE-POINTED 2026-11-02 by D2 (docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense" to the ask
    // section 23 opened): 9 -> 11, the two `New` entries of the two groups. They are the first grey-outs of this family
    // that do NOT ask `../trash/deletedSelection.ts` - a `New` entry has no row to act on, so it asks
    // `../tree/newRowRules.ts` about the folder a row that does not exist yet would be filed under. The two answers are
    // not the same answer, and the two rows added below pin that difference rather than smoothing it.
    // RE-POINTED 2026-11-06 by P8 row `R8.2` half 1: the MODEL is 28 entries and the ELEVEN are UNCHANGED. What joined
    // is `Edit` / `Export Note`, and what did NOT join is a grey-out - your answer (a) of 2026-10-30 rules that a reader
    // is not an action on a row, and an export reads a note rather than writing one, which is also why a marked note is
    // exportable while it waits in the tree for the show-deleted tick.
    // RE-POINTED THE SAME DAY by `R8.2`'S FRONTEND HALF, and the ELEVEN ARE STILL UNCHANGED while the model moved 28 ->
    // 29: `Node` / `Export Folder` joined with NO grey-out, on the owner's naming of this stop ("with no grey-out") and on
    // the same ruling as the row above - a READ is not an action on a row. The one difference worth writing down is that
    // this entry sits in the group whose every other write entry IS dark over a marked folder: the refusal for a marked
    // folder is spoken at the press instead (`src/features/export/treeZipExport.ts`), because the state it refuses is one
    // the show-deleted tick only becomes more visible, and a dark entry there is the silence ask 29 exists to remove.
    // RE-POINTED 2026-11-07 by `R8.3` STAGE C, and the ELEVEN ARE STILL ELEVEN while the model moved 29 -> 30: the entry
    // that joined is `View` / `Language`, and it joined with NO grey-out for the same ruling the three readers above
    // carry -- a switch acts on the language the whole screen answers, not on a row the user has picked. There is also
    // nothing here for a `disable` thunk to ask: no store is read, no selection is consulted, and the entry is live over
    // every selection this file seeds.
    // RE-POINTED 2026-11-07 by `R8.3` GERMAN, and the ELEVEN ARE STILL ELEVEN while the model moved 30 -> 32: the toggle
    // left and THREE language picks took its place, each carrying no grey-out for the same reason the row above gives --
    // a language pick acts on the language the whole screen answers, not on a row the user has picked, and there is no
    // store or selection for a `disable` thunk to ask.
    expect(greyed.length).toBe(11);
    expect(greyed).toEqual(GREYED_ENTRIES);
    /* RE-POINTED 2026-11-07 by THE `R8.3` SUBMENU, on the DEEP walk as well as the group-level one, because the census this
       row owns is a census of WHAT A USER CAN REACH: 33 reachable rows, and the same eleven are dark. The opening and its
       three picks join the not-dark half for the reason the paragraph above names -- a language acts on the language the
       whole screen answers, not on a row the user picked -- and `MenuModel.ts`'s new rule says a parent MAY carry a
       grey-out without saying it must, so the absence is pinned rather than assumed. */
    expect(
      flattenDeep()
        .flat.filter((entry) => entry.disable !== undefined)
        .map((entry) => `${entry.group}/${entry.label}`),
    ).toEqual(GREYED_ENTRIES);
  });

  it('the other nineteen group-level rows carry no grey-out (RE-POINTED 2026-11-06: 16 -> 17 at `R8.2` half 1, 17 -> 18 at its frontend half; RE-POINTED 2026-11-07 by `R8.3` STAGE C: 18 -> 19, `View/Language` joining; RE-POINTED THE SAME DAY by `R8.3` GERMAN: 19 -> 21, `View/Language: English` leaving and `View/English`, `View/Français` and `View/Deutsch` joining; RE-POINTED THE SAME DAY A THIRD TIME BY THE `R8.3` SUBMENU: 21 -> 19 at group level -- the three picks left the group list itself and their OPENING joined it -- and 22 on the deep walk, which is where the three picks live again; RE-POINTED THE SAME DAY A FOURTH TIME BY `R8.3` SPANISH: 19 STILL at group level -- no row joined or left the `View` array -- and 22 became 23 on the deep walk, where a FOURTH pick joined beside the three; RE-POINTED 2026-11-08 BY `R8.3` PORTUGUESE: 19 STILL at group level and 23 became 24 on the deep walk, where a FIFTH pick joined beside the four; AND BY `R8.3` CHINESE THE SAME DAY: 19 STILL at group level and 24 became 25 on the deep walk, where a SIXTH pick joined beside the five): `Node/New` is gone from this list, `Refresh` is not', () => {
    // 29d (B) reached the entries that ACT on a row. `Refresh` re-reads
    // the tree, and the two `History` entries read a deleted row's saved versions - which is what the show-deleted tick
    // exists for, and the reason a marked folder is reachable at all. The two `Properties` entries joined this list on
    // 2026-10-30 by your answer (a) to item 28's question: a reader is not a write. A field that is absent means "never
    // dark", and it is pinned here as the absence rather than as a thunk that happens to answer false.
    // RE-POINTED 2026-11-02 by D2: 18 became 16. What left the list is the pair of `New` entries, and what did NOT is
    // `Node/Refresh` - a re-read of the tree needs no folder at all, which is why D2 darkens a `New` and leaves a
    // `Refresh` alone.
    // RE-POINTED 2026-11-06 by P8 row `R8.2` half 1: 16 became 17, and the one entry that joined is `Export Note` - the
    // third member of this list that is a reader, and the first of its group at all. It is dark for NO state, the same
    // ruling the two `Properties` entries carry, and its refusal (no note on screen) is written in
    // `src/features/export/markdownExport.ts` rather than as a `disable` thunk here: a grey-out of this family would ask
    // a rule file this family already has an owner for, and "is a note open" is not a deleted-row question.
    // RE-POINTED THE SAME DAY, on the owner's word "Put the export in the Note menu": the entry moved from the `Edit`
    // group to the `Note` group, so its name in the list below moved to `Note/Export Note` and its POSITION moved with it
    // - last in `Note`, where the model holds it. The count is still 17 and the eleven dark entries are still eleven.
    // RE-POINTED THE SAME DAY by `R8.2`'S FRONTEND HALF: 17 became 18, and the entry that joined is `Node/Export Folder` -
    // the FOURTH member of this list that is a reader, and the first one the `Node` group has. It joins after
    // `Node/Properties`, which is where the model holds it (its own group's last entry, after the dark `Move`), and it is
    // dark for NO state: `folderRowIsDeleted` is not asked of it at all. Its two refusals (nothing picked; a folder the
    // delete marked) are named copies in `src/features/export/treeZipExport.ts` for the same reason `Export Note`'s refusal
    // lives in `markdownExport.ts` - a grey-out of this family asks a rule file this family already has an owner for, and
    // "is a folder picked" is not a deleted-row question.
    // RE-POINTED 2026-11-07 by `R8.3` STAGE C: 18 became 19, and the entry that joined is `View/Language` - the FIFTH
    // member of this list that is not an action on a row, and the first that is not a reader at all: it is a SWITCH. It
    // joins after `View/Night Mode`, which is where the model holds it (last in its own group, as every entry of this
    // family is), and it is dark for NO state -- `deletedSelection.ts` and `newRowRules.ts` are never asked of it, and
    // the name pinned below is the English answer of `menu.view.language.label`, the same answer every other name in
    // this list is.
    // RE-POINTED 2026-11-07 by `R8.3` GERMAN (the owner's ruling "I don't want a cycle, I want to have each language
    // selectable"): 19 became 21. `View/Language: English` LEFT this list -- not because it gained a grey-out, but
    // because no such entry exists any more -- and the three picks that replace it join where it sat, after
    // `View/Night Mode`. They are dark for NO state either, and they are the first members of this list whose names are
    // spelled the SAME in every language the app answers: `English`, `Français`, `Deutsch`.
    /* RE-POINTED THE SAME DAY A THIRD TIME by THE `R8.3` SUBMENU (the owner's word "you move all inside"): 21 became 19.
       What LEFT the group-level list is the three picks -- they are no longer rows of `View`'s own array -- and what
       JOINED it is the row that opens them, `View/Language: English`, sitting exactly where they sat: after
       `View/Night Mode`. One of them took the place of three, which is the whole arithmetic of a submenu. THE DEEP WALK
       BELOW answers the other number, 22, and it is the one that says something about every row a pointer can reach: the
       opening plus its three picks, none of them dark for any state this file seeds. */
    /* RE-POINTED THE SAME DAY A FOURTH TIME (`R8.3`, SPANISH -- the owner's word "yes, one at a time in the given order").
       THE GROUP-LEVEL NUMBER DOES NOT MOVE, and that is the fact worth pinning: the new pick is a CHILD, so it joins the
       deep walk and not `View`'s own array -- 19 stays 19. THE DEEP WALK answers 23: the opening plus FOUR picks, none of
       them dark for any state this file seeds, for the same reason as the three above it -- `deletedSelection.ts` and
       `newRowRules.ts` are never asked of a language pick. Its name joins spelled as the other three are: the same word
       in every language the app answers, 'Español'. */
    /* RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE -- the owner's word "ok now let's do the Portuguese"): THE GROUP-LEVEL 
       NUMBER DOES NOT MOVE AGAIN, for the same measured reason -- the new pick is a CHILD, so it joins the deep walk and not 
       `View`'s own array: 19 stays 19. THE DEEP WALK answers 24: the opening plus FIVE picks, none of them dark for any state 
       this file seeds, for the same reason as the four above it. Its name joins spelled as the other four are -- 'Português', 
       the same word in every language this app answers -- and the code its command carries is `pt-BR`, which carries no 
       grey-out either. */
    /* RE-POINTED THE SAME DAY (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does not make sense. Ok start
       the job"): THE GROUP-LEVEL NUMBER DOES NOT MOVE A THIRD TIME, for the same measured reason -- the new pick is a CHILD, so
       it joins the deep walk and not `View`'s own array: 19 stays 19. THE DEEP WALK answers 25: the opening plus SIX picks,
       none of them dark for any state this file seeds, for the same reason as the five above it -- `deletedSelection.ts` and
       `newRowRules.ts` are never asked of a language pick. Its name joins spelled as the other five are -- 中文, the same word
       in every language this app answers -- and the code its command carries is `zh-CN`, which carries no grey-out either. */
    const plain = flatten()
      .flat.filter((entry) => entry.disable === undefined)
      .map((entry) => `${entry.group}/${entry.label}`);

    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 19 STILL at group level, for the fourth
    // running -- the eighth pick is a CHILD of the opening, so it joins the deep walk below and not `View`'s own array.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 19 STILL at group
    // level, for the fifth running -- the ninth pick is a CHILD of the same opening, so it joins the deep walk below and not
    // `View`'s own array, exactly as the Spanish, Portuguese, Chinese, Russian and Japanese picks did before it.
    expect(plain.length).toBe(19);
    expect(plain).toEqual([
      'Node/Refresh',
      'Node/History',
      'Node/Properties',
      'Node/Export Folder',
      'Note/History',
      'Note/Properties',
      'Note/Export Note',
      'Edit/Cut Note',
      'Edit/Copy Note',
      'Edit/Paste Note',
      'View/Font Increase',
      'View/Font Decrease',
      'View/Font Defaults',
      'View/Day Mode',
      'View/Night Mode',
      'View/Language: English',
      'Help/Documentation',
      'Help/About',
      'Session/Log out',
    ]);

    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): THE DEEP WALK BELOW answers 27 rows, and
    // the number is re-taken from the list rather than inherited from the paragraph above it: that paragraph names 25, the RUSSIAN
    // act joined its own pick to the list without re-taking the number, so 26 stood measured at that stop and 27 stands here --
    // the opening plus EIGHT picks, none of them dark for any state this file seeds. The correction lives in this new sentence;
    // the paragraph above it stands exactly as committed.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): THE DEEP WALK BELOW
    // answers 28 rows, re-taken from the list itself and not inherited from the sentence above it (that sentence names 27, and it
    // stands as written): the opening plus NINE picks, none of them dark for any state this file seeds.
    expect(
      flattenDeep()
        .flat.filter((entry) => entry.disable === undefined)
        .map((entry) => `${entry.group}/${entry.label}`),
    ).toEqual([
      'Node/Refresh',
      'Node/History',
      'Node/Properties',
      'Node/Export Folder',
      'Note/History',
      'Note/Properties',
      'Note/Export Note',
      'Edit/Cut Note',
      'Edit/Copy Note',
      'Edit/Paste Note',
      'View/Font Increase',
      'View/Font Decrease',
      'View/Font Defaults',
      'View/Day Mode',
      'View/Night Mode',
      'View/Language: English',
      'View/English',
      'View/Français',
      'View/Deutsch',
      // RE-POINTED 2026-11-07 (`R8.3`, SPANISH): the FOURTH pick, in the order the model holds it, after `Deutsch`.
      'View/Español',
      // RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): the FIFTH pick, in the order the model holds it, after `Español`.
      'View/Português',
      // RE-POINTED THE SAME DAY (`R8.3`, CHINESE): the SIXTH pick, in the order the model holds it, after `Português`.
      'View/中文',
      // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item"): the SEVENTH pick
      // joins this list beside the six above it, one level under the same opening and greyed out in the same way -- no pick of
      // this menu is ever greyed out, whatever language the screen is answering in.
      'View/Русский',
      // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): the EIGHTH pick joins this list beside
      // the seven above it, one level under the same opening and greyed out in the same way -- no pick of this menu is ever
      // greyed out, whatever language the screen is answering in. Its name joins spelled as the other seven are: 日本語, the same
      // word in every language this app answers, and the code its command carries is plain `ja`, which carries no grey-out either.
      'View/日本語',
      // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): the NINTH pick joins
      // this list beside the eight above it, one level under the same opening and greyed out in the same way -- no pick of this
      // menu is ever greyed out, whatever language the screen is answering in. Its name joins spelled as the other eight are:
      // 한국어, the same word in every language this app answers, and the code its command carries is `ko-KR`, which carries no
      // grey-out either.
      'View/한국어',
      'Help/Documentation',
      'Help/About',
      'Session/Log out',
    ]);
  });

  it('with nothing picked: the seven ACTION entries and `Node/New` stay LIVE, `Note/New` goes dark, the `Restore` pair goes dark', () => {
    // An empty selection is not a deleted row - `noteRowIsDeleted(undefined)` and `folderRowIsDeleted(null)` answer
    // false, which is the standing case the handlers already answer by opening nothing. The two `Restore` entries are
    // the mirror (29e A): with nothing picked they have nothing to bring back, and today they answer a silent nothing.
    // RE-POINTED 2026-10-30 by item 26: six ACTION entries became seven, `Node/Move` among them - with nothing picked
    // it stays live, and what it does with nothing picked (open nothing) is pinned in
    // `src/features/move/useMoveFolderDialog.test.ts`.
    // RE-POINTED 2026-11-02 by D2, and the re-point IS the ruling: in this one state the two `New` entries split.
    // `Note/New` goes dark - a note has no home without a folder (`../tree/newRowRules.ts`'s `noteCreateBlocked`, the
    // menu spelling of the sentence `useNoteNewAndDeleteDialogs.ts:155` answers today (read live at :138, before D2's
    // opener refusal moved it), at
    // `C:/msys64/tmp/p6_r285_d1_out.txt`). `Node/New` stays LIVE - nothing picked IS a root, and an account whose tree
    // is empty must still be able to make one (docs/P5.1-PLAN.md section 21 item 2, pinned on an empty tree in
    // `../node/useNewNodeDialog.test.ts`). Darkening it would strand an account that owns nothing: no folder, no root,
    // nothing it can create. This row is that door, pinned on the menu side too.
    const answers = answersAfter(null, null, null);

    for (const name of GREYED_ENTRIES) {
      if (name.endsWith('/Restore') || name === 'Note/New') {
        expect(answers[name], name).toBe(true);
      } else {
        expect(answers[name], name).toBe(false);
      }
    }

    expect(answers['Note/New'], 'a note with nothing picked has nowhere to live').toBe(true);
    expect(answers['Node/New'], 'a folder with nothing above it is a root, and a root is allowed').toBe(false);
  });

  it('D2 over a folder the delete marked: BOTH `New` entries go dark - a marked folder holds neither a note nor a folder', () => {
    // The menu spelling of the two sentences the confirms answer today, both read live on 2026-11-02: a note's is
    // `useNoteNewAndDeleteDialogs.ts:163` (`C:/msys64/tmp/p6_r293_d1_out.txt`, read at :146) and a folder's is
    // `useNewNodeDialog.ts:119` (read at :104). The refusal is asked BEFORE the dialog opens, and each opener refuses on the same
    // account - which is what removes an entry that looks live and offers a 409 the app itself would hand back
    // (`NoteService#requireUsableParentFolder` and `NoteNodeService#requireUsableParentFolder`), the courtesy
    // `../tree/rootRules.ts` already states for the protected root.
    const answers = answersAfter('folder-marked', null, null);

    expect(answers['Note/New']).toBe(true);
    expect(answers['Node/New']).toBe(true);
  });

  it('D2 over a LIVE folder: both `New` entries stay live - the grey-out refuses a state, not an entry', () => {
    const answers = answersAfter('root-1', null, null);

    expect(answers['Note/New']).toBe(false);
    expect(answers['Node/New']).toBe(false);
  });

  it('a folder the delete marked: its `Rename`, `Delete` and `Move` go dark and its `Restore` goes live', () => {
    const answers = answersAfter('folder-marked', null, null);

    expect(answers['Node/Rename']).toBe(true);
    expect(answers['Node/Delete']).toBe(true);
    // NEW 2026-10-30 (item 26, your answer 6): the marked folder may not MOVE either - and the client writes nothing,
    // the entry is simply dark. `src/features/move/useMoveFolderDialog.test.ts` pins the backend's sentence for the
    // same state, asked of a caller that ignored the dark entry.
    expect(answers['Node/Move']).toBe(true);
    expect(answers['Node/Restore']).toBe(false);
    // The tree's state cannot darken a NOTE entry - the two groups ask their own question.
    expect(answers['Note/Delete']).toBe(false);
  });

  it('a live folder: the opposite, which is what makes the node `Restore` honest', () => {
    const answers = answersAfter('root-1', null, null);

    expect(answers['Node/Rename']).toBe(false);
    expect(answers['Node/Delete']).toBe(false);
    // Dark, because `handleNodeRestore` answers NOTHING for a folder that is not marked - the silent nothing that
    // 29e (A) removes rather than describes.
    expect(answers['Node/Restore']).toBe(true);
  });

  it('29a (C), both directions: EITHER note handle being deleted darkens all four note ACTION entries', () => {
    const markedRowPicked = answersAfter('root-1', markedNote(), liveNote());

    for (const label of ['Rename', 'Move', 'Save', 'Delete']) {
      expect(markedRowPicked[`Note/${label}`], `picked marked, live on screen: ${label}`).toBe(true);
    }

    const markedOnScreen = answersAfter('root-1', liveNote(), markedNote());

    for (const label of ['Rename', 'Move', 'Save', 'Delete']) {
      expect(markedOnScreen[`Note/${label}`], `picked live, marked on screen: ${label}`).toBe(true);
    }
  });

  it('29a (C) at rest: a live picked row AND a live note on screen leave all four live', () => {
    const answers = answersAfter('root-1', liveNote(), liveNote());

    for (const label of ['Rename', 'Move', 'Save', 'Delete']) {
      expect(answers[`Note/${label}`], label).toBe(false);
    }

    expect(answers['Note/Restore']).toBe(true);
  });

  it('29e (A): the note `Restore` follows the picked row ALONE, not the pair the action entries use', () => {
    // The pair (`noteActionIsBlocked`) is the rule for an action that can act on either handle. A `Restore` acts on the
    // picked row and on nothing else, so its grey-out asks about that row alone: a `Restore` drawn live over a live
    // picked row would be the silent nothing this ask exists to remove, even when a deleted note happens to be on
    // screen in the editor.
    const markedRow = answersAfter('root-1', markedNote(), liveNote());

    expect(markedRow['Note/Restore']).toBe(false);
    expect(markedRow['Note/Delete']).toBe(true);

    const liveRowMarkedOnScreen = answersAfter('root-1', liveNote(), markedNote());

    expect(liveRowMarkedOnScreen['Note/Restore']).toBe(true);
    expect(liveRowMarkedOnScreen['Note/Delete']).toBe(true);
  });

  it('a `disable` is asked when the entry is rendered, not when the model is built - one model, two answers', () => {
    // `useMenu()` builds the 27 entries ONCE (`useMenu.ts`), and a `disable` field is a thunk: the SAME built model
    // answers differently before and after a selection changes, which is why `modelItems` is still a `ref` built from
    // `menuGroups(...)` rather than a computed over the stores. `live` and `dark` below read the same `flat`.
    // (27 is the count this file carried when the row was written; the model is 28 entries since `R8.2` half 1's
    // `Export Note` joined on 2026-11-06 - re-taken in the two census rows above rather than re-typed here.)
    seedSelection('root-1', liveNote(), liveNote());

    const { flat } = flatten();

    expect(readAnswers(flat)['Note/Delete']).toBe(false);
    expect(readAnswers(flat)['Note/Restore']).toBe(true);

    seedSelection('root-1', markedNote(), liveNote());

    expect(readAnswers(flat)['Note/Delete']).toBe(true);
    expect(readAnswers(flat)['Note/Restore']).toBe(false);
  });
});
