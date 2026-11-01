import { apiClient } from '../client';
import { readListPage, TABLE_PAGE_SIZE } from '../paging';
import type { Page } from '../../models/Page';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';
import type { NoteSearchResult } from '../../models/NoteSearchResult';

/**
 * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the four LIST reads of this module answer a `Page` now, not an
 * array. The backend half is `NoteController` / `NoteHistoryController` taking a `Pageable` and the numbers in
 * `application.yaml` (default 50, ceiling 200). What changed here is the unwrap - `res.data || []` became
 * `readListPage(res.data, page, size)`, because a page answer carries no `[]` to fall back to - and the two arguments
 * each read takes. `page` counts from 0, the counting the backend uses (`one-indexed-parameters: false`); a table that
 * counts from 1 (Quasar's own pager) converts at its own boundary, not here.
 *
 * THE ORDER IS THE BACKEND'S and nothing here changes it: `backend/.../web/Paging.java` drops a `sort=` a caller
 * sends, and each address keeps the ORDER BY its own query carries. So no reader here sorts a list, and the columns of
 * the paged tables stopped claiming they could.
 *
 * THE OLDER COMMENTS IN THIS FILE THAT DESCRIBE AN ARRAY ANSWER are kept where they were written and dated by what
 * they say, not rewritten: each of the four methods below carries its own P5.10 line saying what the answer is today.
 * One of those paragraphs carries non-ASCII characters (a long dash and an ellipsis) and is named rather than retyped,
 * on the plan's rule about such lines.
 */
export class NoteService {
  /**
   * The notes under one folder (`GET /notes/parent/{id}`), one page of them (P5.10).
   *
   * `page` is which page of THIS folder's notes is wanted, `size` how many a page carries, and the answer's own
   * `totalElements` is how many notes the folder has in total - which is what the notes table's pager is drawn from.
   */
  static async getNotesByParent(parentId: string, page = 0, size = TABLE_PAGE_SIZE): Promise<Page<Note>> {
    const url = `/notes/parent/${parentId}`;

    const res = await apiClient.get(url, { params: { page, size } });

    return readListPage<Note>(res.data, page, size);
  }

  /**
   * P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5, your answer "all of them" and your word "json"): a delete is
   * a WRITE on the note row, so it names the counter the caller read that row at. The address used to be path-only and
   * now carries a body; axios sends a DELETE body through its `data` option, which is the one spelling that puts a body
   * on a DELETE without inventing a second verb.
   *
   * WHAT THE CALLER IS ANSWERED when the row has moved since it was read: 409 with "This note has been changed by
   * someone else since it was last seen: the delete was refused." in `detail`, and this module does not swallow it -
   * `confirmDeleteNote` shows what arrives, the same rule the restore refusal above follows.
   */
  static async deleteNote(noteId: string | null, revision: number) {
    const res = await apiClient.delete(`/notes/${noteId}`, { data: { revision } });
    return res.data;
  }

  /**
   * Create one note (`NoteController#createNote`, `@PostMapping("/notes")`, `@RequestBody NoteWriteRequest` -> the saved
   * `Note`).
   *
   * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "b"): this method was `saveNote`, and one method served two
   * jobs - making a note that did not exist, and overwriting the note already on screen. They are two methods now,
   * `createNote` here and `updateNote` below, one per verb. A create whose body names an identifier the database already
   * has is refused 409 with "A create must not name an identifier the database already has: a note with ID ... already
   * exists.", and the editor's save cannot reach that refusal any more because it no longer posts here.
   *
   * `P4.5` moved it here from `Browse.vue`'s raw axios `POST` (the New-note dialog's write; `docs/P4-PLAN.md`
   * §A assigns the OTHER `POST /notes` site — the editor's save path — to `P4.6`, which is why
   * `Browse.vue` still imports axios after this commit). Two things moved with it:
   *  - the `/api` prefix: the path below is prefix-free because `src/api/client.ts` carries `baseURL`
   *    (decision D16, gotcha G44 — keeping the prefix would request `/api/api/notes`), and
   *  - the envelope unwrap: the handlers used to read `response.data`, they now read what this returns.
   *
   * `client.test.ts` composes this request and asserts the URI is the one `Browse.vue` used to write out
   * in full; no gate and no backend capture pair can see which module issues it (G27/G44), so that test is
   * the rung this claim stands on.
   *
   * The id parameters of `renameNote` / `moveNote` / `deleteNote` below are `string | null`, mirroring `Note.id` — the
   * same reason `notesStore.patchRow` / `removeRow` / `findRow` take a `string | null`. A note that is on screen always
   * has a real id; the `null` type is what the model says, and writing the request the way `Browse.vue` wrote it is the
   * behaviour-preserving side of the move. `updateNote` is the one exception, since 2026-10-29: its own block names why.
   */
  static async createNote(note: Note) {
    const res = await apiClient.post('/notes', note);

    return res.data;
  }

