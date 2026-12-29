
import api from "./api";

import type {
    UserOption,
    CreateUserRequest,
    UpdateUserRequest,
    UpdateUserStatusRequest,
} from "../types/user.types";

import type {
    PaginatedResponse,
} from "../types/ticket.types";

const userService = {
    // Retrieve users using backend pagination.
    getUsers: async (
        page = 0,
        size = 100
    ): Promise<PaginatedResponse<UserOption>> => {
        const response = await api.get<PaginatedResponse<UserOption>>(
            "/users",
            {
                params: { page, size },
            }
        );

        return response.data;
    },

    // Retrieve an individual user.
    getUserById: async (id: string): Promise<UserOption> => {
        const response = await api.get<UserOption>(`/users/${id}`);

        return response.data;
    },

    // Create a new user.
    createUser: async (
        request: CreateUserRequest
    ): Promise<UserOption> => {
        const response = await api.post<UserOption>(
            "/users",
            request
        );

        return response.data;
    },

    // Update existing user details.
    updateUser: async (
        id: string,
        request: UpdateUserRequest
    ): Promise<UserOption> => {
        const response = await api.put<UserOption>(
            `/users/${id}`,
            request
        );

        return response.data;
    },

    // Activate or deactivate a user.
    updateUserStatus: async (
        id: string,
        request: UpdateUserStatusRequest
    ): Promise<UserOption> => {
        const response = await api.patch<UserOption>(
            `/users/${id}/status`,
            request
        );

        return response.data;
    },
};

export default userService;
