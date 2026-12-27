export interface TicketStatus {
  id: string;
  code: string;
  name: string;
}

export interface TicketStatusUpdateRequest {
    statusCode: string;
    comment?: string;
}