/* ------------------------------------------------------------------ *
 * ITEM 28 (2026-10-30, docs/P5-PLAN.md section 2): the two `Properties` entries, and your answer (a) to the grey-out
 * question this stop asked - "is `Properties` dark over a deleted selection, following ask 29's grey-out family in
 * `src/features/trash/deletedSelection.ts`, or is it always live because reading a row is not an action on it?" Your
 * word: (a), always live.
 *
 * WHAT THAT MEANS IN CODE is an ABSENT `disable` field on both entries - the first row pins it in the very seeded state
 * that darkens all eleven greyed entries (the eight ask 29 named, item 26's `Node/Move`, and the two `New` entries D2
 * added on 2026-11-02), so the answer is "these two
 * are not dark", measured against "those eleven are". The second row pins the wiring: each entry calls its OWN thunk and
 * nothing else, which is what keeps the `Node` half reading the tree's handle and the `Note` half reading the note pair
 * (`src/features/browse/useBrowseComposition.ts` supplies both). The third row measures the file the two entries were
 * added to, re-taken at the item-26 stop and RE-TAKEN again on 2026-11-02 for D2's two `disable` fields.
 *
 * What is NOT pinned here is the drawing (`MenuList.vue`'s `:disable` bindings are counted in
 * `src/components/BrowseChrome.test.ts`) and what a `Properties` dialog shows - that is `src/components/PropertiesDialog.vue`'s
 * own test file and, for the screen, your browser reading, which has not been taken.
 * ------------------------------------------------------------------ */

import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

// 2026-10-30 (docs/P5-PLAN.md section 2 item 28): the two `Properties` entries this piece added live in the array file,
// and the last row of THIS file measures THAT file's length - which is what the aim of 250 lines is pinned against. The
// line moved here on the 2026-10-31 split because the row that reads it lives here.
import menuGroupsSource from './menuGroups?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';

import { GREYED_ENTRIES, flatten, installWindowStub, markedNote, seedSelection } from './menuTestFixtures';

