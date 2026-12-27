import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

import authService from "../services/authService";

import type {
  AuthenticatedUser,
  LoginRequest,
} from "../types/auth.types";

// Define authentication context structure
interface AuthContextType {
  user: AuthenticatedUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

// Create authentication context
const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

// Authentication provider props
interface AuthProviderProps {
  children: ReactNode;
}

// Authentication provider
export const AuthProvider = ({
  children,
}: AuthProviderProps) => {

  // Restore session from sessionStorage
  const [token, setToken] = useState<string | null>(
    sessionStorage.getItem("accessToken")
  );

  const [user, setUser] = useState<AuthenticatedUser | null>(() => {
    const storedUser = sessionStorage.getItem("user");

    return storedUser ? JSON.parse(storedUser) : null;
  });

  // Login function
  const login = async (credentials: LoginRequest) => {

    const response = await authService.login(credentials);

    // Store JWT and user information for this browser session
    sessionStorage.setItem("accessToken", response.accessToken);
    sessionStorage.setItem("user", JSON.stringify(response.user));

    setToken(response.accessToken);
    setUser(response.user);
  };

  // Logout function
  const logout = () => {

    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("user");

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to access authentication context
export const useAuth = () => {

  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};