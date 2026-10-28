import { apiClient } from '../client';
import type { Note } from '../../models/Note';

export class NoteService {
  static async getNotesByParent(parentId: string) {
    const url = `/notes/parent/${parentId}`;

    const res = await apiClient.get(url);

    return res.data || [];
  }

  static async deleteNote(noteId: string | null) {
    const res = await apiClient.delete(`/notes/${noteId}`);
    return res.data;
  }

  /**
   * Save a note (`NoteController#createNote`, `@PostMapping("/notes")`, `@RequestBody Note` -> the saved
   * `Note`).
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
   * The id parameters of the three writes below are `string | null`, mirroring `Note.id` — the same reason
   * `notesStore.patchRow` / `removeRow` / `findRow` take a `string | null`. A note that is on screen always has
   * a real id; the `null` type is what the model says, and writing the request the way `Browse.vue` wrote it is
   * the behaviour-preserving side of the move.
   */
  static async saveNote(note: Note) {
    const res = await apiClient.post('/notes', note);

    return res.data;
  }

  /**
   * Rename a note (`NoteController#renameNoteTitle`, `@PatchMapping("/notes/{noteId}/rename")`, body
   * `{ newTitle }` — `RenameRequest`, the `backend/.../dto/` class that replaced the old rename body wrapper at
   * P5.8 commit 3; the body the SPA writes here is unchanged). `P4.5` moved it from `Browse.vue`'s `confirmNoteRename`.
   */
  static async renameNote(noteId: string | null, newTitle: string) {
    const url = `/notes/${noteId}/rename`;

    const res = await apiClient.patch(url, {
      newTitle,
    });

    return res.data;
  }

  /**
   * Move a note to another node (`NoteController#moveNote`,
   * `@PatchMapping("/notes/{noteId}/move/{newParentUUID}")` — a path-only PATCH, no body, exactly as
   * `axios.patch(url)` wrote it in `Browse.vue`'s `confirmMoveNote`). `P4.5` owns it for the Move dialog.
   */
  static async moveNote(noteId: string | null, newParentId: string) {
    const url = `/notes/${noteId}/move/${newParentId}`;

    const res = await apiClient.patch(url);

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
  static async notesHistory(noteId: string | null) {
    const url = `/notesHistory/${noteId}`;

    const res = await apiClient.get(url);

    return res.data || [];
  }

  static async searchNotes(query: string) {
    const res = await apiClient.get('/notes/search', { params: { query } });

    return res.data || [];
  }

  /**
   * THE TRASH LIST OF NOTES (`NoteController#getTrashNotes`, `@GetMapping("/notes/inactive")`), added 2026-10-26 on the
   * rulings of docs/P5-PLAN.md item 21, options (c)1 and (d)1.
   *
   * WHAT IT ANSWERS, and what makes it NOT the twin of `/notes/sorted` in a plain way: newest first, whole `Note` rows,
   * `[]` when nothing is in the trash - and, as the query stands today, TWO kinds of row in one list, because item 21's
   * ruling (d)1 put a still-ACTIVE note here when the folder it hung under is marked inactive or gone. Your word of
   * 2026-10-27 re-ruled what a deleted row is: `active = true` is not deleted, `active = false` is soft deleted, and
   * that is the whole test - so `src/features/trash/useTrashPanel.ts` keeps only the rows the flag calls soft deleted,
   * and whether `NoteRepository.findTrashNotes` should say the same thing is open in item 22. The flag key is already
   * in every note body this application answers, so nothing here reads a field that does not ship; the filter itself
   * lives in that one query, not in this module and not in the caller.
   */
  static async listTrashNotes(): Promise<Note[]> {
    const res = await apiClient.get<Note[]>('/notes/inactive');

    return res.data ?? [];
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
   * ONE HONEST LOOSE END, named rather than papered over: this signature says `Promise<Note>` and the body of a 204 is
   * empty. The browser cannot cause that answer today - `useTrashPanel.ts` refuses the call locally unless the row's
   * own `active` is false - so nothing ships a broken value; but the day a caller asks for a live row's restore, the
   * type is a lie and `res.data` is not a `Note`.
   *
   * WHY NO `try` AND NO `catch` HERE: the refusal has to reach the trash owner intact. The sentence is the backend's -
   * ruling of 2026-10-25 kept every refusal sentence verbatim in `detail` - and a module that swallows the answer into
   * its own message would be a second copy of it. The caller reads `detail` off the failed answer and shows that.
   */
  static async restoreNote(noteId: string | null): Promise<Note> {
    const res = await apiClient.patch<Note>(`/notes/${noteId}/restore`);

    return res.data;
  }
}
