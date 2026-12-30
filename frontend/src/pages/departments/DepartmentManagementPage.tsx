
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Search,
    Plus,
    RefreshCw,
    Building2,
    Building,
    CheckCircle2,
    XCircle,
    Pencil,
    Power,
    ChevronLeft,
    ChevronRight,
    Filter,
    X,
} from "lucide-react";

import departmentService from "../../services/departmentService";
import type { DepartmentOption } from "../../types/department.types";

import DepartmentFormModal from "./DepartmentFormModal";
import DepartmentStatusConfirmationModal from "./DepartmentStatusConfirmationModal";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import StatusBadge from "../../components/ui/StatusBadge";
import {
    LoadingState,
    ErrorState,
    EmptyState,
} from "../../components/ui/StateDisplay";

const PAGE_SIZE = 10;

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export default function DepartmentManagementPage() {
    const [departments, setDepartments] = useState<DepartmentOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
    const [currentPage, setCurrentPage] = useState(1);

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedDepartment, setSelectedDepartment] =
        useState<DepartmentOption | null>(null);
    const [statusDepartment, setStatusDepartment] =
        useState<DepartmentOption | null>(null);

    const loadDepartments = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const firstPage = await departmentService.getDepartments(0, 100);
            const allDepartments = [...(firstPage.content ?? [])];

            if (firstPage.totalPages > 1) {
                const remainingPages = await Promise.all(
                    Array.from(
                        { length: firstPage.totalPages - 1 },
                        (_, index) =>
                            departmentService.getDepartments(index + 1, 100)
                    )
                );

                remainingPages.forEach((page) => {
                    allDepartments.push(...(page.content ?? []));
                });
            }

            setDepartments(allDepartments);
        } catch (err) {
            console.error("Failed to load departments:", err);
            setError("Unable to load departments. Please try again.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void loadDepartments();
    }, [loadDepartments]);

    const filteredDepartments = useMemo(() => {
        const query = search.trim().toLowerCase();

        return departments.filter((department) => {
            const matchesSearch =
                !query ||
                department.name.toLowerCase().includes(query) ||
                (department.description ?? "").toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === "ALL" ||
                (statusFilter === "ACTIVE" && department.active) ||
                (statusFilter === "INACTIVE" && !department.active);

            return matchesSearch && matchesStatus;
        });
    }, [departments, search, statusFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredDepartments.length / PAGE_SIZE)
    );

    const paginatedDepartments = filteredDepartments.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [search, statusFilter]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const activeCount = departments.filter(
        (department) => department.active
    ).length;

    const inactiveCount = departments.length - activeCount;

    const hasActiveFilters =
        search.trim() !== "" || statusFilter !== "ALL";

    const clearFilters = () => {
        setSearch("");
        setStatusFilter("ALL");
        setCurrentPage(1);
    };

    const handleDepartmentSaved = () => {
        setShowCreateModal(false);
        setSelectedDepartment(null);
        void loadDepartments(true);
    };

    const handleStatusUpdated = () => {
        setStatusDepartment(null);
        void loadDepartments(true);
    };

    const startRecord =
        filteredDepartments.length === 0
            ? 0
            : (currentPage - 1) * PAGE_SIZE + 1;

    const endRecord = Math.min(
        currentPage * PAGE_SIZE,
        filteredDepartments.length
    );

    return (
        <div className="mx-auto max-w-7xl space-y-6 pb-8">
            <PageHeader
                title="Department Management"
                description="Manage organizational departments and their active status."
                icon={<Building2 size={24} />}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            loading={refreshing}
                            disabled={refreshing}
                            leftIcon={<RefreshCw size={16} />}
                            onClick={() => void loadDepartments(true)}
                        >
                            Refresh
                        </Button>

                        <Button
                            leftIcon={<Plus size={17} />}
                            onClick={() => setShowCreateModal(true)}
                        >
                            Add Department
                        </Button>
                    </div>
                }
            />

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SummaryCard
                    title="Total Departments"
                    value={departments.length}
                    icon={<Building2 size={21} />}
                    iconClass="bg-blue-50 text-blue-600"
                    description="Registered departments"
                />

                <SummaryCard
                    title="Active Departments"
                    value={activeCount}
                    icon={<CheckCircle2 size={21} />}
                    iconClass="bg-emerald-50 text-emerald-600"
                    description="Currently available departments"
                />

                <SummaryCard
                    title="Inactive Departments"
                    value={inactiveCount}
                    icon={<XCircle size={21} />}
                    iconClass="bg-rose-50 text-rose-600"
                    description="Currently disabled departments"
                />
            </div>

            {/* Error state */}
            {!loading && error && (
                <ErrorState
                    message={error}
                    onRetry={() => void loadDepartments()}
                />
            )}

            {/* Department management table */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-5 sm:p-6">
                    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <div className="flex items-center gap-2">
                                <Building size={19} className="text-blue-600" />
                                <h2 className="font-bold text-slate-900">
                                    Departments
                                </h2>
                            </div>

                            <p className="mt-1 text-sm text-slate-500">
                                {filteredDepartments.length} matching departments
                                out of {departments.length}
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

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                            <label
                                htmlFor="departmentSearch"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Search departments
                            </label>

                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                                />

                                <input
                                    id="departmentSearch"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Department name or description"
                                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="departmentStatus"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Department Status
                            </label>

                            <select
                                id="departmentStatus"
                                value={statusFilter}
                                onChange={(event) =>
                                    setStatusFilter(
                                        event.target.value as StatusFilter
                                    )
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="ALL">All statuses</option>
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                        <Filter size={14} />
                        Search and status filters work together.
                    </div>
                </div>

                {/* Department records */}
                {loading ? (
                    <div className="p-8">
                        <LoadingState message="Loading departments..." />
                    </div>
                ) : error ? null : filteredDepartments.length === 0 ? (
                    <div className="p-8">
                        <EmptyState
                            title="No departments found"
                            description={
                                hasActiveFilters
                                    ? "Try changing your search or status filter."
                                    : "No departments have been created yet."
                            }
                        />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">
                                        Department
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Description
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Created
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
                                {paginatedDepartments.map((department) => (
                                    <tr
                                        key={department.id}
                                        className="transition-colors hover:bg-slate-50"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                    <Building size={19} />
                                                </div>

                                                <span className="font-semibold text-slate-900">
                                                    {department.name}
                                                </span>
                                            </div>
                                        </td>

                                        <td className="max-w-sm px-5 py-4 text-slate-600">
                                            <p
                                                className="truncate"
                                                title={department.description || ""}
                                            >
                                                {department.description ||
                                                    "No description provided"}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                                            {department.createdAt
                                                ? new Date(
                                                    department.createdAt
                                                ).toLocaleDateString("en-IN", {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric",
                                                })
                                                : "—"}
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge
                                                status={
                                                    department.active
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
                                                        setSelectedDepartment(
                                                            department
                                                        )
                                                    }
                                                    title="Edit department"
                                                    aria-label={`Edit ${department.name}`}
                                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setStatusDepartment(
                                                            department
                                                        )
                                                    }
                                                    title={
                                                        department.active
                                                            ? "Deactivate department"
                                                            : "Activate department"
                                                    }
                                                    aria-label={
                                                        department.active
                                                            ? `Deactivate ${department.name}`
                                                            : `Activate ${department.name}`
                                                    }
                                                    className={`rounded-lg p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                                                        department.active
                                                            ? "text-rose-500 hover:bg-rose-50"
                                                            : "text-emerald-600 hover:bg-emerald-50"
                                                    }`}
                                                >
                                                    <Power size={17} />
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
                {!loading && !error && filteredDepartments.length > 0 && (
                    <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
                        <p className="text-sm text-slate-500">
                            Showing{" "}
                            <span className="font-semibold text-slate-800">
                                {startRecord}–{endRecord}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold text-slate-800">
                                {filteredDepartments.length}
                            </span>{" "}
                            departments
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

            {/* Create department */}
            {showCreateModal && (
                <DepartmentFormModal
                    onClose={() => setShowCreateModal(false)}
                    onSaved={handleDepartmentSaved}
                />
            )}

            {/* Edit department */}
            {selectedDepartment && (
                <DepartmentFormModal
                    department={selectedDepartment}
                    onClose={() => setSelectedDepartment(null)}
                    onSaved={handleDepartmentSaved}
                />
            )}

            {/* Activate / deactivate department */}
            {statusDepartment && (
                <DepartmentStatusConfirmationModal
                    department={statusDepartment}
                    onClose={() => setStatusDepartment(null)}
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
