
import {
    AlertCircle,
    Inbox,
    Loader2,
    RefreshCw,
} from "lucide-react";

interface LoadingStateProps {
    message?: string;
}

interface ErrorStateProps {
    message?: string;
    onRetry?: () => void;
}

interface StateDisplayProps {
    title?: string;
    description?: string;
}

export function LoadingState({
    message = "Loading...",
}: LoadingStateProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className="flex min-h-56 flex-col items-center justify-center gap-4 rounded-xl bg-white p-6"
        >
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
                <Loader2
                    size={30}
                    className="animate-spin text-blue-600"
                />
            </div>

            <div className="text-center">
                <p className="text-sm font-semibold text-slate-700">
                    {message}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                    Please wait while we retrieve your data.
                </p>
            </div>
        </div>
    );
}

export function ErrorState({
    message = "Something went wrong. Please try again.",
    onRetry,
}: ErrorStateProps) {
    return (
        <div
            role="alert"
            className="flex min-h-56 flex-col items-center justify-center gap-4 rounded-xl border border-red-100 bg-white p-6 text-center"
        >
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
                <AlertCircle
                    size={30}
                    className="text-red-500"
                />
            </div>

            <div>
                <h3 className="font-semibold text-slate-800">
                    Unable to load data
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                    {message}
                </p>
            </div>

            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2"
                >
                    <RefreshCw size={16} />
                    Try Again
                </button>
            )}
        </div>
    );
}

export function EmptyState({
    title = "No records found",
    description = "There is no data available to display.",
}: StateDisplayProps) {
    return (
        <div
            role="status"
            className="flex min-h-56 flex-col items-center justify-center gap-4 rounded-xl bg-white p-6 text-center"
        >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                <Inbox
                    size={34}
                    className="text-slate-500"
                />
            </div>

            <div>
                <h3 className="text-base font-semibold text-slate-800">
                    {title}
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                    {description}
                </p>
            </div>
        </div>
    );
}
