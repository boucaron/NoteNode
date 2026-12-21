import { apiClient } from '../client';
import { MAX_PAGE_SIZE, readListPage, TABLE_PAGE_SIZE } from '../paging';
import type { Page } from '../../models/Page';
import { NoteNode } from '../../models/NoteNode';
import type { NoteNodeHistory } from '../../models/NodeHistory';

/**
 * P5.10: the three list reads of this module answer a `Page`, asked with a page number and a size (`page` counts
 * from 0, the counting the backend uses). `listActiveNodes` and `listTrashNodes` default to `MAX_PAGE_SIZE` 200
 * because their only reader wants a whole list at once: the sidebar tree is one model built from every folder
 * (`src/stores/treeStore.ts`) and `src/api/paging.ts`'s `collectAllPages` walks the answer page by page to its
 * end. The history read defaults to `TABLE_PAGE_SIZE` 50 for a table with a pager.
 */
export class NodeService {
  /**
   * One page of the active-node list (`NoteNodeController#getActiveNoteNodes`, `NoteNodeController.java:86`, answering
   * `/notenodes/active` through `NoteNodeService#getAllActiveNodesSortedByCreateDate`) - the class and method named
   * here are the ones serving this address; `NoteController` never had an active-node read (comment corrected, not
   * code: `docs/P5-PLAN.md` section 5, candidate 1).
   *
   * P4.4 moved the request here from `src/api/endpoints/nodeTreeService.ts`, which was doing two jobs: this request
   * **and** building the tree out of the answer twice (`mainTree`/`mainMap` plus a second copy `moveTree`/`moveMap`
   * that node CRUD never patched, defect D-1). The shaping belongs to `src/features/tree/treeOps.ts` (`buildTree`),
   * fed by `collectAllPages`, not by this method's answer straight through.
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
   * P5.7 (docs/P5-PLAN.md section 6 row 5): the folder rename names the counter the row was read at, in the body
   * this address already had. A rename from a window holding a stale view of the folder is refused 409, and
   * `subject` says FOLDER because both tables' eight refusals are built in ONE place
   * (`backend/.../service/RevisionGuard.java`), which keeps eight addresses from growing eight sentences.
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
   *  through axios's `data` option. The last-root refusal (409) is untouched by this piece and still reaches
   *  `confirmDeleteNode` as its own sentence. */
  static async deleteNode(nodeId: string, revision: number) {
    const url = `/notenodes/${nodeId}`;
    const res = await apiClient.delete(url, { data: { revision } });
    return res.data;
  }

  /**
   * The FOLDER history read (`GET /notenodesHistory/{nodeId}`), the twin of `NoteService.notesHistory`: the address
   * is the folder twin of the note address, owned by `NoteNodeController` / its history twin, and the module that
   * owns every other node request owns this one. The path is prefix-free because `src/api/client.ts` carries
   * `baseURL: '/api'` (decision D16, gotcha G44), and the envelope is unwrapped here so the caller reads rows.
   *
   * Measured live on the running backend: every saved state of one folder, NEWEST FIRST, each row the eight fields
   * of `NoteNodeHistory`; a folder with no history row and an identifier naming no folder are both `[]` at 200; a
   * non-identifier path is 400. An empty list is a fact about the data, not a failure.
   *
   * P5.10: one page of that history, newest first; the `[]` above is now an empty page.
   */
  static async listNodeHistory(nodeId: string, page = 0, size = TABLE_PAGE_SIZE): Promise<Page<NoteNodeHistory>> {
    const url = `/notenodesHistory/${nodeId}`;

    const res = await apiClient.get(url, { params: { page, size } });

    return readListPage<NoteNodeHistory>(res.data, page, size);
  }

  /**
   * THE TRASH LIST OF FOLDERS (`NoteController#getInactiveNoteNodes`, `@GetMapping("/notenodes/inactive")`): the
   * twin of `listActiveNodes` for the folders the marking delete took out of the tree, newest first, every row
   * carrying `active = false`, `[]` when nothing is marked (ruling (c)1, docs/P5-PLAN.md item 21).
   *
   * Not a second way to build the sidebar: the tree is built from the ACTIVE list only (shaped by
   * `src/features/tree/treeOps.ts`), and a marked folder is invisible there by design; this list is only the
   * account of what was taken away. It names the marked folders, never what each one hides - marking marks NOTHING
   * ELSE: the notes under a marked folder keep their own `active` flag and their own parent, so they are reached by
   * selecting that folder (`src/features/trash/useTrashPanel.ts`).
   *
   * P5.10: a page of the marked folders, newest first; `MAX_PAGE_SIZE` for the same reason as its twin - the tree
   * shows every marked folder while its tick is on, so the reader walks this answer to its end.
   */
  static async listTrashNodes(page = 0, size = MAX_PAGE_SIZE): Promise<Page<NoteNode>> {
    const res = await apiClient.get('/notenodes/inactive', { params: { page, size } });

    return readListPage<NoteNode>(res.data, page, size);
  }

