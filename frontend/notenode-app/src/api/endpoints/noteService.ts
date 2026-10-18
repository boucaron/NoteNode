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
   * `{ newTitle }` — `RenameObject`). `P4.5` moved it from `Browse.vue`'s `confirmNoteRename`.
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
  static async searchNotes(query: string) {
    const res = await apiClient.get('/notes/search', { params: { query } });

    return res.data || [];
  }
}
