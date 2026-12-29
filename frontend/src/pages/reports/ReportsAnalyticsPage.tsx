
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
    Activity,
    BarChart3,
    CheckCircle2,
    Clock3,
    RefreshCw,
    Ticket,
    TrendingUp,
    Users,
    Layers3,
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

type DateRange = "7" | "30" | "90" | "ALL";

interface MetricItem {
    label: string;
    value: number;
    color: string;
}

const PAGE_SIZE = 100;

const STATUS_COLORS: Record<string, string> = {
    NEW: "bg-blue-500",
    OPEN: "bg-sky-500",
    IN_PROGRESS: "bg-amber-500",
    PENDING: "bg-violet-500",
    RESOLVED: "bg-emerald-500",
    CLOSED: "bg-slate-500",
    REJECTED: "bg-rose-500",
};

const PRIORITY_COLORS: Record<string, string> = {
    CRITICAL: "bg-rose-600",
    HIGH: "bg-orange-500",
    MEDIUM: "bg-amber-400",
    LOW: "bg-emerald-500",
};

const formatLabel = (value: string) =>
    value
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatDate = (value: string | null | undefined) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getStatusKey = (ticket: TicketSummary) =>
    (ticket.statusCode || ticket.statusName || "UNKNOWN")
        .trim()
        .toUpperCase()
        .replaceAll(" ", "_");

const getPriorityKey = (ticket: TicketSummary) =>
    (ticket.priorityCode || ticket.priorityName || "UNKNOWN")
        .trim()
        .toUpperCase()
        .replaceAll(" ", "_");

