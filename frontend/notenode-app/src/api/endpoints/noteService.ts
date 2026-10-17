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
}
