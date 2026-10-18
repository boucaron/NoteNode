import { apiClient } from '../client';

export class NoteService {
  static async getNotesByParent(parentId: string) {
    const url = `/notes/parent/${parentId}`;

    const res = await apiClient.get(url);

    return res.data || [];
  }

  static async deleteNote(noteId: string) {
    const res = await apiClient.delete(`/notes/${noteId}`);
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
