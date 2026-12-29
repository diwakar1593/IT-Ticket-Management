
import { useState } from "react";
import { AlertTriangle, LoaderCircle, X } from "lucide-react";

import userService from "../../services/userService";
import type { UserOption } from "../../types/user.types";

interface UserStatusConfirmationModalProps {
    user: UserOption;
    onClose: () => void;
    onUpdated: () => void;
}

export default function UserStatusConfirmationModal({
    user,
    onClose,
    onUpdated,
}: UserStatusConfirmationModalProps) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const newStatus = !user.active;

    const handleConfirm = async () => {
        try {
            setSaving(true);
            setError("");

            await userService.updateUserStatus(user.id, {
                active: newStatus,
            });

            onUpdated();
        } catch {
            setError(
                "Unable to update account status. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-md rounded-xl bg-white shadow-2xl">

                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Confirm Account Status
                    </h2>

                    <button
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="space-y-4 p-6">
                    <div className="flex gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                            <AlertTriangle size={22} />
                        </div>

                        <div>
                            <h3 className="font-semibold text-slate-900">
                                {newStatus
                                    ? "Activate this user?"
                                    : "Deactivate this user?"}
                            </h3>

                            <p className="mt-1 text-sm text-slate-600">
                                Are you sure you want to{" "}
                                {newStatus ? "activate" : "deactivate"}{" "}
                                <strong>{user.fullName}</strong>?
                            </p>
                        </div>
                    </div>

                    {!newStatus && (
                        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                            This account will be marked inactive. Any access
                            restrictions will be enforced by the backend.
                        </p>
                    )}

                    {error && (
                        <p className="text-sm text-red-600">
                            {error}
                        </p>
                    )}
                </div>

                <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4">
                    <button
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
                    >
                        Cancel
                    </button>

                    <button
                        onClick={() => void handleConfirm()}
                        disabled={saving}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                            newStatus
                                ? "bg-emerald-600 hover:bg-emerald-700"
                                : "bg-red-600 hover:bg-red-700"
                        }`}
                    >
                        {saving && (
                            <LoaderCircle size={15} className="animate-spin" />
                        )}

                        {saving
                            ? "Updating..."
                            : newStatus
                                ? "Activate User"
                                : "Deactivate User"}
                    </button>
                </div>
            </div>
        </div>
    );
}
