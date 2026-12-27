
import { useEffect, useMemo, useState } from "react";
import { UserPlus, UserMinus, Loader2, AlertCircle } from "lucide-react";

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
    const [selectedUserId, setSelectedUserId] = useState("");
    const [note, setNote] = useState("");
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const loadUsers = async () => {
            try {
                setLoadingUsers(true);
                const data = await userService.getUsers();
                setUsers(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Failed to load users:", err);
                setError("Unable to load support engineers.");
            } finally {
                setLoadingUsers(false);
            }
        };

        loadUsers();
    }, []);

    const supportEngineers = useMemo(
        () =>
            users.filter(
                (user) =>
                    user.role === "SUPPORT_ENGINEER" &&
                    user.active
            ),
        [users]
    );

    const handleAssign = async () => {
        if (!selectedUserId) {
            setError("Please select a support engineer.");
            return;
        }

        if (note.length > 500) {
            setError("Note cannot exceed 500 characters.");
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
            setSelectedUserId("");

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
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
                Ticket Assignment
            </h2>

            {loadingUsers ? (
                <div className="flex items-center gap-2 text-gray-500">
                    <Loader2 size={18} className="animate-spin" />
                    Loading support engineers...
                </div>
            ) : (
                <>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                        Select Support Engineer
                    </label>

                    <select
                        value={selectedUserId}
                        onChange={(event) =>
                            setSelectedUserId(event.target.value)
                        }
                        disabled={submitting}
                        className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                    >
                        <option value="">
                            Select support engineer
                        </option>

                        {supportEngineers.map((user) => (
                            <option key={user.id} value={user.id}>
                                {user.fullName} ({user.email})
                            </option>
                        ))}
                    </select>

                    {supportEngineers.length === 0 && (
                        <p className="mt-2 text-sm text-amber-600">
                            No active support engineers found.
                        </p>
                    )}

                    <label className="mb-2 mt-4 block text-sm font-medium text-gray-700">
                        Assignment Note (Optional)
                    </label>

                    <textarea
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        maxLength={500}
                        rows={3}
                        disabled={submitting}
                        placeholder="Enter assignment details..."
                        className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                    />

                    <p className="mt-1 text-right text-xs text-gray-500">
                        {note.length}/500
                    </p>

                    {error && (
                        <div className="mt-3 flex items-center gap-2 text-sm text-red-600">
                            <AlertCircle size={17} />
                            {error}
                        </div>
                    )}

                    {success && (
                        <p className="mt-3 text-sm text-green-600">
                            {success}
                        </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={handleAssign}
                            disabled={submitting || !selectedUserId}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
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
                                onClick={handleUnassign}
                                disabled={submitting}
                                className="flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                                <UserMinus size={17} />
                                Unassign
                            </button>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default TicketAssignment;
