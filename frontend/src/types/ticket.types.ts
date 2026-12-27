
export interface TicketSummary {
  id: string;
  ticketNumber: number;
  title: string;
  requesterName: string;
  assignedToName: string | null;
  categoryName: string;
  statusCode: string;
  statusName: string;
  priorityCode: string;
  priorityName: string;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketDetails extends TicketSummary {
  description: string;
  requesterId: string;
  assignedToId: string | null;
  categoryId: string;
  statusId: string;
  priorityId: string;
  resolvedAt: string | null;
  closedAt: string | null;
  version: number;
}

// Request payload for creating a ticket
export interface TicketCreateRequest {
  title: string;
  description: string;
  categoryId: string;
  priorityId: string;
  dueAt?: string | null;
}

// Spring Boot Page response
export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  numberOfElements: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}


export interface TicketSearchParams {
    page: number;
    size: number;
    search?: string;
    statusCode?: string;
    priorityCode?: string;
}