import { Ref } from 'vue';

export class TreeService {

  static removeNode(params: {
    key: string
    parentId: string | null
    treeData: Ref<any[]>
    nodeMap: Map<string, any>
  }) {
    const { key, parentId, treeData, nodeMap } = params;

    if (parentId === null) {
      const idx = treeData.value.findIndex(n => n.key === key);

      if (idx !== -1) {
        treeData.value.splice(idx, 1);
      }

      return;
    }

    const parentNode = nodeMap.get(parentId);

    if (!parentNode?.children) return;

    const idx = parentNode.children.findIndex(
      (c: any) => c.key === key
    );

    if (idx !== -1) {
      parentNode.children.splice(idx, 1);
    }
  }
}