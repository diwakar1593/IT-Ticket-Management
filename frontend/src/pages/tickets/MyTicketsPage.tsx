
import { useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, Ticket, ChevronLeft, ChevronRight } from "lucide-react";

import ticketService from "../../services/ticketService";
import type { TicketSummary } from "../../types/ticket.types";
import { useNavigate } from "react-router-dom";

const getStatusStyle = (status: string) => {
    switch (status.toUpperCase()) {
        case "NEW":
            return "bg-blue-100 text-blue-700";
        case "OPEN":
            return "bg-sky-100 text-sky-700";
        case "IN_PROGRESS":
            return "bg-amber-100 text-amber-700";
        case "RESOLVED":
            return "bg-green-100 text-green-700";
        case "CLOSED":
            return "bg-slate-200 text-slate-700";
        default:
            return "bg-gray-100 text-gray-700";
    }
};

const getPriorityStyle = (priority: string) => {
    switch (priority.toUpperCase()) {
        case "CRITICAL":
            return "bg-red-100 text-red-700";
        case "HIGH":
            return "bg-orange-100 text-orange-700";
        case "MEDIUM":
            return "bg-yellow-100 text-yellow-700";
        case "LOW":
            return "bg-green-100 text-green-700";
        default:
            return "bg-gray-100 text-gray-700";
    }
};

const MyTicketsPage = () => {
    const [tickets, setTickets] = useState<TicketSummary[]>([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const pageSize = 10;

    const loadTickets = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await ticketService.getTickets(page, pageSize);

            setTickets(response.content);
            setTotalPages(response.totalPages);
            setTotalElements(response.totalElements);
        } catch (err) {
            console.error("Failed to load tickets:", err);
            setError("Unable to load tickets. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadTickets();
    }, [page]);

    // Search filters the tickets on the currently loaded server page.
    const filteredTickets = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        if (!keyword) return tickets;

        return tickets.filter((ticket) =>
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
                .includes(keyword)
        );
    }, [tickets, search]);

    const formatDate = (date: string | null) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    return (
        <div className="space-y-6">

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        My Tickets
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        View and track your IT support tickets.
                    </p>
                </div>

                <button
                    onClick={() => void loadTickets()}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {/* Ticket summary */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                        <Ticket size={22} />
                    </div>

                    <div>
                        <p className="text-sm text-slate-500">
                            Total Tickets
                        </p>
                        <p className="text-2xl font-bold text-slate-800">
                            {totalElements}
                        </p>
                    </div>
                </div>
            </div>

            {/* Ticket table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                {/* Search toolbar */}
                <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-slate-800">
                            Ticket Records
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Showing tickets from the backend.
                        </p>
                    </div>

                    <div className="relative w-full sm:max-w-xs">
                        <Search
                            size={18}
                            className="absolute left-3 top-3 text-slate-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search current page..."
                            className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                </div>

                {/* Loading */}
                {loading && (
                    <div className="p-12 text-center text-slate-500">
                        Loading tickets...
                    </div>
                )}

                {/* Error */}
                {!loading && error && (
                    <div className="p-8 text-center">
                        <p className="text-sm text-red-600">{error}</p>
                        <button
                            onClick={() => void loadTickets()}
                            className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* Table */}
                {!loading && !error && (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1100px] text-left text-sm">

                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4">Ticket</th>
                                        <th className="px-5 py-4">Requester</th>
                                        <th className="px-5 py-4">Assigned To</th>
                                        <th className="px-5 py-4">Category</th>
                                        <th className="px-5 py-4">Priority</th>
                                        <th className="px-5 py-4">Status</th>
                                        <th className="px-5 py-4">Created</th>
                                        <th className="px-5 py-4">Due Date</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {filteredTickets.map((ticket) => (
                                        <tr
                                            key={ticket.id}
                                            className="transition hover:bg-slate-50"
                                        >
                                            {/* Ticket number and title */}
                                            <td className="px-5 py-4">
                                                <button
                                                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                                                    className="text-left"
                                                >
                                                    <span className="font-semibold text-blue-600 hover:underline">
                                                        #{ticket.ticketNumber}
                                                    </span>

                                                    <p className="mt-1 text-gray-700">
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
                                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityStyle(ticket.priorityCode)}`}>
                                                    {ticket.priorityName}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(ticket.statusCode)}`}>
                                                    {ticket.statusName}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                                                {formatDate(ticket.createdAt)}
                                            </td>

                                            <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                                                {formatDate(ticket.dueAt)}
                                            </td>
                                        </tr>
                                    ))}

                                    {filteredTickets.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="px-5 py-12 text-center text-slate-500"
                                            >
                                                {search
                                                    ? "No tickets match your search on this page."
                                                    : "No tickets found."}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>

                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="flex flex-col gap-4 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-slate-500">
                                Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
                                {" · "}
                                {totalElements} total tickets
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setPage((current) => current - 1)}
                                    disabled={page === 0 || loading}
                                    className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft size={16} />
                                    Previous
                                </button>

                                <button
                                    onClick={() => setPage((current) => current + 1)}
                                    disabled={page + 1 >= totalPages || loading}
                                    className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default MyTicketsPage;
