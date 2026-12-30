
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
    ArrowLeft,
    AlertCircle,
    CalendarClock,
    CheckCircle2,
    ClipboardList,
    FileText,
    Loader2,
    Send,
    ShieldAlert,
    Tag,
    Ticket,
} from "lucide-react";

import lookupService from "../../services/lookupService";
import ticketService from "../../services/ticketService";

import type {
    TicketCategory,
    TicketPriority,
} from "../../types/lookup.types";

// ------------------------------------------------------
// Validation
// ------------------------------------------------------

const createTicketSchema = z.object({
    title: z
        .string()
        .trim()
        .min(5, "Title must contain at least 5 characters.")
        .max(200, "Title cannot exceed 200 characters."),

    description: z
        .string()
        .trim()
        .min(10, "Description must contain at least 10 characters.")
        .max(10000, "Description cannot exceed 10000 characters."),

    categoryId: z
        .string()
        .min(1, "Please select a category."),

    priorityId: z
        .string()
        .min(1, "Please select a priority."),

    dueAt: z.string(),
});

type CreateTicketFormValues = z.infer<typeof createTicketSchema>;

// ------------------------------------------------------
// Component
// ------------------------------------------------------

const CreateTicketPage = () => {
    const navigate = useNavigate();

    const [categories, setCategories] = useState<TicketCategory[]>([]);
    const [priorities, setPriorities] = useState<TicketPriority[]>([]);

    const [lookupLoading, setLookupLoading] = useState(true);
    const [lookupError, setLookupError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<CreateTicketFormValues>({
        resolver: zodResolver(createTicketSchema),
        defaultValues: {
            title: "",
            description: "",
            categoryId: "",
            priorityId: "",
            dueAt: "",
        },
    });

    const titleValue = watch("title") || "";
    const descriptionValue = watch("description") || "";

    // --------------------------------------------------
    // Load categories and priorities
    // --------------------------------------------------

    const loadLookups = useCallback(async () => {
        try {
            setLookupLoading(true);
            setLookupError("");

            const [categoryData, priorityData] = await Promise.all([
                lookupService.getCategories(),
                lookupService.getPriorities(),
            ]);

            setCategories(categoryData);
            setPriorities(priorityData);
        } catch (error) {
            console.error("Failed to load ticket lookups:", error);

            setLookupError(
                "Unable to load categories and priorities. Please try again."
            );
        } finally {
            setLookupLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadLookups();
    }, [loadLookups]);

    // --------------------------------------------------
    // Submit ticket
    // --------------------------------------------------

    const onSubmit = async (values: CreateTicketFormValues) => {
        try {
            setSubmitting(true);
            setSubmitError("");

            const request = {
                title: values.title.trim(),
                description: values.description.trim(),
                categoryId: values.categoryId,
                priorityId: values.priorityId,
                dueAt: values.dueAt
                    ? new Date(values.dueAt).toISOString()
                    : null,
            };

            const createdTicket = await ticketService.createTicket(request);

            navigate(`/tickets/${createdTicket.id}`);
        } catch (error) {
            console.error("Failed to create ticket:", error);

            setSubmitError(
                "Unable to create your ticket. Please check your details and try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    // --------------------------------------------------
    // Shared styles
    // --------------------------------------------------

    const inputClass = (hasError: boolean) =>
        [
            "mt-2 w-full rounded-xl border bg-white px-4 py-3",
            "text-sm text-slate-800 placeholder:text-slate-500",
            "outline-none transition duration-200",
            "focus:ring-4",
            hasError
                ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                : "border-slate-200 focus:border-blue-500 focus:ring-blue-100",
        ].join(" ");

    const labelClass =
        "block text-sm font-semibold text-slate-700";

    const errorClass =
        "mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600";

    const requiredMark = (
        <span className="ml-1 text-red-500">*</span>
    );

    // --------------------------------------------------
    // Render
    // --------------------------------------------------

    return (
        <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">

            {/* Navigation */}
            <button
                type="button"
                onClick={() => navigate("/tickets")}
                className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-500 transition hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
                <ArrowLeft size={17} />
                Back to My Tickets
            </button>

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                        <Ticket size={24} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            Create New Ticket
                        </h1>

                        <p className="mt-1 text-sm text-slate-500">
                            Submit an IT issue or service request to the support team.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-start rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 sm:self-center">
                    <ShieldAlert size={14} />
                    IT Support Request
                </div>
            </div>

            {/* Form layout */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">

                {/* Main form */}
                <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                    {/* Form header */}
                    <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                                <ClipboardList size={20} />
                            </div>

                            <div>
                                <h2 className="font-semibold text-slate-900">
                                    Ticket Information
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Provide the details of your issue.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Lookup loading */}
                    {lookupLoading && (
                        <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
                            <Loader2
                                size={28}
                                className="animate-spin text-blue-600"
                            />
                            <p className="text-sm font-medium text-slate-700">
                                Loading ticket configuration
                            </p>
                            <p className="text-xs text-slate-500">
                                Fetching available categories and priorities...
                            </p>
                        </div>
                    )}

                    {/* Lookup error */}
                    {!lookupLoading && lookupError && (
                        <div className="p-5 sm:p-7">
                            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                                <div className="flex items-start gap-3">
                                    <AlertCircle
                                        size={21}
                                        className="mt-0.5 shrink-0 text-red-600"
                                    />

                                    <div className="min-w-0">
                                        <h3 className="text-sm font-semibold text-red-800">
                                            Unable to load ticket options
                                        </h3>

                                        <p className="mt-1 text-sm text-red-700">
                                            {lookupError}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() => void loadLookups()}
                                            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
                                        >
                                            Retry
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Ticket form */}
                    {!lookupLoading && !lookupError && (
                        <form
                            onSubmit={handleSubmit(onSubmit)}
                            noValidate
                            className="space-y-7 p-5 sm:p-7"
                        >

                            {/* Section 1: Issue details */}
                            <section className="space-y-5">
                                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                                    <FileText
                                        size={18}
                                        className="text-blue-600"
                                    />
                                    <h3 className="text-sm font-bold text-slate-800">
                                        Issue Details
                                    </h3>
                                </div>

                                {/* Title */}
                                <div>
                                    <div className="flex items-center justify-between gap-3">
                                        <label
                                            htmlFor="ticket-title"
                                            className={labelClass}
                                        >
                                            Ticket Title
                                            {requiredMark}
                                        </label>

                                        <span className="text-xs tabular-nums text-slate-500">
                                            {titleValue.length}/200
                                        </span>
                                    </div>

                                    <input
                                        id="ticket-title"
                                        {...register("title")}
                                        type="text"
                                        placeholder="Example: Unable to access company email"
                                        className={inputClass(Boolean(errors.title))}
                                        maxLength={200}
                                        aria-invalid={Boolean(errors.title)}
                                        aria-describedby={
                                            errors.title
                                                ? "ticket-title-error"
                                                : "ticket-title-help"
                                        }
                                    />

                                    {errors.title ? (
                                        <p
                                            id="ticket-title-error"
                                            className={errorClass}
                                            role="alert"
                                        >
                                            <AlertCircle size={14} />
                                            {errors.title.message}
                                        </p>
                                    ) : (
                                        <p
                                            id="ticket-title-help"
                                            className="mt-2 text-xs text-slate-500"
                                        >
                                            Enter a short, clear summary of the issue.
                                        </p>
                                    )}
                                </div>

                                {/* Description */}
                                <div>
                                    <div className="flex items-center justify-between gap-3">
                                        <label
                                            htmlFor="ticket-description"
                                            className={labelClass}
                                        >
                                            Description
                                            {requiredMark}
                                        </label>

                                        <span className="text-xs tabular-nums text-slate-500">
                                            {descriptionValue.length.toLocaleString("en-IN")}/10,000
                                        </span>
                                    </div>

                                    <textarea
                                        id="ticket-description"
                                        {...register("description")}
                                        rows={7}
                                        placeholder="Describe the issue in detail. Include error messages, when the problem started, its impact, and troubleshooting steps already attempted."
                                        className={`${inputClass(Boolean(errors.description))} min-h-40 resize-y leading-6`}
                                        maxLength={10000}
                                        aria-invalid={Boolean(errors.description)}
                                        aria-describedby={
                                            errors.description
                                                ? "ticket-description-error"
                                                : "ticket-description-help"
                                        }
                                    />

                                    {errors.description ? (
                                        <p
                                            id="ticket-description-error"
                                            className={errorClass}
                                            role="alert"
                                        >
                                            <AlertCircle size={14} />
                                            {errors.description.message}
                                        </p>
                                    ) : (
                                        <p
                                            id="ticket-description-help"
                                            className="mt-2 text-xs text-slate-500"
                                        >
                                            Provide enough information to help the support team investigate.
                                        </p>
                                    )}
                                </div>
                            </section>

                            {/* Section 2: Classification */}
                            <section className="space-y-5">
                                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                                    <Tag
                                        size={18}
                                        className="text-blue-600"
                                    />
                                    <h3 className="text-sm font-bold text-slate-800">
                                        Classification
                                    </h3>
                                </div>

                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                                    {/* Category */}
                                    <div>
                                        <label
                                            htmlFor="ticket-category"
                                            className={labelClass}
                                        >
                                            Category
                                            {requiredMark}
                                        </label>

                                        <select
                                            id="ticket-category"
                                            {...register("categoryId")}
                                            className={inputClass(Boolean(errors.categoryId))}
                                            aria-invalid={Boolean(errors.categoryId)}
                                        >
                                            <option value="">
                                                Select a category
                                            </option>

                                            {categories.map((category) => (
                                                <option
                                                    key={category.id}
                                                    value={category.id}
                                                >
                                                    {category.name}
                                                </option>
                                            ))}
                                        </select>

                                        {errors.categoryId && (
                                            <p className={errorClass} role="alert">
                                                <AlertCircle size={14} />
                                                {errors.categoryId.message}
                                            </p>
                                        )}

                                        {categories.length === 0 && (
                                            <p className="mt-2 text-xs text-amber-600">
                                                No categories are currently available.
                                            </p>
                                        )}
                                    </div>

                                    {/* Priority */}
                                    <div>
                                        <label
                                            htmlFor="ticket-priority"
                                            className={labelClass}
                                        >
                                            Priority
                                            {requiredMark}
                                        </label>

                                        <select
                                            id="ticket-priority"
                                            {...register("priorityId")}
                                            className={inputClass(Boolean(errors.priorityId))}
                                            aria-invalid={Boolean(errors.priorityId)}
                                        >
                                            <option value="">
                                                Select a priority
                                            </option>

                                            {priorities.map((priority) => (
                                                <option
                                                    key={priority.id}
                                                    value={priority.id}
                                                >
                                                    {priority.name}
                                                </option>
                                            ))}
                                        </select>

                                        {errors.priorityId && (
                                            <p className={errorClass} role="alert">
                                                <AlertCircle size={14} />
                                                {errors.priorityId.message}
                                            </p>
                                        )}

                                        {priorities.length === 0 && (
                                            <p className="mt-2 text-xs text-amber-600">
                                                No priorities are currently available.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </section>

                            {/* Section 3: Scheduling */}
                            <section className="space-y-4">
                                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                                    <CalendarClock
                                        size={18}
                                        className="text-blue-600"
                                    />
                                    <h3 className="text-sm font-bold text-slate-800">
                                        Scheduling
                                    </h3>

                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                        Optional
                                    </span>
                                </div>

                                <div>
                                    <label
                                        htmlFor="ticket-due-date"
                                        className={labelClass}
                                    >
                                        Expected Due Date
                                    </label>

                                    <input
                                        id="ticket-due-date"
                                        {...register("dueAt")}
                                        type="datetime-local"
                                        className={inputClass(false)}
                                    />

                                    <p className="mt-2 text-xs text-slate-500">
                                        Add a requested completion date if one has been agreed. Leave blank if not applicable.
                                    </p>
                                </div>
                            </section>

                            {/* Submission error */}
                            {submitError && (
                                <div
                                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
                                    role="alert"
                                >
                                    <AlertCircle
                                        size={19}
                                        className="mt-0.5 shrink-0 text-red-600"
                                    />

                                    <div>
                                        <p className="text-sm font-semibold text-red-800">
                                            Ticket submission failed
                                        </p>
                                        <p className="mt-1 text-sm text-red-700">
                                            {submitError}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Form actions */}
                            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => navigate("/tickets")}
                                    disabled={submitting}
                                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={
                                        submitting ||
                                        categories.length === 0 ||
                                        priorities.length === 0
                                    }
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2
                                                size={17}
                                                className="animate-spin"
                                            />
                                            Creating Ticket...
                                        </>
                                    ) : (
                                        <>
                                            <Send size={16} />
                                            Submit Ticket
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                {/* Right information panel */}
                <aside className="space-y-5">

                    {/* Submission guidance */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                <ClipboardList size={20} />
                            </div>

                            <h3 className="font-semibold text-slate-900">
                                Before submitting
                            </h3>
                        </div>

                        <ul className="mt-5 space-y-4">
                            <li className="flex items-start gap-3">
                                <CheckCircle2
                                    size={17}
                                    className="mt-0.5 shrink-0 text-emerald-600"
                                />
                                <p className="text-xs leading-5 text-slate-600">
                                    Use a clear title that summarizes the problem.
                                </p>
                            </li>

                            <li className="flex items-start gap-3">
                                <CheckCircle2
                                    size={17}
                                    className="mt-0.5 shrink-0 text-emerald-600"
                                />
                                <p className="text-xs leading-5 text-slate-600">
                                    Include relevant error messages and troubleshooting details.
                                </p>
                            </li>

                            <li className="flex items-start gap-3">
                                <CheckCircle2
                                    size={17}
                                    className="mt-0.5 shrink-0 text-emerald-600"
                                />
                                <p className="text-xs leading-5 text-slate-600">
                                    Select the category and priority that best describe your issue.
                                </p>
                            </li>

                            <li className="flex items-start gap-3">
                                <CheckCircle2
                                    size={17}
                                    className="mt-0.5 shrink-0 text-emerald-600"
                                />
                                <p className="text-xs leading-5 text-slate-600">
                                    Do not include passwords or other confidential credentials.
                                </p>
                            </li>
                        </ul>
                    </div>

                    {/* Workflow information */}
                    <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
                        <div className="flex items-center gap-2">
                            <ShieldAlert
                                size={18}
                                className="text-blue-700"
                            />
                            <h3 className="text-sm font-semibold text-blue-900">
                                What happens next?
                            </h3>
                        </div>

                        <div className="mt-5 space-y-4">
                            <div className="flex gap-3">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                                    1
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-blue-950">
                                        Ticket created
                                    </p>
                                    <p className="mt-1 text-xs leading-5 text-blue-800">
                                        Your request is recorded in the system.
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                                    2
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-blue-950">
                                        Support review
                                    </p>
                                    <p className="mt-1 text-xs leading-5 text-blue-800">
                                        The support team reviews and processes your request.
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                                    3
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-blue-950">
                                        Track progress
                                    </p>
                                    <p className="mt-1 text-xs leading-5 text-blue-800">
                                        Open your ticket to view its status and updates.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Required field note */}
                    <p className="px-1 text-xs leading-5 text-slate-500">
                        <span className="font-semibold text-red-500">*</span>
                        {" "}Fields marked with an asterisk are required.
                    </p>
                </aside>
            </div>
        </div>
    );
};

export default CreateTicketPage;
