
interface StatusBadgeProps {
    status: string;
}

const STATUS_STYLES: Record<string, string> = {
    NEW: "bg-blue-50 text-blue-700 ring-blue-600/20",
    OPEN: "bg-sky-50 text-sky-700 ring-sky-600/20",
    IN_PROGRESS: "bg-amber-50 text-amber-700 ring-amber-600/20",
    PENDING: "bg-violet-50 text-violet-700 ring-violet-600/20",
    RESOLVED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    CLOSED: "bg-slate-100 text-slate-700 ring-slate-500/20",
    REJECTED: "bg-red-50 text-red-700 ring-red-600/20",
    ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    INACTIVE: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

const STATUS_DOTS: Record<string, string> = {
    NEW: "bg-blue-500",
    OPEN: "bg-sky-500",
    IN_PROGRESS: "bg-amber-500",
    PENDING: "bg-violet-500",
    RESOLVED: "bg-emerald-500",
    CLOSED: "bg-slate-500",
    REJECTED: "bg-red-500",
    ACTIVE: "bg-emerald-500",
    INACTIVE: "bg-slate-400",
};

export default function StatusBadge({
    status,
}: StatusBadgeProps) {
    const normalizedStatus = status.trim().toUpperCase().replaceAll(" ", "_");

    const label = status
        .trim()
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

    const badgeStyle =
        STATUS_STYLES[normalizedStatus] ??
        "bg-gray-100 text-gray-700 ring-gray-500/20";

    const dotStyle =
        STATUS_DOTS[normalizedStatus] ?? "bg-gray-500";

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badgeStyle}`}
        >
            <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotStyle}`}
            />

            {label}
        </span>
    );
}