  /**
   * EDIT one note (`NoteController#updateNote`, `@PatchMapping("/notes/{noteId}")`, body `NoteWriteRequest` -> the saved
   * `Note`). P5.6, 2026-10-29, your word "b": this is where the editor's Save goes now, where it used to post the whole
   * row to `/notes` and have it replaced in silence. The note edited is the one in the PATH - the `id` key inside the
   * body travels as the row the browser holds and the backend does not read it, which
   * `NoteControllerTest.patchNotesEditsTheNoteThePathNamesAndHandsTheBodyToTheService` pins with a path and a body that
   * name different notes. No such note answers 404 ("Note with ID ... not found.").
   *
   * P5.7 (2026-10-29/30): the body now also names the counter the editor read this row at, because `NoteWriteRequest`
   * carries `revision` and `NoteController#toNoteEntity` copies it onto the row the service judges. There is nothing
   * new to pass here - the counter travels on the `Note` this method is handed - which is exactly why the caller MUST
   * hand a row that carries a real one, and why every successful write adopts the number the ANSWER carries (the
   * save path in `src/features/editor/useMarkdownEditor.ts` spells that out: a client that kept its own old number
   * would refuse its OWN next save).
   *
   * The two refusals of this piece reach the caller unchanged: 400 "A note save must name the revision it writes from:
   * this request carries none." and 409 "This note has been changed by someone else since it was last seen: the save
   * was refused."
   *
   * WHY `noteId` IS TYPED `string` AND NOT `string | null` (ruling (b) of 2026-10-29, your word "refuse"): the row a
   * save edits is the row the editor holds, and `handleSaveNote` refuses a row with no identifier before it asks for
   * anything. The type carries that ruling - this client cannot compose `/notes/null` at all, and a caller that tries
   * is stopped by the typechecker rather than by a server's 400.
   */
  static async updateNote(noteId: string, note: Note) {
    const res = await apiClient.patch(`/notes/${noteId}`, note);

    return res.data;
  }

  /**
   * Rename a note (`NoteController#renameNoteTitle`, `@PatchMapping("/notes/{noteId}/rename")`, body
   * `{ newTitle }` — `RenameRequest`, the `backend/.../dto/` class that replaced the old rename body wrapper at
   * P5.8 commit 3; the body the SPA writes here is unchanged).
   *
   * P5.7 (2026-10-29/30): `RenameRequest` gained `revision`, so the counter rides in the body this address already had
   * - no new shape, no new address. A rename from a window holding an old view of the note is refused 409 with the
   * rename's own sentence, and the row on screen keeps the title it already shows rather than silently taking the one
   * somebody else wrote.
   */
  static async renameNote(noteId: string | null, newTitle: string, revision: number) {
    const url = `/notes/${noteId}/rename`;

    const res = await apiClient.patch(url, {
      newTitle,
      revision,
    });

    return res.data;
  }

