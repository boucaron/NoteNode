import { apiClient } from '../client';
import { NoteNode } from '../../models/NoteNode';

export class NodeService {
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
