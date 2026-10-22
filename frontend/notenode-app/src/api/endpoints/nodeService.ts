import { apiClient } from '../client';
import { NoteNode } from '../../models/NoteNode';

export class NodeService {
  /**
   * The active-node list (`NoteController#getAllActiveNodes`, `/notenodes/active`).
   *
   * `P4.4` moved it here from `src/api/endpoints/nodeTreeService.ts`, which was doing two jobs: this
   * request **and** building the tree out of the answer — twice (`mainTree`/`mainMap` plus a second copy
   * `moveTree`/`moveMap` that node CRUD never patched, defect **D-1**). The request belongs to this
   * module; the shaping belongs to `src/features/tree/treeOps.ts` (`buildTree`), which is where the
   * sidebar tree and the Move-note dialog's tree now come from the same single build.
   */
  static async listActiveNodes(): Promise<NoteNode[]> {
    const response = await apiClient.get('/notenodes/active');

    return response?.data ?? [];
  }

  static async createNode(node: NoteNode) {
    const res = await apiClient.post('/notenodes', node);
    return res.data;
  }

  static async renameNode(nodeId: string, title: string) {
    const url = `/notenodes/${nodeId}/rename`;

    const res = await apiClient.patch(url, {
      newTitle: title,
    });

    return res.data;
  }

  static async deleteNode(nodeId: string) {
    const url = `/notenodes/${nodeId}`;
    const res = await apiClient.delete(url);
    return res.data;
  }
}
