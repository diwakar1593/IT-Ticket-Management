
import api from "./api";

import type {
    TicketCategory,
    TicketPriority,
    DepartmentOption,
} from "../types/lookup.types";

import type {
    PaginatedResponse,
} from "../types/ticket.types";

const lookupService = {
    getCategories: async (): Promise<TicketCategory[]> => {
        const response = await api.get<TicketCategory[]>(
            "/ticket-categories"
        );

        return response.data;
    },

    getPriorities: async (): Promise<TicketPriority[]> => {
        const response = await api.get<TicketPriority[]>(
            "/ticket-priorities"
        );

        return response.data;
    },

    getDepartments: async (): Promise<DepartmentOption[]> => {
        const response = await api.get<
            PaginatedResponse<DepartmentOption>
        >(
            "/departments",
            {
                params: {
                    page: 0,
                    size: 100,
                },
            }
        );

        return response.data.content;
    },
};

export default lookupService;
