export interface Comment {
  id: number;
  ticketId: number;
  author: string;
  content: string;
  createdAt?: string;
}

export interface CommentRequest {
  content: string;
}