  /**
   * BRING ONE FOLDER BACK (`NoteNodeController#restoreNodeById`, `@PatchMapping("/notenodes/{nodeId}/restore")`),
   * the twin of `NoteService.restoreNote`.
   *
   * ONE ROW, AND THE WHOLE SUBTREE WITH IT: marking a folder active again is what lets the recursive walk reach
   * under it again, so this call has no subtree work of its own. A folder whose own folder above it is still marked
   * answers 409 naming which folder to restore first, and that answer is shown, not worked around (ruling (e)1).
   * 404 for an identifier the database does not have, 400 for a non-identifier path. No `catch`: the refusal
   * sentence belongs to the backend and the trash owner shows it as it arrives.
   *
   * `nodeId` is `string | null` because `src/models/NoteNode.ts` types the identifier that way, and a folder on
   * screen always has a real one. Writing the path the way the model allows keeps the shipped behaviour - a `null`
   * identifier becomes `/notenodes/null/restore` and the backend answers it 400 - instead of making the call site
   * pretend the case cannot happen.
   *
   * `Promise<void>` (ask 22): `Promise<NoteNode>` was a lie for the 204 half of the answer and the row the 200 half
   * carries is read by nobody - `useTrashPanel.ts` awaits this call and re-reads the tree. P5.7: the counter the
   * trash row was read at travels in a `{ revision }` body, judged before the "already active, nothing written"
   * answer; the 204 half is untouched.
   */
  static async restoreNode(nodeId: string | null, revision: number): Promise<void> {
    await apiClient.patch(`/notenodes/${nodeId}/restore`, { revision });
  }

  /**
   * MOVE ONE FOLDER (`NoteNodeMoveController#moveFolder`, `@PatchMapping("/notenodes/{nodeId}/move/{newParentId}")`,
   * docs/P5-PLAN.md item 26), the folder twin of `NoteService.moveNote`.
   *
   * ONE ROW IS WRITTEN AND THE WHOLE SUBTREE TRAVELS WITH IT: every note and folder under the moved one hangs off
   * its identifier, and an identifier does not change, so this call has no subtree work and asks for no subtree
   * read - unlike the guard behind it, which walks the parents ABOVE the target and nothing below the moved folder
   * (`NoteNodeRepository#countMovedFolderOnTheParentsAbove`, ruling 3 option b).
   *
   * THE REFUSALS IT CAN ANSWER, each in the one `application/problem+json` shape with the refusing site's own
   * sentence in `detail`, and none of them caught or re-worded here (kept the way `restoreNode` keeps it): 409 for
   * a move into itself or into one of its own folders (a loop the tree cannot be read past), 409 for either marked
   * refusal (rulings 5 and 6), 409 for moving a root - answered by this address rather than the browser, because
   * the ruling said nothing about the browser, so `Move` stays live over a picked root and the backend's sentence
   * is what the person who confirms reads - 409 for a stale counter and 400 for a body that names none (answer 7,
   * both built by `service/RevisionGuard`), 404 naming BOTH identifiers when either half of the path names no row,
   * 400 for a path half that is not an identifier, 401 for a caller whose credentials name nobody and 500 for a
   * storage failure.
   *
   * THE ANSWER WITH NOTHING TO WRITE (answer (b) of item 26's last open question): **204 with no body** when the
   * folder named is the one this folder ALREADY hangs under - nothing was saved, so the row's counter did not move,
   * nobody was stamped and no history row was written. This method hands back no body to adopt a counter from,
   * which is why the return is `unknown` and not a `NoteNode`: a signature that promises a row a 204 cannot supply
   * is a lie (ask 22's lesson, the same reason `NoteService.restoreVersion` and `restoreNode` promise nothing).
   *
   * WHAT THE CALLER MUST SEND: the counter the row was read at (P5.7 - a move is a write on the folder row like a
   * rename, a delete and a restore are), and nothing else. The who is read off the caller's own credentials by the
   * backend (item 28: every write names its caller) and can never be supplied here.
   *
   * WHAT COMES BACK is either the folder as it now stands - identifier, new parent, counter one higher, who and
   * when - and `../features/move/useMoveFolderDialog.ts` adopts the counter and the stamp from it before it
   * re-reads the tree; or nothing at all, which is that file's signal that the move wrote nothing and the tree
   * needs no re-read.
   */
  static async moveFolder(nodeId: string, newParentId: string, revision: number): Promise<unknown> {
    const res = await apiClient.patch(`/notenodes/${nodeId}/move/${newParentId}`, { revision });

    return res.data;
  }
}
