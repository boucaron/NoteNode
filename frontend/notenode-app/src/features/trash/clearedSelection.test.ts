import { describe, expect, it } from 'vitest';

import type { Note } from '../../models/Note';

import notesPanelSource from '../../components/NotesPanel.vue?raw';

import {
  noteSelectionClearedSentence,
  markingClearsThePick,
  noteSelectionIsHidden,
  type ClearedSelectionReason,
} from './clearedSelection';

/*
 * P5.2 ROW 1 PIN 2 (2026-11-02, docs/P5.2-PLAN.md section 10 item 2, under ASK 1's ruling of the same day): a selection
 * may not survive its own row being hidden or marked - it clears, and the panel says so.
 *
 * WHERE THE DEFECT WAS MEASURED, so this file is not a guess about one. docs/P5-ITEM26-STOP-20261031-1640.md finding 3
 * read it live in a browser tab: "A selection survives its row being hidden: after tick-off/tick-on, deletedchild came
 * back already selected without being re-tapped - a menu can act on a selection that is not on screen." That stop wrote it
 * into docs/P5-PLAN.md section 5 as a CANDIDATE DEFECT with its two possible shapes spelled out and the ruling it needs
 * named; ASK 1 closed it as a ruling on 2026-11-02 and ASK 2 (a) made it this pin. The note-side half is what this file
 * pins, and `noteActionIsBlocked` (./deletedSelection.ts:49) already answers its blocking half: what was owed is the
 * CLEARING and the SAYING. `notesStore.selected` is the pick every note entry reads - `src/features/ui/useMenu.ts`'s
 * `noteRestoreBlocked`, `src/features/browse/useBrowseComposition.ts`'s `noteProperties` - and a pick naming a row the
 * table is not rendering is a pick the table cannot even tick.
 *
 * WHAT THIS FILE CAN AND CANNOT PROVE. `environment: 'node'`: no component is mounted, no `q-table` is drawn, no
 * browser is opened. The rule is pinned as data (which transition answers which reason, which sentence a reason sounds
 * like) and the panel half is pinned as COUNTS OF THE ONE FILE THAT RENDERS IT, the way P5.2 pin 1 pinned its column
 * and its caption line. Whether that line READS WELL under this table - where it sits, how big, whether it belongs
 * beside the tick and the History button at all - is reading C of docs/P5.2-PLAN.md section 10, the owner's tab and not
 * a row of mine.
 *
 * THE HALF THIS FILE DOES NOT TOUCH, named rather than skipped: `treeStore.selectedKey` survives a folder leaving the
 * tree in exactly the shape the 2026-10-31 tab read - `src/stores/treeStore.ts`'s `loadTree` header says selection is
 * left alone, and only `removeNode` clears the key. That is the folder side of this same rule, and it rides with pin 3,
 * the pin that already reaches `treeStore`'s two keys. Named here so the next reader does not have to re-find it.
 */

function note(id: string, active: boolean): Note {
  return { id, title: `Note ${id}`, content: `body of ${id}`, createDate: null, active, revision: 0 };
}

const marked = note('marked', false);
const live = note('live', true);
const another = note('another', true);

describe('noteSelectionIsHidden - a load replaced the rows, and the marked row this table was picking is not in them', () => {
  it('answers false when the table holds no pick, so an empty table is never announced', () => {
    // `notesStore.selected[0]` under `noUncheckedIndexedAccess` is the shape every caller of this reads.
    expect(noteSelectionIsHidden(undefined, [])).toBe(false);
    expect(noteSelectionIsHidden(undefined, [marked])).toBe(false);
  });

  it('answers false while the picked row is STILL ON SHOW - the ruling of 2026-10-27 is what this answers', () => {
    // Your word of 2026-10-27, carried in `src/features/note/useNoteNewAndDeleteDialogs.ts` and in
    // `src/components/NotesPanel.vue`: "if 'Show deleted' is selected and you delete a note or a node, it is not shown
    // while it should be shown". A marked row the tick keeps on the table keeps its pick too - that is what makes the
    // `Restore` menu entry one click instead of a reload and a hunt. This rule is about a row that LEFT, not about a
    // row that is marked.
    expect(noteSelectionIsHidden(marked, [live, marked, another])).toBe(false);
    expect(noteSelectionIsHidden(marked, [marked])).toBe(false);
  });

  it('matches the row by its KEY, not by object identity - the fact D-2 and probe case D lean on', () => {
    // `src/features/trash/useReReadAfterMarking.ts` hands the table FRESH row objects for the same ids, and
    // `src/stores/notesStore.test.ts` pins that a different object with the same id is the row QTable marks. A pick
    // whose id is in the new list has not lost its row, whatever object it happens to hold.
    const freshObjectWithTheSameId = note('marked', false);

    expect(freshObjectWithTheSameId).not.toBe(marked);
    expect(noteSelectionIsHidden(marked, [freshObjectWithTheSameId])).toBe(false);
  });

  it('answers true for a MARKED picked row the new list does not hold - the "hidden" half of the pin', () => {
    // Three ways to reach it, one rule: the notes tick went off (the marked row stops being part of the page), a page
    // moved (the row is on another page), or another folder was picked (the row belongs to the folder that closed).
    expect(noteSelectionIsHidden(marked, [live, another])).toBe(true);
    expect(noteSelectionIsHidden(marked, [])).toBe(true);
  });

  it('answers false for a LIVE row leaving - the silent clear `applyLoadedNotes` has always made stays silent', () => {
    // D-8 (docs/P4-PLAN.md, `P4.3b`): `applyLoadedNotes` clearing the selection is load-bearing, and picking another
    // folder or turning a page has always dropped a live pick with no word about it. ASK 1's ruling is about A MARKED
    // ROW saying what it is; a live row that left with the list is not one the delete marked, and it earns no sentence.
    expect(noteSelectionIsHidden(live, [another])).toBe(false);
    expect(noteSelectionIsHidden(live, [])).toBe(false);
  });
});

