
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

type ButtonVariant =
    | "primary"
    | "secondary"
    | "danger"
    | "outline"
    | "ghost";

type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
    children: ReactNode;
}

const VARIANTS: Record<ButtonVariant, string> = {
    primary:
        "bg-blue-600 text-white shadow-sm hover:bg-blue-700 focus-visible:ring-blue-300",
    secondary:
        "bg-slate-100 text-slate-700 hover:bg-slate-200 focus-visible:ring-slate-300",
    danger:
        "bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:ring-red-300",
    outline:
        "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-300",
    ghost:
        "bg-transparent text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-300",
};

const SIZES: Record<ButtonSize, string> = {
    sm: "min-h-8 px-3 py-1.5 text-xs",
    md: "min-h-10 px-4 py-2 text-sm",
    lg: "min-h-12 px-5 py-3 text-base",
};

export default function Button({
    variant = "primary",
    size = "md",
    loading = false,
    leftIcon,
    rightIcon,
    children,
    disabled,
    className = "",
    type = "button",
    ...props
}: ButtonProps) {
    return (
        <button
            {...props}
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={`
                inline-flex items-center justify-center gap-2
                rounded-lg font-semibold
                transition-all duration-200
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-offset-2
                disabled:cursor-not-allowed
                disabled:opacity-50
                ${VARIANTS[variant]}
                ${SIZES[size]}
                ${className}
            `}
        >
            {loading ? (
                <LoaderCircle size={16} className="animate-spin" />
            ) : (
                leftIcon
            )}

            {children}

            {!loading && rightIcon}
        </button>
    );
}