export default function ReportsAnalyticsPage() {
    const [tickets, setTickets] = useState<TicketSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [dateRange, setDateRange] = useState<DateRange>("30");

    const loadAllTickets = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const firstPage: PaginatedResponse<TicketSummary> =
                await ticketService.getTickets(0, PAGE_SIZE);

            const allTickets = [...(firstPage.content ?? [])];

            for (
                let page = 1;
                page < firstPage.totalPages;
                page += 1
            ) {
                const response: PaginatedResponse<TicketSummary> =
                    await ticketService.getTickets(page, PAGE_SIZE);

                allTickets.push(...(response.content ?? []));
            }

            setTickets(allTickets);
        } catch (err) {
            console.error("Failed to load reports:", err);
            setError(
                "Unable to load report data. Please refresh and try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void loadAllTickets();
    }, [loadAllTickets]);

    const filteredTickets = useMemo(() => {
        if (dateRange === "ALL") {
            return tickets;
        }

        const days = Number(dateRange);
        const cutoff = new Date();

        cutoff.setDate(cutoff.getDate() - days);
        cutoff.setHours(0, 0, 0, 0);

        return tickets.filter((ticket) => {
            if (!ticket.createdAt) return false;

            const createdAt = new Date(ticket.createdAt);

            return (
                !Number.isNaN(createdAt.getTime()) &&
                createdAt >= cutoff
            );
        });
    }, [tickets, dateRange]);

    const statusMetrics = useMemo<MetricItem[]>(() => {
        const counts = new Map<string, number>();

        filteredTickets.forEach((ticket) => {
            const key = getStatusKey(ticket);
            counts.set(key, (counts.get(key) ?? 0) + 1);
        });

        return Array.from(counts.entries())
            .map(([key, value]) => ({
                label: formatLabel(key),
                value,
                color: STATUS_COLORS[key] ?? "bg-slate-400",
            }))
            .sort((a, b) => b.value - a.value);
    }, [filteredTickets]);

    const priorityMetrics = useMemo<MetricItem[]>(() => {
        const counts = new Map<string, number>();

        filteredTickets.forEach((ticket) => {
            const key = getPriorityKey(ticket);
            counts.set(key, (counts.get(key) ?? 0) + 1);
        });

        return Array.from(counts.entries())
            .map(([key, value]) => ({
                label: formatLabel(key),
                value,
                color: PRIORITY_COLORS[key] ?? "bg-slate-400",
            }))
            .sort((a, b) => b.value - a.value);
    }, [filteredTickets]);

    const categoryMetrics = useMemo<MetricItem[]>(() => {
        const counts = new Map<string, number>();

        filteredTickets.forEach((ticket) => {
            const key = ticket.categoryName || "Uncategorized";
            counts.set(key, (counts.get(key) ?? 0) + 1);
        });

        return Array.from(counts.entries())
            .map(([label, value]) => ({
                label,
                value,
                color: "bg-blue-500",
            }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 8);
    }, [filteredTickets]);

    const engineerMetrics = useMemo<MetricItem[]>(() => {
        const counts = new Map<string, number>();

        filteredTickets.forEach((ticket) => {
            const engineer = ticket.assignedToName || "Unassigned";
            counts.set(engineer, (counts.get(engineer) ?? 0) + 1);
        });

        return Array.from(counts.entries())
            .map(([label, value]) => ({
                label,
                value,
                color:
                    label === "Unassigned"
                        ? "bg-amber-500"
                        : "bg-indigo-500",
            }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 8);
    }, [filteredTickets]);

    const totalTickets = filteredTickets.length;

    const openTickets = filteredTickets.filter((ticket) =>
        ["NEW", "OPEN", "PENDING"].includes(getStatusKey(ticket))
    ).length;

    const inProgressTickets = filteredTickets.filter(
        (ticket) => getStatusKey(ticket) === "IN_PROGRESS"
    ).length;

    const resolvedTickets = filteredTickets.filter((ticket) =>
        ["RESOLVED", "CLOSED"].includes(getStatusKey(ticket))
    ).length;

    const recentTickets = useMemo(
        () =>
            [...filteredTickets]
                .sort(
                    (a, b) =>
                        new Date(b.createdAt).getTime() -
                        new Date(a.createdAt).getTime()
                )
                .slice(0, 8),
        [filteredTickets]
    );

    const hasData = filteredTickets.length > 0;

    const dateRangeLabel =
        dateRange === "ALL"
            ? "All available records"
            : `Last ${dateRange} days`;

    return (
        <div className="mx-auto max-w-7xl space-y-6 pb-8">
            <PageHeader
                title="Reports & Analytics"
                description="Monitor ticket trends, workload and operational performance."
                icon={<BarChart3 size={24} />}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            aria-label="Select report date range"
                            value={dateRange}
                            onChange={(event) =>
                                setDateRange(
                                    event.target.value as DateRange
                                )
                            }
                            className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="7">Last 7 days</option>
                            <option value="30">Last 30 days</option>
                            <option value="90">Last 90 days</option>
                            <option value="ALL">All available records</option>
                        </select>

                        <Button
                            variant="outline"
                            loading={refreshing}
                            disabled={refreshing}
                            leftIcon={<RefreshCw size={16} />}
                            onClick={() => void loadAllTickets(true)}
                        >
                            Refresh
                        </Button>
                    </div>
                }
            />

            {/* Reporting information */}
            <div className="flex flex-col gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 text-sm text-blue-800">
                    <TrendingUp size={18} className="mt-0.5 shrink-0" />
                    <p>
                        Report period is based on ticket creation date.
                        Metrics are calculated from ticket records retrieved
                        from the backend.
                    </p>
                </div>

                <span className="shrink-0 text-xs font-semibold text-blue-700">
                    {dateRangeLabel}
                </span>
            </div>

            {/* Loading */}
            {loading && (
                <div className="rounded-xl border border-slate-200 bg-white p-8">
                    <LoadingState message="Loading report data..." />
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <ErrorState
                    message={error}
                    onRetry={() => void loadAllTickets()}
                />
            )}

            {!loading && !error && (
                <>
                    {/* KPI cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <MetricCard
                            title="Total Tickets"
                            value={totalTickets}
                            description="Tickets in selected period"
                            icon={<Ticket size={21} />}
                            iconClass="bg-blue-50 text-blue-600"
                        />

                        <MetricCard
                            title="Open Tickets"
                            value={openTickets}
                            description="New, open and pending"
                            icon={<Clock3 size={21} />}
                            iconClass="bg-amber-50 text-amber-600"
                        />

                        <MetricCard
                            title="In Progress"
                            value={inProgressTickets}
                            description="Currently being handled"
                            icon={<Activity size={21} />}
                            iconClass="bg-violet-50 text-violet-600"
                        />

                        <MetricCard
                            title="Resolved / Closed"
                            value={resolvedTickets}
                            description="Completed tickets"
                            icon={<CheckCircle2 size={21} />}
                            iconClass="bg-emerald-50 text-emerald-600"
                        />
                    </div>

                    {!hasData ? (
                        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16">
                            <EmptyState
                                title="No report data available"
                                description="No tickets were found for the selected reporting period."
                            />
                        </div>
                    ) : (
                        <>
                            {/* Distribution panels */}
                            <section>
                                <div className="mb-4">
                                    <h2 className="text-lg font-bold text-slate-900">
                                        Ticket Analysis
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Distribution of tickets across key
                                        operational dimensions.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                                    <AnalyticsPanel
                                        title="Ticket Status Distribution"
                                        subtitle="Tickets grouped by current status"
                                        icon={<Activity size={18} />}
                                        metrics={statusMetrics}
                                    />

                                    <AnalyticsPanel
                                        title="Ticket Priority Distribution"
                                        subtitle="Tickets grouped by priority"
                                        icon={<Layers3 size={18} />}
                                        metrics={priorityMetrics}
                                    />

                                    <AnalyticsPanel
                                        title="Tickets by Category"
                                        subtitle="Top eight ticket categories"
                                        icon={<Ticket size={18} />}
                                        metrics={categoryMetrics}
                                    />

                                    <AnalyticsPanel
                                        title="Support Engineer Workload"
                                        subtitle="Tickets grouped by current assignee"
                                        icon={<Users size={18} />}
                                        metrics={engineerMetrics}
                                    />
                                </div>
                            </section>

                            {/* Recent tickets */}
                            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                <div className="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <h2 className="font-bold text-slate-900">
                                            Recent Tickets
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Latest eight tickets in the selected
                                            reporting period.
                                        </p>
                                    </div>

                                    <span className="inline-flex w-fit items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                                        <Ticket size={15} />
                                        {recentTickets.length} records
                                    </span>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[850px] text-left text-sm">
                                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                            <tr>
                                                <th className="px-5 py-4 font-semibold">
                                                    Ticket
                                                </th>
                                                <th className="px-5 py-4 font-semibold">
                                                    Requester
                                                </th>
                                                <th className="px-5 py-4 font-semibold">
                                                    Assignee
                                                </th>
                                                <th className="px-5 py-4 font-semibold">
                                                    Status
                                                </th>
                                                <th className="px-5 py-4 font-semibold">
                                                    Priority
                                                </th>
                                                <th className="px-5 py-4 font-semibold">
                                                    Created
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">
                                            {recentTickets.map((ticket) => (
                                                <tr
                                                    key={ticket.id}
                                                    className="transition-colors hover:bg-slate-50"
                                                >
                                                    <td className="px-5 py-4">
                                                        <p className="font-semibold text-slate-900">
                                                            #{ticket.ticketNumber}
                                                        </p>
                                                        <p
                                                            className="max-w-[240px] truncate text-xs text-slate-500"
                                                            title={ticket.title}
                                                        >
                                                            {ticket.title}
                                                        </p>
                                                    </td>

                                                    <td className="px-5 py-4 text-slate-600">
                                                        {ticket.requesterName || "—"}
                                                    </td>

                                                    <td className="px-5 py-4 text-slate-600">
                                                        {ticket.assignedToName ||
                                                            "Unassigned"}
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <StatusBadge
                                                            status={getStatusKey(ticket)}
                                                        />
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <StatusBadge
                                                            status={getPriorityKey(ticket)}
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
                            </section>
                        </>
                    )}
                </>
            )}
        </div>
    );
}

function MetricCard({
    title,
    value,
    description,
    icon,
    iconClass,
}: {
    title: string;
    value: number;
    description: string;
    icon: ReactNode;
    iconClass: string;
}) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-slate-500">
                        {title}
                    </p>

                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                        {value.toLocaleString("en-IN")}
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

function AnalyticsPanel({
    title,
    subtitle,
    icon,
    metrics,
}: {
    title: string;
    subtitle: string;
    icon: ReactNode;
    metrics: MetricItem[];
}) {
    const total = metrics.reduce(
        (sum, metric) => sum + metric.value,
        0
    );

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-6 flex items-start gap-3">
                <div className="rounded-xl bg-slate-50 p-2.5 text-slate-600">
                    {icon}
                </div>

                <div>
                    <h3 className="font-bold text-slate-900">
                        {title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        {subtitle}
                    </p>
                </div>
            </div>

            {metrics.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                    No data available.
                </p>
            ) : (
                <div className="space-y-5">
                    {metrics.map((metric) => {
                        const percentage =
                            total > 0
                                ? (metric.value / total) * 100
                                : 0;

                        return (
                            <div key={metric.label}>
                                <div className="mb-2 flex items-center justify-between gap-3">
                                    <span className="text-sm font-medium text-slate-700">
                                        {metric.label}
                                    </span>

                                    <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                                        {metric.value.toLocaleString("en-IN")}
                                        <span className="ml-2 font-normal text-slate-400">
                                            {percentage.toFixed(1)}%
                                        </span>
                                    </span>
                                </div>

                                <div
                                    className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                                    role="progressbar"
                                    aria-label={`${metric.label} percentage`}
                                    aria-valuenow={Number(
                                        percentage.toFixed(1)
                                    )}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                >
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${metric.color}`}
                                        style={{
                                            width: `${percentage}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
                Total records:{" "}
                <span className="font-semibold text-slate-700">
                    {total.toLocaleString("en-IN")}
                </span>
            </div>
        </div>
    );
}
