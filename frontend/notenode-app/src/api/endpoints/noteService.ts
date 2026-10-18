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
   * P4.3 moved this request out of `Browse.vue`'s raw axios call (`axios.get('/api/notes/search', ...)`)
   * onto the shared client, so the path is written without the `/api` prefix - axios joins it with the
   * client's `baseURL`. `src/api/client.test.ts` composes the URI and asserts it is still
   * `/api/notes/search?query=...`.
   */
  static async searchNotes(query: string) {
    const res = await apiClient.get('/notes/search', { params: { query } });

    return res.data || [];
  }
}
