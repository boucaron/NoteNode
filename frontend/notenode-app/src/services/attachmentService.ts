import axios from 'axios';
import { NoteAttachment } from '../models/NoteAttachment';

export class AttachmentService {

  static async listAttachments(): Promise<NoteAttachment[]> {
    const res = await axios.get('/api/attachments/list');
    return res.data || [];
  }

}