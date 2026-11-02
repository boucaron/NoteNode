import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { folderCreateBlocked, noteCreateBlocked } from './newRowRules';
import { useTreeStore } from '../../stores/treeStore';
import type { NoteNode } from '../../models/NoteNode';

/*
 * THE TEST OF THE ONE ACCOUNT D2 (2026-11-02) puts in `./newRowRules.ts` — the account the `New` grey-outs in
 * `../ui/useMenu.ts` and the two refusals in `../note/useNoteNewAndDeleteDialogs.ts` / `../node/useNewNodeDialog.ts`
 * both ask, and asked through THIS file rather than spelled twice, which is decision D26 rule 2.
 *
 * Why a file of its own for two three-line functions: the asymmetry is the ruling, and an asymmetry a later hand can
 * smooth away is worth pinning where it cannot be missed. A note needs a folder; a folder does not need a folder ABOVE
 * it, because "nothing picked" on the node dialog IS a root and an account whose tree is empty must still be able to
 * make one (docs/P5.1-PLAN.md section 21 item 2, pinned by `../node/useNewNodeDialog.test.ts` on an empty tree). Making
 * the two functions answer the same question is one edit away, and it is the edit this file exists to make loud.
 *
 * What is pinned as DATA: the answers over the real `treeStore` (`vitest.config.ts` runs `node`, no DOM, no network),
 * in the four states the dialogs can actually be opened in. What is NOT pinned here is the menu — WHICH entries ask
 * this account and how they are drawn is `../ui/useMenuGreyouts.test.ts` and `../../components/BrowseChrome.test.ts` —
 * and it is not the confirm sentences either, which stay pinned where they have always been.
 */

const records = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
  // A marked folder is `active: false` and nothing else — the ruling of 2026-10-27, read once through
  // `../trash/deletedSelection.ts`'s `folderRowIsDeleted`.
  { id: 'marked-1', name: 'Old draft', parentId: 'root-1', createDate: null, active: false, revision: 3 },
];

const pick = (key: string | null) => {
  useTreeStore().loadTree(records());
  useTreeStore().selectNodeKey(key);

  return useTreeStore().selectedNode;
};

describe('the one account of what a new row needs from the picked folder (D2, 2026-11-02)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('nothing picked: a NOTE is blocked, a FOLDER is not — because nothing picked IS a root', () => {
    const picked = pick(null);

    expect(picked).toBeNull();
    expect(noteCreateBlocked(picked)).toBe(true);
    // The asymmetry, pinned as a difference and not as two comments: `New node` stays live over an empty selection.
    expect(folderCreateBlocked(picked)).toBe(false);
  });

  it('a picked folder that is a LIVE one: neither is blocked', () => {
    for (const key of ['root-1', 'child-1']) {
      const picked = pick(key);

      expect(picked?.key).toBe(key);
      expect(noteCreateBlocked(picked)).toBe(false);
      expect(folderCreateBlocked(picked)).toBe(false);
    }
  });

  it('a picked folder the delete marked: BOTH are blocked — a marked folder holds neither a note nor a folder', () => {
    const picked = pick('marked-1');

    expect(picked?.data.active).toBe(false);
    expect(noteCreateBlocked(picked)).toBe(true);
    expect(folderCreateBlocked(picked)).toBe(true);
  });

  it('a key the index no longer holds answers `null`, and `null` blocks a NOTE and not a FOLDER', () => {
    // The state the two CONFIRM refusals are left to answer after D2 darkens the openers: `treeStore.selectNodeKey`
    // accepts any key, `selectedNode` is a getter over the index, and a key that is gone answers `null`.
    const picked = pick('gone-1');

    expect(picked).toBeNull();
    expect(noteCreateBlocked(picked)).toBe(true);
    expect(folderCreateBlocked(picked)).toBe(false);
  });

  it('an UNDEFINED node answers like a `null` one — the two handles the handlers can hold', () => {
    expect(noteCreateBlocked(undefined)).toBe(true);
    expect(folderCreateBlocked(undefined)).toBe(false);
  });
});
