
import { useEffect, useRef, useState } from "react";
import {
    AlertCircle,
    LoaderCircle,
    X,
} from "lucide-react";

import departmentService from "../../services/departmentService";

import type {
    DepartmentOption,
    CreateDepartmentRequest,
    UpdateDepartmentRequest,
} from "../../types/department.types";

interface DepartmentFormModalProps {
    department?: DepartmentOption | null;
    onClose: () => void;
    onSaved: () => void;
}

interface DepartmentFormData {
    name: string;
    description: string;
}

type FormErrors = Partial<Record<keyof DepartmentFormData, string>>;

const INITIAL_FORM: DepartmentFormData = {
    name: "",
    description: "",
};

export default function DepartmentFormModal({
    department,
    onClose,
    onSaved,
}: DepartmentFormModalProps) {
    const isEditing = Boolean(department);

    const [form, setForm] = useState<DepartmentFormData>(INITIAL_FORM);
    const [errors, setErrors] = useState<FormErrors>({});
    const [saving, setSaving] = useState(false);
    const [apiError, setApiError] = useState("");

    const dialogRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (department) {
            setForm({
                name: department.name,
                description: department.description ?? "",
            });
        } else {
            setForm(INITIAL_FORM);
        }
    }, [department]);

    // Escape-key support and initial focus.
    useEffect(() => {
        closeButtonRef.current?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !saving) {
                event.preventDefault();
                onClose();
            }

            if (event.key === "Tab" && dialogRef.current) {
                const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
                    'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'
                );

                if (focusable.length === 0) return;

                const first = focusable[0];
                const last = focusable[focusable.length - 1];

                if (
                    event.shiftKey &&
                    document.activeElement === first
                ) {
                    event.preventDefault();
                    last.focus();
                } else if (
                    !event.shiftKey &&
                    document.activeElement === last
                ) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [saving, onClose]);

    const updateField = (
        field: keyof DepartmentFormData,
        value: string
    ) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [field]: undefined,
        }));

        setApiError("");
    };

    const validate = (): boolean => {
        const nextErrors: FormErrors = {};

        if (!form.name.trim()) {
            nextErrors.name = "Department name is required.";
        } else if (form.name.trim().length > 100) {
            nextErrors.name =
                "Department name cannot exceed 100 characters.";
        }

        if (form.description.length > 500) {
            nextErrors.description =
                "Description cannot exceed 500 characters.";
        }

        setErrors(nextErrors);

        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!validate()) return;

        try {
            setSaving(true);
            setApiError("");

            if (isEditing && department) {
                const request: UpdateDepartmentRequest = {
                    name: form.name.trim(),
                    description: form.description.trim(),
                };

                await departmentService.updateDepartment(
                    department.id,
                    request
                );
            } else {
                const request: CreateDepartmentRequest = {
                    name: form.name.trim(),
                    description: form.description.trim(),
                };

                await departmentService.createDepartment(request);
            }

            onSaved();
        } catch (error: unknown) {
            let message = "";

            if (
                typeof error === "object" &&
                error !== null &&
                "response" in error
            ) {
                const response = (
                    error as {
                        response?: {
                            data?: {
                                message?: string;
                                detail?: string;
                            };
                        };
                    }
                ).response;

                message =
                    response?.data?.message ??
                    response?.data?.detail ??
                    "";
            }

            setApiError(
                message ||
                "Unable to save department. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
            role="presentation"
        >
            <div
                ref={dialogRef}
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="department-form-title"
                tabIndex={-1}
            >
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div>
                        <h2
                            id="department-form-title"
                            className="text-lg font-bold text-slate-900"
                        >
                            {isEditing
                                ? "Edit Department"
                                : "Create Department"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {isEditing
                                ? "Update department information."
                                : "Add a new department to the organization."}
                        </p>
                    </div>

                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        aria-label="Close department form"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
                    >
                        <X size={19} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="space-y-5 p-6">
                        {apiError && (
                            <div
                                className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                role="alert"
                            >
                                <AlertCircle
                                    size={18}
                                    className="shrink-0"
                                />
                                <span>{apiError}</span>
                            </div>
                        )}

                        <div>
                            <label
                                htmlFor="department-name"
                                className="mb-1.5 block text-sm font-medium text-slate-700"
                            >
                                Department Name *
                            </label>

                            <input
                                id="department-name"
                                value={form.name}
                                onChange={(event) =>
                                    updateField("name", event.target.value)
                                }
                                maxLength={100}
                                placeholder="Enter department name"
                                className={inputClass}
                                disabled={saving}
                                aria-invalid={Boolean(errors.name)}
                            />

                            {errors.name && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        <div>
                            <div className="mb-1.5 flex items-center justify-between">
                                <label
                                    htmlFor="department-description"
                                    className="text-sm font-medium text-slate-700"
                                >
                                    Description
                                </label>

                                <span className="text-xs text-slate-500">
                                    {form.description.length}/500
                                </span>
                            </div>

                            <textarea
                                id="department-description"
                                value={form.description}
                                onChange={(event) =>
                                    updateField(
                                        "description",
                                        event.target.value
                                    )
                                }
                                maxLength={500}
                                rows={4}
                                placeholder="Enter department description (optional)"
                                className={`${inputClass} resize-y`}
                                disabled={saving}
                            />

                            {errors.description && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.description}
                                </p>
                            )}
                        </div>

                        <p className="text-xs text-slate-500">
                            Fields marked with * are required.
                        </p>
                    </div>

                    <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving && (
                                <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                />
                            )}

                            {saving
                                ? "Saving..."
                                : isEditing
                                    ? "Save Changes"
                                    : "Create Department"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
