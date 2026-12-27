
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
    ArrowLeft,
    Calendar,
    Clock,
    User,
    Tag,
    AlertCircle,
    Loader2,
} from "lucide-react";

import ticketService from "../../services/ticketService";
import type { TicketDetails } from "../../types/ticket.types";
import TicketComments from "../../components/tickets/TicketComments";
import TicketHistory from "../../components/tickets/TicketHistory";
import TicketStatusUpdate from "../../components/tickets/TicketStatusUpdate";
import TicketAssignment from "../../components/tickets/TicketAssignment";
import TicketAssignmentHistory from "../../components/tickets/TicketAssignmentHistory";


const TicketDetailsPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [ticket, setTicket] = useState<TicketDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadTicket = async () => {
            if (!id) {
                setError("Invalid ticket ID.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const data = await ticketService.getTicketById(id);
                setTicket(data);
            } catch (err) {
                console.error("Failed to load ticket:", err);
                setError("Unable to load ticket details. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        loadTicket();
    }, [id]);

    const formatDate = (date: string | null) => {
        if (!date) return "—";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    if (loading) {
        return (
            <div className="flex min-h-[300px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                <span className="ml-3 text-gray-600">
                    Loading ticket details...
                </span>
            </div>
        );
    }

    if (error || !ticket) {
        return (
            <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
                <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />

                <p className="font-medium text-gray-800">
                    {error || "Ticket not found."}
                </p>

                <button
                    onClick={() => navigate("/tickets")}
                    className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
                >
                    Back to My Tickets
                </button>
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
            label: "Status",
            value: ticket.statusName,
            icon: Clock,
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

    const refreshTicket = async () => {
        if (!id) return;

        try {
            const updatedTicket = await ticketService.getTicketById(id);
            setTicket(updatedTicket);
        } catch (err) {
            console.error("Failed to refresh ticket:", err);
            setError("Ticket updated, but refreshing details failed.");
        }
    };

    return (
        <div className="space-y-6">

            {/* Back button */}
            <button
                onClick={() => navigate("/tickets")}
                className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
            >
                <ArrowLeft size={18} />
                Back to My Tickets
            </button>

            {/* Ticket heading */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-sm font-medium text-blue-600">
                            Ticket #{ticket.ticketNumber}
                        </p>

                        <h1 className="mt-2 text-2xl font-bold text-gray-900">
                            {ticket.title}
                        </h1>

                        <p className="mt-2 text-sm text-gray-500">
                            Ticket ID: {ticket.id}
                        </p>
                    </div>

                    <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
                        {ticket.statusName}
                    </span>
                </div>
            </div>

            {/* Description */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold text-gray-900">
                    Description
                </h2>

                <p className="whitespace-pre-wrap leading-7 text-gray-600">
                    {ticket.description}
                </p>
            </div>

            {/* Ticket information */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="mb-6 text-lg font-semibold text-gray-900">
                    Ticket Information
                </h2>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {details.map((item) => {
                        const Icon = item.icon;

                        return (
                            <div key={item.label} className="flex items-start gap-3">
                                <div className="rounded-lg bg-blue-50 p-2">
                                    <Icon size={19} className="text-blue-600" />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-500">
                                        {item.label}
                                    </p>

                                    <p className="mt-1 font-medium text-gray-800">
                                        {item.value}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Resolution information */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold text-gray-900">
                    Resolution Information
                </h2>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                        <p className="text-sm text-gray-500">Resolved At</p>
                        <p className="mt-1 font-medium text-gray-800">
                            {formatDate(ticket.resolvedAt)}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-gray-500">Closed At</p>
                        <p className="mt-1 font-medium text-gray-800">
                            {formatDate(ticket.closedAt)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Update Ticket Status */}
            {(user?.role === "ADMIN" ||
                user?.role === "SUPPORT_ENGINEER") && (
                    <TicketStatusUpdate
                        ticketId={ticket.id}
                        currentStatusCode={ticket.statusCode}
                        currentStatusName={ticket.statusName}
                        onUpdated={refreshTicket}
                    />
                )}

            {user?.role === "ADMIN" && (
                <>
                    <TicketAssignment
                        ticketId={ticket.id}
                        currentAssignedToId={ticket.assignedToId}
                        onUpdated={refreshTicket}
                    />

                    <TicketAssignmentHistory
                        ticketId={ticket.id}
                    />
                </>
            )}

            {/* Comments */}
            <TicketComments ticketId={ticket.id} />

            {/* Activity History */}
            <TicketHistory ticketId={ticket.id} />

        </div>
    );
};

export default TicketDetailsPage;
