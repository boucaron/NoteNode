import { apiClient } from '../client';
import { MAX_PAGE_SIZE, readListPage, TABLE_PAGE_SIZE } from '../paging';
import type { Page } from '../../models/Page';
import { NoteNode } from '../../models/NoteNode';
import type { NoteNodeHistory } from '../../models/NodeHistory';

/**
 * The three list reads of this module answer a `Page` (a page number counting from 0, the counting the backend
 * uses, plus a size). `listActiveNodes` and `listTrashNodes` default to `MAX_PAGE_SIZE` 200 because their only
 * reader wants a whole list at once: the sidebar tree (`src/stores/treeStore.ts`) is one model built from every
 * folder, and `src/api/paging.ts`'s `collectAllPages` walks the answer page by page to its end.
 * `listNodeHistory` defaults to `TABLE_PAGE_SIZE` 50, for a table with a pager.
 */
export class NodeService {
  /** One page of the active-node list (`NoteNodeController#getActiveNoteNodes`, `/notenodes/active`, answering
   *  via `NoteNodeService#getAllActiveNodesSortedByCreateDate`). `NoteController` never had an active-node read
   *  (docs/P5-PLAN.md sec 5 candidate 1). P4.4 moved the request here from `nodeTreeService.ts`, which mixed it
   *  with tree building (defect D-1: a second tree copy node CRUD never patched). Shaping belongs to
   *  `src/features/tree/treeOps.ts` (`buildTree`), fed by `collectAllPages` -- not this method straight through. */
  static async listActiveNodes(page = 0, size = MAX_PAGE_SIZE): Promise<Page<NoteNode>> {
    const response = await apiClient.get('/notenodes/active', { params: { page, size } });

    return readListPage<NoteNode>(response?.data, page, size);
  }

  static async createNode(node: NoteNode) {
    const res = await apiClient.post('/notenodes', node);
    return res.data;
  }

  /** P5.7 (docs/P5-PLAN.md sec 6 row 5): the rename names the counter the row was read at, in the body this
   *  address already had. A rename from a stale window is refused 409, and `subject` says FOLDER because both
   *  tables' eight refusals are built in ONE place (`backend/.../service/RevisionGuard.java`), which keeps
   *  eight addresses from growing eight sentences. */
  static async renameNode(nodeId: string, title: string, revision: number) {
    const url = `/notenodes/${nodeId}/rename`;

    const res = await apiClient.patch(url, {
      newTitle: title,
      revision,
    });

    return res.data;
  }

  /** P5.7: a folder delete is a write on the folder row, so it names the state it writes from -- a body on a
   *  DELETE, through axios's `data` option. The last-root refusal (409) is untouched by this piece and still
   *  reaches `confirmDeleteNode` as its own sentence. */
  static async deleteNode(nodeId: string, revision: number) {
    const url = `/notenodes/${nodeId}`;
    const res = await apiClient.delete(url, { data: { revision } });
    return res.data;
  }

  /**
   * The FOLDER history read (`GET /notenodesHistory/{nodeId}`), twin of `NoteService.notesHistory`, owned by
   * `NoteNodeController`'s history twin. The path is prefix-free because `src/api/client.ts` carries
   * `baseURL: '/api'` (decision D16, gotcha G44), and the envelope is unwrapped here so the caller reads rows.
   *
   * Measured live on the running backend: every saved state of one folder, NEWEST FIRST, each row the eight
   * fields of `NoteNodeHistory`; a folder with no history row and an identifier naming no folder are both `[]`
   * at 200 -- an empty list is a fact about the data, not a failure; a non-identifier path is 400. P5.10: one
   * page of that history, newest first; `[]` is now an empty page.
   */
  static async listNodeHistory(nodeId: string, page = 0, size = TABLE_PAGE_SIZE): Promise<Page<NoteNodeHistory>> {
    const url = `/notenodesHistory/${nodeId}`;

    const res = await apiClient.get(url, { params: { page, size } });

    return readListPage<NoteNodeHistory>(res.data, page, size);
  }

  /**
   * THE TRASH LIST OF FOLDERS (`NoteNodeController#getInactiveNoteNodes`, `@GetMapping("/notenodes/inactive")`):
   * twin of `listActiveNodes`, newest first, every row carrying `active = false`, `[]` when nothing is marked
   * (ruling (c)1, docs/P5-PLAN.md item 21).
   *
   * Not a second way to build the sidebar: the tree comes from the ACTIVE list only (shaped by
   * `src/features/tree/treeOps.ts`), and a marked folder is invisible there by design; this list is only the
   * account of what was taken away. Marking marks NOTHING ELSE: notes under a marked folder keep their own
   * `active` flag and parent, so they are reached by selecting that folder (`src/features/trash/useTrashPanel.ts`).
   *
   * P5.10: a page, newest first; `MAX_PAGE_SIZE` for its twin's reason -- the tree shows every marked folder
   * while its tick is on, so the reader walks the answer to its end.
   */
  static async listTrashNodes(page = 0, size = MAX_PAGE_SIZE): Promise<Page<NoteNode>> {
    const res = await apiClient.get('/notenodes/inactive', { params: { page, size } });

    return readListPage<NoteNode>(res.data, page, size);
  }

