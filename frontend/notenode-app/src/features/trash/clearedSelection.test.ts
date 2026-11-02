import { describe, expect, it } from 'vitest';

import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';
import type { AppTreeNode, TreeIndex } from '../../models/TreeNode';

import notesPanelSource from '../../components/NotesPanel.vue?raw';
// P5.2 row 1 pin 3 (2026-11-02): the folder half of this rule is printed by the TREE panel, so its file is read the
// same way - as text, for counts of the one file that draws the line.
import treePanelSource from '../../components/TreePanel.vue?raw';
// The tree index this file's folder questions are asked about is built the way the store builds it, not by hand.
import { buildTree } from '../tree/treeOps';

import {
  folderSelectionClearedSentence,
  folderSelectionIsHidden,
  markingClearsThePick,
  markingClearsTheTarget,
  noteSelectionClearedSentence,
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
 * THE HALF PIN 2 NAMED AND DID NOT BUILD, now built by PIN 3 in this same file (2026-11-02): `treeStore.selectedKey`
 * used to survive a folder leaving the tree in exactly the shape the 2026-10-31 tab read - `src/stores/treeStore.ts`'s
 * `loadTree` header said selection is left alone, and only `removeNode` cleared the key. Pin 3 rides that half (it is
 * the pin that already reaches `treeStore`'s two keys), so `folderSelectionIsHidden`, `markingClearsTheTarget` and
 * `folderSelectionClearedSentence` sit beside their note twins here rather than in a second file: one rule, two tables,
 * one account (decision D26 rule 2). What is NOT the same for the two tables, and is pinned separately below: a marked
 * folder that is STILL IN THE MODEL keeps its pick (your word of 2026-10-27, and the state the folder `Restore` entry
 * reads), while the notes table's pick is cleared on every load by D-8.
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
    // RE-POINTED 2026-11-02 by pin 3, which added three more sentences to this file rather than a third spelling of
    // these three: the check now runs over the words of BOTH tables.
    for (const sentence of [
      noteSelectionClearedSentence('marked'),
      noteSelectionClearedSentence('hidden'),
      noteSelectionClearedSentence(''),
      folderSelectionClearedSentence('marked'),
      folderSelectionClearedSentence('hidden'),
      folderSelectionClearedSentence(''),
    ]) {
      expect(sentence).toMatch(/^[\x20-\x7E]*$/);
    }
  });
});

/* ------------------------------------------------------------------ *
 * PIN 3 (2026-11-02): the FOLDER half of the same rule - same two reasons, the other table.
 * ------------------------------------------------------------------ */

const folderRecord = (id: string, active: boolean): NoteNode => ({
  id,
  name: `Folder ${id}`,
  parentId: null,
  createDate: null,
  active,
  revision: 0,
});

/** A real index, built the way `src/stores/treeStore.ts` builds it (`treeOps.buildTree` over the records
 *  `useTrashPanel.ts`'s `folderRecords()` hands it). Hand-built node objects would let this file answer its own
 *  question wrongly and still look green. */
const indexOf = (...rows: NoteNode[]): TreeIndex => buildTree(rows).index;

const folderIn = (index: TreeIndex, key: string): AppTreeNode => index[key]!;

const liveRoot = folderRecord('root-1', true);
const markedRoot = folderRecord('marked-1', false);

describe('folderSelectionIsHidden - a model was adopted, and the marked folder this tree was picking is not in it', () => {
  it('answers false when the tree holds no pick, so a sidebar with nothing selected is never announced', () => {
    // `treeStore.selectedNode` answers exactly this shape for a null key or a key the index does not have.
    expect(folderSelectionIsHidden(null, indexOf(liveRoot))).toBe(false);
    expect(folderSelectionIsHidden(undefined, indexOf(liveRoot, markedRoot))).toBe(false);
  });

  it('answers false while the picked folder IS in the model being adopted - your word of 2026-10-27, kept whole', () => {
    /* A marked folder the folders tick keeps on screen keeps its pick, and that is not an accident this file could
       write away: it is the state the `Restore` menu entry reads (`../trash/useTrashPanel.ts`'s `handleNodeRestore`,
       guarded by its own `isDeletedFolder`), and `treeStore.markNodeInactive`'s header says the marking "keeps the
       selection that was on it". This rule is about a folder that LEFT the model, not about a folder that is marked.
       And the match is on the KEY: a rebuilt model holds FRESH objects for the same keys (that is what `buildTree`
       does on every load), so a check on object identity would answer "it left" on every single re-read. */
    const picked = folderIn(indexOf(liveRoot, markedRoot), 'marked-1');
    const modelOnShow = indexOf(liveRoot, markedRoot);

    expect(modelOnShow['marked-1']).not.toBe(picked);
    expect(folderSelectionIsHidden(picked, modelOnShow)).toBe(false);
  });

  it('answers true for a MARKED picked folder the new model does not hold - the tick-off shape', () => {
    // Two ways to reach it, both real: the folders tick went off (`folderRecords()` hands the active walk only), or a
    // load answered without this folder at all. One rule, one reason name.
    const picked = folderIn(indexOf(liveRoot, markedRoot), 'marked-1');

    expect(folderSelectionIsHidden(picked, indexOf(liveRoot))).toBe(true);
    expect(folderSelectionIsHidden(picked, indexOf())).toBe(true);
  });

  it('answers false for a LIVE folder the new model does not hold - the silent half pin 2 wrote, kept', () => {
    // `loadTree` has always left a stale key behind for this case and the key answers nothing either way; pin 3 makes
    // the KEY go too, but a folder the delete never marked earns no sentence, exactly as a live note leaving the rows
    // earns none.
    const picked = folderIn(indexOf(liveRoot), 'root-1');

    expect(folderSelectionIsHidden(picked, indexOf())).toBe(false);
  });
});