  /**
   * Move a note to another node (`NoteController#moveNote`,
   * `@PatchMapping("/notes/{noteId}/move/{newParentUUID}")`). `P4.5` owns it for the Move dialog.
   *
   * P5.7 (2026-10-29/30): this address used to be path-only - `axios.patch(url)`, no body - and a guard needs one more
   * thing to compare, so it now carries a `{ revision }` body (`dto/RevisionRequest`). The counter is the NOTE row's:
   * this path writes the note's parent, and the folder it moves INTO is not written here and is not claimed here. The
   * folder move this address is the twin of is docs/P5-PLAN.md item 26, opened and ruled on 2026-10-30
   * (`NoteNodeMoveController`).
   *
   * THE ANSWER WITH NOTHING TO WRITE, on your word of 2026-10-31 ("Yes same job": item 26's answer (b), given to the
   * FOLDER move on 2026-10-30 and then to this one). **204 with no body** when the note named already hangs under the folder
   * named: nothing saved, no counter moved, nobody stamped, no trigger, no history row. And this method hands back no
   * body to adopt a counter from, which is why the return is `unknown` and not a `Note` - the same reason
   * `restoreVersion` and `restoreNode` promise nothing for the half of an answer that carries nothing (`src/api/client.test.ts`
   * ask 22's lesson), and the same reason `NodeService.moveFolder` says it.
   *
   * THE REFUSED DESTINATION, on your word of 2026-10-31 ("same story, the node is deleted you cannot move the note"): a
   * folder the delete has MARKED does not receive a note, and this address answers **409** with the service's own sentence
   * - "This note cannot be moved into a deleted folder (folder ID …): restore that folder first, or choose another one."
   * It is the asymmetry this project had and did not fix on its own (docs/P5-ITEM26-STOP-20261031-0015.md item 2): the
   * tree's own pick refusal (`src/features/browse/useBrowseTreeWiring.ts`'s `onMoveNoteSelect`) refuses a click on a row
   * the delete has marked, but a folder that was live when it was clicked and marked before this request arrived would
   * have re-hung a live note under a hidden folder, and the folder walk keeps only active rows - so that note and
   * everything under it left every reading of the tree while still carrying active = TRUE. Only the service can refuse
   * that, and since this ruling it does. The dialog shows the sentence it is given (`confirmMoveNote` shows what arrives),
   * so no browser-side half was added for it.
   *
   * THE SAME RULING'S OTHER SIDE, said here because this file is where the address is described (your word of 2026-10-31,
   * "A deleted note should not be movable, you should restore it first just like for the node"): a note the delete has
   * marked is refused too, 409 with "This note is deleted and cannot be moved: restore it first (note ID …)". What the
   * browser already did about that row is the menu, not a guard - `src/features/ui/menuGroups.ts` measures the `Move`
   * entry dark over a deleted note and has no other opener, so the dark entry was the whole refusal and this sentence is
   * the half for a screen that drew the menu before the delete happened.
   */
  static async moveNote(noteId: string | null, newParentId: string, revision: number): Promise<unknown> {
    const url = `/notes/${noteId}/move/${newParentId}`;

    const res = await apiClient.patch(url, { revision });

    return res.data;
  }

  /**
   * The PostgreSQL full-text search endpoint (`NoteController#searchNotes`, `@RequestParam String query`).
   *
   * P4.3 moved this request out of the raw GET `Browse.vue` used to write — the one that spelled the proxy
   * prefix out in full — onto the shared client, so the path below is prefix-free and the client's `baseURL`
   * supplies it. The URI proof lives in `src/api/client.test.ts`, which composes the request and asserts the
   * answer is the same URI as before the client existed.
   *
   * Deliberately not spelled out in this comment, twice over (gotcha G36: an acceptance grep must not match
   * the text written to explain it — which applies to a comment in `src` and to a test assertion alike): the
   * path below is the request as the code writes it, and the full URI with the proxy prefix is data that is
   * asserted in the test that measures the client (`src/api/client.test.ts`), the file that holds this
   * project's URI list as string literals.
   */
  /**
   * The history list of one note (`NoteController#listHistory`, `@GetMapping("/notesHistory/{noteId}")` ->
   * a JSON array of `NoteHistory`, `[]` for an unknown id — both shapes are measured in
   * `docs/baseline/auth-shapes-20261018-p4.6-bearer.txt`: `dba2c8c7…` answers 9 keys per entry, the all-zero
   * uuid answers `[]`).
   *
   * **`P4.7` moved it here from `HistoryDialog.vue`'s raw `axios.get` — the app's LAST raw-axios site outside
   * `src/api/**`** (`docs/P4-PLAN.md` §A "axios outside `src/api`", §E.1's `P4.7` row). Two things travelled
   * with it, exactly the pair `P4.5` recorded for the note writes:
   *  - the `/api` prefix is dropped here because `src/api/client.ts` carries `baseURL` (decision D16, G44);
   *  - the envelope is unwrapped here (`res.data`), so the caller reads what this returns instead of
   *    `response.data`.
   * What the caller keeps is the dialog TEXT `'URL was = ' + url + ' error = ' + error`, and that string still
   * spells the prefix out because it is what the user reads, not what the browser sends (G27/G44). The URI
   * proof is composed in `src/api/client.test.ts` (the rung G46 asks for: no gate and no backend capture pair
   * can see which module issues a request).
   *
   * `noteId` is `string | null` for the same reason the three note writes above are (`Note.id` is typed that
   * way): the shipped call site built `'/api/notesHistory/' + selectedNote.value[0].id`, and string concatenation
   * turns a `null` id into `/api/notesHistory/null`. A template literal keeps that behaviour exactly; making the
   * parameter `string` would have made the call site lie about a case the model says can happen.
   */
  /** P5.10: one PAGE of that history, newest first, `page` counting from 0. The `[]` the paragraph above names is now
   *  an empty page - `content: []` with `totalElements: 0` - which is still a fact about the data and not a failure. */
  static async notesHistory(noteId: string | null, page = 0, size = TABLE_PAGE_SIZE): Promise<Page<NoteHistory>> {
    const url = `/notesHistory/${noteId}`;

    const res = await apiClient.get(url, { params: { page, size } });

    return readListPage<NoteHistory>(res.data, page, size);
  }