  /**
   * BRING ONE FOLDER BACK (`NoteNodeController#restoreNodeById`, `@PatchMapping("/notenodes/{nodeId}/restore")`),
   * twin of `NoteService.restoreNote`.
   *
   * ONE ROW, AND THE WHOLE SUBTREE WITH IT: marking a folder active again is what lets the recursive walk reach
   * under it again, so this call has no subtree work. A folder whose own folder above it is still marked answers
   * 409 naming which to restore first -- shown, not worked around (ruling (e)1). 404 for an unknown identifier,
   * 400 for a non-identifier path. No `catch`: the refusal sentence belongs to the backend and the trash owner
   * shows it as it arrives.
   *
   * `nodeId` is `string | null` because `src/models/NoteNode.ts` types the identifier that way. Writing the path
   * the way the model allows keeps the shipped behaviour -- a `null` becomes `/notenodes/null/restore` and the
   * backend answers 400 -- instead of making the call site pretend the case cannot happen.
   *
   * `Promise<void>` (ask 22): `Promise<NoteNode>` was a lie for the 204 half of the answer and its row is read
   * by nobody -- `useTrashPanel.ts` awaits this call and re-reads the tree. P5.7: the counter travels in a
   * `{ revision }` body, judged before the "already active, nothing written" answer; the 204 half is untouched.
   */
  static async restoreNode(nodeId: string | null, revision: number): Promise<void> {
    await apiClient.patch(`/notenodes/${nodeId}/restore`, { revision });
  }

  /**
   * MOVE ONE FOLDER (`NoteNodeMoveController#moveFolder`, `@PatchMapping("/notenodes/{nodeId}/move/{newParentId}")`,
   * docs/P5-PLAN.md item 26), folder twin of `NoteService.moveNote`.
   *
   * ONE ROW IS WRITTEN AND THE WHOLE SUBTREE TRAVELS WITH IT: every note and folder under the moved one hangs
   * off its identifier, and an identifier does not change, so this call has no subtree work and no subtree read
   * -- the guard walks only the parents ABOVE the target (`NoteNodeRepository#countMovedFolderOnTheParentsAbove`,
   * ruling 3 option b).
   *
   * THE REFUSALS, each in the one `application/problem+json` shape with the refusing site's sentence in
   * `detail`, none caught or re-worded here (kept the way `restoreNode` keeps it): 409 for a move into itself or
   * one of its own folders (a loop the tree cannot be read past); 409 for either marked refusal (rulings 5 and
   * 6); 409 for moving a root -- answered by this address rather than the browser, because the ruling said
   * nothing about the browser, so `Move` stays live over a picked root and the backend's sentence is what the
   * person who confirms reads; 409 for a stale counter and 400 for a body that names none (answer 7, both built
   * by `service/RevisionGuard`); 404 naming BOTH identifiers when either path half names no row; 400 for a
   * non-identifier path half; 401 unknown caller; 500 storage failure.
   *
   * 204 WITH NO BODY (answer (b) of item 26's last open question) when the folder already hangs under the named
   * parent: nothing saved, counter unmoved, no one stamped, no history row. That is why the return is
   * `unknown` and not a `NoteNode`: a signature that promises a row a 204 cannot supply is a lie (ask 22's
   * lesson, the same reason `NoteService.restoreVersion` and `restoreNode` promise nothing).
   *
   * THE CALLER SENDS the counter the row was read at (P5.7 -- a move is a write on the folder row like a
   * rename, delete and restore are) and nothing else: the who is read off the caller's credentials by the
   * backend (item 28: every write names its caller). WHAT COMES BACK is either the folder as it now stands --
   * identifier, new parent, counter one higher, who and when -- which `../features/move/useMoveFolderDialog.ts`
   * adopts before it re-reads the tree, or nothing at all, which is that file's signal that the move wrote
   * nothing and the tree needs no re-read.
   */
  static async moveFolder(nodeId: string, newParentId: string, revision: number): Promise<unknown> {
    const res = await apiClient.patch(`/notenodes/${nodeId}/move/${newParentId}`, { revision });

    return res.data;
  }
}
