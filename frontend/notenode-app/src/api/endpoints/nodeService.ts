import { apiClient } from '../client';
import { NoteNode } from '../../models/NoteNode';
import type { NoteNodeHistory } from '../../models/NodeHistory';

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

  /**
   * The FOLDER history read (`GET /notenodesHistory/{nodeId}`), added by Piece B on 2026-10-25. It is the twin of
   * `NoteService.notesHistory` and it is written the same way on purpose: the path is prefix-free because
   * `src/api/client.ts` carries `baseURL: '/api'` (decision D16, gotcha G44), and the envelope is unwrapped here so
   * the caller reads rows rather than `response.data`.
   *
   * WHAT IT ANSWERS, measured live on the running backend the day this address was deployed, not read off the
   * handler: every saved state of one folder, NEWEST FIRST, each row the eight fields of `NoteNodeHistory`; a folder
   * with no history row and an identifier that names no folder at all are both answered `[]` at 200; a path that is
   * not an identifier is answered 400 in this application's one error shape. An empty list is therefore a fact about
   * the data and not a failure, so `?? []` is a shape guard on the envelope, not a fallback for a missing folder.
   *
   * WHY IT LIVES IN THIS MODULE AND NOT IN THE NOTE ONE: the address is spelled `/notenodesHistory/...` because it
   * is the folder twin of the note address, and `NoteNodeController` / its history twin own it. The module that owns
   * every other node request owns this one.
   */
  static async listNodeHistory(nodeId: string): Promise<NoteNodeHistory[]> {
    const url = `/notenodesHistory/${nodeId}`;

    const res = await apiClient.get<NoteNodeHistory[]>(url);

    return res.data ?? [];
  }
}
