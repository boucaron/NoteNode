import type { AppTreeNode } from '../models/TreeNode';
import { NoteNode } from '../models/NoteNode';

/**
 * `NoteNode` (the backend row) → `AppTreeNode` (the tree the app renders), unchanged from P4.0d except
 * for the type: P2/P4.3 typed the result as Quasar's `QTreeNode`, whose index signature (`Record<string,
 * any>`) is what let `key` be a `string | null` and let the search feature read a `.id` that was never
 * there — defect **D-7**. It is the app's own model now (`src/models/TreeNode.ts`), which is assignable
 * to `QTreeNode` where `<q-tree>` needs it and is not assignable anywhere else.
 *
 * `parentId` is a parameter rather than `node.parentId` because `confirmNewNode` maps a node it just
 * created against the parent it chose, which is not always the field the response carried.
 */
export function toTreeNode(node: NoteNode, parentId: string | null): AppTreeNode {
  if (node.id === null || node.id === undefined) {
    throw new Error('toTreeNode: a tree node needs an id, it is the key every operation looks it up by');
  }

  return {
    key: node.id,
    label: node.name,
    data: node,
    parentId,
    children: [],
  };
}
