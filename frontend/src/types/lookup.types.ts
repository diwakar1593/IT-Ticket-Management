
export interface TicketCategory {
  id: string;
  name: string;
  description: string | null;
}

export interface TicketPriority {
  id: string;
  code: string;
  name: string;
  displayOrder: number;
}
