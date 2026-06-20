import axios from 'axios';
import type { QTreeNode } from 'quasar';
import type { NoteNode } from '../models/NoteNode';

export async function fetchNodeTrees() {
  const url = '/api/notenodes/active';

  const response = await axios.get(url);
  const data: NoteNode[] = response?.data ?? [];

  const mainMap = new Map<string, QTreeNode>();
  const moveMap = new Map<string, QTreeNode>();

  const mainTree: QTreeNode[] = [];
  const moveTree: QTreeNode[] = [];

  // 1. Create nodes ONCE
  data.forEach(node => {
    const treeNode: QTreeNode = {
      key: node.id,
      label: node.name,
      data: node,
      parentId: node.parentId ?? null,
      children: []
    };

    mainMap.set(treeNode.key, treeNode);

    // IMPORTANT: reuse same logical data, not cloned structure
    moveMap.set(treeNode.key, {
      key: treeNode.key,
      label: treeNode.label,
      data: treeNode.data,
      parentId: treeNode.parentId,
      children: []
    });
  });

  // 2. Build MAIN tree
  mainMap.forEach(node => {
    if (!node.parentId) {
      mainTree.push(node);
    } else {
      const parent = mainMap.get(node.parentId);

      if (parent) {
        parent.children ||= [];
        parent.children.push(node);
      } else {
        mainTree.push(node);
      }
    }
  });

  // 3. Build MOVE tree (independent structure, safe copy)
  moveMap.forEach(node => {
    if (!node.parentId) {
      moveTree.push(node);
    } else {
      const parent = moveMap.get(node.parentId);

      if (parent) {
        parent.children ||= [];
        parent.children.push(node);
      } else {
        moveTree.push(node);
      }
    }
  });

  return {
    mainTree,
    mainMap,
    moveTree,
    moveMap
  };
}