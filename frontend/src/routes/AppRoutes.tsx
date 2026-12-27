
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    Outlet,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import LoginPage from "../pages/auth/LoginPage";
import DashboardPage from "../pages/dashboard/DashboardPage";
import PlaceholderPage from "../pages/PlaceholderPage";

import ProtectedRoute from "./ProtectedRoute";
import MainLayout from "../components/layout/MainLayout";

import MyTicketsPage from "../pages/tickets/MyTicketsPage";
import TicketDetailsPage from "../pages/tickets/TicketDetailsPage";
import CreateTicketPage from "../pages/tickets/CreateTicketPage";
import SupportQueuePage from "../pages/tickets/SupportQueuePage";

import type { UserRole } from "../types/auth.types";

const PublicRoute = () => {
    const { isAuthenticated } = useAuth();

    return isAuthenticated
        ? <Navigate to="/dashboard" replace />
        : <Outlet />;
};

const RoleProtectedRoute = ({
    allowedRoles,
}: {
    allowedRoles: UserRole[];
}) => {
    const { user } = useAuth();

    if (!user || !allowedRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

const AppRoutes = () => {
    return (
        <BrowserRouter>
            <Routes>

                {/* Public routes */}
                <Route element={<PublicRoute />}>
                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />
                </Route>

                {/* Protected application routes */}
                <Route element={<ProtectedRoute />}>
                    <Route element={<MainLayout />}>

                        <Route
                            path="/dashboard"
                            element={<DashboardPage />}
                        />

                        <Route
                            path="/tickets"
                            element={<MyTicketsPage />}
                        />

                        <Route
                            path="/tickets/create"
                            element={<CreateTicketPage />}
                        />

                        <Route
                            path="/tickets/:id"
                            element={<TicketDetailsPage />}
                        />

                        {/* Support Queue: Admin and Support Engineer */}
                        <Route
                            element={
                                <RoleProtectedRoute
                                    allowedRoles={[
                                        "ADMIN",
                                        "SUPPORT_ENGINEER",
                                    ]}
                                />
                            }
                        >
                            <Route
                                path="/support-queue"
                                element={<SupportQueuePage />}
                            />
                        </Route>

                        <Route
                            path="/support"
                            element={<PlaceholderPage />}
                        />

                        <Route
                            path="/users"
                            element={<PlaceholderPage />}
                        />

                        <Route
                            path="/departments"
                            element={<PlaceholderPage />}
                        />

                        <Route
                            path="/reports"
                            element={<PlaceholderPage />}
                        />

                    </Route>
                </Route>

                {/* Default route */}
                <Route
                    path="/"
                    element={<Navigate to="/dashboard" replace />}
                />

                {/* Unknown routes */}
                <Route
                    path="*"
                    element={<Navigate to="/dashboard" replace />}
                />

            </Routes>
        </BrowserRouter>
    );
};

export default AppRoutes;
