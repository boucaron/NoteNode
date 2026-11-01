import { describe, expect, it } from 'vitest';

import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';
import type { AppTreeNode } from '../../models/TreeNode';

import { folderRowIsDeleted, noteActionIsBlocked, noteRowIsDeleted } from './deletedSelection';

/*
 * ASK 29 (given 2026-10-28): the tests for the ONE account of "is the row this action would act on one the delete
 * marked?". Your words were "If a note is deleted, click on delete should not raise the confirmation dialog ... just
 * disable the menu entry, and same job for the node delete menu entry", and your five rulings are what this file
 * pins: 29a choice (C) - a note action is blocked when the picked row OR the note on screen is deleted; 29b (A) - the
 * hotkey follows; 29c (A) - disabled and still present; 29d (B) - the whole set of note entries, not only `Delete`;
 * 29e (A) - the two `Restore` entries are the mirror.
 *
 * WHAT THIS FILE CAN AND CANNOT PROVE. It is a pure-function file under `environment: 'node'`: no component is
 * mounted, no `q-item` is drawn, no browser is opened and no claim about what a screen looks like is made here. The
 * grey-out's visible half is `MenuList.vue`'s binding to Quasar's own `q-item` disable and it is pinned as source
 * shape in `src/features/ui/useMenuGreyouts.test.ts` (which thunks each entry carries and what they answer over a seeded
 * selection - that file is the grey-out half of the `useMenu.test.ts` split of 2026-10-31, its 757 lines divided along
 * the three questions the one file held) plus `src/components/MenuList.vue`'s tags counted in
 * `src/components/BrowseChrome.test.ts`; what the
 * greying LOOKS like is a browser reading, which is yours and has not been taken.
 */

function note(id: string, active: boolean): Note {
  return { id, title: `Note ${id}`, content: `body of ${id}`, createDate: null, active, revision: 0 };
}

function folder(key: string, active: boolean): AppTreeNode {
  const data: NoteNode = { id: key, name: `Folder ${key}`, parentId: null, createDate: null, active, revision: 0 };

  return { key, label: `Folder ${key}`, data, parentId: null, children: [] };
}

describe('noteRowIsDeleted - the flag, read once, and nothing else', () => {
  it('answers true only for a row the delete marked', () => {
    expect(noteRowIsDeleted(note('live', true))).toBe(false);
    expect(noteRowIsDeleted(note('marked', false))).toBe(true);
  });

  it('answers false for "no row", which is a different case from a deleted row', () => {
    // `undefined` is what `notesStore.selected[0]` answers for an empty selection under `noUncheckedIndexedAccess`,
    // and `null` is what `editorStore.currentNote` answers for a note that is not on screen. Neither is deleted.
    expect(noteRowIsDeleted(undefined)).toBe(false);
    expect(noteRowIsDeleted(null)).toBe(false);
  });

  it('reads the row flag and NOTHING else - no reasoning about the folder above the row', () => {
    // Your word of 2026-10-27, unchanged: "it is not a problem active = true, the note or the node is not deleted, if
    // active = false it is soft deleted and that's it". A row with no parent id at all answers the same way.
    const orphans: Note[] = [
      { id: 'orphan-live', title: 'No parent', content: '', createDate: null, active: true, revision: 0 },
      { id: 'orphan-marked', title: 'No parent', content: '', createDate: null, active: false, revision: 0 },
    ];

    expect(noteRowIsDeleted(orphans[0])).toBe(false);
    expect(noteRowIsDeleted(orphans[1])).toBe(true);
  });
});

describe('folderRowIsDeleted - the same flag on the backend row a tree node carries', () => {
  it('answers true only for a marked folder', () => {
    expect(folderRowIsDeleted(folder('live', true))).toBe(false);
    expect(folderRowIsDeleted(folder('marked', false))).toBe(true);
  });

  it('answers false for null and for a key the tree does not have', () => {
    // `treeStore.selectedNode` is a getter that answers `null` for no selection or a key that left the tree, and an
    // index read is `undefined` for a key the index has lost. Neither is a deleted folder.
    expect(folderRowIsDeleted(null)).toBe(false);
    expect(folderRowIsDeleted(undefined)).toBe(false);
  });
});

describe('noteActionIsBlocked - the 29a (C) ruling: EITHER handle being deleted blocks the action', () => {
  it('blocks on the picked row alone, on the note on screen alone, and on both', () => {
    const live = note('live', true);
    const marked = note('marked', false);

    expect(noteActionIsBlocked(marked, live)).toBe(true);
    expect(noteActionIsBlocked(live, marked)).toBe(true);
    expect(noteActionIsBlocked(marked, marked)).toBe(true);
  });

  it('does not block when both handles are live, and does not block on nothing at all', () => {
    const live = note('live', true);

    expect(noteActionIsBlocked(live, live)).toBe(false);
    expect(noteActionIsBlocked(undefined, null)).toBe(false);
    expect(noteActionIsBlocked(undefined, live)).toBe(false);
    expect(noteActionIsBlocked(live, null)).toBe(false);
  });

  it('proves the disagreement this ruling exists for: a marked row picked while a LIVE note is on screen', () => {
    // The shape the two handles can actually reach: a note is deleted with the show-deleted tick on, its row stays in
    // the table marked `Deleted`, and then another live row is clicked. `handleDeleteNote` acts on the note on
    // screen; the table shows the marked row. Your ruling is that the note-side entries go dark either way.
    const markedRow = note('marked-row', false);
    const liveOnScreen = note('live-on-screen', true);

    expect(noteRowIsDeleted(liveOnScreen)).toBe(false);
    expect(noteRowIsDeleted(markedRow)).toBe(true);
    expect(noteActionIsBlocked(markedRow, liveOnScreen)).toBe(true);
  });

  it('and the other direction: a live picked row cannot un-mark a deleted note that is on screen', () => {
    const liveRow = note('live-row', true);
    const markedOnScreen = note('marked-on-screen', false);

    expect(noteActionIsBlocked(liveRow, markedOnScreen)).toBe(true);
  });
});
