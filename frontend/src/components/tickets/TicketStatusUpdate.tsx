
import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import ticketService from "../../services/ticketService";

interface Props {
    ticketId: string;
    currentStatusCode: string;
    currentStatusName: string;
    onUpdated: () => void | Promise<void>;
}

const STATUS_TRANSITIONS: Record<string, string[]> = {
    NEW: ["OPEN", "REJECTED"],
    OPEN: ["IN_PROGRESS", "PENDING", "REJECTED"],
    IN_PROGRESS: ["PENDING", "RESOLVED", "REJECTED"],
    PENDING: ["OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED"],
    RESOLVED: ["OPEN", "CLOSED"],
    CLOSED: [],
    REJECTED: [],
};

const STATUS_LABELS: Record<string, string> = {
    NEW: "New",
    OPEN: "Open",
    IN_PROGRESS: "In Progress",
    PENDING: "Pending",
    RESOLVED: "Resolved",
    CLOSED: "Closed",
    REJECTED: "Rejected",
};

const TicketStatusUpdate = ({
    ticketId,
    currentStatusCode,
    currentStatusName,
    onUpdated,
}: Props) => {
    const allowedStatuses =
        STATUS_TRANSITIONS[currentStatusCode] ?? [];

    const [statusCode, setStatusCode] = useState("");
    const [comment, setComment] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        setStatusCode("");
        setComment("");
        setError("");
        setSuccess("");
    }, [currentStatusCode]);

    const handleUpdate = async () => {
        if (!statusCode || !allowedStatuses.includes(statusCode)) {
            setError("Please select a valid next status.");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setSuccess("");

            await ticketService.updateTicketStatus(ticketId, {
                statusCode,
                comment: comment.trim(),
            });

            setSuccess("Ticket status updated successfully.");

            await onUpdated();

            setStatusCode("");
            setComment("");
        } catch (err) {
            console.error("Status update failed:", err);
            setError(
                "Unable to update ticket status. Check the transition rules and try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
                Update Ticket Status
            </h2>

            <div className="mb-4">
                <p className="text-sm text-gray-500">
                    Current Status
                </p>
                <p className="mt-1 font-semibold text-gray-800">
                    {currentStatusName}
                </p>
            </div>

            {allowedStatuses.length === 0 ? (
                <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
                    No further status transitions are available
                    for this ticket.
                </div>
            ) : (
                <>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                        New Status
                    </label>

                    <select
                        value={statusCode}
                        onChange={(event) => {
                            setStatusCode(event.target.value);
                            setError("");
                            setSuccess("");
                        }}
                        disabled={loading}
                        className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                    >
                        <option value="">Select new status</option>

                        {allowedStatuses.map((code) => (
                            <option key={code} value={code}>
                                {STATUS_LABELS[code]}
                            </option>
                        ))}
                    </select>

                    <label className="mb-2 mt-4 block text-sm font-medium text-gray-700">
                        Comment (Optional)
                    </label>

                    <textarea
                        value={comment}
                        onChange={(event) =>
                            setComment(event.target.value)
                        }
                        maxLength={500}
                        rows={3}
                        disabled={loading}
                        placeholder="Enter an optional comment..."
                        className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                    />

                    <p className="mt-1 text-right text-xs text-gray-500">
                        {comment.length}/500
                    </p>

                    {error && (
                        <div className="mt-3 flex items-center gap-2 text-sm text-red-600">
                            <AlertCircle size={17} />
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="mt-3 flex items-center gap-2 text-sm text-green-600">
                            <CheckCircle2 size={17} />
                            {success}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={handleUpdate}
                        disabled={loading || !statusCode}
                        className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading && (
                            <Loader2 size={17} className="animate-spin" />
                        )}
                        {loading ? "Updating..." : "Update Status"}
                    </button>
                </>
            )}
        </div>
    );
};

export default TicketStatusUpdate;