  /**
   * FULL-TEXT SEARCH over the notes of this app (`NoteController#searchNotes`, `@RequestParam String query`).
   *
   * P5.5 (2026-10-29): the return type is `NoteSearchResult[]`, not `Note[]`, because the answer gained the `snippet`
   * member - the window of the note's own text around the words that were typed. The six note members are unchanged,
   * so every caller that treated a hit as a note still can. What the typed text does on its way through this file did
   * not change: it travels to the address verbatim, and nothing here screens it.
   */
  /** P5.10: a page of hits, ranked, and the paragraph above this line describes the array this used to answer. The
   *  suggestion dropdown asks for one page of `SUGGESTION_PAGE_SIZE` and never asks for a second one. */
  static async searchNotes(query: string, page = 0, size = TABLE_PAGE_SIZE): Promise<Page<NoteSearchResult>> {
    const res = await apiClient.get('/notes/search', { params: { query, page, size } });

    return readListPage<NoteSearchResult>(res.data, page, size);
  }

  /**
   * THE TRASH LIST OF NOTES (`NoteController#getTrashNotes`, `@GetMapping("/notes/inactive")`), added 2026-10-26 on the
   * rulings of docs/P5-PLAN.md item 21, options (c)1 and (d)1.
   *
   * WHAT IT ANSWERS, and what makes it NOT the twin of `/notes/sorted` in a plain way: newest first, whole `Note` rows,
   * `[]` when nothing is in the trash, and since 2026-10-27 ONE kind of row - `NoteRepository.findTrashNotes` reads
   * `WHERE n.active = FALSE`, so a whole note hidden by a marked folder is not in this list. That closes item 21's
   * ruling (d)1, which used to put such a row here: your word of 2026-10-27 re-ruled what a deleted row is
   * (`active = true` is not deleted, `active = false` is soft deleted, and that is the whole test) and ask 5's answer
   * (b) changed the query to say the same thing. The flag key is already in every note body this application answers,
   * so nothing here reads a field that does not ship; the filter itself lives in that one query, not in this module
   * and not in the caller.
   */
  /** P5.10: a page of that whole-application trash list, newest first, `totalElements` counting every deleted note of
   *  every folder - which is why the panel that shows ONE folder's deleted rows reads it page by page to the end
   *  before it can count them (`src/features/trash/useTrashPanel.ts`). */
  static async listTrashNotes(page = 0, size = TABLE_PAGE_SIZE): Promise<Page<Note>> {
    const res = await apiClient.get('/notes/inactive', { params: { page, size } });

    return readListPage<Note>(res.data, page, size);
  }

