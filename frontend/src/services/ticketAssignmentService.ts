
import api from "./api";
import type {
    TicketAssignment,
    TicketAssignmentRequest,
} from "../types/ticket-assignment.types";

const ticketAssignmentService = {
    getAssignmentHistory: async (
        ticketId: string
    ): Promise<TicketAssignment[]> => {
        const response = await api.get<TicketAssignment[]>(
            `/tickets/${ticketId}/assignments`
        );

        return response.data;
    },

    assignTicket: async (
        ticketId: string,
        request: TicketAssignmentRequest
    ): Promise<TicketAssignment> => {
        const response = await api.post<TicketAssignment>(
            `/tickets/${ticketId}/assignments`,
            request
        );

        return response.data;
    },

    unassignTicket: async (
        ticketId: string
    ): Promise<void> => {
        await api.delete(
            `/tickets/${ticketId}/assignments`
        );
    },
};

export default ticketAssignmentService;