describe('markingClearsTheTarget - this store is marking the very folder a Move dialog is holding as its destination', () => {
  it('answers true when the key being marked IS the target, whichever flag the client copy carries', () => {
    const index = indexOf(liveRoot);

    expect(markingClearsTheTarget(folderIn(index, 'root-1'), 'root-1')).toBe(true);
  });

  it('answers false when a DIFFERENT folder is marked, so a target beside the marking survives it', () => {
    const index = indexOf(liveRoot, markedRoot);

    expect(markingClearsTheTarget(folderIn(index, 'root-1'), 'marked-1')).toBe(false);
  });

  it('answers false when no target is held, and for a marking that named no folder', () => {
    expect(markingClearsTheTarget(null, 'root-1')).toBe(false);
    expect(markingClearsTheTarget(undefined, 'root-1')).toBe(false);
  });
});

describe('folderSelectionClearedSentence - the folder twin of the same wording, said once', () => {
  it('names the marking case: the picked folder was deleted and left this tree', () => {
    expect(folderSelectionClearedSentence('marked')).toBe(
      'Selection cleared: the folder you picked was deleted and left this tree.',
    );
  });

  it('names the hidden case: the picked folder is deleted and this tree is not holding it', () => {
    expect(folderSelectionClearedSentence('hidden')).toBe(
      'Selection cleared: the folder you picked is deleted and is not on show in this tree.',
    );
  });

  it('answers the empty string for no clearing, which is what keeps the panel line absent', () => {
    expect(folderSelectionClearedSentence('')).toBe('');
    expect(folderSelectionClearedSentence('')).not.toBe(folderSelectionClearedSentence('marked'));
  });

  it('says the folder and nothing above it - no parent, no ancestor, no second spelling of "deleted"', () => {
    // Your ruling of 2026-10-27, carried by `./trashLabels.ts` and by the two move refusals: a row's own state is the
    // only thing reasoned about. These sentences name the folder and where its row went, and nothing else.
    for (const sentence of [folderSelectionClearedSentence('marked'), folderSelectionClearedSentence('hidden')]) {
      expect(sentence.toLowerCase()).toContain('folder');

      for (const needle of ['parent', 'ancestor', 'under a deleted', 'note']) {
        expect(sentence.toLowerCase()).not.toContain(needle);
      }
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

/* ------------------------------------------------------------------ *
 * PIN 3 (2026-11-02): the TREE panel, pinned as COUNTS of the one file that draws it - the same shape pin 2 pinned
 * for `NotesPanel.vue`. `environment: 'node'`: no component is mounted here, so what this can prove is that the line
 * exists once, that its words come from this file and its fact from the store, and that the panel writes no copy of
 * either. Whether the line READS WELL under the tree is `docs/P5.2-PLAN.md` section 10's reading C, the owner's tab.
 * ------------------------------------------------------------------ */

describe('TreePanel.vue draws the folder line, and invents neither the fact nor the wording', () => {
  /* A `<template> ... </template>` SLICE, cut at the LAST closing tag: `TreePanel.vue` carries an inner
     `<template v-slot:default-header>` for the row marking, and G50 applies twice over - the panel's comments NAME
     attributes (`expand-separator`, the removed `Restore` button) without drawing them, so a whole-file count of a
     markup needle reads the prose about the markup and not the markup. */
  const markup = treePanelSource
    .slice(treePanelSource.indexOf('<template>'), treePanelSource.lastIndexOf('</template>'))
    .replace(/<!--[\s\S]*?-->/g, '');
  const count = (needle: string) => markup.split(needle).length - 1;
  const countWhole = (needle: string) => treePanelSource.split(needle).length - 1;

  it('ONE line, drawn only when there is a reason to say something', () => {
    expect(count('<div v-if="selectionClearedSentence"')).toBe(1);
    expect(count('{{ selectionClearedSentence }}')).toBe(1);
  });

  it('the line is drawn under the tree and above the tick row, in the caption voice the panel already uses', () => {
    // The position is the notes panel's own shape (under the rows, above the tick), pinned as an ORDER rather than a
    // guess: the q-tree closes, the line, then the row that holds `Show deleted` and `History`.
    const afterTree = markup.indexOf('</q-tree>');
    const lineAt = markup.indexOf('<div v-if="selectionClearedSentence"');
    const tickRowAt = markup.indexOf('<div class="q-mt-xs">');

    expect(afterTree).toBeGreaterThan(-1);
    expect(lineAt).toBeGreaterThan(afterTree);
    expect(tickRowAt).toBeGreaterThan(lineAt);
    expect(count('class="q-mt-xs text-caption text-grey-8"')).toBe(1);
  });

  it('it reads the name the tree store owns and the words this file owns, and prints neither twice (G48)', () => {
    expect(countWhole("import { folderSelectionClearedSentence } from '../features/trash/clearedSelection';")).toBe(1);
    expect(countWhole('const { selectionClearedReason } = storeToRefs(treeStore);')).toBe(1);
    // The line answers "why does this tree hold no pick", so it is silent while a pick exists - read off the ONE key
    // the layouts already hand this panel, not a copy of it.
    expect(
      countWhole(
        "return props.selectedKey !== null ? '' : folderSelectionClearedSentence(selectionClearedReason.value);",
      ),
    ).toBe(1);
    expect(countWhole('Selection cleared')).toBe(0);
    expect(countWhole('text-caption text-negative')).toBe(0);
  });
});
