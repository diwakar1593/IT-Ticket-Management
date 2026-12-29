
import { NavLink } from "react-router-dom";

import {
    LayoutDashboard,
    Ticket,
    Users,
    Building2,
    BarChart3,
    PlusCircle,
    Headset,
    ChevronLeft,
    X,
} from "lucide-react";

import type { ElementType } from "react";

import { useAuth } from "../../context/AuthContext";
import type { UserRole } from "../../types/auth.types";

interface MenuItem {
    label: string;
    path: string;
    icon: ElementType;
    roles: UserRole[];
}

interface SidebarProps {
    collapsed: boolean;
    mobileOpen: boolean;
    onClose: () => void;
    onToggleCollapse: () => void;
}

const allRoles: UserRole[] = [
    "EMPLOYEE",
    "SUPPORT_ENGINEER",
    "ADMIN",
    "MANAGER",
];

const menuItems: MenuItem[] = [
    {
        label: "Dashboard",
        path: "/dashboard",
        icon: LayoutDashboard,
        roles: allRoles,
    },
    {
        label: "My Tickets",
        path: "/tickets",
        icon: Ticket,
        roles: allRoles,
    },
    {
        label: "Create Ticket",
        path: "/tickets/create",
        icon: PlusCircle,
        roles: ["EMPLOYEE", "SUPPORT_ENGINEER", "ADMIN"],
    },
    {
        label: "Support Queue",
        path: "/support-queue",
        icon: Headset,
        roles: ["SUPPORT_ENGINEER", "ADMIN"],
    },
    {
        label: "Users",
        path: "/users",
        icon: Users,
        roles: ["ADMIN"],
    },
    {
        label: "Departments",
        path: "/departments",
        icon: Building2,
        roles: ["ADMIN"],
    },
    {
        label: "Reports",
        path: "/reports",
        icon: BarChart3,
        roles: ["MANAGER", "ADMIN"],
    },
];

const Sidebar = ({
    collapsed,
    mobileOpen,
    onClose,
    onToggleCollapse,
}: SidebarProps) => {
    const { user } = useAuth();

    const visibleItems = menuItems.filter((item) =>
        user ? item.roles.includes(user.role) : false
    );

    return (
        <>
            {/* Mobile backdrop */}
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={onClose}
                    className="fixed inset-0 z-40 cursor-default bg-slate-950/60 backdrop-blur-[2px] md:hidden"
                />
            )}

            <aside
                id="application-sidebar"
                aria-label="Application sidebar"
                className={`
                    fixed inset-y-0 left-0 z-50
                    flex min-h-screen flex-col
                    bg-slate-900 text-white
                    shadow-xl
                    transition-all duration-300 ease-in-out
                    md:sticky md:top-0 md:z-30
                    md:h-screen md:translate-x-0 md:shadow-none
                    ${collapsed ? "md:w-20" : "md:w-64"}
                    w-72
                    ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
                `}
            >
                {/* Brand */}
                <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-700 px-5">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-900/30">
                            <Ticket size={22} />
                        </div>

                        <div className={collapsed ? "md:hidden" : ""}>
                            <h1 className="whitespace-nowrap text-lg font-bold tracking-tight">
                                ITSM Portal
                            </h1>
                            <p className="whitespace-nowrap text-xs text-slate-400">
                                Ticket Management
                            </p>
                        </div>
                    </div>

                    {/* Mobile close */}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close sidebar"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 md:hidden"
                    >
                        <X size={20} />
                    </button>

                    {/* Desktop collapse */}
                    {!collapsed && (
                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            aria-label="Collapse sidebar"
                            aria-expanded={!collapsed}
                            title="Collapse sidebar"
                            className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 md:block"
                        >
                            <ChevronLeft size={19} />
                        </button>
                    )}
                </div>

                {/* Expand collapsed sidebar */}
                {collapsed && (
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        aria-label="Expand sidebar"
                        title="Expand sidebar"
                        className="hidden h-12 items-center justify-center text-slate-400 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 md:flex"
                    >
                        <ChevronLeft size={19} className="rotate-180" />
                    </button>
                )}

                {/* Navigation */}
                <nav
                    aria-label="Main navigation"
                    className="flex-1 space-y-2 overflow-y-auto px-3 py-6"
                >
                    <p
                        className={`
                            mb-4 px-3 text-xs font-semibold uppercase
                            tracking-wider text-slate-500
                            ${collapsed ? "md:hidden" : ""}
                        `}
                    >
                        Main Menu
                    </p>

                    {visibleItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/tickets"}
                                onClick={onClose}
                                title={collapsed ? item.label : undefined}
                                aria-label={item.label}
                                className={({ isActive }) =>
                                    `
                                    group flex min-h-11 items-center gap-3 rounded-xl
                                    px-3 py-3 text-sm font-medium
                                    transition-all duration-200
                                    focus-visible:outline-none focus-visible:ring-2
                                    focus-visible:ring-inset focus-visible:ring-blue-400
                                    ${
                                        isActive
                                            ? "bg-blue-600 text-white shadow-md shadow-blue-950/30"
                                            : "text-slate-300 hover:bg-slate-800 hover:text-white"
                                    }
                                    ${collapsed ? "md:justify-center md:px-2" : ""}
                                    `
                                }
                            >
                                <Icon size={20} className="shrink-0" />

                                <span
                                    className={`whitespace-nowrap ${
                                        collapsed ? "md:hidden" : ""
                                    }`}
                                >
                                    {item.label}
                                </span>
                            </NavLink>
                        );
                    })}
                </nav>

                {/* User role and footer */}
                <div className="shrink-0 border-t border-slate-700 p-4">
                    <div
                        className={`mb-4 rounded-xl bg-slate-800/70 p-3 ${
                            collapsed ? "md:hidden" : ""
                        }`}
                    >
                        <p className="text-xs text-slate-400">
                            Signed in as
                        </p>

                        <p className="mt-1 truncate text-sm font-semibold text-white">
                            {user?.role?.replaceAll("_", " ")}
                        </p>
                    </div>

                    <div
                        className={`text-xs text-slate-500 ${
                            collapsed ? "md:text-center" : ""
                        }`}
                    >
                        {collapsed ? (
                            <span
                                className="hidden md:inline"
                                title="Version 1.0"
                            >
                                v1.0
                            </span>
                        ) : (
                            <>
                                <p>ITSM Portal</p>
                                <p className="mt-1">Version 1.0</p>
                            </>
                        )}
                    </div>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
