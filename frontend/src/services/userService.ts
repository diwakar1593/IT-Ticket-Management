import api from "./api";
import type { UserOption } from "../types/user.types";
import type { PaginatedResponse } from "../types/ticket.types";

const userService = {
    getUsers: async (): Promise<UserOption[]> => {
        const response = await api.get<PaginatedResponse<UserOption>>(
            "/users",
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

export default userService;