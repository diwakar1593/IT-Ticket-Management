
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    Ticket,
    ChevronLeft,
    ChevronRight,
    X,
    CalendarDays,
    User,
    UserRoundCheck,
    SlidersHorizontal,
    ArrowUpRight,
    Inbox,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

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

const formatDate = (date: string | null) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getPriorityStyle = (priority: string) => {
    switch (priority.toUpperCase()) {
        case "CRITICAL":
            return "bg-red-50 text-red-700 ring-red-200";
        case "HIGH":
            return "bg-orange-50 text-orange-700 ring-orange-200";
        case "MEDIUM":
            return "bg-amber-50 text-amber-700 ring-amber-200";
        case "LOW":
            return "bg-emerald-50 text-emerald-700 ring-emerald-200";
        default:
            return "bg-slate-50 text-slate-700 ring-slate-200";
    }
};

const MyTicketsPage = () => {
    const navigate = useNavigate();

    const [tickets, setTickets] = useState<TicketSummary[]>([]);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");

    const [page, setPage] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Load all ticket pages from the existing backend API.
    const loadTickets = useCallback(async () => {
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
            setPage(0);
        } catch (err) {
            console.error("Failed to load tickets:", err);
            setError("Unable to load tickets. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadTickets();
    }, [loadTickets]);

    // Build category options from fetched tickets.
    const categories = useMemo(() => {
        return Array.from(
            new Set(
                tickets
                    .map((ticket) => ticket.categoryName)
                    .filter(Boolean)
            )
        ).sort((a, b) => a.localeCompare(b));
    }, [tickets]);

    // Apply search and filters.
    const filteredTickets = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return tickets.filter((ticket) => {
            const matchesSearch =
                !keyword ||
                [
                    String(ticket.ticketNumber),
                    ticket.title,
                    ticket.requesterName,
                    ticket.assignedToName ?? "",
                    ticket.categoryName,
                    ticket.statusName,
                    ticket.priorityName,
                ]
                    .join(" ")
                    .toLowerCase()
                    .includes(keyword);

            const matchesStatus =
                !statusFilter ||
                ticket.statusCode === statusFilter;

            const matchesPriority =
                !priorityFilter ||
                ticket.priorityCode === priorityFilter;

            const matchesCategory =
                !categoryFilter ||
                ticket.categoryName === categoryFilter;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesPriority &&
                matchesCategory
            );
        });
    }, [
        tickets,
        search,
        statusFilter,
        priorityFilter,
        categoryFilter,
    ]);

    const totalElements = filteredTickets.length;
    const totalPages = Math.ceil(totalElements / PAGE_SIZE);

    const paginatedTickets = filteredTickets.slice(
        page * PAGE_SIZE,
        (page + 1) * PAGE_SIZE
    );

    const hasActiveFilters =
        search.trim() !== "" ||
        statusFilter !== "" ||
        priorityFilter !== "" ||
        categoryFilter !== "";

    const clearFilters = () => {
        setSearch("");
        setStatusFilter("");
        setPriorityFilter("");
        setCategoryFilter("");
        setPage(0);
    };

    // Summary counts.
    const openCount = tickets.filter((ticket) =>
        ["NEW", "OPEN", "PENDING"].includes(ticket.statusCode)
    ).length;

    const inProgressCount = tickets.filter(
        (ticket) => ticket.statusCode === "IN_PROGRESS"
    ).length;

    const resolvedCount = tickets.filter((ticket) =>
        ["RESOLVED", "CLOSED"].includes(ticket.statusCode)
    ).length;

    const openTicket = (id: string) => {
        navigate(`/tickets/${id}`);
    };

    const goToPage = (nextPage: number) => {
        setPage(Math.max(0, Math.min(totalPages - 1, nextPage)));
    };

    return (
        <div className="space-y-6">

            {/* Page heading */}
            <PageHeader
                title="My Tickets"
                description="View, search and track your IT support requests."
                icon={<Ticket size={24} />}
                actions={
                    <Button
                        variant="outline"
                        onClick={() => void loadTickets()}
                        loading={loading}
                        leftIcon={<RefreshCw size={16} />}
                    >
                        Refresh
                    </Button>
                }
            />

            {/* Summary cards */}
            {!loading && !error && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <SummaryCard
                        title="Total Tickets"
                        value={tickets.length}
                        icon={<Ticket size={21} />}
                        iconClass="bg-blue-50 text-blue-600"
                    />

                    <SummaryCard
                        title="Open Tickets"
                        value={openCount}
                        icon={<Inbox size={21} />}
                        iconClass="bg-sky-50 text-sky-600"
                    />

                    <SummaryCard
                        title="In Progress"
                        value={inProgressCount}
                        icon={<RefreshCw size={21} />}
                        iconClass="bg-amber-50 text-amber-600"
                    />

                    <SummaryCard
                        title="Resolved / Closed"
                        value={resolvedCount}
                        icon={<UserRoundCheck size={21} />}
                        iconClass="bg-emerald-50 text-emerald-600"
                    />
                </div>
            )}

            {/* Main ticket section */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                {/* Section heading */}
                <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-base font-semibold text-slate-800">
                            Ticket Records
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Search and filter your tickets.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-slate-500">
                        <SlidersHorizontal size={16} />
                        <span>
                            {filteredTickets.length} matching records
                        </span>
                    </div>
                </div>

                {/* Search and filters */}
                <div className="space-y-4 border-b border-slate-200 bg-slate-50/50 p-5">

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

                        {/* Search */}
                        <div>
                            <label
                                htmlFor="ticket-search"
                                className="mb-1.5 block text-xs font-semibold text-slate-600"
                            >
                                Search tickets
                            </label>

                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    id="ticket-search"
                                    type="search"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setPage(0);
                                    }}
                                    placeholder="Ticket number, title..."
                                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        </div>

                        {/* Status */}
                        <FilterSelect
                            id="ticket-status"
                            label="Status"
                            value={statusFilter}
                            onChange={(value) => {
                                setStatusFilter(value);
                                setPage(0);
                            }}
                            options={[
                                ["NEW", "New"],
                                ["OPEN", "Open"],
                                ["IN_PROGRESS", "In Progress"],
                                ["PENDING", "Pending"],
                                ["RESOLVED", "Resolved"],
                                ["CLOSED", "Closed"],
                                ["REJECTED", "Rejected"],
                            ]}
                            placeholder="All Statuses"
                        />

                        {/* Priority */}
                        <FilterSelect
                            id="ticket-priority"
                            label="Priority"
                            value={priorityFilter}
                            onChange={(value) => {
                                setPriorityFilter(value);
                                setPage(0);
                            }}
                            options={[
                                ["LOW", "Low"],
                                ["MEDIUM", "Medium"],
                                ["HIGH", "High"],
                                ["CRITICAL", "Critical"],
                            ]}
                            placeholder="All Priorities"
                        />

                        {/* Category */}
                        <FilterSelect
                            id="ticket-category"
                            label="Category"
                            value={categoryFilter}
                            onChange={(value) => {
                                setCategoryFilter(value);
                                setPage(0);
                            }}
                            options={categories.map((category) => [
                                category,
                                category,
                            ])}
                            placeholder="All Categories"
                        />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-slate-500">
                            Showing {paginatedTickets.length} of{" "}
                            {filteredTickets.length} matching tickets
                        </p>

                        <Button
                            variant="ghost"
                            size="sm"
                            disabled={!hasActiveFilters}
                            onClick={clearFilters}
                            leftIcon={<X size={15} />}
                        >
                            Clear Filters
                        </Button>
                    </div>
                </div>

                {/* Loading */}
                {loading && (
                    <div className="p-8">
                        <LoadingState message="Loading your tickets..." />
                    </div>
                )}

                {/* Error */}
                {!loading && error && (
                    <div className="p-8">
                        <ErrorState
                            message={error}
                            onRetry={() => void loadTickets()}
                        />
                    </div>
                )}

                {/* Results */}
                {!loading && !error && (
                    <>
                        {paginatedTickets.length === 0 ? (
                            <div className="p-8">
                                <EmptyState
                                    title={
                                        hasActiveFilters
                                            ? "No matching tickets"
                                            : "No tickets found"
                                    }
                                    description={
                                        hasActiveFilters
                                            ? "Try changing your search or filters to find tickets."
                                            : "You don't have any tickets to display yet."
                                    }
                                />

                                {hasActiveFilters && (
                                    <div className="mt-4 flex justify-center">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={clearFilters}
                                        >
                                            Clear all filters
                                        </Button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                {/* Desktop and tablet table */}
                                <div className="hidden overflow-x-auto md:block">
                                    <table className="w-full min-w-[1050px] text-left text-sm">
                                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                            <tr>
                                                <th className="px-5 py-4 font-semibold">
                                                    Ticket
                                                </th>
                                                <th className="px-5 py-4 font-semibold">
                                                    Requester
                                                </th>
                                                <th className="px-5 py-4 font-semibold">
                                                    Assigned To
                                                </th>
                                                <th className="px-5 py-4 font-semibold">
                                                    Category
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
                                                <th className="px-5 py-4 font-semibold">
                                                    Due Date
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">
                                            {paginatedTickets.map((ticket) => (
                                                <tr
                                                    key={ticket.id}
                                                    className="transition-colors hover:bg-slate-50"
                                                >
                                                    <td className="max-w-[260px] px-5 py-4">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openTicket(ticket.id)
                                                            }
                                                            className="group text-left"
                                                        >
                                                            <span className="font-semibold text-blue-600 group-hover:underline">
                                                                #{ticket.ticketNumber}
                                                            </span>
                                                            <p className="mt-1 truncate text-sm text-slate-700">
                                                                {ticket.title}
                                                            </p>
                                                        </button>
                                                    </td>

                                                    <td className="px-5 py-4 text-slate-600">
                                                        {ticket.requesterName}
                                                    </td>

                                                    <td className="px-5 py-4 text-slate-600">
                                                        {ticket.assignedToName ?? "Unassigned"}
                                                    </td>

                                                    <td className="px-5 py-4 text-slate-600">
                                                        {ticket.categoryName}
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <PriorityBadge
                                                            priority={ticket.priorityCode}
                                                            label={ticket.priorityName}
                                                        />
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <StatusBadge
                                                            status={ticket.statusCode}
                                                        />
                                                    </td>

                                                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                                                        {formatDate(ticket.createdAt)}
                                                    </td>

                                                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                                                        {formatDate(ticket.dueAt)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile ticket cards */}
                                <div className="grid grid-cols-1 gap-3 p-4 md:hidden">
                                    {paginatedTickets.map((ticket) => (
                                        <article
                                            key={ticket.id}
                                            className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:shadow-sm"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="text-xs font-semibold text-blue-600">
                                                        #{ticket.ticketNumber}
                                                    </p>

                                                    <h3 className="mt-1 break-words text-sm font-semibold text-slate-800">
                                                        {ticket.title}
                                                    </h3>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openTicket(ticket.id)
                                                    }
                                                    aria-label={`Open ticket ${ticket.ticketNumber}`}
                                                    className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                                                >
                                                    <ArrowUpRight size={19} />
                                                </button>
                                            </div>

                                            <div className="mt-3 flex flex-wrap gap-2">
                                                <StatusBadge
                                                    status={ticket.statusCode}
                                                />

                                                <PriorityBadge
                                                    priority={ticket.priorityCode}
                                                    label={ticket.priorityName}
                                                />
                                            </div>

                                            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                                                <MobileDetail
                                                    icon={<User size={14} />}
                                                    label="Requester"
                                                    value={ticket.requesterName}
                                                />

                                                <MobileDetail
                                                    icon={<UserRoundCheck size={14} />}
                                                    label="Assigned To"
                                                    value={ticket.assignedToName ?? "Unassigned"}
                                                />

                                                <MobileDetail
                                                    icon={<Ticket size={14} />}
                                                    label="Category"
                                                    value={ticket.categoryName}
                                                />

                                                <MobileDetail
                                                    icon={<CalendarDays size={14} />}
                                                    label="Created"
                                                    value={formatDate(ticket.createdAt)}
                                                />

                                                <MobileDetail
                                                    icon={<CalendarDays size={14} />}
                                                    label="Due Date"
                                                    value={formatDate(ticket.dueAt)}
                                                />
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </>
                        )}

                        {/* Pagination */}
                        {totalElements > 0 && (
                            <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <p className="text-sm text-slate-500">
                                    Showing{" "}
                                    <span className="font-medium text-slate-700">
                                        {page * PAGE_SIZE + 1}
                                        {" – "}
                                        {Math.min(
                                            (page + 1) * PAGE_SIZE,
                                            totalElements
                                        )}
                                    </span>
                                    {" of "}
                                    <span className="font-medium text-slate-700">
                                        {totalElements}
                                    </span>
                                    {" tickets"}
                                </p>

                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={page === 0}
                                        onClick={() => goToPage(page - 1)}
                                        leftIcon={<ChevronLeft size={16} />}
                                    >
                                        Previous
                                    </Button>

                                    <span className="px-2 text-xs font-medium text-slate-500">
                                        {page + 1} / {totalPages}
                                    </span>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={page + 1 >= totalPages}
                                        onClick={() => goToPage(page + 1)}
                                        rightIcon={<ChevronRight size={16} />}
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </section>
        </div>
    );
};

// Summary card
interface SummaryCardProps {
    title: string;
    value: number;
    icon: React.ReactNode;
    iconClass: string;
}

const SummaryCard = ({
    title,
    value,
    icon,
    iconClass,
}: SummaryCardProps) => (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
            <div>
                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-slate-800">
                    {value}
                </p>
            </div>

            <div className={`rounded-xl p-3 ${iconClass}`}>
                {icon}
            </div>
        </div>
    </div>
);

// Filter select
interface FilterSelectProps {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: string[][];
    placeholder: string;
}

const FilterSelect = ({
    id,
    label,
    value,
    onChange,
    options,
    placeholder,
}: FilterSelectProps) => (
    <div>
        <label
            htmlFor={id}
            className="mb-1.5 block text-xs font-semibold text-slate-600"
        >
            {label}
        </label>

        <select
            id={id}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
            <option value="">{placeholder}</option>

            {options.map(([optionValue, optionLabel]) => (
                <option key={optionValue} value={optionValue}>
                    {optionLabel}
                </option>
            ))}
        </select>
    </div>
);

// Priority badge
const PriorityBadge = ({
    priority,
    label,
}: {
    priority: string;
    label: string;
}) => (
    <span
        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getPriorityStyle(priority)}`}
    >
        {label}
    </span>
);

// Mobile detail item
const MobileDetail = ({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) => (
    <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-xs text-slate-400">
            {icon}
            {label}
        </p>
        <p className="mt-1 truncate text-xs font-medium text-slate-700">
            {value}
        </p>
    </div>
);

export default MyTicketsPage;
