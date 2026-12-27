
import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    Ticket,
    Users,
    Building2,
    BarChart3,
    PlusCircle,
    Headset,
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

const Sidebar = () => {
    const { user } = useAuth();

    const visibleItems = menuItems.filter((item) =>
        user ? item.roles.includes(user.role) : false
    );

    return (
        <aside className="flex min-h-screen w-64 flex-col bg-slate-900 text-white">
            {/* Brand */}
            <div className="flex h-20 items-center gap-3 border-b border-slate-700 px-6">
                <div className="rounded-lg bg-blue-600 p-2">
                    <Ticket size={24} />
                </div>

                <div>
                    <h1 className="font-bold">ITSM Portal</h1>
                    <p className="text-xs text-slate-400">Ticket Management</p>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-2 px-4 py-6">
                <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Main Menu
                </p>

                {visibleItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${isActive
                                    ? "bg-blue-600 text-white"
                                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                                }`
                            }
                        >
                            <Icon size={19} />
                            {item.label}
                        </NavLink>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="border-t border-slate-700 p-5">
                <p className="text-xs text-slate-400">ITSM Portal</p>
                <p className="mt-1 text-xs text-slate-500">Version 1.0</p>
            </div>
        </aside>
    );
};

export default Sidebar;
