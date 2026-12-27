
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Search,
    RefreshCw,
    Loader2,
    AlertCircle,
    Headset,
    ChevronLeft,
    ChevronRight,
    X,
} from "lucide-react";

import ticketService from "../../services/ticketService";
import type {
    TicketSummary,
    PaginatedResponse,
} from "../../types/ticket.types";

const PAGE_SIZE = 10;

const SupportQueuePage = () => {
    const navigate = useNavigate();

    const [tickets, setTickets] = useState<TicketSummary[]>([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [statusCode, setStatusCode] = useState("");
    const [priorityCode, setPriorityCode] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadTickets = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response: PaginatedResponse<TicketSummary> =
                await ticketService.getTickets(page, PAGE_SIZE);

            setTickets(response.content);
            setTotalPages(response.totalPages);
            setTotalElements(response.totalElements);
        } catch (err) {
            console.error("Failed to load support queue:", err);
            setError("Unable to load support queue.");
        } finally {
            setLoading(false);
        }
    }, [page]);

    const filteredTickets = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return tickets.filter((ticket) => {
            const matchesSearch =
                !keyword ||
                String(ticket.ticketNumber).includes(keyword) ||
                ticket.title.toLowerCase().includes(keyword) ||
                ticket.requesterName.toLowerCase().includes(keyword) ||
                (ticket.assignedToName ?? "").toLowerCase().includes(keyword);

            const actualStatus = (
                ticket.statusCode || ticket.statusName || ""
            ).trim().toUpperCase();

            const matchesStatus =
                !statusCode || actualStatus === statusCode.toUpperCase();

            const actualPriority = (
                ticket.priorityCode || ticket.priorityName || ""
            ).trim().toUpperCase();

            const matchesPriority =
                !priorityCode || actualPriority === priorityCode.toUpperCase();

            return matchesSearch && matchesStatus && matchesPriority;
        });
    }, [tickets, search, statusCode, priorityCode]);

    useEffect(() => {
        loadTickets();
    }, [loadTickets]);

    const handleSearch = () => {
        setPage(0);
        setSearch(searchInput.trim());
    };

    const clearFilters = () => {
        setSearchInput("");
        setSearch("");
        setStatusCode("");
        setPriorityCode("");
        setPage(0);
    };

    return (
        <div className="space-y-6">

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <Headset className="text-blue-600" size={28} />
                        <h1 className="text-2xl font-bold text-gray-900">
                            Support Queue
                        </h1>
                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                        Manage and track support tickets.
                    </p>
                </div>

                <button
                    onClick={loadTickets}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
                <p className="text-sm text-gray-500">
                    Total matching tickets
                </p>

                <p className="mt-2 text-3xl font-bold text-gray-900">
                    {filteredTickets.length}
                </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
                <h2 className="mb-4 font-semibold text-gray-900">
                    Filters
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <input
                        value={searchInput}
                        onChange={(event) =>
                            setSearchInput(event.target.value)
                        }
                        onKeyDown={(event) => {
                            if (event.key === "Enter") handleSearch();
                        }}
                        placeholder="Search ticket number or title"
                        className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                    />

                    <select
                        value={statusCode}
                        onChange={(event) => {
                            setStatusCode(event.target.value);
                            setPage(0);
                        }}
                        className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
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

                    <select
                        value={priorityCode}
                        onChange={(event) => {
                            setPriorityCode(event.target.value);
                            setPage(0);
                        }}
                        className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                    >
                        <option value="">All Priorities</option>
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="CRITICAL">Critical</option>
                    </select>
                </div>

                <div className="mt-4 flex gap-3">
                    <button
                        onClick={handleSearch}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        <Search size={15} className="mr-2 inline" />
                        Search
                    </button>

                    <button
                        onClick={clearFilters}
                        className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm"
                    >
                        <X size={15} />
                        Clear
                    </button>
                </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

                {loading ? (
                    <div className="flex min-h-48 items-center justify-center gap-3">
                        <Loader2 className="animate-spin text-blue-600" />
                        Loading tickets...
                    </div>
                ) : error ? (
                    <div className="p-8 text-center text-red-600">
                        <AlertCircle className="mx-auto mb-2" />
                        {error}
                    </div>
                ) : filteredTickets.length === 0 ? (
                    <div className="p-10 text-center text-gray-500">
                        No matching tickets found.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-gray-600">
                                <tr>
                                    <th className="px-5 py-4">Ticket</th>
                                    <th className="px-5 py-4">Title</th>
                                    <th className="px-5 py-4">Requester</th>
                                    <th className="px-5 py-4">Assigned To</th>
                                    <th className="px-5 py-4">Priority</th>
                                    <th className="px-5 py-4">Status</th>
                                    <th className="px-5 py-4">Action</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredTickets.map((ticket) => (
                                    <tr key={ticket.id}>
                                        <td className="px-5 py-4 font-medium text-blue-600">
                                            #{ticket.ticketNumber}
                                        </td>

                                        <td className="px-5 py-4">
                                            {ticket.title}
                                        </td>

                                        <td className="px-5 py-4">
                                            {ticket.requesterName}
                                        </td>

                                        <td className="px-5 py-4">
                                            {ticket.assignedToName || "Unassigned"}
                                        </td>

                                        <td className="px-5 py-4">
                                            {ticket.priorityName}
                                        </td>

                                        <td className="px-5 py-4">
                                            {ticket.statusName}
                                        </td>

                                        <td className="px-5 py-4">
                                            <button
                                                onClick={() =>
                                                    navigate(`/tickets/${ticket.id}`)
                                                }
                                                className="font-medium text-blue-600 hover:text-blue-800"
                                            >
                                                View Details
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {!loading && !error && totalPages > 0 && (
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">
                        Page {page + 1} of {totalPages}
                    </p>

                    <div className="flex gap-2">
                        <button
                            onClick={() => setPage((p) => p - 1)}
                            disabled={page === 0}
                            className="rounded-lg border p-2 disabled:opacity-40"
                        >
                            <ChevronLeft size={18} />
                        </button>

                        <button
                            onClick={() => setPage((p) => p + 1)}
                            disabled={page >= totalPages - 1}
                            className="rounded-lg border p-2 disabled:opacity-40"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SupportQueuePage;
