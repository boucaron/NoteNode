import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { useMoveFolderDialog } from './useMoveFolderDialog';
import { useTreeStore } from '../../stores/treeStore';
import type { NoteNode } from '../../models/NoteNode';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';

// Vite `?raw` (the `src/api/client.test.ts` pattern): a line budget is a claim about source text.
import ownerSource from './useMoveFolderDialog?raw';
import dialogSource from './MoveFolderDialog.vue?raw';

/*
 * ITEM 26 (2026-10-30, docs/P5-PLAN.md section 2, opened on your word "Start the folder move"): the browser half of the
 * FOLDER move, driven.
 *
 * Why a test at all, said the way every other owner of this tree says it: a dialog half like this is invisible to the
 * four gates. Typecheck, lint, build and format:check all stay green if the `Move` menu entry opens nothing, if the
 * folder move borrows the note move's pick and inherits last week's target, if the counter the row carries is left
 * behind by a successful write (which makes the row refuse its OWN next rename), if the tree is re-read before the
 * write answers, or if a refusal is shown as "a network error" instead of the sentence the backend wrote.
 *
 * WHAT IS REAL HERE and what is stubbed. The tree store is the real one (`../../stores/treeStore.ts` - the one model
 * both move dialogs and the sidebar read, D-1), so a row this test patches is a row the index and the rendered tree
 * share. The only stub is the request: `vi.mock` stands in for `../../api/endpoints/nodeService`, so no axios is pulled
 * into a test outside `src/api` (gotcha G36) and the address itself is proven where it is proven -
 * `src/api/client.test.ts`. The re-read is a recorded THUNK, not the real `handleRefresh`: what this file can prove is
 * that the owner asks for the re-read, and when, not what `./useBrowseTreeWiring.ts` does when it is asked (that half is
 * pinned in `../browse/useBrowseTreeWiring.test.ts`).
 *
 * WHAT THIS FILE DOES NOT DECIDE. The five refusals - the loop, either marked side, a root, a stale counter, a counter
 * that is named but has moved on - belong to `backend/.../service/NoteNodeMoveService.java` and to your rulings 2, 3, 5,
 * 6 and 7 and your word of 2026-10-30 on the root. No loop check, no marked check over the folder being MOVED and no
 * root check is written in this file because none is written in the owner under test: your word of 2026-10-27 on the
 * marked folders of `MoveNoteDialog.vue` put the guard with the owner of the rule, and the sentences below are the ones
 * that service writes, quoted from it, so the test pins that the refusal the user reads is the refusal the server wrote
 * and not a paraphrase of it. THE ONE THING THIS HALF DOES DECIDE is your word of 2026-10-30 on item 26's third open
 * question - a folder the delete has marked is not pickable as a DESTINATION - because that is a ruling about the pick,
 * and the pick has an owner (`onMoveFolderTargetSelect`).
 *
 * THE RUNG (gotcha G46): this is a behaviour test over the real store with a stubbed request. What the dialog LOOKS
 * like, what `q-tree` draws, what a greyed menu entry looks like and what the moved folder looks like in the sidebar
 * after the re-read are browser readings, and they are yours (section 3).
 */

/* ------------------------------------------------------------------ *
 * The request, stubbed (never axios - see the header).
 * ------------------------------------------------------------------ */

const nodeServiceMock = vi.hoisted(() => ({
  moveFolder: vi.fn(),
}));

vi.mock('../../api/endpoints/nodeService', () => ({ NodeService: nodeServiceMock }));

/* ------------------------------------------------------------------ *
 * Fixtures.
 * ------------------------------------------------------------------ */

/** Four folders, the shape both walks answer: two roots, one child of `root-1`, and one root the delete marked - the row
 *  the show-deleted tick puts in the tree, and the row your answers 5 and 6 are about. `child-1` starts at counter 3 so
 *  "the counter the row carries" is a number a test can tell apart from 0 and from the answer's number. */
const folderRecords = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 3 },
  { id: 'other-1', name: 'Archive', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'marked-1', name: 'Old draft', parentId: null, createDate: null, active: false, revision: 7 },
];

