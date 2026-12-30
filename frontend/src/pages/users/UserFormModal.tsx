
import { useEffect, useState } from "react";
import { AlertCircle, LoaderCircle, X } from "lucide-react";

import userService from "../../services/userService";
import departmentService from "../../services/departmentService";

import type {
    UserOption,
    UserRole,
    CreateUserRequest,
    UpdateUserRequest,
} from "../../types/user.types";

import type { DepartmentOption } from "../../types/department.types";

import { useToast } from "../../components/ui/ToastContext";

interface UserFormModalProps {
    user?: UserOption | null;
    onClose: () => void;
    onSaved: () => void;
}

interface FormData {
    employeeId: string;
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    departmentId: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const INITIAL_FORM: FormData = {
    employeeId: "",
    fullName: "",
    email: "",
    password: "",
    role: "EMPLOYEE",
    departmentId: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UserFormModal({
    user,
    onClose,
    onSaved,
}: UserFormModalProps) {
    const isEditing = Boolean(user);

    const { showToast } = useToast();

    const [form, setForm] = useState<FormData>(INITIAL_FORM);
    const [departments, setDepartments] = useState<DepartmentOption[]>([]);
    const [loadingDepartments, setLoadingDepartments] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<FormErrors>({});
    const [apiError, setApiError] = useState("");

    // Close the modal when Escape is pressed.
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !saving) {
                event.preventDefault();
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [saving, onClose]);

    // Populate form when editing an existing user.
    useEffect(() => {
        if (user) {
            setForm({
                employeeId: user.employeeId,
                fullName: user.fullName,
                email: user.email,
                password: "",
                role: user.role,
                departmentId: user.departmentId ?? "",
            });
        } else {
            setForm(INITIAL_FORM);
        }
    }, [user]);

    // Load departments for the department dropdown.
    useEffect(() => {
        let cancelled = false;

        const loadDepartments = async () => {
            try {
                setLoadingDepartments(true);

                const response = await departmentService.getDepartments(
                    0,
                    100
                );

                if (!cancelled) {
                    setDepartments(response.content ?? []);
                }
            } catch {
                if (!cancelled) {
                    setApiError(
                        "Unable to load departments. Please close and reopen the form to retry."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingDepartments(false);
                }
            }
        };

        void loadDepartments();

        return () => {
            cancelled = true;
        };
    }, []);

    // Update individual form fields.
    const updateField = <K extends keyof FormData>(
        field: K,
        value: FormData[K]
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

    // Validate form before submitting.
    const validate = (): boolean => {
        const nextErrors: FormErrors = {};

        if (!form.employeeId.trim()) {
            nextErrors.employeeId = "Employee ID is required.";
        }

        if (!form.fullName.trim()) {
            nextErrors.fullName = "Full name is required.";
        }

        if (!form.email.trim()) {
            nextErrors.email = "Email address is required.";
        } else if (!EMAIL_REGEX.test(form.email.trim())) {
            nextErrors.email = "Enter a valid email address.";
        }

        if (!isEditing && !form.password.trim()) {
            nextErrors.password = "Password is required.";
        } else if (!isEditing && form.password.length < 8) {
            nextErrors.password =
                "Password must contain at least 8 characters.";
        }

        if (!form.departmentId) {
            nextErrors.departmentId = "Please select a department.";
        }

        setErrors(nextErrors);

        return Object.keys(nextErrors).length === 0;
    };

    // Submit create or update request.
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

            if (isEditing && user) {
                const request: UpdateUserRequest = {
                    employeeId: form.employeeId.trim(),
                    fullName: form.fullName.trim(),
                    email: form.email.trim(),
                    role: form.role,
                    departmentId: form.departmentId,
                };

                await userService.updateUser(user.id, request);

                showToast(
                    "success",
                    "User updated",
                    "The user information was updated successfully."
                );
            } else {
                const request: CreateUserRequest = {
                    employeeId: form.employeeId.trim(),
                    fullName: form.fullName.trim(),
                    email: form.email.trim(),
                    password: form.password,
                    role: form.role,
                    departmentId: form.departmentId,
                };

                await userService.createUser(request);

                showToast(
                    "success",
                    "User created",
                    "The user account was created successfully."
                );
            }

            onSaved();
        } catch (error: unknown) {
            const responseData =
                typeof error === "object" &&
                    error !== null &&
                    "response" in error
                    ? (
                        error as {
                            response?: {
                                data?: {
                                    message?: string;
                                    detail?: string;
                                };
                            };
                        }
                    ).response?.data
                    : undefined;

            const message =
                responseData?.message ??
                responseData?.detail ??
                "Unable to save user. Please check the information and try again.";

            setApiError(message);

            showToast(
                "error",
                "Unable to save user",
                message
            );
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100";

    // Display field-specific validation errors.
    const renderError = (field: keyof FormData) => {
        if (!errors[field]) {
            return null;
        }

        return (
            <p className="mt-1 text-xs text-red-600">
                {errors[field]}
            </p>
        );
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
            role="presentation"
        >
            <div
                className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="user-form-title"
                tabIndex={-1}
            >
                {/* Modal Header */}
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
                    <div>
                        <h2
                            id="user-form-title"
                            className="text-lg font-bold text-slate-900"
                        >
                            {isEditing ? "Edit User" : "Create New User"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {isEditing
                                ? "Update user information and access role."
                                : "Add a new user to the IT Ticket Management System."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        aria-label="Close user form"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                    >
                        <X size={19} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} noValidate>
                    <div className="space-y-5 p-6">
                        {/* API Error */}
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

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            {/* Employee ID */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Employee ID *
                                </label>

                                <input
                                    value={form.employeeId}
                                    onChange={(event) =>
                                        updateField(
                                            "employeeId",
                                            event.target.value
                                        )
                                    }
                                    placeholder="Enter employee ID"
                                    className={inputClass}
                                    disabled={saving}
                                />

                                {renderError("employeeId")}
                            </div>

                            {/* Full Name */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Full Name *
                                </label>

                                <input
                                    value={form.fullName}
                                    onChange={(event) =>
                                        updateField(
                                            "fullName",
                                            event.target.value
                                        )
                                    }
                                    placeholder="Enter full name"
                                    className={inputClass}
                                    disabled={saving}
                                />

                                {renderError("fullName")}
                            </div>

                            {/* Email */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Email Address *
                                </label>

                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={(event) =>
                                        updateField(
                                            "email",
                                            event.target.value
                                        )
                                    }
                                    placeholder="name@company.com"
                                    className={inputClass}
                                    disabled={saving}
                                />

                                {renderError("email")}
                            </div>

                            {/* Password - Create Only */}
                            {!isEditing && (
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                        Password *
                                    </label>

                                    <input
                                        type="password"
                                        value={form.password}
                                        onChange={(event) =>
                                            updateField(
                                                "password",
                                                event.target.value
                                            )
                                        }
                                        placeholder="Minimum 8 characters"
                                        className={inputClass}
                                        disabled={saving}
                                        autoComplete="new-password"
                                    />

                                    {renderError("password")}
                                </div>
                            )}

                            {/* User Role */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    User Role *
                                </label>

                                <select
                                    value={form.role}
                                    onChange={(event) =>
                                        updateField(
                                            "role",
                                            event.target.value as UserRole
                                        )
                                    }
                                    className={inputClass}
                                    disabled={saving}
                                >
                                    <option value="EMPLOYEE">
                                        Employee
                                    </option>

                                    <option value="SUPPORT_ENGINEER">
                                        Support Engineer
                                    </option>

                                    <option value="MANAGER">
                                        Manager
                                    </option>

                                    <option value="ADMIN">
                                        Administrator
                                    </option>
                                </select>
                            </div>

                            {/* Department */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Department *
                                </label>

                                <select
                                    value={form.departmentId}
                                    onChange={(event) =>
                                        updateField(
                                            "departmentId",
                                            event.target.value
                                        )
                                    }
                                    disabled={loadingDepartments || saving}
                                    className={inputClass}
                                >
                                    <option value="">
                                        {loadingDepartments
                                            ? "Loading departments..."
                                            : "Select department"}
                                    </option>

                                    {departments
                                        .filter(
                                            (department) =>
                                                department.active ||
                                                department.id ===
                                                form.departmentId
                                        )
                                        .map((department) => (
                                            <option
                                                key={department.id}
                                                value={department.id}
                                            >
                                                {department.name}
                                                {!department.active
                                                    ? " (Inactive)"
                                                    : ""}
                                            </option>
                                        ))}
                                </select>

                                {renderError("departmentId")}

                                {!loadingDepartments &&
                                    departments.length === 0 &&
                                    !apiError && (
                                        <p className="mt-1 text-xs text-amber-600">
                                            No departments are available.
                                            Create a department first.
                                        </p>
                                    )}
                            </div>
                        </div>

                        <p className="text-xs text-slate-500">
                            Fields marked with * are required.
                        </p>
                    </div>

                    {/* Modal Footer */}
                    <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                saving ||
                                loadingDepartments ||
                                departments.filter(
                                    (department) =>
                                        department.active ||
                                        department.id === form.departmentId
                                ).length === 0
                            }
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
                                    : "Create User"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
