
import { useLocation, useNavigate } from "react-router-dom";

import {
    Bell,
    LogOut,
    Menu,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import SessionExpiryButton from "../common/SessionExpiryButton";

interface HeaderProps {
    onToggleSidebar: () => void;
}

const pageTitles: Record<string, string> = {
    "/dashboard": "Dashboard",
    "/tickets": "My Tickets",
    "/tickets/create": "Create Ticket",
    "/support-queue": "Support Queue",
    "/users": "User Management",
    "/departments": "Department Management",
    "/reports": "Reports & Analytics",
};

const Header = ({ onToggleSidebar }: HeaderProps) => {
    const { user, logout } = useAuth();

    const navigate = useNavigate();
    const location = useLocation();

    const pageTitle =
        pageTitles[location.pathname] ??
        (location.pathname.startsWith("/tickets/")
            ? "Ticket Details"
            : "ITSM Portal");

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    const initials =
        user?.fullName
            ?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("") || "U";

    return (
        <header className="sticky top-0 z-20 flex min-h-20 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6 lg:px-8">

            {/* Left section */}
            <div className="flex min-w-0 items-center gap-3">

                <button
                    type="button"
                    onClick={onToggleSidebar}
                    aria-label="Open navigation menu"
                    aria-controls="application-sidebar"
                    className="shrink-0 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 md:hidden"
                >
                    <Menu size={22} />
                </button>

                <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-slate-800 sm:text-xl">
                        {pageTitle}
                    </h2>

                    <p className="hidden text-sm text-slate-500 sm:block">
                        IT Service Management Portal
                    </p>
                </div>
            </div>

            {/* Right section */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">

                {/* Session expiry countdown */}
                <div className="hidden sm:block">
                    <SessionExpiryButton />
                </div>

                {/* Notifications - future functionality */}
                <button
                    type="button"
                    disabled
                    aria-label="Notifications coming soon"
                    title="Notifications coming soon"
                    className="relative cursor-not-allowed rounded-lg p-2 text-slate-500 opacity-60"
                >
                    <Bell size={20} />
                </button>

                {/* User information */}
                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <div className="hidden min-w-0 text-right md:block">
                        <p className="max-w-40 truncate text-sm font-semibold text-slate-800">
                            {user?.fullName}
                        </p>

                        <p className="text-xs text-slate-500">
                            {user?.role?.replaceAll("_", " ")}
                        </p>
                    </div>

                    <div
                        title={user?.fullName}
                        aria-label={`Signed in as ${user?.fullName ?? "User"}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-sm font-bold text-blue-700"
                    >
                        {initials}
                    </div>
                </div>

                {/* Logout */}
                <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Logout"
                    className="flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                    <LogOut size={17} />
                    <span className="hidden sm:inline">Logout</span>
                </button>
            </div>
        </header>
    );
};

export default Header;