/** THE FIVE SENTENCES the backend answers for a refused move, quoted from
 *  `backend/.../service/NoteNodeMoveService.java` (your rulings 2, 5 and 6, your word of 2026-10-30 on the root, both of
 *  item 26's refusals written in that file) and from `backend/.../service/RevisionGuard.java`, whose folder/move pair
 *  builds the last one. They are pinned here as the strings the dialog must show, so a re-wording on either side of the
 *  pair reaches this test as a red. Each sentence carries the identifier of the row THIS SUITE names in that case: the
 *  `MARKED_TARGET_SENTENCE` and the `ROOT_SENTENCE` name `other-1`, because those two rows pick `other-1` - a live
 *  target, and a root. */
const LOOP_SENTENCE =
  'A folder cannot be moved into itself or into one of its own folders:' +
  ' that move would close a loop the tree cannot be read past.';
const MARKED_MOVED_SENTENCE = 'This folder is deleted and cannot be moved: bring it back first (folder ID child-1).';
const MARKED_TARGET_SENTENCE =
  'This folder cannot be moved into a deleted folder (folder ID other-1):' +
  ' restore that folder first, or choose another one.';
const ROOT_SENTENCE =
  'This folder is a root of the tree and cannot be moved: a root stays at the top level (folder ID ';
const STALE_SENTENCE = 'This folder has been changed by someone else since it was last seen: the move was refused.';

/** Every `alert()` this owner raises is recorded rather than reaching a console the harness has none of
 *  (`vitest.config.ts` runs `environment: 'node'`, where `alert` does not exist at all). */
let alertsRecorded: string[] = [];

/* ------------------------------------------------------------------ *
 * The harness.
 * ------------------------------------------------------------------ */

interface Harness {
  move: ReturnType<typeof useMoveFolderDialog>;
  treeStore: ReturnType<typeof useTreeStore>;
  networkErrors: string[];
  /** The re-read, recorded as the thunk it is. `order` is shared with the request stub below on purpose: one array
   *  answers "write first, then re-read" and "never re-read a refusal" as the SAME list of words. */
  order: string[];
  alerts: string[];
  /** The row the tree holds for the folder this test moves, read out of the index - the object the sidebar renders. */
  movedRow(): NoteNode;
  /** Replace the success stub with a REFUSAL that records its own arrival in `order`, so "the write was attempted and
   *  the tree was NOT re-read" is one list rather than an inference. Set it after the harness exists: the harness
   *  installs the success implementation, and a stub set before it is overwritten by it. */
  refuseWith(error: unknown): void;
  /** Replace the success stub with the NOTHING-WRITTEN answer - the 204 of your word of 2026-10-30, answer (b) - and
   *  record its arrival in `order` the way `refuseWith` does. `body` is the two shapes a 204 actually arrives as: no
   *  parsed body at all (`undefined`, what axios gives for 204 with no body) or an empty string. Set it after the
   *  harness exists, for the same reason as `refuseWith`: a stub set before it is overwritten by the success stub. */
  answerNothingWritten(body?: unknown): void;
}

const makeHarness = (options: { selectNode?: string | null } = {}): Harness => {
  const treeStore = useTreeStore();
  const order: string[] = [];
  const networkErrors: string[] = [];

  treeStore.loadTree(folderRecords());
  treeStore.selectNodeKey(options.selectNode === undefined ? 'child-1' : options.selectNode);

  const move = useMoveFolderDialog({
    treeStore,
    showNetworkError: (message) => {
      networkErrors.push(message);
    },
    reloadTree: () => {
      order.push('reloadTree');
    },
  });

  // The request stub records its own arrival in the same array `reloadTree` writes to.
  nodeServiceMock.moveFolder.mockImplementation(async () => {
    order.push('moveFolder');

    return {
      id: 'child-1',
      name: 'Deep reports',
      parentId: 'other-1',
      createDate: null,
      active: true,
      revision: 4,
      lastChangedBy: 'notenodedemo',
      lastChangedAt: '2026-10-30T22:10:00.000000Z',
    };
  });

  return {
    move,
    treeStore,
    networkErrors,
    order,
    alerts: alertsRecorded,
    movedRow: () => treeStore.index['child-1']!.data,
    refuseWith: (error: unknown) => {
      nodeServiceMock.moveFolder.mockImplementation(async () => {
        order.push('moveFolder');

        throw error;
      });
    },
    answerNothingWritten: (body: unknown = undefined) => {
      nodeServiceMock.moveFolder.mockImplementation(async () => {
        order.push('moveFolder');

        return body;
      });
    },
  };
};

