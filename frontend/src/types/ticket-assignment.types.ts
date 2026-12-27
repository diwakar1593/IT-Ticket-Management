
export interface TicketAssignmentRequest {
    assignedToUserId: string;
    note?: string;
}

export interface TicketAssignment {
    id: string;
    ticketId: string;
    ticketNumber: number;
    assignedToUserId: string;
    assignedToName: string;
    assignedByUserId: string;
    assignedByName: string;
    assignedAt: string;
    unassignedAt: string | null;
    note: string | null;
    current: boolean;
}
