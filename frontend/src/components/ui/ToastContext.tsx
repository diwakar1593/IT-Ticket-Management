
import {
    createContext,
    useCallback,
    useContext,
    useState,
} from "react";

import type { ReactNode } from "react";
import { X } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastMessage {
    id: string;
    type: ToastType;
    title: string;
    message?: string;
}

interface ToastContextValue {
    showToast: (
        type: ToastType,
        title: string,
        message?: string
    ) => void;
    removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(
    undefined
);

export function ToastProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [toasts, setToasts] = useState<ToastMessage[]>([]);

    const removeToast = useCallback((id: string) => {
        setToasts((current) =>
            current.filter((toast) => toast.id !== id)
        );
    }, []);

    const showToast = useCallback(
        (
            type: ToastType,
            title: string,
            message?: string
        ) => {
            const id = crypto.randomUUID();

            setToasts((current) => [
                ...current,
                { id, type, title, message },
            ]);

            window.setTimeout(() => {
                removeToast(id);
            }, 4500);
        },
        [removeToast]
    );

    return (
        <ToastContext.Provider value={{ showToast, removeToast }}>
            {children}

            <ToastViewport
                toasts={toasts}
                onRemove={removeToast}
            />
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error(
            "useToast must be used inside ToastProvider"
        );
    }

    return context;
}

function ToastViewport({
    toasts,
    onRemove,
}: {
    toasts: ToastMessage[];
    onRemove: (id: string) => void;
}) {
    return (
        <div
            className="fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3"
            aria-live="polite"
            aria-atomic="false"
        >
            {toasts.map((toast) => (
                <ToastItem
                    key={toast.id}
                    toast={toast}
                    onRemove={onRemove}
                />
            ))}
        </div>
    );
}

function ToastItem({
    toast,
    onRemove,
}: {
    toast: ToastMessage;
    onRemove: (id: string) => void;
}) {
    const styles: Record<ToastType, string> = {
        success: "border-emerald-200 bg-emerald-50 text-emerald-800",
        error: "border-red-200 bg-red-50 text-red-800",
        warning: "border-amber-200 bg-amber-50 text-amber-800",
        info: "border-blue-200 bg-blue-50 text-blue-800",
    };

    return (
        <div
            role={toast.type === "error" ? "alert" : "status"}
            className={`flex items-start justify-between gap-3 rounded-xl border p-4 shadow-lg ${styles[toast.type]}`}
        >
            <div className="min-w-0">
                <p className="text-sm font-semibold">
                    {toast.title}
                </p>

                {toast.message && (
                    <p className="mt-1 text-sm opacity-90">
                        {toast.message}
                    </p>
                )}
            </div>

            <button
                type="button"
                onClick={() => onRemove(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
            >
                <X size={16} />
            </button>
        </div>
    );
}
