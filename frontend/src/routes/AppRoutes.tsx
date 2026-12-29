
import { Suspense, lazy } from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    Outlet,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import ProtectedRoute from "./ProtectedRoute";
import MainLayout from "../components/layout/MainLayout";

import { LoadingState } from "../components/ui/StateDisplay";

// Lazy-loaded pages
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const DashboardPage = lazy(() => import("../pages/dashboard/DashboardPage"));
const MyTicketsPage = lazy(() => import("../pages/tickets/MyTicketsPage"));
const TicketDetailsPage = lazy(
    () => import("../pages/tickets/TicketDetailsPage")
);
const CreateTicketPage = lazy(
    () => import("../pages/tickets/CreateTicketPage")
);
const SupportQueuePage = lazy(
    () => import("../pages/tickets/SupportQueuePage")
);

const UserManagementPage = lazy(
    () => import("../pages/users/UserManagementPage")
);

const DepartmentManagementPage = lazy(
    () => import("../pages/departments/DepartmentManagementPage")
);

const ReportsAnalyticsPage = lazy(
    () => import("../pages/reports/ReportsAnalyticsPage")
);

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

const RouteLoadingFallback = () => (
    <div className="flex min-h-[300px] items-center justify-center rounded-xl border border-slate-200 bg-white p-8">
        <LoadingState message="Loading page..." />
    </div>
);

const AppRoutes = () => {
    return (
        <BrowserRouter>
            <Suspense fallback={<RouteLoadingFallback />}>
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

                            {/* Admin-only User Management */}
                            <Route
                                element={
                                    <RoleProtectedRoute
                                        allowedRoles={["ADMIN"]}
                                    />
                                }
                            >
                                <Route
                                    path="/users"
                                    element={<UserManagementPage />}
                                />

                                <Route
                                    path="/departments"
                                    element={<DepartmentManagementPage />}
                                />
                            </Route>

                            {/* Admin and Manager Reports */}
                            <Route
                                element={
                                    <RoleProtectedRoute
                                        allowedRoles={[
                                            "ADMIN",
                                            "MANAGER",
                                        ]}
                                    />
                                }
                            >
                                <Route
                                    path="/reports"
                                    element={<ReportsAnalyticsPage />}
                                />
                            </Route>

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
            </Suspense>
        </BrowserRouter>
    );
};

export default AppRoutes;
