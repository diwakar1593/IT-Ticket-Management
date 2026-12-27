// Supported application roles
export type UserRole =
  | "EMPLOYEE"
  | "SUPPORT_ENGINEER"
  | "ADMIN"
  | "MANAGER";

// Login request sent to Spring Boot
export interface LoginRequest {
  email: string;
  password: string;
}

// Authenticated user returned by backend
export interface AuthenticatedUser {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  role: UserRole;
}

// Login response returned by backend
export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthenticatedUser;
}