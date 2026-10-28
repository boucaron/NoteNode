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

  /**
   * THE TRASH LIST OF FOLDERS (`NoteController#getInactiveNoteNodes`, `@GetMapping("/notenodes/inactive")`), added
   * 2026-10-26 on ruling (c)1 of docs/P5-PLAN.md item 21: the twin of `listActiveNodes` for the folders the marking
   * delete took out of the tree, newest first, every row carrying `active = false`, `[]` when nothing is marked.
   *
   * WHY IT IS NOT A SECOND WAY TO BUILD THE SIDEBAR: the tree is built from the ACTIVE list and only from it
   * (`listActiveNodes`, shaped by `src/features/tree/treeOps.ts`). A marked folder is invisible there by design, and
   * this list is only the account of what was taken away. It names the marked folders, never what each one hides - and
   * marking a folder marks NOTHING ELSE: the notes under it keep their own `active` flag and their own parent, so they
   * are reached by selecting that folder (`src/features/trash/useTrashPanel.ts`).
   */
  static async listTrashNodes(): Promise<NoteNode[]> {
    const res = await apiClient.get<NoteNode[]>('/notenodes/inactive');

    return res.data ?? [];
  }

  /**
   * BRING ONE FOLDER BACK (`NoteNodeController#restoreNodeById`, `@PatchMapping("/notenodes/{nodeId}/restore")`), in the
   * browser from 2026-10-26 although the address itself has existed since the marking-delete ruling of 2026-10-25.
   *
   * ONE ROW, AND THE WHOLE SUBTREE WITH IT: marking a folder active again is what lets the recursive walk reach under
   * it again, so this call has no subtree work of its own. The order it has to happen in is the order the refusal
   * names - a folder whose own folder above it is still marked answers 409 with the sentence that says which folder to
   * restore first, and that answer is shown, not worked around (ruling (e)1). 404 for an identifier the database does
   * not have and 400 for a path that is not an identifier, like its neighbours.
   *
   * No `catch` here, for the reason `NoteService.restoreNote` writes down: the refusal sentence belongs to the backend
   * and the trash owner shows it as it arrives.
   *
   * `nodeId` is `string | null` for the same reason the note side's is: `src/models/NoteNode.ts` types the identifier
   * that way, and a folder on screen always has a real one. Writing the path the way the model allows
   * keeps the shipped behaviour - a `null` identifier becomes `/notenodes/null/restore` and the backend answers it 400
   * "Invalid UUID format: null" - instead of making the call site pretend the case cannot happen.
   *
   * WHAT THE SIGNATURE PROMISES (ask 22, 2026-10-28, your word "fix it"): the twin of `NoteService.restoreNote`.
   * `Promise<NoteNode>` was a lie for the 204 half of the answer and the row the 200 half carries is read by nobody -
   * `useTrashPanel.ts` awaits this call and re-reads the tree - so it promises nothing.
   */
  static async restoreNode(nodeId: string | null): Promise<void> {
    await apiClient.patch(`/notenodes/${nodeId}/restore`);
  }
}
