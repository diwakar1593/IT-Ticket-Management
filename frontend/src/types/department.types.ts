
export interface DepartmentOption {
    id: string;
    name: string;
    description: string | null;
    active: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateDepartmentRequest {
    name: string;
    description: string;
}

export interface UpdateDepartmentRequest {
    name: string;
    description: string;
}

export interface UpdateDepartmentStatusRequest {
    active: boolean;
}
