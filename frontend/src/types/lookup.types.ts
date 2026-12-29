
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

export interface DepartmentOption {
    id: string;
    name: string;
    description: string | null;
    active: boolean;
    createdAt: string;
    updatedAt: string;
}
