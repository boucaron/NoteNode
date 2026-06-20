import axios from 'axios'
import { NoteNode } from '../models/NoteNode'

export class NodeService {


   static async createNode(node: NoteNode) {
    const res = await axios.post('/api/notenodes', node);
    return res.data;
  }

  static async renameNode(nodeId: string, title: string) {
    const url = `/api/notenodes/${nodeId}/rename`;

    const res = await axios.patch(url, {
      newTitle: title
    });

    return res.data;
  }

   static async deleteNode(nodeId: string) {
    const url = `/api/notenodes/${nodeId}`;
    const res = await axios.delete(url);
    return res.data;
  }


}