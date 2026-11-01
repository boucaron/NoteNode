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
   * One page of the active-node list (`NoteNodeController#getActiveNoteNodes`, `NoteNodeController.java:86`, answering
   * `/notenodes/active` through `NoteNodeService#getAllActiveNodesSortedByCreateDate`).
   *
   * THE ADDRESS WAS RENAMED IN THIS COMMENT, NOT IN THE CODE (2026-11-01, candidate 1 of `docs/P5-PLAN.md` section 5,
   * closed on the owner's word): it used to name `NoteController#getAllActiveNodes`, which is not what serves this call -
   * `NoteController` is the note half of this server and never had an active-node read on it. The class and method named
   * here are the ones a reader finds by searching the shipped tree for the address.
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

  /**
   * MOVE ONE FOLDER (`NoteNodeMoveController#moveFolder`, `@PatchMapping("/notenodes/{nodeId}/move/{newParentId}")`),
   * the address item 26 of docs/P5-PLAN.md section 2 was written to hold and your answer 1 spelled - the folder twin of
   * `NoteService.moveNote`, which this application has had since P4 while a folder had no way to be relocated at all.
   *
   * ONE ROW IS WRITTEN AND THE WHOLE SUBTREE TRAVELS WITH IT. Every note and every folder under the moved one hangs off
   * its identifier, and an identifier does not change, so this call has no subtree work and asks for no subtree read -
   * unlike the guard behind it, which walks the parents ABOVE the target and nothing below the moved folder
   * (`NoteNodeRepository#countMovedFolderOnTheParentsAbove`, your ruling 3, option b).
   *
   * THE REFUSALS IT CAN ANSWER, each in the one `application/problem+json` shape with the refusing site's own sentence
   * in `detail`, and none of them caught or re-worded here (the ruling of 2026-10-25, kept the way `restoreNode` keeps
   * it): 409 "A folder cannot be moved into itself or into one of its own folders: that move would close a loop the tree
   * cannot be read past." (your ruling 2), 409 for either marked refusal (your answers 5 and 6), 409 "This folder is a
   * root of the tree and cannot be moved: a root stays at the top level (folder ID ...)" (your word of 2026-10-30,
   * "you cannot move the root", the whole of it - and the reason this address answers it rather than the browser: no
   * half of that ruling was written about the browser, so `Move` stays live over a picked root and this sentence is what
   * the person who confirms reads), 409 for a counter that
   * is out of date and 400 for a body that names none (your answer 7, both built by `service/RevisionGuard`), 404
   * naming BOTH identifiers when either half of the path names no row, 400 for a path half that is not an identifier,
   * 401 for a caller whose credentials name nobody and 500 for a storage failure.
   *
   * THE ANSWER WITH NOTHING TO WRITE (your word of 2026-10-30, answer (b) of item 26's last open question):
   * **204 with no body** when the folder named is the one this folder ALREADY hangs under. Nothing was saved, so the
   * row's counter did not move, nobody was stamped and no history row was written - and this method hands back no body
   * to adopt a counter from, which is why the return is `unknown` and not a `NoteNode`: the same reason
   * `NoteService.restoreVersion` and `restoreNode` promise nothing for the half of an answer that carries nothing
   * (`src/api/client.test.ts` ask 22's lesson: a signature that promises a row a 204 cannot supply is a lie).
   *
   * WHAT THE CALLER MUST SEND: the counter the row was read at (P5.7, your word "all of them" - a move is a write on
   * the folder row like a rename, a delete and a restore are), and nothing else. The who is read off the caller's own
   * credentials by the backend (item 28, your word "every write names its caller") and can never be supplied here.
   *
   * WHAT COMES BACK is either the folder as it now stands - its identifier, its new parent, its counter one higher,
   * its who and its when - and `../features/move/useMoveFolderDialog.ts` adopts the counter and the stamp from it before
   * it re-reads the tree; or nothing at all, which is that file's signal that the move wrote nothing and the tree needs
   * no re-read.
   */
  static async moveFolder(nodeId: string, newParentId: string, revision: number): Promise<unknown> {
    const res = await apiClient.patch(`/notenodes/${nodeId}/move/${newParentId}`, { revision });

    return res.data;
  }
}
