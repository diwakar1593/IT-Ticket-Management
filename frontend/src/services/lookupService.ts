
import api from "./api";

import type {
  TicketCategory,
  TicketPriority,
} from "../types/lookup.types";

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
};

export default lookupService;