  /**
   * BRING ONE NOTE BACK (`NoteController#restoreNoteById`, `@PatchMapping("/notes/{noteId}/restore")`), the address this
   * application has had since the marking-delete ruling of 2026-10-25 and which nothing in the browser called until
   * 2026-10-26. It is an update of a row the database has - never a create - and it answers FIVE ways, all proven by
   * `backend/src/test/.../NoteControllerTest` and named in the plan: 200 with the note this call actually marked
   * active, **204 with no body for a note that was already active** (re-pointed 2026-10-27, ask 8 answer (c1): it used
   * to be 200 with the row and nothing written, which was indistinguishable from a real restore), 404 for an identifier
   * there is no row for, 400 for a path that is not an identifier, and 409 with the service's own sentence in `detail`
   * while the folder above is absent or still marked.
   *
   * WHAT THE SIGNATURE PROMISES (ask 22, 2026-10-28, your word "fix it"): it used to say `Promise<Note>`, which was a
   * lie for one of those five answers - a 204 carries no body - and the row a 200 does carry is read by nobody here:
   * `useTrashPanel.ts` awaits this call and then re-reads the table. It promises nothing now, so there is no value a
   * 204 can fail to supply.
   *
   * P5.7 (2026-10-29/30): the restore is a write on this table, so it names the counter the trash row was read at -
   * which is why the trash reads (`GET /notes/inactive`) carry `revision` too, and why reaching the 204 "already
   * active, nothing written" now REQUIRES a named counter: a caller holding an old view of the row is refused before it
   * can be told there is nothing to do. The 204 itself is untouched.
   *
   * WHY NO `try` AND NO `catch` HERE: the refusal has to reach the trash owner intact. The sentence is the backend's -
   * ruling of 2026-10-25 kept every refusal sentence verbatim in `detail` - and a module that swallows the answer into
   * its own message would be a second copy of it. The caller reads `detail` off the failed answer and shows that.
   */
  static async restoreNote(noteId: string | null, revision: number): Promise<void> {
    await apiClient.patch(`/notes/${noteId}/restore`, { revision });
  }

  /**
   * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, your answer 3 of this row's seven opening questions -
   * "new address", and your word "B" on its word): bring ONE SAVED VERSION of a note back into the note row.
   * `PATCH /notes/{noteId}/restoreVersion/{savedVersionId}` on `NoteVersionRestoreController`.
   *
   * WHY ITS OWN WORD. This application already spells "restore" for un-marking a row - the method directly above, and
   * its folder twin - and this schema has already been caught once by one word meaning two things (`revision` on a row
   * beside `version_id` in the history chain, named in `src/models/Note.ts`). So a version restore has its own verb and
   * its own address, and nothing here is re-used to mean both.
   *
   * WHY THE BODY IS `{ revision }` AND NOTHING ELSE. Every write of both tables names the counter it writes from
   * (your answer "all of them" of 2026-10-29), and this is one of them: the number the caller read the NOTE row at, the
   * one its own `Note.revision` carries - not a number belonging to the saved version, which has none (your answer 4:
   * no new counter). The text comes from the saved state named in the path, so the body carries no title, no content,
   * and - unlike every other body of this module - no name either: the who a restore records is read by the server out
   * of the credentials this request arrives with, and a caller cannot stamp its own choice of who it was.
   *
   * WHAT THE CALLER GETS BACK, and why the return is `unknown` rather than a `Note`:
   *  - 200 with the note the row has become - title, text, the counter the row NOW carries, `lastChangedBy` and
   *    `lastChangedAt` - which is what keeps the client's next write from refusing itself;
   *  - 204 with no body at all when the saved version IS the text the row already carries (nothing written, the twin of
   *    the 204 ruling the recycle-bin restore carries since 2026-10-27);
   *  - a refusal in this application's one `application/problem+json` shape, which this module does not swallow -
   *    `src/features/history/useVersionRestore.ts` reads `detail` through `src/api/revisionAdoption.ts` and shows the
   *    server's own sentence, exactly as `src/features/trash/useTrashPanel.ts` has done for a refused restore since
   *    2026-10-26.
   */
  static async restoreVersion(
    noteId: string | null,
    savedVersionId: string | null,
    revision: number,
  ): Promise<unknown> {
    const res = await apiClient.patch(`/notes/${noteId}/restoreVersion/${savedVersionId}`, { revision });

    return res.data;
  }
}
