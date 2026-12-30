
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Search,
    Plus,
    RefreshCw,
    Users,
    UserCheck,
    UserX,
    ShieldCheck,
    Pencil,
    ChevronLeft,
    ChevronRight,
    X,
    Building2,
    Filter,
} from "lucide-react";

import userService from "../../services/userService";
import type { UserOption, UserRole } from "../../types/user.types";

import UserFormModal from "./UserFormModal";
import UserStatusConfirmationModal from "./UserStatusConfirmationModal";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import StatusBadge from "../../components/ui/StatusBadge";
import {
    LoadingState,
    ErrorState,
    EmptyState,
} from "../../components/ui/StateDisplay";

const PAGE_SIZE = 10;

const ROLE_LABELS: Record<UserRole, string> = {
    EMPLOYEE: "Employee",
    SUPPORT_ENGINEER: "Support Engineer",
    ADMIN: "Administrator",
    MANAGER: "Manager",
};

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
type RoleFilter = "ALL" | UserRole;

export default function UserManagementPage() {
    const [users, setUsers] = useState<UserOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
    const [departmentFilter, setDepartmentFilter] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
    const [statusUser, setStatusUser] = useState<UserOption | null>(null);

    const loadUsers = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const firstPage = await userService.getUsers(0, 100);
            const allUsers = [...(firstPage.content ?? [])];

            if (firstPage.totalPages > 1) {
                const remainingPages = await Promise.all(
                    Array.from(
                        { length: firstPage.totalPages - 1 },
                        (_, index) => userService.getUsers(index + 1, 100)
                    )
                );

                remainingPages.forEach((page) => {
                    allUsers.push(...(page.content ?? []));
                });
            }

            setUsers(allUsers);
        } catch (err) {
            console.error("Failed to load users:", err);
            setError("Unable to load users. Please try again.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void loadUsers();
    }, [loadUsers]);

    const departments = useMemo(() => {
        const names = users
            .map((user) => user.departmentName)
            .filter((name): name is string => Boolean(name));

        return [...new Set(names)].sort((a, b) => a.localeCompare(b));
    }, [users]);

    const filteredUsers = useMemo(() => {
        const query = search.trim().toLowerCase();

        return users.filter((user) => {
            const matchesSearch =
                !query ||
                user.fullName.toLowerCase().includes(query) ||
                user.email.toLowerCase().includes(query) ||
                user.employeeId.toLowerCase().includes(query);

            const matchesRole =
                roleFilter === "ALL" || user.role === roleFilter;

            const matchesStatus =
                statusFilter === "ALL" ||
                (statusFilter === "ACTIVE" && user.active) ||
                (statusFilter === "INACTIVE" && !user.active);

            const matchesDepartment =
                departmentFilter === "ALL" ||
                user.departmentName === departmentFilter;

            return (
                matchesSearch &&
                matchesRole &&
                matchesStatus &&
                matchesDepartment
            );
        });
    }, [users, search, roleFilter, statusFilter, departmentFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredUsers.length / PAGE_SIZE)
    );

    const paginatedUsers = filteredUsers.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [search, roleFilter, statusFilter, departmentFilter]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const activeCount = users.filter((user) => user.active).length;
    const inactiveCount = users.length - activeCount;
    const adminCount = users.filter((user) => user.role === "ADMIN").length;
    const supportCount = users.filter(
        (user) => user.role === "SUPPORT_ENGINEER"
    ).length;

    const hasActiveFilters =
        search.trim() !== "" ||
        roleFilter !== "ALL" ||
        statusFilter !== "ALL" ||
        departmentFilter !== "ALL";

    const clearFilters = () => {
        setSearch("");
        setRoleFilter("ALL");
        setStatusFilter("ALL");
        setDepartmentFilter("ALL");
        setCurrentPage(1);
    };

    const handleUserSaved = () => {
        setShowCreateModal(false);
        setSelectedUser(null);
        void loadUsers(true);
    };

    const handleStatusUpdated = () => {
        setStatusUser(null);
        void loadUsers(true);
    };

    const startRecord =
        filteredUsers.length === 0
            ? 0
            : (currentPage - 1) * PAGE_SIZE + 1;

    const endRecord = Math.min(
        currentPage * PAGE_SIZE,
        filteredUsers.length
    );

    return (
        <div className="mx-auto max-w-7xl space-y-6 pb-8">
            <PageHeader
                title="User Management"
                description="Manage application users, access roles, departments and account status."
                icon={<Users size={24} />}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            loading={refreshing}
                            disabled={refreshing}
                            leftIcon={<RefreshCw size={16} />}
                            onClick={() => void loadUsers(true)}
                        >
                            Refresh
                        </Button>

                        <Button
                            leftIcon={<Plus size={17} />}
                            onClick={() => setShowCreateModal(true)}
                        >
                            Add User
                        </Button>
                    </div>
                }
            />

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    title="Total Users"
                    value={users.length}
                    icon={<Users size={21} />}
                    iconClass="bg-blue-50 text-blue-600"
                    description="Registered application users"
                />

                <SummaryCard
                    title="Active Users"
                    value={activeCount}
                    icon={<UserCheck size={21} />}
                    iconClass="bg-emerald-50 text-emerald-600"
                    description="Accounts currently enabled"
                />

                <SummaryCard
                    title="Inactive Users"
                    value={inactiveCount}
                    icon={<UserX size={21} />}
                    iconClass="bg-rose-50 text-rose-600"
                    description="Accounts currently disabled"
                />

                <SummaryCard
                    title="Support Engineers"
                    value={supportCount}
                    icon={<ShieldCheck size={21} />}
                    iconClass="bg-violet-50 text-violet-600"
                    description={`${adminCount} administrators`}
                />
            </div>

            {/* Error state */}
            {!loading && error && (
                <ErrorState
                    message={error}
                    onRetry={() => void loadUsers()}
                />
            )}

            {/* Main users section */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-5 sm:p-6">
                    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <div className="flex items-center gap-2">
                                <Building2 size={19} className="text-blue-600" />
                                <h2 className="font-bold text-slate-900">
                                    Application Users
                                </h2>
                            </div>

                            <p className="mt-1 text-sm text-slate-500">
                                {filteredUsers.length} matching users out of{" "}
                                {users.length}
                            </p>
                        </div>

                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                leftIcon={<X size={15} />}
                                onClick={clearFilters}
                            >
                                Clear filters
                            </Button>
                        )}
                    </div>

                    {/* Filters */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <div>
                            <label
                                htmlFor="userSearch"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Search users
                            </label>

                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                                />

                                <input
                                    id="userSearch"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Name, email or employee ID"
                                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="userRole"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Role
                            </label>

                            <select
                                id="userRole"
                                value={roleFilter}
                                onChange={(event) =>
                                    setRoleFilter(event.target.value as RoleFilter)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="ALL">All roles</option>
                                <option value="EMPLOYEE">Employee</option>
                                <option value="SUPPORT_ENGINEER">
                                    Support Engineer
                                </option>
                                <option value="ADMIN">Administrator</option>
                                <option value="MANAGER">Manager</option>
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="userDepartment"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Department
                            </label>

                            <select
                                id="userDepartment"
                                value={departmentFilter}
                                onChange={(event) =>
                                    setDepartmentFilter(event.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="ALL">All departments</option>

                                {departments.map((department) => (
                                    <option key={department} value={department}>
                                        {department}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="userStatus"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Account Status
                            </label>

                            <select
                                id="userStatus"
                                value={statusFilter}
                                onChange={(event) =>
                                    setStatusFilter(
                                        event.target.value as StatusFilter
                                    )
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="ALL">All statuses</option>
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                        <Filter size={14} />
                        Filters apply together to the displayed user list.
                    </div>
                </div>

                {/* User records */}
                {loading ? (
                    <div className="p-8">
                        <LoadingState message="Loading application users..." />
                    </div>
                ) : error ? null : filteredUsers.length === 0 ? (
                    <div className="p-8">
                        <EmptyState
                            title="No users found"
                            description={
                                hasActiveFilters
                                    ? "Try changing your search or filter criteria."
                                    : "No application users are currently available."
                            }
                        />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">
                                        User
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Employee ID
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Department
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Role
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Status
                                    </th>
                                    <th className="px-5 py-4 text-right font-semibold">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {paginatedUsers.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="transition-colors hover:bg-slate-50"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                                    {user.fullName
                                                        .split(" ")
                                                        .map((part) => part[0])
                                                        .slice(0, 2)
                                                        .join("")
                                                        .toUpperCase()}
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="font-semibold text-slate-900">
                                                        {user.fullName}
                                                    </p>
                                                    <p className="max-w-xs truncate text-xs text-slate-500">
                                                        {user.email}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-600">
                                            {user.employeeId}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {user.departmentName || "Not assigned"}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                                {ROLE_LABELS[user.role]}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge
                                                status={
                                                    user.active
                                                        ? "ACTIVE"
                                                        : "INACTIVE"
                                                }
                                            />
                                        </td>

                                        <td className="px-5 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedUser(user)
                                                    }
                                                    title="Edit user"
                                                    aria-label={`Edit ${user.fullName}`}
                                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setStatusUser(user)
                                                    }
                                                    title={
                                                        user.active
                                                            ? "Deactivate user"
                                                            : "Activate user"
                                                    }
                                                    aria-label={
                                                        user.active
                                                            ? `Deactivate ${user.fullName}`
                                                            : `Activate ${user.fullName}`
                                                    }
                                                    className={`rounded-lg p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                                                        user.active
                                                            ? "text-rose-500 hover:bg-rose-50"
                                                            : "text-emerald-600 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    {user.active ? (
                                                        <UserX size={17} />
                                                    ) : (
                                                        <UserCheck size={17} />
                                                    )}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {!loading && !error && filteredUsers.length > 0 && (
                    <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
                        <p className="text-sm text-slate-500">
                            Showing{" "}
                            <span className="font-semibold text-slate-800">
                                {startRecord}–{endRecord}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold text-slate-800">
                                {filteredUsers.length}
                            </span>{" "}
                            users
                        </p>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={currentPage === 1}
                                leftIcon={<ChevronLeft size={16} />}
                                onClick={() =>
                                    setCurrentPage((page) =>
                                        Math.max(1, page - 1)
                                    )
                                }
                            >
                                Previous
                            </Button>

                            <span className="px-2 text-sm text-slate-600">
                                {currentPage} / {totalPages}
                            </span>

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={currentPage === totalPages}
                                rightIcon={<ChevronRight size={16} />}
                                onClick={() =>
                                    setCurrentPage((page) =>
                                        Math.min(totalPages, page + 1)
                                    )
                                }
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </section>

            {/* Create user modal */}
            {showCreateModal && (
                <UserFormModal
                    onClose={() => setShowCreateModal(false)}
                    onSaved={handleUserSaved}
                />
            )}

            {/* Edit user modal */}
            {selectedUser && (
                <UserFormModal
                    user={selectedUser}
                    onClose={() => setSelectedUser(null)}
                    onSaved={handleUserSaved}
                />
            )}

            {/* Activate / deactivate confirmation */}
            {statusUser && (
                <UserStatusConfirmationModal
                    user={statusUser}
                    onClose={() => setStatusUser(null)}
                    onUpdated={handleStatusUpdated}
                />
            )}
        </div>
    );
}

function SummaryCard({
    title,
    value,
    icon,
    iconClass,
    description,
}: {
    title: string;
    value: number;
    icon: React.ReactNode;
    iconClass: string;
    description: string;
}) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-slate-500">
                        {title}
                    </p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                        {value}
                    </p>
                </div>

                <div className={`rounded-xl p-3 ${iconClass}`}>
                    {icon}
                </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">
                {description}
            </p>
        </div>
    );
}
