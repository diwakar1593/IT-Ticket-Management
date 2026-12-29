
export type UserRole =
    | "EMPLOYEE"
    | "SUPPORT_ENGINEER"
    | "ADMIN"
    | "MANAGER";

export interface UserOption {
    id: string;
    employeeId: string;
    fullName: string;
    email: string;
    role: UserRole;
    departmentId: string | null;
    departmentName: string | null;
    active: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateUserRequest {
    employeeId: string;
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    departmentId: string;
}

export interface UpdateUserRequest {
    employeeId: string;
    fullName: string;
    email: string;
    role: UserRole;
    departmentId: string;
}

export interface UpdateUserStatusRequest {
    active: boolean;
}
