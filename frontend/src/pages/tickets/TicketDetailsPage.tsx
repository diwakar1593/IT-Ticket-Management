
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Calendar,
    Clock,
    User,
    Tag,
    AlertCircle,
    RefreshCw,
    FileText,
    CheckCircle2,
    Copy,
    Ticket as TicketIcon,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import ticketService from "../../services/ticketService";
import type { TicketDetails } from "../../types/ticket.types";

import TicketComments from "../../components/tickets/TicketComments";
import TicketHistory from "../../components/tickets/TicketHistory";
import TicketStatusUpdate from "../../components/tickets/TicketStatusUpdate";
import TicketAssignment from "../../components/tickets/TicketAssignment";
import TicketAssignmentHistory from "../../components/tickets/TicketAssignmentHistory";

import Button from "../../components/ui/Button";
import StatusBadge from "../../components/ui/StatusBadge";
// import { LoadingState } from "../../components/ui/StateDisplay";

const formatDate = (date: string | null | undefined): string => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "—";
    }

    return parsedDate.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getPriorityStyle = (priority: string): string => {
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

interface InformationItemProps {
    label: string;
    value: string | null | undefined;
    icon: React.ElementType;
}

const InformationItem = ({
    label,
    value,
    icon: Icon,
}: InformationItemProps) => (
    <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Icon size={19} />
        </div>

        <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                {label}
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                {value || "—"}
            </p>
        </div>
    </div>
);

const SectionCard = ({
    title,
    description,
    icon: Icon,
    children,
}: {
    title: string;
    description?: string;
    icon: React.ElementType;
    children: React.ReactNode;
}) => (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <Icon size={20} />
            </div>

            <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900">
                    {title}
                </h2>

                {description && (
                    <p className="mt-1 text-sm text-slate-500">
                        {description}
                    </p>
                )}
            </div>
        </div>

        {children}
    </section>
);

const TicketDetailsPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [ticket, setTicket] = useState<TicketDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [refreshError, setRefreshError] = useState("");
    const [copied, setCopied] = useState(false);
    const [assignmentHistoryRefreshKey, setAssignmentHistoryRefreshKey] =
        useState(0);

    const loadTicket = useCallback(async (showPageLoader = true) => {
        if (!id) {
            setError("Invalid ticket ID.");
            setLoading(false);
            return;
        }

        try {
            if (showPageLoader) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }

            setError("");
            setRefreshError("");

            const data = await ticketService.getTicketById(id);
            setTicket(data);
        } catch (err) {
            console.error("Failed to load ticket:", err);

            if (showPageLoader) {
                setError(
                    "Unable to load ticket details. Please try again."
                );
            } else {
                setRefreshError(
                    "Unable to refresh ticket details. Please try again."
                );
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [id]);

    useEffect(() => {
        void loadTicket();
    }, [loadTicket]);

    const refreshTicket = async () => {
        await loadTicket(false);
        setAssignmentHistoryRefreshKey((key) => key + 1);
    };

    const handleCopyTicketId = async () => {
        if (!ticket) return;

        try {
            await navigator.clipboard.writeText(ticket.id);
            setCopied(true);

            window.setTimeout(() => {
                setCopied(false);
            }, 2000);
        } catch (err) {
            console.error("Unable to copy ticket ID:", err);
            setRefreshError("Unable to copy ticket ID.");
        }
    };

    if (loading) {
        return (
            <div className="space-y-5">
                <div className="h-8 w-36 animate-pulse rounded-lg bg-slate-200" />

                <div className="rounded-2xl border border-slate-200 bg-white p-8">
                    <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
                    <div className="mt-4 h-8 w-3/4 animate-pulse rounded bg-slate-200" />
                    <div className="mt-4 h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-8">
                    <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
                    <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <div
                                key={index}
                                className="h-12 animate-pulse rounded-lg bg-slate-100"
                            />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (error || !ticket) {
        return (
            <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
                    <AlertCircle size={28} />
                </div>

                <h2 className="mt-4 text-lg font-bold text-slate-900">
                    Unable to display ticket
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                    {error || "Ticket not found."}
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button
                        variant="outline"
                        leftIcon={<ArrowLeft size={16} />}
                        onClick={() => navigate("/tickets")}
                    >
                        Back to My Tickets
                    </Button>

                    <Button
                        leftIcon={<RefreshCw size={16} />}
                        onClick={() => void loadTicket()}
                    >
                        Retry
                    </Button>
                </div>
            </div>
        );
    }

    const details = [
        {
            label: "Requester",
            value: ticket.requesterName,
            icon: User,
        },
        {
            label: "Assigned To",
            value: ticket.assignedToName || "Unassigned",
            icon: User,
        },
        {
            label: "Category",
            value: ticket.categoryName,
            icon: Tag,
        },
        {
            label: "Priority",
            value: ticket.priorityName,
            icon: AlertCircle,
        },
        {
            label: "Due Date",
            value: formatDate(ticket.dueAt),
            icon: Calendar,
        },
        {
            label: "Created At",
            value: formatDate(ticket.createdAt),
            icon: Calendar,
        },
        {
            label: "Last Updated",
            value: formatDate(ticket.updatedAt),
            icon: Clock,
        },
    ];

    const isAdmin = user?.role === "ADMIN";
    const canUpdateStatus =
        isAdmin || user?.role === "SUPPORT_ENGINEER";

    return (
        <div className="mx-auto max-w-7xl space-y-6 pb-8">

            {/* Navigation and page actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => navigate("/tickets")}
                    className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-slate-600 transition hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                    <ArrowLeft size={18} />
                    Back to My Tickets
                </button>

                <Button
                    variant="outline"
                    size="sm"
                    leftIcon={
                        <RefreshCw
                            size={15}
                            className={refreshing ? "animate-spin" : ""}
                        />
                    }
                    loading={refreshing}
                    onClick={() => void refreshTicket()}
                >
                    Refresh Details
                </Button>
            </div>

            {refreshError && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
                >
                    <span>{refreshError}</span>

                    <button
                        type="button"
                        onClick={() => void refreshTicket()}
                        className="font-semibold underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Ticket overview */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-white p-5 sm:p-7">
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="inline-flex items-center gap-2 rounded-lg bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-800">
                                    <TicketIcon size={15} />
                                    Ticket #{ticket.ticketNumber}
                                </span>

                                <StatusBadge status={ticket.statusCode} />

                                <span
                                    className={`rounded-full border px-3 py-1 text-xs font-bold ${getPriorityStyle(ticket.priorityCode)}`}
                                >
                                    {ticket.priorityName} Priority
                                </span>
                            </div>

                            <h1 className="mt-5 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                {ticket.title}
                            </h1>

                            <p className="mt-3 text-sm text-slate-500">
                                Review ticket information, manage updates and
                                follow the ticket activity.
                            </p>

                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                <span className="text-xs font-medium text-slate-400">
                                    Ticket ID
                                </span>

                                <code className="max-w-full break-all rounded-md bg-white px-2 py-1 text-xs text-slate-600 ring-1 ring-slate-200">
                                    {ticket.id}
                                </code>

                                <button
                                    type="button"
                                    onClick={() => void handleCopyTicketId()}
                                    title="Copy ticket ID"
                                    aria-label="Copy ticket ID"
                                    className="rounded-md p-1.5 text-slate-500 transition hover:bg-blue-100 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                >
                                    {copied ? (
                                        <CheckCircle2 size={15} />
                                    ) : (
                                        <Copy size={15} />
                                    )}
                                </button>

                                {copied && (
                                    <span className="text-xs font-medium text-emerald-600">
                                        Copied
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    <div className="p-5">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                            Current Status
                        </p>
                        <div className="mt-2">
                            <StatusBadge status={ticket.statusCode} />
                        </div>
                    </div>

                    <div className="p-5">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                            Assigned Engineer
                        </p>
                        <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                            <User size={16} className="text-slate-400" />
                            {ticket.assignedToName || "Not assigned"}
                        </p>
                    </div>

                    <div className="p-5">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                            Last Updated
                        </p>
                        <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                            <Clock size={16} className="text-slate-400" />
                            {formatDate(ticket.updatedAt)}
                        </p>
                    </div>
                </div>
            </section>

            {/* Ticket description */}
            <SectionCard
                title="Ticket Description"
                description="Issue details and information provided by the requester."
                icon={FileText}
            >
                <div className="rounded-xl bg-slate-50 p-4 sm:p-5">
                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                        {ticket.description || "No description provided."}
                    </p>
                </div>
            </SectionCard>

            {/* Ticket information */}
            <SectionCard
                title="Ticket Information"
                description="Requester, classification and ticket timestamps."
                icon={TicketIcon}
            >
                <div className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
                    {details.map((item) => (
                        <InformationItem
                            key={item.label}
                            label={item.label}
                            value={item.value}
                            icon={item.icon}
                        />
                    ))}
                </div>
            </SectionCard>

            {/* Resolution information */}
            <SectionCard
                title="Resolution Information"
                description="Resolution and closure timestamps."
                icon={CheckCircle2}
            >
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <InformationItem
                        label="Resolved At"
                        value={formatDate(ticket.resolvedAt)}
                        icon={CheckCircle2}
                    />

                    <InformationItem
                        label="Closed At"
                        value={formatDate(ticket.closedAt)}
                        icon={Calendar}
                    />
                </div>
            </SectionCard>

            {/* Status management */}
            {canUpdateStatus && (
                <div className="border-l-4 border-blue-500 pl-4">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-blue-700">
                        Ticket Management
                    </p>

                    <TicketStatusUpdate
                        ticketId={ticket.id}
                        currentStatusCode={ticket.statusCode}
                        currentStatusName={ticket.statusName}
                        onUpdated={refreshTicket}
                    />
                </div>
            )}

            {/* Assignment management - Admin only */}
            {isAdmin && (
                <div className="space-y-6">
                    <TicketAssignment
                        ticketId={ticket.id}
                        currentAssignedToId={ticket.assignedToId}
                        onUpdated={refreshTicket}
                    />

                    <TicketAssignmentHistory
                        ticketId={ticket.id}
                        refreshKey={assignmentHistoryRefreshKey}
                    />
                </div>
            )}

            {/* Comments */}
            <TicketComments ticketId={ticket.id} />

            {/* Audit history */}
            <TicketHistory ticketId={ticket.id} />

        </div>
    );
};

export default TicketDetailsPage;