describe('the two `Properties` entries (2026-10-30, item 28: your word "1 both", your answer (a) on the grey-out)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    installWindowStub();
  });

  it('neither entry carries a grey-out, in the very state that darkens all eleven greyed entries', () => {
    // A marked folder picked in the tree, a marked note picked in the table AND a marked note on screen: every handle
    // ask 29 (C) and (D) reads is deleted at once - and item 26's `Node/Move` is darkened by the same read. Since D2 the
    // same read darkens the two `New` entries too: the picked folder is a marked one, and a marked folder holds neither
    // a note nor a folder.
    seedSelection('folder-marked', markedNote(), markedNote());

    const { flat } = flatten();

    const dark = flat.filter((entry) => entry.disable !== undefined).map((entry) => `${entry.group}/${entry.label}`);

    // The eleven are dark - so the two below are not dark because they were left out, not because nothing is.
    expect(dark).toEqual(GREYED_ENTRIES);

    for (const [group, label] of [
      ['Node', 'Properties'],
      ['Note', 'Properties'],
    ]) {
      const entry = flat.find((item) => item.group === group && item.label === label)!;

      expect(entry, `${group}/${label} exists`).toBeDefined();
      expect(entry.disable, `${group}/${label} carries no disable field`).toBeUndefined();
      expect(entry.command, `${group}/${label} keeps its command`).not.toBeUndefined();
      expect(entry.icon, `${group}/${label} keeps its icon`).toBe('info');
      // A dark entry is still drawn with its tooltip (29c A); a live one is drawn with its tooltip for the same reason
      // walk step 22 asks: `MenuList.vue` renders one only when the field is present.
      expect(entry.tooltip.length, `${group}/${label} keeps a tooltip`).toBeGreaterThan(0);
    }
  });

  it('each entry calls its OWN thunk, once, and nothing else - the two are not one thunk wearing two labels', () => {
    for (const [group, label, handler] of [
      ['Node', 'Properties', 'nodeProperties'],
      ['Note', 'Properties', 'noteProperties'],
    ] as const) {
      const { calls, flat } = flatten();
      const entry = flat.find((item) => item.group === group && item.label === label)!;

      entry.command?.();

      expect(calls, `${group}/${label}`).toEqual([handler]);
    }
  });

  it("the file the entries were added to is MEASURED: 421 lines (RE-POINTED 2026-11-06 three times: 376 at `R8.2` half 1's move, 421 at its frontend half), 171 OVER the 250 aim, 79 short of 500", () => {
    /* The ruling of 2026-10-30 (docs/P5-PLAN.md section 3): aim under 250, allowed up to 500, a file that REACHES 500 is
       redesigned. `menuGroups.ts` crossed the aim on item 28 - it read 233 before the two entries joined - and the
       number is written as a number rather than excused: an 11-line entry and an 8-line twin into a 233-line file,
       plus four lines of re-typed header naming them, landed at 256 (6 OVER, 244 short of 500 at that stop).
       RE-POINTED the same day by item 26 (the folder move): 256 -> 287, read off `git diff HEAD --numstat` as 34
       insertions / 3 deletions - a 22-line entry (the `Move` block with its 11 comment lines), and 15 re-typed header
       lines: the model count 26 -> 27, the bullet naming where the new entry's rules live, the caller-thunk count 23 ->
       26, and the paragraph that names the entries with no other opener (`handleMoveFolder` joined that family, and for
       it the dark entry IS the whole refusal THIS file writes - the wording of 2026-10-31, which scopes it: the note
       move is refused below `menuGroups.ts` too).
       RE-POINTED 2026-11-02 by **D2** (docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense"): 287 -> 325,
       read off `git diff HEAD --numstat` as 49 insertions / 11 deletions - net 38, and where they went: 17 lines in the
       two entries (the two `disable` fields and the 15 comment lines above them, each naming its rule file and the reason
       the two answers differ) and 21 net header lines - the grey-out census 8 -> 11, "the rule a thunk answers lives in"
       ONE file and four questions becoming TWO files and SIX questions, the sentence about `Refresh` that this ruling made
       false, and the SECOND-opener list that gained `Alt+N` / `Cmd+N` on `handleNewNote`. 75 OVER the aim, 175 short of the
       redesign line - and the answer to a full file is still a smaller
       file (D20): the next entry that does not fit is a THIRD split, not an exception, and the two groups that grew are
       the ones a third split would separate.
       The count below uses `wc -l`'s convention (the split answers one MORE than `wc -l` because a final newline
       leaves an empty element), the same convention `useBrowseComposition.test.ts` names. */
    const lines = (source: string) => source.split('\n').length - 1;

    /* RE-POINTED 2026-11-06 (P8 row `R8.2` half 1, the single-note Markdown export): 325 -> 333, EIGHT lines, and not one
       of them an entry of this array. The `Edit` group's new `Export Note` entry went to
       `./menuGroupsScreenAndSession.ts` (184 lines, room to spare) for the reason this file's own header names - adding an
       entry to an over-budget file is the one thing the rule forbids - and what reached THIS file is the command that entry
       calls travelling the `sessionLogout` route: one parameter on `menuGroups`, one more line in its signature block, and
       the forwarded argument on the spread of the four moved groups. Seven more lines are the header paragraph that names
       that route and says why the flag is read below this file and not here. The 325 pin is re-taken against the same
       `wc -l` convention this row has always used.
       The next entry that does not fit is still a smaller file, not an exception (D20), and this file at 83 OVER is the
       one a third split would separate. */
    /* RE-POINTED A THIRD TIME the same day (2026-11-06, the owner's word "Put the export in the Note menu"): 333 -> 376,
       read off `git diff HEAD --numstat` as 44 insertions / 1 deletion, and this time the ENTRY itself is in this file -
       30 lines of entry and its comment block at the END of the `Note` group, 11 lines of header naming the move and the
       number, 2 lines of `import` for the flag reader the entry's own ternary asks, and the one line the spread of the
       four moved groups gave back (it no longer carries a third argument). `./menuGroupsScreenAndSession.ts` came back
       184 -> 163 lines, 34 of them gone and 13 new: the entry out, and one paragraph naming the move in its place.
       The rule this file's own header carries - split first, add after - is written as DELAYED rather than dodged: 124
       short of the redesign line is room, and the next entry that does not fit is the third split whatever group it
       belongs to. */
    /* RE-POINTED A FOURTH TIME the same day (2026-11-06, P8 row `R8.2`'S FRONTEND HALF, the owner's naming of this stop:
       "one new menu entry \"Export Folder\" LAST IN THE Node group of features/ui/menuGroups.ts with no grey-out"): 376 ->
       421, read off `git diff --numstat` as 45 insertions / 0 deletions, and where they went: 25 lines of ENTRY and its
       comment block at the END of the `Node` group (14 comment lines and the 11 lines of the flag ternary that draws the
       entry), 19 lines of header paragraph naming the group choice and the asymmetry it inherits, and ONE line of
       signature - the fifth command `menuGroups` is handed. `menuGroupsScreenAndSession.ts` did not move at all (163
       lines, the four groups the owner's entry does not touch) and `useMenu.ts` moved for its own reasons, measured in
       its own file. 421 is 171 OVER the 250 aim and 79 short of the 500 redesign line: the file still fits an entry, and
       what this stop adds to the naming is the fact that the entry it fitted is the SECOND one this file's header has
       named as the third split's candidate - the next entry that does not fit is that split, whichever group it belongs
       to, and the two groups that grew are the ones it would separate. */
    /* RE-POINTED A FIFTH TIME (2026-11-07, P8 row `R8.3` STAGE B, the owner's word "Implement the messages and add a
       language menu entry in the frontend so I can change it easily"): 421 -> 439, +18 lines, and not one entry moved.
       Where they went: 38 label / tooltip literals in the `Node` and `Note` groups replaced by `msg('menu...')` calls
       (the strings themselves moved to `src/i18n/messages.ts`, which answers the same English), 38 lines out and 38
       lines in -- so the growth is the ONE new import line plus a 17-line header paragraph naming the move. What did
       NOT change in this file: an entry, an icon, a command, a grey-out, a position, or the one read of
       `VITE_FEATURE_TREE_ZIP_EXPORT`. 439 is 189 OVER the 250 aim and 61 short of the 500 redesign line -- the file is
       nearer the third split than it was, and this stop added no entry to it. STAGE C adds an entry, in the OTHER
       file, and its number is re-taken there. */
    expect(lines(menuGroupsSource)).toBe(EXPECTED_LINES['features/ui/menuGroups.ts']);
    // 439 is OVER the 250 aim and short of the 500 redesign line; both rules now read the census value.
    expect(EXPECTED_LINES['features/ui/menuGroups.ts']).toBeGreaterThan(250);
    expect(EXPECTED_LINES['features/ui/menuGroups.ts']).toBeLessThan(500);
  });
});
