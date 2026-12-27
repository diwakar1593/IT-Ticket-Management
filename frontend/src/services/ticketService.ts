
import api from "./api";

import type {
    TicketSummary,
    TicketDetails,
    TicketCreateRequest,
    PaginatedResponse,
    TicketSearchParams,
} from "../types/ticket.types";
import type { TicketStatusUpdateRequest } from "../types/ticket-status.types";

const ticketService = {

    // Retrieve paginated ticket list
    getTickets: async (
        page: number = 0,
        size: number = 20
    ): Promise<PaginatedResponse<TicketSummary>> => {

        const response = await api.get<PaginatedResponse<TicketSummary>>(
            "/tickets",
            {
                params: {
                    page,
                    size,
                },
            }
        );

        return response.data;
    },

    // Retrieve a ticket using its UUID
    getTicketById: async (
        id: string
    ): Promise<TicketDetails> => {

        const response = await api.get<TicketDetails>(
            `/tickets/${id}`
        );

        return response.data;
    },

    // Create a new ticket
    createTicket: async (
        request: TicketCreateRequest
    ): Promise<TicketDetails> => {

        const response = await api.post<TicketDetails>(
            "/tickets",
            request
        );

        return response.data;
    },

    // Update the status of a ticket
    updateTicketStatus: async (
        ticketId: string,
        request: TicketStatusUpdateRequest
    ): Promise<void> => {
        await api.patch<void>(
            `/tickets/${ticketId}/status`,
            request
        );
    },

    getSupportQueue: async (
        params: TicketSearchParams
    ): Promise<PaginatedResponse<TicketSummary>> => {
        const response = await api.get<
            PaginatedResponse<TicketSummary>
        >("/tickets", {
            params: {
                page: params.page,
                size: params.size,
                ...(params.search && { search: params.search }),
                ...(params.statusCode && {
                    statusCode: params.statusCode,
                }),
                ...(params.priorityCode && {
                    priorityCode: params.priorityCode,
                }),
            },
        });

        return response.data;
    },

};

export default ticketService;
