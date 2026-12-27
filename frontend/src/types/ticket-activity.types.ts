
export interface TicketComment {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  commentText: string;
  internal: boolean;
  createdAt: string;
}

export interface TicketCommentCreateRequest {
  commentText: string;
  internal: boolean;
}

export interface TicketHistory {
  id: string;
  ticketId: string;
  changedByUserId: string;
  changedByName: string;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  changedAt: string;
}
