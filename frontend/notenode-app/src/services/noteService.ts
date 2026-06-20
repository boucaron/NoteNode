import axios from 'axios';

export class NoteService {

  static async getNotesByParent(parentId: string) {
    const url = `/api/notes/parent/${parentId}`;

    const res = await axios.get(url);

    return res.data || [];
  }

   static async deleteNote(noteId: string) {
    const res = await axios.delete(`/api/notes/${noteId}`);
    return res.data;
  }

  


}