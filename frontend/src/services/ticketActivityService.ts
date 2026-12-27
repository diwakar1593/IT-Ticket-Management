
import api from "./api";

import type {
  TicketComment,
  TicketCommentCreateRequest,
  TicketHistory,
} from "../types/ticket-activity.types";

import type { PaginatedResponse } from "../types/ticket.types";

const ticketActivityService = {
  getComments: async (
    ticketId: string,
    page = 0,
    size = 20
  ): Promise<PaginatedResponse<TicketComment>> => {
    const response = await api.get<PaginatedResponse<TicketComment>>(
      `/tickets/${ticketId}/comments`,
      { params: { page, size } }
    );

    return response.data;
  },

  addComment: async (
    ticketId: string,
    request: TicketCommentCreateRequest
  ): Promise<TicketComment> => {
    const response = await api.post<TicketComment>(
      `/tickets/${ticketId}/comments`,
      request
    );

    return response.data;
  },

  getHistory: async (
    ticketId: string,
    page = 0,
    size = 20
  ): Promise<PaginatedResponse<TicketHistory>> => {
    const response = await api.get<PaginatedResponse<TicketHistory>>(
      `/tickets/${ticketId}/audit-history`,
      { params: { page, size } }
    );

    return response.data;
  },
};

export default ticketActivityService;
