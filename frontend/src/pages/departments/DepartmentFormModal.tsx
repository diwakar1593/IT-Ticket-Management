
import { useEffect, useState } from "react";
import { AlertCircle, LoaderCircle, X } from "lucide-react";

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

    useEffect(() => {
        if (department) {
            setForm({
                name: department.name,
                description: department.description ?? "",
            });
        }
    }, [department]);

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
            nextErrors.name = "Department name cannot exceed 100 characters.";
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

        if (!validate()) {
            return;
        }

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

            if (typeof error === "object" && error !== null && "response" in error) {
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-2xl">

                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">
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
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                    >
                        <X size={19} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="space-y-5 p-6">

                        {apiError && (
                            <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                <AlertCircle size={18} className="shrink-0" />
                                <span>{apiError}</span>
                            </div>
                        )}

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                Department Name *
                            </label>

                            <input
                                value={form.name}
                                onChange={(event) =>
                                    updateField("name", event.target.value)
                                }
                                maxLength={100}
                                placeholder="Enter department name"
                                className={inputClass}
                            />

                            {errors.name && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        <div>
                            <div className="mb-1.5 flex items-center justify-between">
                                <label className="text-sm font-medium text-slate-700">
                                    Description
                                </label>

                                <span className="text-xs text-slate-400">
                                    {form.description.length}/500
                                </span>
                            </div>

                            <textarea
                                value={form.description}
                                onChange={(event) =>
                                    updateField("description", event.target.value)
                                }
                                maxLength={500}
                                rows={4}
                                placeholder="Enter department description (optional)"
                                className={`${inputClass} resize-y`}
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
