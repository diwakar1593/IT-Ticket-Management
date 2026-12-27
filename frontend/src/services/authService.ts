import api from "./api";

import type {
  LoginRequest,
  LoginResponse,
} from "../types/auth.types";

// Authentication API service
const authService = {

  // Authenticate user using email and password
  login: async (
    credentials: LoginRequest
  ): Promise<LoginResponse> => {

    const response = await api.post<LoginResponse>(
      "/auth/login",
      credentials
    );

    return response.data;
  },
};

export default authService;