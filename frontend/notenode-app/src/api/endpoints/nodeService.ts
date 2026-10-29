import { apiClient } from '../client';
import { MAX_PAGE_SIZE, readListPage, TABLE_PAGE_SIZE } from '../paging';
import type { Page } from '../../models/Page';
import { NoteNode } from '../../models/NoteNode';
import type { NoteNodeHistory } from '../../models/NodeHistory';

/**
 * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the three list reads of this module answer a `Page` now, and
 * every one of them is asked with a page number and a size (`page` counting from 0, the counting the backend uses).
 * `listActiveNodes` and `listTrashNodes` default to `MAX_PAGE_SIZE` 200 because the ONLY reader of the two walks wants
 * a whole list at once - the sidebar tree is one model built from every folder (`src/stores/treeStore.ts`), and
 * `src/api/paging.ts`'s `collectAllPages` is what walks it page by page until the answer says it has ended. The
 * history read defaults to `TABLE_PAGE_SIZE` 50 because its reader is a table with a pager.
 */
export class NodeService {
  /**
   * One page of the active-node list (`NoteController#getAllActiveNodes`, `/notenodes/active`).
   *
   * `P4.4` moved it here from `src/api/endpoints/nodeTreeService.ts`, which was doing two jobs: this request **and**
   * building the tree out of the answer - twice (`mainTree`/`mainMap` plus a second copy `moveTree`/`moveMap` that
   * node CRUD never patched, defect **D-1**). The request belongs to this module; the shaping belongs to
   * `src/features/tree/treeOps.ts` (`buildTree`), which is where the sidebar tree and the Move-note dialog's tree now
   * come from the same single build. `buildTree` is unchanged by P5.10 and still takes an array of records: what hands
   * it that array is `collectAllPages`, not this method's answer straight through.
   */
  static async listActiveNodes(page = 0, size = MAX_PAGE_SIZE): Promise<Page<NoteNode>> {
    const response = await apiClient.get('/notenodes/active', { params: { page, size } });

    return readListPage<NoteNode>(response?.data, page, size);
  }

  static async createNode(node: NoteNode) {
    const res = await apiClient.post('/notenodes', node);
    return res.data;
  }

  /**
   * P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5, your words "Both" and "all of them"): the folder rename names
   * the counter the row was read at, in the body this address already had. A rename from a window holding an old view of
   * the folder is refused 409 ("This folder has been changed by someone else since it was last seen: the rename was
   * refused.") - and `subject` says FOLDER because both tables' eight refusals are built in ONE place
   * (`backend/.../service/RevisionGuard.java`), which is what keeps eight addresses from growing eight sentences.
   */
  static async renameNode(nodeId: string, title: string, revision: number) {
    const url = `/notenodes/${nodeId}/rename`;

    const res = await apiClient.patch(url, {
      newTitle: title,
      revision,
    });

    return res.data;
  }

  /** P5.7: a folder delete is a write on the folder row, so it names the state it writes from - a body on a DELETE,
   *  through axios's `data` option. The last-root refusal (409, "... is the last root of the tree and cannot be
   *  deleted.") is untouched by this piece and still reaches `confirmDeleteNode` as its own sentence. */
  static async deleteNode(nodeId: string, revision: number) {
    const url = `/notenodes/${nodeId}`;
    const res = await apiClient.delete(url, { data: { revision } });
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
  /** P5.10: one page of that history, newest first; the `[]` the paragraph above names is now an empty page. */
  static async listNodeHistory(nodeId: string, page = 0, size = TABLE_PAGE_SIZE): Promise<Page<NoteNodeHistory>> {
    const url = `/notenodesHistory/${nodeId}`;

    const res = await apiClient.get(url, { params: { page, size } });

    return readListPage<NoteNodeHistory>(res.data, page, size);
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
  /** P5.10: a page of the marked folders, newest first. Asked with `MAX_PAGE_SIZE` for the same reason its twin is:
   *  the tree shows every marked folder while its tick is on, so the reader walks this answer to its end. */
  static async listTrashNodes(page = 0, size = MAX_PAGE_SIZE): Promise<Page<NoteNode>> {
    const res = await apiClient.get('/notenodes/inactive', { params: { page, size } });

    return readListPage<NoteNode>(res.data, page, size);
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
   *
   * P5.7 (2026-10-29/30): the folder twin of `NoteService.restoreNote` - the counter the trash row was read at travels
   * in a `{ revision }` body, the claim is judged before the "already active, nothing written" answer, and the 204 and
   * the fact that it writes nothing are untouched.
   */
  static async restoreNode(nodeId: string | null, revision: number): Promise<void> {
    await apiClient.patch(`/notenodes/${nodeId}/restore`, { revision });
  }
}
