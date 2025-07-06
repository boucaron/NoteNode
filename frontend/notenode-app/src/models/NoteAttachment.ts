export interface NoteAttachment {
  sha256Signature: string;
  filename: string;
  sizeBytes: number;
  mimeType: string;
  createdAt: string;   // ISO date string, corresponds to OffsetDateTime in Java
  isDeleted: boolean;
}