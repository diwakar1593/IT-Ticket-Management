
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Ticket,
    Clock,
    CheckCircle,
    AlertCircle,
    AlertTriangle,
    RefreshCw,
    Plus,
    ArrowRight,
    BarChart3,
    ClipboardList,
    CalendarClock,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import ticketService from "../../services/ticketService";
import type { TicketSummary } from "../../types/ticket.types";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import StatusBadge from "../../components/ui/StatusBadge";
import {
    LoadingState,
    ErrorState,
    EmptyState,
} from "../../components/ui/StateDisplay";

const PAGE_SIZE = 10;

const isTerminalStatus = (status: string) =>
    ["RESOLVED", "CLOSED", "REJECTED"].includes(
        status.toUpperCase()
    );

const formatDate = (date: string | null) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "—";
    }

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getPriorityStyle = (priority: string) => {
    switch (priority.toUpperCase()) {
        case "CRITICAL":
            return "bg-red-50 text-red-700 ring-red-600/20";
        case "HIGH":
            return "bg-orange-50 text-orange-700 ring-orange-600/20";
        case "MEDIUM":
            return "bg-amber-50 text-amber-700 ring-amber-600/20";
        case "LOW":
            return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
        default:
            return "bg-slate-100 text-slate-700 ring-slate-500/20";
    }
};

const DashboardPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [tickets, setTickets] = useState<TicketSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch all available ticket pages.
    const loadDashboardData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const firstResponse = await ticketService.getTickets(
                0,
                PAGE_SIZE
            );

            let allTickets = [...firstResponse.content];

            if (firstResponse.totalPages > 1) {
                const remainingRequests = Array.from(
                    { length: firstResponse.totalPages - 1 },
                    (_, index) =>
                        ticketService.getTickets(index + 1, PAGE_SIZE)
                );

                const remainingResponses = await Promise.all(
                    remainingRequests
                );

                remainingResponses.forEach((response) => {
                    allTickets = [
                        ...allTickets,
                        ...response.content,
                    ];
                });
            }

            setTickets(allTickets);
        } catch (err) {
            console.error("Failed to load dashboard:", err);
            setError("Unable to load dashboard information. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadDashboardData();
    }, [loadDashboardData]);

    // Dashboard statistics.
    const statistics = useMemo(() => {
        const total = tickets.length;

        const open = tickets.filter((ticket) =>
            ["NEW", "OPEN", "PENDING"].includes(
                ticket.statusCode.toUpperCase()
            )
        ).length;

        const inProgress = tickets.filter(
            (ticket) =>
                ticket.statusCode.toUpperCase() === "IN_PROGRESS"
        ).length;

        const resolved = tickets.filter(
            (ticket) =>
                ticket.statusCode.toUpperCase() === "RESOLVED"
        ).length;

        const overdue = tickets.filter((ticket) => {
            if (!ticket.dueAt) return false;

            if (isTerminalStatus(ticket.statusCode)) {
                return false;
            }

            const dueDate = new Date(ticket.dueAt).getTime();

            return !Number.isNaN(dueDate) && dueDate < Date.now();
        }).length;

        return {
            total,
            open,
            inProgress,
            resolved,
            overdue,
        };
    }, [tickets]);

    // Status distribution.
    const statusData = useMemo(() => {
        const statuses = [
            { code: "NEW", label: "New", color: "bg-blue-500" },
            { code: "OPEN", label: "Open", color: "bg-sky-500" },
            {
                code: "IN_PROGRESS",
                label: "In Progress",
                color: "bg-amber-500",
            },
            {
                code: "PENDING",
                label: "Pending",
                color: "bg-violet-500",
            },
            {
                code: "RESOLVED",
                label: "Resolved",
                color: "bg-emerald-500",
            },
            {
                code: "CLOSED",
                label: "Closed",
                color: "bg-slate-500",
            },
            {
                code: "REJECTED",
                label: "Rejected",
                color: "bg-red-500",
            },
        ];

        return statuses.map((status) => {
            const count = tickets.filter(
                (ticket) =>
                    ticket.statusCode.toUpperCase() === status.code
            ).length;

            return {
                ...status,
                count,
                percentage:
                    statistics.total > 0
                        ? (count / statistics.total) * 100
                        : 0,
            };
        });
    }, [tickets, statistics.total]);

    // Priority distribution.
    const priorityData = useMemo(() => {
        const priorities = [
            { code: "CRITICAL", label: "Critical", color: "bg-red-500" },
            { code: "HIGH", label: "High", color: "bg-orange-500" },
            { code: "MEDIUM", label: "Medium", color: "bg-amber-500" },
            { code: "LOW", label: "Low", color: "bg-emerald-500" },
        ];

        return priorities.map((priority) => {
            const count = tickets.filter(
                (ticket) =>
                    ticket.priorityCode.toUpperCase() === priority.code
            ).length;

            return {
                ...priority,
                count,
                percentage:
                    statistics.total > 0
                        ? (count / statistics.total) * 100
                        : 0,
            };
        });
    }, [tickets, statistics.total]);

    // Latest five tickets.
    const recentTickets = useMemo(() => {
        return [...tickets]
            .sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime()
            )
            .slice(0, 5);
    }, [tickets]);

    // KPI cards.
    const statCards = [
        {
            title: "Total Tickets",
            value: statistics.total,
            description: "All available tickets",
            icon: Ticket,
            iconStyle: "bg-blue-50 text-blue-600",
            valueStyle: "text-slate-900",
        },
        {
            title: "Open Tickets",
            value: statistics.open,
            description: "Awaiting action",
            icon: AlertCircle,
            iconStyle: "bg-orange-50 text-orange-600",
            valueStyle: "text-orange-600",
        },
        {
            title: "In Progress",
            value: statistics.inProgress,
            description: "Currently being handled",
            icon: Clock,
            iconStyle: "bg-amber-50 text-amber-600",
            valueStyle: "text-amber-600",
        },
        {
            title: "Resolved Tickets",
            value: statistics.resolved,
            description: "Successfully resolved",
            icon: CheckCircle,
            iconStyle: "bg-emerald-50 text-emerald-600",
            valueStyle: "text-emerald-600",
        },
        {
            title: "Overdue Tickets",
            value: statistics.overdue,
            description: "Past their due date",
            icon: AlertTriangle,
            iconStyle: "bg-red-50 text-red-600",
            valueStyle: "text-red-600",
        },
    ];

    if (loading && tickets.length === 0) {
        return (
            <div
                id="main-content"
                tabIndex={-1}
                className="space-y-6 outline-none focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            >
                <PageHeader
                    title="Dashboard"
                    description="Monitor and manage your IT support activities."
                />
                <LoadingState message="Loading dashboard information..." />
            </div>
        );
    }

    return (
        <div
            id="main-content"
            tabIndex={-1}
            className="space-y-6 outline-none focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
        >

            {/* Page heading */}
            <PageHeader
                title={`Welcome${user?.fullName ? `, ${user.fullName}` : ""}`}
                description="Monitor and manage your IT support activities."
                icon={<BarChart3 size={23} />}
                actions={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => void loadDashboardData()}
                            loading={loading}
                            leftIcon={<RefreshCw size={16} />}
                        >
                            Refresh
                        </Button>

                        <Button
                            onClick={() => navigate("/tickets/create")}
                            leftIcon={<Plus size={17} />}
                        >
                            Create Ticket
                        </Button>
                    </>
                }
            />

            {/* Refresh error banner */}
            {error && (
                <div
                    role="alert"
                    className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"
                >
                    <div className="flex items-start gap-3">
                        <AlertCircle
                            size={20}
                            className="mt-0.5 shrink-0 text-red-600"
                        />

                        <p className="text-sm text-red-700">
                            {error}
                        </p>
                    </div>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void loadDashboardData()}
                    >
                        Try Again
                    </Button>
                </div>
            )}

            {/* KPI cards */}
            <section
                aria-label="Ticket statistics"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5"
            >
                {statCards.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.title}
                            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-slate-500">
                                        {item.title}
                                    </p>

                                    <h2
                                        className={`mt-4 text-3xl font-bold tracking-tight ${item.valueStyle}`}
                                    >
                                        {item.value}
                                    </h2>
                                </div>

                                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconStyle}`}>
                                    <Icon size={21} />
                                </div>
                            </div>

                            <p className="mt-3 text-xs text-slate-500">
                                {item.description}
                            </p>
                        </div>
                    );
                })}
            </section>

            {/* Analytics */}
            <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

                {/* Status overview */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-6 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="font-bold text-slate-900">
                                Ticket Status Overview
                            </h2>

                            <p className="mt-1 text-xs text-slate-500">
                                Distribution by current status
                            </p>
                        </div>

                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <ClipboardList size={20} />
                        </div>
                    </div>

                    <div className="space-y-5">
                        {statusData.map((status) => (
                            <div key={status.code}>
                                <div className="mb-2 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`h-2.5 w-2.5 rounded-full ${status.color}`}
                                        />

                                        <span className="text-sm text-slate-600">
                                            {status.label}
                                        </span>
                                    </div>

                                    <span className="text-sm font-semibold tabular-nums text-slate-800">
                                        {status.count}
                                    </span>
                                </div>

                                <div
                                    className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                                    role="progressbar"
                                    aria-label={`${status.label} tickets`}
                                    aria-valuenow={status.count}
                                    aria-valuemin={0}
                                    aria-valuemax={statistics.total}
                                >
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${status.color}`}
                                        style={{
                                            width: `${status.percentage}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}

                        {statistics.total === 0 && (
                            <EmptyState
                                title="No ticket data"
                                description="Ticket status information will appear here when tickets are available."
                            />
                        )}
                    </div>
                </div>

                {/* Priority overview */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-6 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="font-bold text-slate-900">
                                Priority Overview
                            </h2>

                            <p className="mt-1 text-xs text-slate-500">
                                Tickets grouped by priority
                            </p>
                        </div>

                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                            <AlertTriangle size={20} />
                        </div>
                    </div>

                    <div className="space-y-6">
                        {priorityData.map((priority) => (
                            <div key={priority.code}>
                                <div className="mb-2 flex items-center justify-between gap-3">
                                    <span className="text-sm font-medium text-slate-600">
                                        {priority.label}
                                    </span>

                                    <span className="text-sm font-bold tabular-nums text-slate-800">
                                        {priority.count}
                                    </span>
                                </div>

                                <div
                                    className="h-3 overflow-hidden rounded-full bg-slate-100"
                                    role="progressbar"
                                    aria-label={`${priority.label} priority tickets`}
                                    aria-valuenow={priority.count}
                                    aria-valuemin={0}
                                    aria-valuemax={statistics.total}
                                >
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${priority.color}`}
                                        style={{
                                            width: `${priority.percentage}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}

                        {statistics.total === 0 && (
                            <EmptyState
                                title="No ticket data"
                                description="Priority information will appear here when tickets are available."
                            />
                        )}
                    </div>
                </div>
            </section>

            {/* Recent tickets */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-bold text-slate-900">
                            Recent Tickets
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Latest five ticket records
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate("/tickets")}
                        className="inline-flex items-center gap-2 self-start text-sm font-semibold text-blue-600 transition hover:text-blue-800 sm:self-auto"
                    >
                        View All Tickets
                        <ArrowRight size={16} />
                    </button>
                </div>

                {loading ? (
                    <div className="p-6">
                        <LoadingState message="Refreshing recent tickets..." />
                    </div>
                ) : error && tickets.length === 0 ? (
                    <ErrorState
                        message="Recent tickets could not be loaded."
                        onRetry={() => void loadDashboardData()}
                    />
                ) : recentTickets.length === 0 ? (
                    <EmptyState
                        title="No tickets available"
                        description="Create a ticket to get started."
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th scope="col" className="px-5 py-4">
                                        Ticket
                                    </th>
                                    <th scope="col" className="px-5 py-4">
                                        Requester
                                    </th>
                                    <th scope="col" className="px-5 py-4">
                                        Category
                                    </th>
                                    <th scope="col" className="px-5 py-4">
                                        Priority
                                    </th>
                                    <th scope="col" className="px-5 py-4">
                                        Status
                                    </th>
                                    <th scope="col" className="px-5 py-4">
                                        Created
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {recentTickets.map((ticket) => (
                                    <tr
                                        key={ticket.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="px-5 py-4">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(`/tickets/${ticket.id}`)
                                                }
                                                className="text-left"
                                            >
                                                <span className="font-semibold text-blue-600 hover:underline">
                                                    #{ticket.ticketNumber}
                                                </span>

                                                <p className="mt-1 max-w-xs truncate text-slate-600">
                                                    {ticket.title}
                                                </p>
                                            </button>
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {ticket.requesterName}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {ticket.categoryName}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getPriorityStyle(ticket.priorityCode)}`}
                                            >
                                                {ticket.priorityName}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge
                                                status={ticket.statusCode}
                                            />
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                                            {formatDate(ticket.createdAt)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Quick actions */}
            <section>
                <div className="mb-4">
                    <h2 className="font-bold text-slate-900">
                        Quick Actions
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Quickly access your ticket operations.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                    <button
                        type="button"
                        onClick={() => navigate("/tickets/create")}
                        className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
                    >
                        <div className="flex min-w-0 items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                <Plus size={22} />
                            </div>

                            <div className="min-w-0">
                                <h3 className="font-semibold text-slate-800">
                                    Create New Ticket
                                </h3>

                                <p className="mt-1 text-xs text-slate-500">
                                    Report a new IT issue or request.
                                </p>
                            </div>
                        </div>

                        <ArrowRight
                            size={19}
                            className="shrink-0 text-slate-500 transition group-hover:translate-x-1 group-hover:text-blue-600"
                        />
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate("/tickets")}
                        className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-emerald-300 hover:shadow-md"
                    >
                        <div className="flex min-w-0 items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <Ticket size={22} />
                            </div>

                            <div className="min-w-0">
                                <h3 className="font-semibold text-slate-800">
                                    View My Tickets
                                </h3>

                                <p className="mt-1 text-xs text-slate-500">
                                    Track your ticket progress.
                                </p>
                            </div>
                        </div>

                        <ArrowRight
                            size={19}
                            className="shrink-0 text-slate-500 transition group-hover:translate-x-1 group-hover:text-emerald-600"
                        />
                    </button>
                </div>
            </section>

            {/* Last updated information */}
            <div className="flex items-center justify-end gap-2 text-xs text-slate-500">
                <CalendarClock size={14} />
                Dashboard data is refreshed when you select Refresh.
            </div>
        </div>
    );
};

export default DashboardPage;