describe('markingClearsThePick - this store is removing the very row the pick names', () => {
  it('answers true when the row leaving is the picked row, whichever flag it carries in the client copy', () => {
    // `removeRow` is the tick-OFF answer of `confirmDeleteNote`, called AFTER `NoteService.deleteNote` answered, so the
    // row it splices IS a row the delete just marked - and the client copy of it still reads `active: true`, because
    // this answer removes the row instead of patching it. Reading the flag here would answer the wrong question, which
    // is why this half asks the ids and not the flag.
    expect(markingClearsThePick(live, 'live')).toBe(true);
    expect(markingClearsThePick(marked, 'marked')).toBe(true);
  });

  it('answers false when a DIFFERENT row leaves, so another row is never un-picked by a delete beside it', () => {
    expect(markingClearsThePick(live, 'another')).toBe(false);
    expect(markingClearsThePick(marked, 'another')).toBe(false);
  });

  it('answers false when nothing is picked, and for an id that named no row at all', () => {
    expect(markingClearsThePick(undefined, 'live')).toBe(false);
    expect(markingClearsThePick(live, null)).toBe(false);
  });
});

describe('noteSelectionClearedSentence - the one wording, said once', () => {
  it('names the marking case: the row left because this store marked it out of the table', () => {
    expect(noteSelectionClearedSentence('marked')).toBe(
      'Selection cleared: the note you picked was deleted and left this table.',
    );
  });

  it('names the hidden case: the row is deleted and this table is not holding it', () => {
    expect(noteSelectionClearedSentence('hidden')).toBe(
      'Selection cleared: the note you picked is deleted and is not on show in this table.',
    );
  });

  it('answers the empty string for no clearing, which is what keeps the panel line absent', () => {
    expect(noteSelectionClearedSentence('')).toBe('');
  });

  it('says nothing that is not the row state: no folder above the row, no word for a live row', () => {
    // `./trashLabels.ts` and `../history/historyActiveWords.ts` read the row's own flag and nothing else; this file
    // does the same, and the sentences above name only the note and where its row is.
    const sentences = [noteSelectionClearedSentence('marked'), noteSelectionClearedSentence('hidden')];

    for (const needle of ['folder', 'parent', 'deleted folder', 'Under a deleted']) {
      for (const sentence of sentences) {
        expect(sentence.toLowerCase()).not.toContain(needle);
      }
    }
  });

  it("is ASCII only - the owner's standing writing rule of 2026-11-02, 'Use numbers and not utf-8 characters'", () => {
    for (const sentence of [
      noteSelectionClearedSentence('marked'),
      noteSelectionClearedSentence('hidden'),
      noteSelectionClearedSentence(''),
    ]) {
      expect(sentence).toMatch(/^[\x20-\x7E]*$/);
    }
  });
});

describe('the reason is a name of this file, and the panel prints it without writing words of its own', () => {
  const count = (source: string, needle: string) => source.split(needle).length - 1;
  // Named constants, not an index read: `noUncheckedIndexedAccess` makes `reasons[0]` a union with `undefined`, and a
  // test that passes `undefined` to a function it is pinning would be pinning nothing.
  const hiddenReason: ClearedSelectionReason = 'hidden';
  const markingReason: ClearedSelectionReason = 'marked';

  it('the two reasons are the two ways the pin names, and each answers its own sentence', () => {
    expect([hiddenReason, markingReason]).toEqual(['hidden', 'marked']);
    expect(noteSelectionClearedSentence(hiddenReason)).not.toBe('');
    expect(noteSelectionClearedSentence(markingReason)).not.toBe('');
    expect(noteSelectionClearedSentence(hiddenReason)).not.toBe(noteSelectionClearedSentence(markingReason));
  });

  it('NotesPanel.vue draws ONE line, and only when there is a reason to say something', () => {
    expect(count(notesPanelSource, '<div v-if="selectionClearedSentence"')).toBe(1);
    expect(count(notesPanelSource, '{{ selectionClearedSentence }}')).toBe(1);
  });

  it('the panel reads the name its store owns and the words this file owns, and invents neither', () => {
    expect(
      count(notesPanelSource, "import { noteSelectionClearedSentence } from '../features/trash/clearedSelection';"),
    ).toBe(1);
    expect(count(notesPanelSource, 'const { selectionClearedReason } = storeToRefs(notesStore);')).toBe(1);
    // The line answers "why is nothing picked", so it is silent while the table holds a pick - read off the array the
    // composition already hands this panel, not a copy of it.
    expect(
      count(
        notesPanelSource,
        "return picked.length > 0 ? '' : noteSelectionClearedSentence(selectionClearedReason.value);",
      ),
    ).toBe(1);
    // G48: the wording is not spelled a second time where it is printed.
    expect(count(notesPanelSource, 'Selection cleared')).toBe(0);
  });

  it('the caption class ask 27 took out of this panel for a REFUSAL sentence stays out', () => {
    // The needle `src/components/RestoreRefusalDialog.test.ts` counts as gone. This notice is a different thing, and it
    // does not ride on that class to get drawn.
    expect(count(notesPanelSource, 'text-caption text-negative')).toBe(0);
  });
});