beforeEach(() => {
  setActivePinia(createPinia());
  alertsRecorded = [];
  vi.stubGlobal('alert', (message: string) => {
    alertsRecorded.push(message);
  });

  nodeServiceMock.moveFolder.mockReset();

  // The moved handlers log the way the other owners of this tree do; silence it so the run output stays readable.
  // Tests that assert a diagnostic re-spy the same method.
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/* ------------------------------------------------------------------ *
 * The opener.
 * ------------------------------------------------------------------ */

describe('the folder move opener (item 26: your answer 4 put it in a file of its own)', () => {
  it('opens for the folder the tree has picked, and for nothing else', () => {
    const h = makeHarness({ selectNode: 'other-1' });

    h.move.handleMoveFolder();

    expect(h.move.moveFolderDialogVisible.value).toBe(true);
  });

  it('with nothing picked it opens nothing - no dialog, no request, no re-read', () => {
    const h = makeHarness({ selectNode: null });

    h.move.handleMoveFolder();

    expect(h.move.moveFolderDialogVisible.value).toBe(false);
    expect(nodeServiceMock.moveFolder).not.toHaveBeenCalled();
    expect(h.order).toEqual([]);
  });

  it('a picked key that is no longer in the tree opens nothing either (the opener reads the index, not a key)', () => {
    const h = makeHarness({ selectNode: 'gone-1' });

    h.move.handleMoveFolder();

    expect(h.treeStore.selectedNode).toBe(null);
    expect(h.move.moveFolderDialogVisible.value).toBe(false);
  });

  it('opening asks nothing of the backend: the dialog is a pick, the write is a confirm', () => {
    const h = makeHarness();

    h.move.handleMoveFolder();
    h.move.onMoveFolderTargetSelect('other-1');

    expect(nodeServiceMock.moveFolder).not.toHaveBeenCalled();
    expect(h.order).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * The pick: this dialog's own, and never the note move's.
 * ------------------------------------------------------------------ */

describe("the pick is this dialog's own (`moveFolderTargetKey`, not `treeStore.moveTargetKey`)", () => {
  it("picking a target writes this dialog's key and leaves the note move's pick exactly where it was", () => {
    const h = makeHarness();

    h.treeStore.selectMoveTarget('root-1'); // the note move's pick, set first
    h.move.handleMoveFolder();
    h.move.onMoveFolderTargetSelect('other-1');

    expect(h.move.moveFolderTargetKey.value).toBe('other-1');
    expect(h.treeStore.moveTargetKey).toBe('root-1');
  });

  it("the note move's pick does not move a folder: with only that key set, the confirm alerts and writes nothing", async () => {
    const h = makeHarness();

    h.treeStore.selectMoveTarget('other-1');
    await h.move.confirmMoveFolder();

    expect(h.alerts).toEqual(['Please select a folder to move into !']);
    expect(nodeServiceMock.moveFolder).not.toHaveBeenCalled();
    expect(h.order).toEqual([]);
  });

  it('a target picked and then cleared (a `q-tree` that marks nothing) is no target at all', async () => {
    const h = makeHarness();

    h.move.onMoveFolderTargetSelect('other-1');
    h.move.onMoveFolderTargetSelect(null);
    await h.move.confirmMoveFolder();

    expect(h.move.moveFolderTargetKey.value).toBe(null);
    expect(h.alerts).toEqual(['Please select a folder to move into !']);
    expect(nodeServiceMock.moveFolder).not.toHaveBeenCalled();
  });

  it('Cancel closes it and clears its own pick, and moves nothing', () => {
    const h = makeHarness();

    h.move.handleMoveFolder();
    h.move.onMoveFolderTargetSelect('other-1');
    h.move.cancelMoveFolder();

    expect(h.move.moveFolderDialogVisible.value).toBe(false);
    expect(h.move.moveFolderTargetKey.value).toBe(null);
    expect(nodeServiceMock.moveFolder).not.toHaveBeenCalled();
    expect(h.order).toEqual([]);
  });

  it('a pick that names no folder of this tree alerts and writes nothing (the id is looked up in the index)', async () => {
    const h = makeHarness();

    h.move.onMoveFolderTargetSelect('gone-1');
    await h.move.confirmMoveFolder();

    expect(h.alerts).toEqual(['Please select a folder to move into !']);
    expect(nodeServiceMock.moveFolder).not.toHaveBeenCalled();
  });

  /* YOUR WORD OF 2026-10-30, item 26's third open question: a folder the delete has marked is NOT pickable as the
   * destination. The row stays on the screen - struck through, `Deleted` badge, the same array the sidebar renders - and
   * the click lands as no pick at all, which is what keeps `q-tree` honest: the tree is driven BY this ref, so refusing
   * the pick un-marks the row instead of leaving a highlight the confirm would then ignore. */
  it('a folder the delete has marked is not a destination this dialog takes: the pick is refused and nothing goes out', async () => {
    const h = makeHarness();

    h.move.handleMoveFolder();
    h.move.onMoveFolderTargetSelect('other-1');
    h.move.onMoveFolderTargetSelect('marked-1');

    expect(h.move.moveFolderTargetKey.value).toBe(null);

    await h.move.confirmMoveFolder();

    expect(h.alerts).toEqual(['Please select a folder to move into !']);
    expect(nodeServiceMock.moveFolder).not.toHaveBeenCalled();
    expect(h.order).toEqual([]);
    // No refusal dialog either: nothing went wrong, the pick simply did not land.
    expect(h.networkErrors).toEqual([]);
  });

  it('a marked target drops a pick that was already good rather than keeping it (no move to a target nobody last chose)', () => {
    const h = makeHarness();

    h.move.onMoveFolderTargetSelect('other-1');
    expect(h.move.moveFolderTargetKey.value).toBe('other-1');

    h.move.onMoveFolderTargetSelect('marked-1');

    expect(h.move.moveFolderTargetKey.value).toBe(null);
    // And the folder being moved is untouched - a refused pick is not a write.
    expect(h.movedRow().revision).toBe(3);
    expect(h.movedRow().parentId).toBe('root-1');
  });
});

/* ------------------------------------------------------------------ *
 * The confirm, and the write it asks for.
 * ------------------------------------------------------------------ */

describe("confirmMoveFolder - one guarded write, then the tree's own re-read", () => {
  it('with no folder picked in the tree it warns and asks for nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const h = makeHarness({ selectNode: null });

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(warn).toHaveBeenCalledWith('No folder selected for the move');
    expect(nodeServiceMock.moveFolder).not.toHaveBeenCalled();
    expect(h.order).toEqual([]);
  });

  it('names the folder, the target and THE COUNTER THE ROW CARRIES - your answer 7 ("all of them")', async () => {
    const h = makeHarness();

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(nodeServiceMock.moveFolder).toHaveBeenCalledTimes(1);
    expect(nodeServiceMock.moveFolder).toHaveBeenCalledWith('child-1', 'other-1', 3);
  });

  it("a folder row left holding the number it claimed would refuse its own next write, so the row takes the answer's", async () => {
    const h = makeHarness();

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    // The answer carried 4 (this row's own service, its counter 3 -> 4); the row now carries 4, not 3.
    expect(h.movedRow().revision).toBe(4);
    // And it is THE SAME OBJECT the index holds, not a copy of it - the adoption reaches what is rendered (D-1).
    expect(h.treeStore.index['child-1']!.data).toBe(h.movedRow());
  });

  it('an answer with no counter in it lands on one above the claim, the rule `carriedRevision` writes', async () => {
    const h = makeHarness();

    nodeServiceMock.moveFolder.mockResolvedValue({ ok: true });

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.movedRow().revision).toBe(4);
  });

  it("the stamp lands on the row the tree holds, so the hover text and `Properties` say who moved it (item 28's rule)", async () => {
    const h = makeHarness();

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.movedRow().lastChangedBy).toBe('notenodedemo');
    expect(h.movedRow().lastChangedAt).toBe('2026-10-30T22:10:00.000000Z');
  });

  it('an answer that names NEITHER stamp key keeps the stamp the row already held - nothing is invented', async () => {
    const h = makeHarness();

    nodeServiceMock.moveFolder.mockResolvedValue({ id: 'child-1', revision: 9 });

    h.movedRow().lastChangedBy = 'known-author';
    h.movedRow().lastChangedAt = '2026-10-30T20:00:00.000000Z';

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.movedRow().lastChangedBy).toBe('known-author');
    expect(h.movedRow().lastChangedAt).toBe('2026-10-30T20:00:00.000000Z');
    expect(h.movedRow().revision).toBe(9);
  });

  it('the write is awaited BEFORE the tree is re-read: one array, two words, in that order', async () => {
    const h = makeHarness();

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.order).toEqual(['moveFolder', 'reloadTree']);
  });

  it("the re-read is the tree's own refresh and it happens only on a write that landed - the model is BUILT, not spliced", async () => {
    const h = makeHarness();

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.order).toEqual(['moveFolder', 'reloadTree']);
    expect(h.move.moveFolderDialogVisible.value).toBe(false);
    expect(h.move.moveFolderTargetKey.value).toBe(null);
  });

  /* THE ANSWER WITH NOTHING TO WRITE (your word of 2026-10-30, answer (b) of item 26's last open question): the pick is
   * the folder `child-1` ALREADY hangs under - `root-1` - so the backend saves nothing and answers 204 with no body.
   * Pinned with the two shapes a 204 actually arrives as (axios gives no parsed body; an empty string is no row
   * either), because the client must not have to know which one its adapter produced. */
  it('a move to the parent the row already has answers 204: no counter adopted, no stamp adopted, no re-read', async () => {
    const h = makeHarness();

    h.answerNothingWritten();
    h.movedRow().lastChangedBy = 'known-author';
    h.movedRow().lastChangedAt = '2026-10-30T20:00:00.000000Z';
    const before = h.movedRow().revision;

    h.move.onMoveFolderTargetSelect('root-1'); // `child-1`'s own parent, already
    await h.move.confirmMoveFolder();

    // The request went out and the answer was a success. What did NOT happen is the adoption of a row that was never
    // described: the counter the row holds is still the right one, because nobody moved it.
    expect(h.order).toEqual(['moveFolder']);
    expect(h.movedRow().revision).toBe(before);
    expect(h.movedRow().revision).toBe(3);
    expect(h.movedRow().lastChangedBy).toBe('known-author');
    expect(h.movedRow().lastChangedAt).toBe('2026-10-30T20:00:00.000000Z');
    // No refusal was raised either: nothing is shown to the user, because nothing went wrong.
    expect(h.networkErrors).toEqual([]);
    // The dialog still closes and the pick is still cleared - the same tail every other answer gets.
    expect(h.move.moveFolderDialogVisible.value).toBe(false);
    expect(h.move.moveFolderTargetKey.value).toBe(null);
  });

  it('a 204 that arrives as an empty string is the same answer - no row, so nothing is written on this side', async () => {
    const h = makeHarness();

    h.answerNothingWritten('');

    h.move.onMoveFolderTargetSelect('root-1');
    await h.move.confirmMoveFolder();

    expect(h.order).toEqual(['moveFolder']);
    expect(h.movedRow().revision).toBe(3);
    expect(h.networkErrors).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * The four refusals, each shown in the words the backend wrote.
 * ------------------------------------------------------------------ */

describe('the refusals of item 26 - shown, not worked around, and never re-read', () => {
  it('the loop refusal (your ruling 2, 409 and not 400) shows the sentence and writes nothing this client keeps', async () => {
    const h = makeHarness();
    const before = h.movedRow().revision;

    h.refuseWith({ response: { data: { detail: LOOP_SENTENCE } } });

    h.move.onMoveFolderTargetSelect('child-1'); // into its own parent's subtree
    await h.move.confirmMoveFolder();

    expect(h.networkErrors).toEqual([LOOP_SENTENCE]);
    expect(h.movedRow().revision).toBe(before);
    // The attempt went out; the tree was NOT re-read after a refusal - one word in the array, never two.
    expect(h.move.moveFolderDialogVisible.value).toBe(false);
    expect(h.move.moveFolderTargetKey.value).toBe(null);
  });

  it('a marked folder may not MOVE (your answer 6) and the reason is printed, not hidden', async () => {
    const h = makeHarness();

    h.refuseWith({ response: { data: { detail: MARKED_MOVED_SENTENCE } } });

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.networkErrors).toEqual([MARKED_MOVED_SENTENCE]);
    expect(h.order).toEqual(['moveFolder']);
  });

  it("a marked folder may not RECEIVE a move (your answer 5) - the case the pick refusal cannot see is still the backend's", async () => {
    const h = makeHarness();

    h.refuseWith({ response: { data: { detail: MARKED_TARGET_SENTENCE } } });

    h.move.onMoveFolderTargetSelect('other-1'); // live at the moment of the pick
    await h.move.confirmMoveFolder();

    expect(h.networkErrors).toEqual([MARKED_TARGET_SENTENCE]);
    expect(h.order).toEqual(['moveFolder']);
    // Your word of 2026-10-30 keeps a marked folder out of the PICK; it says nothing about a target that was live when
    // it was picked and was deleted by somebody else before the write arrived. That case has no client-side half - the
    // backend refuses and the refusal is what the user reads.
    expect(h.move.moveFolderTargetKey.value).toBe(null);
  });

  it("a ROOT is refused in the service's own words, and this half asks the write anyway (no client-side root guard)", async () => {
    // `other-1` is a root of this fixture tree (`parentId: null`), so this row pins the shape of your word of 2026-10-30
    // ("you cannot move the root", nothing more): no browser half was ruled, so nothing is checked here - the request
    // goes out and the sentence `NoteNodeMoveService` wrote is what the person who clicked Confirm reads.
    const h = makeHarness({ selectNode: 'other-1' });

    h.refuseWith({ response: { data: { detail: `${ROOT_SENTENCE}other-1).` } } });

    h.move.handleMoveFolder();
    h.move.onMoveFolderTargetSelect('root-1');
    await h.move.confirmMoveFolder();

    expect(h.order).toEqual(['moveFolder']);
    expect(nodeServiceMock.moveFolder).toHaveBeenCalledWith('other-1', 'root-1', 0);
    expect(h.networkErrors).toEqual([`${ROOT_SENTENCE}other-1).`]);
    // The root keeps its own counter: a refusal adopts nothing, and a root that was never written still needs the number
    // its next rename, delete or restore will be asked for.
    expect(h.treeStore.index['other-1']!.data.revision).toBe(0);
    expect(h.treeStore.index['other-1']!.data.parentId).toBe(null);
  });

  it("a stale counter (your answer 7) shows `RevisionGuard`'s own folder / move sentence and leaves the row's counter", async () => {
    const h = makeHarness();

    h.refuseWith({ response: { data: { detail: STALE_SENTENCE } } });

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.networkErrors).toEqual([STALE_SENTENCE]);
    expect(h.movedRow().revision).toBe(3);
    expect(h.order).toEqual(['moveFolder']);
  });

  it('a failure with no sentence to read still reads as the failure it always was', async () => {
    const h = makeHarness();

    h.refuseWith(new Error('boom'));

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.networkErrors).toEqual(['Failed to move folder (id=child-1)']);
    expect(h.order).toEqual(['moveFolder']);
  });

  it('a refusal that carries an empty `detail` falls back too - the fallback is not a paraphrase of a real sentence', async () => {
    const h = makeHarness();

    h.refuseWith({ response: { data: { detail: '' } } });

    h.move.onMoveFolderTargetSelect('other-1');
    await h.move.confirmMoveFolder();

    expect(h.networkErrors).toEqual(['Failed to move folder (id=child-1)']);
  });
});

/* ------------------------------------------------------------------ *
 * What this file pins about its own owner, measured.
 * ------------------------------------------------------------------ */

describe("the owner, measured (docs/P5-PLAN.md section 3's line budget, your ruling of 2026-10-30)", () => {
  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

  it('the owner file and its dialog are both inside the AIM of 250, so reaching item 26 owed no split', () => {
    // Measured again at this stop, after the two rulings of 2026-10-30 landed: 200 lines of owner (175 after the
    // nothing-written answer, 151 before it - the `movedRowWasWritten` helper with its comment, the 204 branch with its
    // comment, then the pick refusal with its comment and the header paragraph that names both rulings), and 120 lines of
    // dialog (117 before this stop: the marking slot's comment re-typed, no markup and no prop added, because the refusal
    // of a marked destination is a handler fact and not a rendering fact). Both are named here rather than quoted from a
    // plan file, and neither shaved to look tidy. `your answer 4` is what bought these two files: the two band files
    // (`../browse/useBrowseComposition.ts`, `../browse/useBrowseTreeWiring.ts`) gained no move half of their own.
    // THE AIM both files are measured against, read off the census value: the exact pins further down this
    // test are what moves if either file moves a line.
    expect(EXPECTED_LINES['features/move/useMoveFolderDialog.ts']).toBeLessThanOrEqual(250);
    expect(EXPECTED_LINES['features/move/MoveFolderDialog.vue']).toBeLessThanOrEqual(250);
    // RE-POINTED 2026-11-07 (`R8.3` GROUP C, `docs/P8-PLAN.md` section 21's group C): both grew, and both grew by the
    // move and nothing else -- 200 became 201 (one import of `src/i18n/messages.ts`, and the refusal's literal became
    // `alert(msg('alert.moveFolderTargetMissing.copy'))` on the line it already occupied), and 120 became 131. Where
    // those 11 lines come from, measured rather than waved at: the heading, the question and the two buttons became
    // four `msg(...)` asks; one import line plus a three-line comment beside the `return`; and PRETTIER's own rule --
    // a `q-btn` line wider than 120 columns is written one attribute per line, so the Confirm button's one line became
    // seven. Still two files, still no split, still inside the 250 aim.
    // RE-POINTED 2026-11-07 (`R8.3`, the twelve sentences census #4 read, the owner's "Finish all the sentences
    // remaining"): 201 -> 207, `git diff --numstat` 7 / 1 -- three comment lines naming the keyed fallback, the row it
    // became, and prettier's wrap of the call from one line into four. `lines(dialogSource)` 131 is UNCHANGED: no part of
    // this act reached the dialog component. BOTH files are STILL INSIDE THE AIM and the owner keeps 43 lines of room --
    // and the "49 lines of it" comment below the pins stands exactly as committed, because it measured the tree group C
    // was written on.
    // was written on.
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): 207 -> 201 -- six debug
       console.log lines left `./useMoveFolderDialog.ts` and the 'Target refused' line was RE-CLASSIFIED log ->
       warn (the sole standing record of that silent refusal), each re-classification carrying a two-line
       justification plus the dated strip note; prettier joined the blank lines left at the removal sites.
       0 behavior moved beyond the printing. The owner file is still inside the AIM, with room left -- the pin
       below. `lines(dialogSource)` 131 is UNCHANGED. */
    expect(lines(ownerSource)).toBe(EXPECTED_LINES['features/move/useMoveFolderDialog.ts']);
    expect(lines(dialogSource)).toBe(EXPECTED_LINES['features/move/MoveFolderDialog.vue']);
    // The room the comment above names is `250 - EXPECTED_LINES['features/move/useMoveFolderDialog.ts']`;
    // the aim itself is the pair of assertions at the top of this test.
  });

  it('the owner reaches no dialog component and no renderer: it is a handler file (D26 rule 2, one owner per name)', () => {
    const count = (needle: string) => ownerSource.split(needle).length - 1;

    for (const needle of ['defineComponent', 'components: {', "from 'quasar'", '<q-', 'MoveFolderDialog.vue']) {
      expect(count(needle), needle).toBe(0);
    }

    // The owner makes ONE call and holds no path of its own: the address is spelled in
    // `../../api/endpoints/nodeService.ts` and is proven there by `src/api/client.test.ts` (G36 - the call shape is
    // spelled here, the URI is not, so no test needle of this suite is written twice).
    expect(count('NodeService.moveFolder('), 'the one call').toBe(1);
    expect(count('apiClient'), 'no request library here').toBe(0);
    expect(count('await reloadTree()'), 'the re-read, awaited, once').toBe(1);
  });
});
