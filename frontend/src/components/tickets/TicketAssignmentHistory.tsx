
import { useCallback, useEffect, useState } from "react";
import { Clock, User, Loader2, AlertCircle } from "lucide-react";

import ticketAssignmentService from "../../services/ticketAssignmentService";
import type { TicketAssignment } from "../../types/ticket-assignment.types";

interface Props {
    ticketId: string;
    refreshKey?: number;
}

const TicketAssignmentHistory = ({
    ticketId,
    refreshKey = 0,
}: Props) => {
    const [assignments, setAssignments] = useState<TicketAssignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadAssignments = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data =
                await ticketAssignmentService.getAssignmentHistory(ticketId);

            setAssignments(data);
        } catch (err) {
            console.error("Failed to load assignment history:", err);
            setError("Unable to load assignment history.");
        } finally {
            setLoading(false);
        }
    }, [ticketId]);

    useEffect(() => {
        loadAssignments();
    }, [loadAssignments, refreshKey]);

    const formatDate = (date: string | null) => {
        if (!date) return "Currently assigned";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-gray-900">
                Assignment History
            </h2>

            {loading && (
                <div className="flex items-center gap-2 text-gray-500">
                    <Loader2 className="animate-spin" size={18} />
                    Loading assignment history...
                </div>
            )}

            {!loading && error && (
                <div className="flex items-center gap-2 text-sm text-red-600">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            {!loading && !error && assignments.length === 0 && (
                <p className="text-sm text-gray-500">
                    No assignment history available.
                </p>
            )}

            {!loading && !error && assignments.length > 0 && (
                <div className="space-y-5">
                    {assignments.map((assignment) => (
                        <div
                            key={assignment.id}
                            className="border-l-2 border-blue-200 pl-4"
                        >
                            <div className="flex flex-wrap items-center gap-2">
                                <User size={17} className="text-blue-600" />

                                <span className="font-semibold text-gray-800">
                                    {assignment.assignedToName}
                                </span>

                                {assignment.current && (
                                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700">
                                        Current
                                    </span>
                                )}
                            </div>

                            <p className="mt-2 text-sm text-gray-600">
                                Assigned by: {assignment.assignedByName}
                            </p>

                            <p className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                                <Clock size={14} />
                                Assigned: {formatDate(assignment.assignedAt)}
                            </p>

                            {assignment.unassignedAt && (
                                <p className="mt-1 text-xs text-gray-500">
                                    Unassigned: {formatDate(assignment.unassignedAt)}
                                </p>
                            )}

                            {assignment.note && (
                                <p className="mt-2 text-sm text-gray-600">
                                    Note: {assignment.note}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default TicketAssignmentHistory;
