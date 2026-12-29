
import { useEffect, useMemo, useState } from "react";
import {
    UserPlus,
    UserMinus,
    Loader2,
    AlertCircle,
    RefreshCw,
} from "lucide-react";

import userService from "../../services/userService";
import ticketAssignmentService from "../../services/ticketAssignmentService";
import type { UserOption } from "../../types/user.types";

interface Props {
    ticketId: string;
    currentAssignedToId: string | null;
    onUpdated: () => void | Promise<void>;
}

const TicketAssignment = ({
    ticketId,
    currentAssignedToId,
    onUpdated,
}: Props) => {
    const [users, setUsers] = useState<UserOption[]>([]);
    const [selectedUserId, setSelectedUserId] = useState(
        currentAssignedToId ?? ""
    );
    const [note, setNote] = useState("");
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Load users from the paginated API response.
    const loadUsers = async () => {
        try {
            setLoadingUsers(true);
            setError("");

            const response = await userService.getUsers(0, 100);

            setUsers(response.content ?? []);
        } catch (err) {
            console.error("Failed to load users:", err);
            setError("Unable to load support engineers. Please try again.");
        } finally {
            setLoadingUsers(false);
        }
    };

    useEffect(() => {
        void loadUsers();
    }, []);

    // Only active support engineers can be assigned tickets.
    const supportEngineers = useMemo(
        () =>
            users.filter(
                (user) =>
                    user.role === "SUPPORT_ENGINEER" &&
                    user.active
            ),
        [users]
    );

    // Keep the selected engineer synchronized with ticket details.
    useEffect(() => {
        setSelectedUserId(currentAssignedToId ?? "");
    }, [currentAssignedToId]);

    const handleAssign = async () => {
        if (!selectedUserId) {
            setError("Please select a support engineer.");
            return;
        }

        if (note.length > 500) {
            setError("Assignment note cannot exceed 500 characters.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            await ticketAssignmentService.assignTicket(ticketId, {
                assignedToUserId: selectedUserId,
                note: note.trim(),
            });

            setSuccess("Ticket assigned successfully.");
            setNote("");

            await onUpdated();
        } catch (err) {
            console.error("Assignment failed:", err);
            setError("Unable to assign ticket. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleUnassign = async () => {
        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            await ticketAssignmentService.unassignTicket(ticketId);

            setSelectedUserId("");
            setNote("");
            setSuccess("Ticket unassigned successfully.");

            await onUpdated();
        } catch (err) {
            console.error("Unassignment failed:", err);
            setError("Unable to unassign ticket. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                        Ticket Assignment
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Assign this ticket to an active support engineer.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => void loadUsers()}
                    disabled={loadingUsers || submitting}
                    title="Refresh support engineers"
                    aria-label="Refresh support engineers"
                    className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-50 hover:text-blue-600 disabled:opacity-50"
                >
                    <RefreshCw
                        size={17}
                        className={loadingUsers ? "animate-spin" : ""}
                    />
                </button>
            </div>

            {loadingUsers ? (
                <div className="flex items-center gap-2 py-3 text-sm text-gray-500">
                    <Loader2 size={18} className="animate-spin" />
                    Loading support engineers...
                </div>
            ) : (
                <>
                    <label
                        htmlFor="supportEngineer"
                        className="mb-2 block text-sm font-medium text-gray-700"
                    >
                        Select Support Engineer
                    </label>

                    <select
                        id="supportEngineer"
                        value={selectedUserId}
                        onChange={(event) => {
                            setSelectedUserId(event.target.value);
                            setError("");
                            setSuccess("");
                        }}
                        disabled={submitting}
                        className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                    >
                        <option value="">
                            Select support engineer
                        </option>

                        {supportEngineers.map((user) => (
                            <option key={user.id} value={user.id}>
                                {user.fullName} ({user.employeeId})
                            </option>
                        ))}
                    </select>

                    {supportEngineers.length === 0 && (
                        <p className="mt-2 text-sm text-amber-600">
                            No active support engineers found.
                        </p>
                    )}

                    <div className="mt-4">
                        <label
                            htmlFor="assignmentNote"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Assignment Note (Optional)
                        </label>

                        <textarea
                            id="assignmentNote"
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            maxLength={500}
                            rows={3}
                            disabled={submitting}
                            placeholder="Enter assignment details..."
                            className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                        />

                        <p className="mt-1 text-right text-xs text-gray-500">
                            {note.length}/500
                        </p>
                    </div>
                </>
            )}

            {error && (
                <div
                    role="alert"
                    className="mt-3 flex items-center gap-2 text-sm text-red-600"
                >
                    <AlertCircle size={17} />
                    {error}
                </div>
            )}

            {success && (
                <p
                    role="status"
                    className="mt-3 text-sm text-green-600"
                >
                    {success}
                </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
                <button
                    type="button"
                    onClick={() => void handleAssign()}
                    disabled={
                        submitting ||
                        loadingUsers ||
                        !selectedUserId ||
                        supportEngineers.length === 0
                    }
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {submitting ? (
                        <Loader2 size={17} className="animate-spin" />
                    ) : (
                        <UserPlus size={17} />
                    )}
                    Assign / Reassign
                </button>

                {currentAssignedToId && (
                    <button
                        type="button"
                        onClick={() => void handleUnassign()}
                        disabled={submitting}
                        className="flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <UserMinus size={17} />
                        Unassign
                    </button>
                )}
            </div>
        </div>
    );
};

export default TicketAssignment;
