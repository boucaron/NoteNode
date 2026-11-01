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

import { GREYED_ENTRIES, flatten, installWindowStub, liveNote, markedNote, seedSelection } from './menuTestFixtures';

describe('the ask 29 grey-outs (2026-10-28)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    installWindowStub();
  });

  /** Ask the NINE thunks of a model that has ALREADY been built (eight since ask 29, the ninth since item 26). The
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

  it('exactly nine of the 27 entries carry a `disable` thunk: the eight ask 29 named, plus the new `Node/Move` (item 26)', () => {
    const greyed = flatten()
      .flat.filter((entry) => entry.disable !== undefined)
      .map((entry) => `${entry.group}/${entry.label}`);

    // RE-POINTED 2026-10-30 by item 26: 8 -> 9. The ninth is the `Node` group's `Move` entry, which reads the same
    // `folderActionBlocked` the `Rename` and `Delete` entries of that group read (your answer 6).
    expect(greyed.length).toBe(9);
    expect(greyed).toEqual(GREYED_ENTRIES);
  });

  it('the other eighteen carry no grey-out: New, Refresh, the two History, the two Properties and the eleven screen entries', () => {
    // 29d (B) reached the entries that ACT on a row. `New` creates a row rather than acting on one, `Refresh` re-reads
    // the tree, and the two `History` entries read a deleted row's saved versions - which is what the show-deleted tick
    // exists for, and the reason a marked folder is reachable at all. The two `Properties` entries joined this list on
    // 2026-10-30 by your answer (a) to item 28's question: a reader is not a write. A field that is absent means "never
    // dark", and it is pinned here as the absence rather than as a thunk that happens to answer false.
    const plain = flatten()
      .flat.filter((entry) => entry.disable === undefined)
      .map((entry) => `${entry.group}/${entry.label}`);

    expect(plain.length).toBe(18);
    expect(plain).toEqual([
      'Node/New',
      'Node/Refresh',
      'Node/History',
      'Node/Properties',
      'Note/New',
      'Note/History',
      'Note/Properties',
      'Edit/Cut Note',
      'Edit/Copy Note',
      'Edit/Paste Note',
      'View/Font Increase',
      'View/Font Decrease',
      'View/Font Defaults',
      'View/Day Mode',
      'View/Night Mode',
      'Help/Documentation',
      'Help/About',
      'Session/Log out',
    ]);
  });

  it('with nothing picked the seven ACTION entries stay live and the two `Restore` entries are dark', () => {
    // An empty selection is not a deleted row - `noteRowIsDeleted(undefined)` and `folderRowIsDeleted(null)` answer
    // false, which is the standing case the handlers already answer by opening nothing. The two `Restore` entries are
    // the mirror (29e A): with nothing picked they have nothing to bring back, and today they answer a silent nothing.
    // RE-POINTED 2026-10-30 by item 26: six ACTION entries became seven, `Node/Move` among them - with nothing picked
    // it stays live, and what it does with nothing picked (open nothing) is pinned in
    // `src/features/move/useMoveFolderDialog.test.ts`.
    const answers = answersAfter(null, null, null);

    for (const name of GREYED_ENTRIES) {
      if (name.endsWith('/Restore')) {
        expect(answers[name], name).toBe(true);
      } else {
        expect(answers[name], name).toBe(false);
      }
    }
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
    seedSelection('root-1', liveNote(), liveNote());

    const { flat } = flatten();

    expect(readAnswers(flat)['Note/Delete']).toBe(false);
    expect(readAnswers(flat)['Note/Restore']).toBe(true);

    seedSelection('root-1', markedNote(), liveNote());

    expect(readAnswers(flat)['Note/Delete']).toBe(true);
    expect(readAnswers(flat)['Note/Restore']).toBe(false);
  });
});
