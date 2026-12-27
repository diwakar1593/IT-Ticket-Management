
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Loader2, Send, AlertCircle } from "lucide-react";

import lookupService from "../../services/lookupService";
import ticketService from "../../services/ticketService";

import type {
  TicketCategory,
  TicketPriority,
} from "../../types/lookup.types";

// Form validation schema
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

  // Load categories and priorities from backend
  useEffect(() => {
    const loadLookups = async () => {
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
          "Unable to load categories and priorities. Please refresh and try again."
        );
      } finally {
        setLookupLoading(false);
      }
    };

    void loadLookups();
  }, []);

  // Submit ticket to backend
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

      // Navigate to the newly created ticket
      navigate(`/tickets/${createdTicket.id}`);
    } catch (error) {
      console.error("Failed to create ticket:", error);

      setSubmitError(
        "Unable to create ticket. Please check your details and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const errorClass = "mt-1 text-sm text-red-600";

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Page heading */}
      <div>
        <button
          type="button"
          onClick={() => navigate("/tickets")}
          className="mb-4 flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={18} />
          Back to My Tickets
        </button>

        <h1 className="text-2xl font-bold text-slate-800">
          Create New Ticket
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Submit an IT support request.
        </p>
      </div>

      {/* Form container */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

        {lookupLoading && (
          <div className="flex items-center justify-center gap-3 py-10 text-slate-500">
            <Loader2 className="animate-spin" size={22} />
            Loading categories and priorities...
          </div>
        )}

        {!lookupLoading && lookupError && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {lookupError}
          </div>
        )}

        {!lookupLoading && !lookupError && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

            {/* Ticket title */}
            <div>
              <label className="text-sm font-semibold text-slate-700">
                Ticket Title <span className="text-red-500">*</span>
              </label>

              <input
                {...register("title")}
                type="text"
                placeholder="Example: Unable to access company email"
                className={inputClass}
                maxLength={200}
              />

              {errors.title && (
                <p className={errorClass}>{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-semibold text-slate-700">
                Description <span className="text-red-500">*</span>
              </label>

              <textarea
                {...register("description")}
                rows={5}
                placeholder="Describe the issue, including any error messages and troubleshooting already attempted..."
                className={inputClass}
                maxLength={10000}
              />

              {errors.description && (
                <p className={errorClass}>
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Category and priority */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Category <span className="text-red-500">*</span>
                </label>

                <select
                  {...register("categoryId")}
                  className={inputClass}
                >
                  <option value="">Select category</option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {errors.categoryId && (
                  <p className={errorClass}>
                    {errors.categoryId.message}
                  </p>
                )}
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Priority <span className="text-red-500">*</span>
                </label>

                <select
                  {...register("priorityId")}
                  className={inputClass}
                >
                  <option value="">Select priority</option>

                  {priorities.map((priority) => (
                    <option key={priority.id} value={priority.id}>
                      {priority.name}
                    </option>
                  ))}
                </select>

                {errors.priorityId && (
                  <p className={errorClass}>
                    {errors.priorityId.message}
                  </p>
                )}
              </div>
            </div>

            {/* Due date */}
            <div>
              <label className="text-sm font-semibold text-slate-700">
                Due Date
                <span className="ml-2 font-normal text-slate-400">
                  (Optional)
                </span>
              </label>

              <input
                {...register("dueAt")}
                type="datetime-local"
                className={inputClass}
              />

              <p className="mt-1 text-xs text-slate-500">
                Leave empty if no due date has been specified.
              </p>
            </div>

            {/* Error message */}
            {submitError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                {submitError}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-6 sm:flex-row">

              <button
                type="button"
                onClick={() => navigate("/tickets")}
                disabled={submitting}
                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting || categories.length === 0 || priorities.length === 0}
                className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    Create Ticket
                  </>
                )}
              </button>
            </div>

          </form>
        )}
      </div>
    </div>
  );
};

export default CreateTicketPage;
