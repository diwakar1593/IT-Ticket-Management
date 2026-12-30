
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Search,
    RefreshCw,
    Headset,
    ChevronLeft,
    ChevronRight,
    X,
    Ticket,
    Clock,
    CheckCircle2,
    AlertCircle,
    User,
    Filter,
} from "lucide-react";

import ticketService from "../../services/ticketService";
import type {
    TicketSummary,
    PaginatedResponse,
} from "../../types/ticket.types";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";
import StatusBadge from "../../components/ui/StatusBadge";
import {
    LoadingState,
    ErrorState,
    EmptyState,
} from "../../components/ui/StateDisplay";

const PAGE_SIZE = 10;
const FETCH_SIZE = 100;

const getPriorityStyle = (priority: string) => {
    switch (priority.toUpperCase()) {
        case "CRITICAL":
            return "border-red-200 bg-red-50 text-red-700";
        case "HIGH":
            return "border-orange-200 bg-orange-50 text-orange-700";
        case "MEDIUM":
            return "border-amber-200 bg-amber-50 text-amber-700";
        case "LOW":
            return "border-emerald-200 bg-emerald-50 text-emerald-700";
        default:
            return "border-slate-200 bg-slate-50 text-slate-700";
    }
};

const getStatusKey = (ticket: TicketSummary) =>
    (ticket.statusCode || ticket.statusName || "")
        .trim()
        .toUpperCase();

const getPriorityKey = (ticket: TicketSummary) =>
    (ticket.priorityCode || ticket.priorityName || "")
        .trim()
        .toUpperCase();

