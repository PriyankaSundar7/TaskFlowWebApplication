export interface Attachment {
  id: number;
  ticketId: number;
  fileName: string;
  fileSize?: number;
  uploadedBy?: string;
  createdAt?: string;
}
