import { apiClient } from '../client';
import { NoteAttachment } from '../../models/NoteAttachment';

export class AttachmentService {
  static async listAttachments(): Promise<NoteAttachment[]> {
    const res = await apiClient.get('/attachments/list');
    return res.data || [];
  }
}
