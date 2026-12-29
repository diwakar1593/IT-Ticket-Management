
import api from "./api";

import type {
    DepartmentOption,
    CreateDepartmentRequest,
    UpdateDepartmentRequest,
    UpdateDepartmentStatusRequest,
} from "../types/department.types";

import type { PaginatedResponse } from "../types/ticket.types";

const departmentService = {
    // Retrieve paginated departments.
    getDepartments: async (
        page = 0,
        size = 100
    ): Promise<PaginatedResponse<DepartmentOption>> => {
        const response = await api.get<PaginatedResponse<DepartmentOption>>(
            "/departments",
            {
                params: { page, size },
            }
        );

        return response.data;
    },

    // Retrieve one department by ID.
    getDepartmentById: async (id: string): Promise<DepartmentOption> => {
        const response = await api.get<DepartmentOption>(
            `/departments/${id}`
        );

        return response.data;
    },

    // Create a department.
    createDepartment: async (
        request: CreateDepartmentRequest
    ): Promise<DepartmentOption> => {
        const response = await api.post<DepartmentOption>(
            "/departments",
            request
        );

        return response.data;
    },

    // Update department information.
    updateDepartment: async (
        id: string,
        request: UpdateDepartmentRequest
    ): Promise<DepartmentOption> => {
        const response = await api.put<DepartmentOption>(
            `/departments/${id}`,
            request
        );

        return response.data;
    },

    // Activate or deactivate a department.
    updateDepartmentStatus: async (
        id: string,
        request: UpdateDepartmentStatusRequest
    ): Promise<DepartmentOption> => {
        const response = await api.patch<DepartmentOption>(
            `/departments/${id}/status`,
            request
        );

        return response.data;
    },
};

export default departmentService;