const formatDate = (date: string | null | undefined) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const SupportQueuePage = () => {
    const navigate = useNavigate();

    const [tickets, setTickets] = useState<TicketSummary[]>([]);
    const [page, setPage] = useState(0);

    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [statusCode, setStatusCode] = useState("");
    const [priorityCode, setPriorityCode] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Load all available support queue pages.
    const loadTickets = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const firstResponse: PaginatedResponse<TicketSummary> =
                await ticketService.getTickets(0, FETCH_SIZE);

            const allTickets = [...(firstResponse.content ?? [])];

            if (firstResponse.totalPages > 1) {
                const remainingRequests = Array.from(
                    { length: firstResponse.totalPages - 1 },
                    (_, index) =>
                        ticketService.getTickets(index + 1, FETCH_SIZE)
                );

                const remainingResponses = await Promise.all(
                    remainingRequests
                );

                remainingResponses.forEach((response) => {
                    allTickets.push(...(response.content ?? []));
                });
            }

            setTickets(allTickets);
        } catch (err) {
            console.error("Failed to load support queue:", err);
            setError("Unable to load support queue. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadTickets();
    }, [loadTickets]);

    // Search and filter across all loaded tickets.
    const filteredTickets = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return tickets.filter((ticket) => {
            const searchableText = [
                String(ticket.ticketNumber),
                ticket.title,
                ticket.requesterName,
                ticket.assignedToName ?? "",
                ticket.categoryName,
            ]
                .join(" ")
                .toLowerCase();

            const matchesSearch =
                !keyword || searchableText.includes(keyword);

            const matchesStatus =
                !statusCode ||
                getStatusKey(ticket) === statusCode.toUpperCase();

            const matchesPriority =
                !priorityCode ||
                getPriorityKey(ticket) === priorityCode.toUpperCase();

            return matchesSearch && matchesStatus && matchesPriority;
        });
    }, [tickets, search, statusCode, priorityCode]);

    // Client-side pagination after filtering.
    const totalPages = Math.ceil(filteredTickets.length / PAGE_SIZE);

    const paginatedTickets = useMemo(() => {
        const startIndex = page * PAGE_SIZE;

        return filteredTickets.slice(
            startIndex,
            startIndex + PAGE_SIZE
        );
    }, [filteredTickets, page]);

    // Keep the current page valid when filters reduce the result count.
    useEffect(() => {
        if (page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [page, totalPages]);

    const handleSearch = () => {
        setSearch(searchInput.trim());
        setPage(0);
    };

    const clearFilters = () => {
        setSearchInput("");
        setSearch("");
        setStatusCode("");
        setPriorityCode("");
        setPage(0);
    };

    const hasActiveFilters =
        search !== "" ||
        statusCode !== "" ||
        priorityCode !== "";

    const openCount = tickets.filter((ticket) =>
        ["NEW", "OPEN", "PENDING"].includes(getStatusKey(ticket))
    ).length;

    const inProgressCount = tickets.filter(
        (ticket) => getStatusKey(ticket) === "IN_PROGRESS"
    ).length;

    const resolvedCount = tickets.filter((ticket) =>
        ["RESOLVED", "CLOSED"].includes(getStatusKey(ticket))
    ).length;

    const startRecord =
        filteredTickets.length === 0 ? 0 : page * PAGE_SIZE + 1;

    const endRecord = Math.min(
        (page + 1) * PAGE_SIZE,
        filteredTickets.length
    );

    return (
        <div className="mx-auto max-w-7xl space-y-6 pb-8">
            {/* Page header */}
            <PageHeader
                title="Support Queue"
                description="Monitor, manage and track support tickets across the organization."
                icon={<Headset size={24} />}
                actions={
                    <Button
                        variant="outline"
                        loading={loading}
                        disabled={loading}
                        leftIcon={<RefreshCw size={16} />}
                        onClick={() => void loadTickets()}
                    >
                        Refresh
                    </Button>
                }
            />

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    label="Total Tickets"
                    value={tickets.length}
                    icon={<Ticket size={20} />}
                    color="blue"
                    description="All available tickets"
                />

                <SummaryCard
                    label="Open Tickets"
                    value={openCount}
                    icon={<Clock size={20} />}
                    color="amber"
                    description="New, open and pending"
                />

                <SummaryCard
                    label="In Progress"
                    value={inProgressCount}
                    icon={<AlertCircle size={20} />}
                    color="violet"
                    description="Currently being worked on"
                />

                <SummaryCard
                    label="Resolved / Closed"
                    value={resolvedCount}
                    icon={<CheckCircle2 size={20} />}
                    color="emerald"
                    description="Completed ticket lifecycle"
                />
            </div>

            {/* Filters */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Filter size={19} />
                        </div>

                        <div>
                            <h2 className="font-bold text-slate-900">
                                Filter Tickets
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Search and narrow down support tickets.
                            </p>
                        </div>
                    </div>

                    <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<X size={15} />}
                        disabled={
                            !hasActiveFilters && searchInput === ""
                        }
                        onClick={clearFilters}
                    >
                        Clear filters
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    {/* Search */}
                    <div>
                        <label
                            htmlFor="supportSearch"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Search
                        </label>

                        <div className="relative">
                            <Search
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                            />

                            <input
                                id="supportSearch"
                                type="text"
                                value={searchInput}
                                onChange={(event) =>
                                    setSearchInput(event.target.value)
                                }
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                        handleSearch();
                                    }
                                }}
                                placeholder="Ticket number, title or requester"
                                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    {/* Status */}
                    <div>
                        <label
                            htmlFor="supportStatus"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Ticket Status
                        </label>

                        <select
                            id="supportStatus"
                            value={statusCode}
                            onChange={(event) => {
                                setStatusCode(event.target.value);
                                setPage(0);
                            }}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">All Statuses</option>
                            <option value="NEW">New</option>
                            <option value="OPEN">Open</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="PENDING">Pending</option>
                            <option value="RESOLVED">Resolved</option>
                            <option value="CLOSED">Closed</option>
                            <option value="REJECTED">Rejected</option>
                        </select>
                    </div>

                    {/* Priority */}
                    <div>
                        <label
                            htmlFor="supportPriority"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Priority
                        </label>

                        <select
                            id="supportPriority"
                            value={priorityCode}
                            onChange={(event) => {
                                setPriorityCode(event.target.value);
                                setPage(0);
                            }}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">All Priorities</option>
                            <option value="CRITICAL">Critical</option>
                            <option value="HIGH">High</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="LOW">Low</option>
                        </select>
                    </div>
                </div>

                <div className="mt-5 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                    <Button
                        variant="primary"
                        leftIcon={<Search size={16} />}
                        onClick={handleSearch}
                    >
                        Apply Search
                    </Button>

                    <p className="text-sm text-slate-500">
                        Showing{" "}
                        <span className="font-semibold text-slate-800">
                            {filteredTickets.length}
                        </span>{" "}
                        matching tickets
                    </p>
                </div>
            </section>

            {/* Ticket table */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-bold text-slate-900">
                            Support Tickets
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Review ticket information and assignment details.
                        </p>
                    </div>

                    <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {filteredTickets.length} Records
                    </span>
                </div>

                {loading && (
                    <div className="p-8">
                        <LoadingState message="Loading support tickets..." />
                    </div>
                )}

                {!loading && error && (
                    <div className="p-8">
                        <ErrorState
                            message={error}
                            onRetry={() => void loadTickets()}
                        />
                    </div>
                )}

                {!loading && !error && filteredTickets.length === 0 && (
                    <div className="p-8">
                        <EmptyState
                            title="No matching tickets found"
                            description={
                                hasActiveFilters
                                    ? "Try changing your search criteria or clearing the filters."
                                    : "There are currently no tickets in the support queue."
                            }
                        />
                    </div>
                )}

                {!loading && !error && paginatedTickets.length > 0 && (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">
                                        Ticket
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Title
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Requester
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Assigned Engineer
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Priority
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Status
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Created
                                    </th>
                                    <th className="px-5 py-4 text-right font-semibold">
                                        Action
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {paginatedTickets.map((ticket) => (
                                    <tr
                                        key={ticket.id}
                                        className="transition-colors hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span className="font-bold text-blue-600">
                                                #{ticket.ticketNumber}
                                            </span>
                                        </td>

                                        <td className="max-w-xs px-5 py-4">
                                            <p
                                                className="truncate font-semibold text-slate-800"
                                                title={ticket.title}
                                            >
                                                {ticket.title}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-2 text-slate-600">
                                                <User
                                                    size={15}
                                                    className="shrink-0 text-slate-500"
                                                />
                                                <span className="truncate">
                                                    {ticket.requesterName}
                                                </span>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {ticket.assignedToName || (
                                                <span className="font-medium text-amber-600">
                                                    Unassigned
                                                </span>
                                            )}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getPriorityStyle(
                                                    getPriorityKey(ticket)
                                                )}`}
                                            >
                                                {ticket.priorityName}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <StatusBadge
                                                status={getStatusKey(ticket)}
                                            />
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                                            {formatDate(ticket.createdAt)}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    navigate(
                                                        `/tickets/${ticket.id}`
                                                    )
                                                }
                                            >
                                                View Details
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {!loading && !error && filteredTickets.length > 0 && (
                    <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
                        <p className="text-sm text-slate-500">
                            Showing{" "}
                            <span className="font-semibold text-slate-800">
                                {startRecord}–{endRecord}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold text-slate-800">
                                {filteredTickets.length}
                            </span>{" "}
                            tickets
                        </p>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page === 0}
                                leftIcon={<ChevronLeft size={16} />}
                                onClick={() =>
                                    setPage((current) =>
                                        Math.max(0, current - 1)
                                    )
                                }
                            >
                                Previous
                            </Button>

                            <span className="px-2 text-sm text-slate-600">
                                {page + 1} / {totalPages}
                            </span>

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page >= totalPages - 1}
                                rightIcon={<ChevronRight size={16} />}
                                onClick={() =>
                                    setPage((current) =>
                                        Math.min(totalPages - 1, current + 1)
                                    )
                                }
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
};

// Reusable summary card for Support Queue.
interface SummaryCardProps {
    label: string;
    value: number;
    icon: React.ReactNode;
    color: "blue" | "amber" | "violet" | "emerald";
    description: string;
}

const SummaryCard = ({
    label,
    value,
    icon,
    color,
    description,
}: SummaryCardProps) => {
    const colorStyles = {
        blue: "bg-blue-50 text-blue-600",
        amber: "bg-amber-50 text-amber-600",
        violet: "bg-violet-50 text-violet-600",
        emerald: "bg-emerald-50 text-emerald-600",
    };

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-slate-500">
                        {label}
                    </p>

                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                        {value}
                    </p>
                </div>

                <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${colorStyles[color]}`}
                >
                    {icon}
                </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">
                {description}
            </p>
        </div>
    );
};

export default SupportQueuePage;
